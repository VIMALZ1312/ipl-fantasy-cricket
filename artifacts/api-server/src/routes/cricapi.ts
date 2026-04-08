import { Router } from "express";
import { Pool } from "pg";
const router = Router();

const KEY       = process.env.CRICAPI_KEY  || "";
const BASE      = "https://api.cricapi.com/v1";
const RAPID_KEY = process.env.RAPIDAPI_KEY || "";
const CB_BASE   = "https://cricbuzz-cricket.p.rapidapi.com";

// ── Persistent DB — every successful scorecard fetch is saved here immediately ──
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL?.includes("localhost") ? false : { rejectUnauthorized: false },
  max: 3,
});

async function dbGet(key: string): Promise<any | null> {
  try {
    const res = await pool.query("SELECT data FROM ipl_store WHERE key = $1", [key]);
    return res.rows[0]?.data ?? null;
  } catch { return null; }
}

async function dbSet(key: string, data: unknown): Promise<void> {
  try {
    await pool.query(
      `INSERT INTO ipl_store (key, data, updated_at) VALUES ($1, $2::jsonb, NOW())
       ON CONFLICT (key) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()`,
      [key, JSON.stringify(data)]
    );
  } catch (e: any) { console.error("[cricapi dbSet]", e.message); }
}

// ── Server-side cache — shared across ALL users, dramatically cuts API calls ──
// Each CricAPI key gets 100 calls/day free. Without cache, every user fetch = 2 calls.
// With cache: all users share one fetch per TTL window.
interface CacheEntry { data: any; ts: number; }
const CACHE: Record<string, CacheEntry> = {};
const TTL_MATCHES   = 2 * 60 * 1000;  // 2 min — currentMatches list
const TTL_SCORECARD = 5 * 60 * 1000;  // 5 min — one over of cricket

function cacheGet(key: string, ttl: number): any | null {
  const e = CACHE[key];
  if (e && Date.now() - e.ts < ttl) return e.data;
  return null;
}
function cacheSet(key: string, data: any) {
  CACHE[key] = { data, ts: Date.now() };
}

const TEAM_MAP: Record<string, string[]> = {
  RCB: ["Royal Challengers","Royal Challengers Bengaluru","Royal Challengers Bangalore"],
  SRH: ["Sunrisers Hyderabad"],
  MI:  ["Mumbai Indians"],
  KKR: ["Kolkata Knight Riders"],
  CSK: ["Chennai Super Kings"],
  RR:  ["Rajasthan Royals"],
  GT:  ["Gujarat Titans"],
  PBKS:["Punjab Kings","Kings XI Punjab"],
  DC:  ["Delhi Capitals","Delhi Daredevils"],
  LSG: ["Lucknow Super Giants"],
};

// CricScore bracket codes sometimes differ from our codes (e.g. RCB → RCBW)
// This map normalises them so [RCBW] still matches when user picks RCB
const BRACKET_ALIAS: Record<string, string> = {
  RCBW: "RCB",
};

function matchesTeam(name: string, code: string): boolean {
  if ((TEAM_MAP[code] || []).some(t => name.toLowerCase().includes(t.toLowerCase()))) return true;
  // Also accept bracket alias: "[RCBW]" matches code "RCB"
  const bracketMatch = name.match(/\[(\w+)\]/);
  if (bracketMatch) {
    const raw = bracketMatch[1];
    const resolved = BRACKET_ALIAS[raw] || raw;
    if (resolved === code) return true;
  }
  return false;
}

// ═══════════════════════════════════════════════════════════════════════════════
// CRICBUZZ BACKUP — fetches from RapidAPI, compares points, swaps when diff > 4
// Enabled only when RAPIDAPI_KEY is set. Fails silently — never breaks the app.
// Plan: cricbuzz-cricket.p.rapidapi.com (subscribe via rapidapi.com)
// ═══════════════════════════════════════════════════════════════════════════════

const CB_TEAM_SHORT: Record<string, string[]> = {
  RCB:  ["RCB","Royal Challengers"],
  SRH:  ["SRH","Sunrisers"],
  MI:   ["MI","Mumbai Indians"],
  KKR:  ["KKR","Kolkata Knight"],
  CSK:  ["CSK","Chennai Super Kings"],
  RR:   ["RR","Rajasthan Royals"],
  GT:   ["GT","Gujarat Titans"],
  PBKS: ["PBKS","Punjab Kings"],
  DC:   ["DC","Delhi Capitals"],
  LSG:  ["LSG","Lucknow Super Giants"],
};

function cbMatchesTeam(name: string, code: string): boolean {
  return (CB_TEAM_SHORT[code] || []).some(k =>
    name.toLowerCase().includes(k.toLowerCase())
  );
}

// Fuzzy lookup: exact → lowercase → last-name tail
function findInPool(target: string, pool: Record<string, any>): string | null {
  if (pool[target]) return target;
  const tl = target.toLowerCase();
  for (const k of Object.keys(pool)) { if (k.toLowerCase() === tl) return k; }
  const tail = tl.split(" ").slice(-1)[0];
  for (const k of Object.keys(pool)) {
    if (k.toLowerCase().split(" ").slice(-1)[0] === tail) return k;
  }
  return null;
}

// Resolve a display name fragment (e.g. "MS Dhoni", "Noor Ahmad") to the full
// player name as stored in the Cricbuzz scorecard arrays (batsman[]/bowler[]).
function cbShortToFull(short: string, scorecard: any[]): string | null {
  if (!short) return null;
  const sl = short.toLowerCase().trim();
  for (const inn of scorecard) {
    for (const row of [...(inn.batsman || []), ...(inn.bowler || [])]) {
      const full = (row.name     || "").toLowerCase();
      const nick = (row.nickname || full).toLowerCase();
      if (full === sl || nick === sl) return row.name || null;
      if (full.split(" ").slice(-1)[0] === sl.split(" ").slice(-1)[0]) return row.name || null;
    }
  }
  return null;
}

// Minimal Dream11 T20 point estimator — used only for CricAPI ↔ Cricbuzz diff.
// The real calcPts() lives in the frontend; this mirrors its key rules.
function miniPts(s: any): number {
  if (!s) return 0;
  let p = 4; // XI participation
  const r = s.r || 0, b = s.b || 0;
  p += r + (s["4s"] || 0) * 4 + (s["6s"] || 0) * 6;
  if      (r >= 100) p += 16;
  else if (r >=  75) p += 12;
  else if (r >=  50) p +=  8;
  else if (r >=  25) p +=  4;
  if (s.out && r === 0) p -= 2;
  if (b >= 10) {
    const sr = s.sr || (b > 0 ? (r / b) * 100 : 0);
    if      (sr >= 170) p += 6; else if (sr >= 150) p += 4; else if (sr >= 130) p += 2;
    else if (sr <   50) p -= 6; else if (sr <   60) p -= 4; else if (sr <   70) p -= 2;
  }
  const w = s.w || 0;
  p += w * 30 + (s.lb || 0) * 8;
  if      (w >= 5) p += 12;
  else if (w >= 4) p +=  8;
  else if (w >= 3) p +=  4;
  p += (s.m || 0) * 12;
  const ov = s.ov || 0;
  if (ov >= 2) {
    const eco = s.eco || 0;
    if      (eco <=  5) p += 6; else if (eco <=  6) p += 4; else if (eco <=  7) p += 2;
    else if (eco >= 12) p -= 6; else if (eco >= 11) p -= 4; else if (eco >=  9) p -= 2;
  }
  const ct = s.ct || 0;
  p += ct * 8 + (ct >= 3 ? 4 : 0) + (s.st || 0) * 12;
  p += (s.roDirect || 0) * 12 + (s.roIndirect || 0) * 6;
  return p;
}

// Fetch + parse Cricbuzz scorecard into the same pStats shape that CricAPI returns.
async function fetchCricbuzzPlayers(t1: string, t2: string): Promise<Record<string, any> | null> {
  if (!RAPID_KEY) return null;
  const cacheKey = `cb:${t1}:${t2}`;
  const cached   = cacheGet(cacheKey, 5 * 60 * 1000);
  if (cached) return cached;

  try {
    const hdrs = {
      "X-RapidAPI-Key":  RAPID_KEY,
      "X-RapidAPI-Host": "cricbuzz-cricket.p.rapidapi.com",
    };

    // ── 1. Find Cricbuzz match ID from recent matches list ──────────────────
    const recentRes = await fetch(`${CB_BASE}/matches/v1/recent`, { headers: hdrs });
    if (!recentRes.ok) {
      console.log(`[CB] recent matches HTTP ${recentRes.status}`); return null;
    }
    const recent: any = await recentRes.json();

    let cbMatchId: number | null = null;
    outer:
    for (const tm of (recent.typeMatches || [])) {
      for (const sm of (tm.seriesMatches || [])) {
        const sw = sm.seriesAdWrapper;
        if (!sw || !(sw.seriesName || "").toLowerCase().includes("premier league")) continue;
        for (const m of (sw.matches || [])) {
          const mi = m.matchInfo; if (!mi) continue;
          const n1 = mi.team1?.teamSName || mi.team1?.teamName || "";
          const n2 = mi.team2?.teamSName || mi.team2?.teamName || "";
          if ((cbMatchesTeam(n1, t1) && cbMatchesTeam(n2, t2)) ||
              (cbMatchesTeam(n1, t2) && cbMatchesTeam(n2, t1))) {
            cbMatchId = mi.matchId; break outer;
          }
        }
      }
    }
    if (!cbMatchId) { console.log(`[CB] no match for ${t1} vs ${t2}`); return null; }

    // ── 2. Fetch scorecard ──────────────────────────────────────────────────
    const scRes = await fetch(`${CB_BASE}/mcenter/v1/${cbMatchId}/scard`, { headers: hdrs });
    if (!scRes.ok) { console.log(`[CB] scard HTTP ${scRes.status}`); return null; }
    const sc: any = await scRes.json();

    const blank = { r:0, b:0, "4s":0, "6s":0, sr:0, out:false, ov:0, w:0, eco:0, m:0, lb:0, ct:0, st:0, roDirect:0, roIndirect:0 };
    const players: Record<string, any> = {};
    // Actual Cricbuzz API field names (verified against live response):
    //   scorecard[]  →  innings array (lowercase, not scoreCard)
    //   inn.batsman[]  →  batters (array, not batsmenData dict)
    //   inn.bowler[]   →  bowlers (array, not bowlersData dict)
    //   bat.name, bat.runs, bat.balls, bat.fours, bat.sixes, bat.strkrate, bat.outdec
    //   bwl.name, bwl.overs, bwl.wickets, bwl.economy, bwl.maidens
    const scorecard: any[] = sc.scorecard || [];

    for (const inn of scorecard) {
      // ── Batting rows ────────────────────────────────────────────────────────
      for (const bat of (inn.batsman || [])) {
        const name = bat.name || ""; if (!name) continue;
        const outdec = (bat.outdec || "").trim();
        const isOut  = outdec && outdec.toLowerCase() !== "not out";
        const prev   = players[name] || {};
        players[name] = {
          ...blank, ...prev,
          r: bat.runs ?? 0, b: bat.balls ?? 0,
          "4s": bat.fours ?? 0, "6s": bat.sixes ?? 0,
          sr: parseFloat(bat.strkrate) || 0, out: !!isOut,
        };
        if (!isOut) continue;

        const ol = outdec.toLowerCase();
        if (ol.startsWith("c & b") || ol.startsWith("c&b")) {
          // caught-and-bowled — no separate fielder
        } else if (ol.startsWith("c ")) {
          // "c <Fielder> b <Bowler>"
          const m = outdec.match(/^c\s+(.+?)\s+b\s+/i);
          if (m) {
            const fn = cbShortToFull(m[1].trim(), scorecard) || m[1].trim();
            const fp = players[fn] || {};
            players[fn] = { ...blank, ...fp, ct: (fp.ct || 0) + 1 };
          }
        } else if (ol.startsWith("st ")) {
          // "st <Keeper> b <Bowler>"
          const m = outdec.match(/^st\s+(.+?)\s+b\s+/i);
          if (m) {
            const fn = cbShortToFull(m[1].trim(), scorecard) || m[1].trim();
            const fp = players[fn] || {};
            players[fn] = { ...blank, ...fp, st: (fp.st || 0) + 1 };
          }
        } else if (ol.startsWith("lbw") || ol.startsWith("b ")) {
          // "lbw b <Bowler>" or "b <Bowler>"
          const m = outdec.match(/\bb\s+(.+)$/i);
          if (m) {
            const fn = cbShortToFull(m[1].trim(), scorecard) || m[1].trim();
            const fp = players[fn] || {};
            players[fn] = { ...blank, ...fp, lb: (fp.lb || 0) + 1 };
          }
        } else if (ol.startsWith("run out")) {
          // "run out (Fielder1/Fielder2)" — first=direct +12, second=indirect +6
          const m = outdec.match(/run out \((.+?)\)/i);
          if (m) {
            const parts = m[1].split("/");
            const direct   = parts[0]?.trim();
            const indirect = parts[1]?.trim();
            if (direct)   { const fn=cbShortToFull(direct,  scorecard)||direct;   const fp=players[fn]||{}; players[fn]={...blank,...fp,roDirect:  (fp.roDirect  ||0)+1}; }
            if (indirect) { const fn=cbShortToFull(indirect, scorecard)||indirect; const fp=players[fn]||{}; players[fn]={...blank,...fp,roIndirect:(fp.roIndirect||0)+1}; }
          }
        }
      }

      // ── Bowling rows ────────────────────────────────────────────────────────
      for (const bwl of (inn.bowler || [])) {
        const name = bwl.name || ""; if (!name) continue;
        const prev = players[name] || {};
        players[name] = {
          ...blank, ...prev,
          ov: parseFloat(bwl.overs) || 0, w: bwl.wickets ?? 0,
          eco: parseFloat(bwl.economy) || 0, m: bwl.maidens ?? 0,
        };
      }
    }

    cacheSet(cacheKey, players);
    return players;
  } catch (e: any) {
    console.error("[CB backup] error:", e.message);
    return null;
  }
}

router.get("/cricapi/score", async (req, res) => {
  try {
    if (!KEY) return res.status(500).json({ error: "CRICAPI_KEY not set" });

    const { t1, t2, mid } = req.query as Record<string, string>;

    // ── Step 1a: cricScore feed — primary source for IPL ──────────────────────
    // cricScore shows IPL as "Delhi Capitals [DC]" / "Mumbai Indians [MI]" etc.
    // It covers live + recent results that currentMatches misses entirely.
    let csData = cacheGet("cricScore", TTL_MATCHES);
    if (!csData) {
      const r = await fetch(`${BASE}/cricScore?apikey=${KEY}`);
      csData = await r.json();
      if (csData.status === "success") cacheSet("cricScore", csData);
    }

    let found: any = null;
    let foundFromCricScore = false;

    if (csData.status === "success") {
      const csMatches: any[] = csData.data || [];
      // All bracket codes that could represent a team (e.g. RCB → [RCB, RCBW])
      const aliases = (code: string) => {
        const extras = Object.entries(BRACKET_ALIAS)
          .filter(([, v]) => v === code).map(([k]) => k);
        return [code, ...extras].map(c => `[${c}]`);
      };
      const tags1 = aliases(t1), tags2 = aliases(t2);
      found = csMatches.find((m: any) => {
        const a = m.t1 || "", b = m.t2 || "";
        return (tags1.some(t => a.includes(t)) && tags2.some(t => b.includes(t))) ||
               (tags2.some(t => a.includes(t)) && tags1.some(t => b.includes(t)));
      });
      // Fallback: match by full team name
      if (!found) {
        found = csMatches.find((m: any) => {
          const a = m.t1 || "", b = m.t2 || "";
          return (matchesTeam(a, t1) && matchesTeam(b, t2)) ||
                 (matchesTeam(a, t2) && matchesTeam(b, t1));
        });
      }
      if (found) foundFromCricScore = true;
    }

    // ── Step 1b: currentMatches — fallback for non-IPL leagues ────────────────
    if (!found) {
      let mData = cacheGet("currentMatches", TTL_MATCHES);
      if (!mData) {
        const mRes = await fetch(`${BASE}/currentMatches?apikey=${KEY}&offset=0`);
        mData = await mRes.json();
        if (mData.status === "success") cacheSet("currentMatches", mData);
      }
      if (mData.status === "success") {
        const matches: any[] = mData.data || [];
        found = matches.find((m: any) => {
          const n = m.name || "";
          return (matchesTeam(n, t1) && matchesTeam(n, t2)) ||
                 (matchesTeam(n, t2) && matchesTeam(n, t1));
        });
        if (!found) {
          found = matches.find((m: any) => {
            const n = m.name || "";
            return m.matchType === "t20" &&
              n.toLowerCase().includes("indian premier") &&
              (matchesTeam(n, t1) || matchesTeam(n, t2));
          });
        }
      }
    }

    // ── Step 1c: stored matchId fallback (completed matches) ──────────────────
    if (!found && mid) {
      found = { id: mid, name: `${t1} vs ${t2}` };
    }

    if (!found) {
      // Build a helpful list of today's IPL fixtures from cricScore
      const iplAvail = (csData.data || [])
        .filter((m: any) => (m.series || "").includes("Indian Premier"))
        .map((m: any) => `${m.t1} vs ${m.t2} [${m.ms}]`)
        .slice(0, 6);
      return res.json({
        matchStatus: "Not Started",
        score: "",
        players: {},
        info: `No match found for ${t1} vs ${t2}`,
        available: iplAvail,
      });
    }

    // If it's a future fixture (not yet started), return early — no scorecard to fetch
    if (found.ms === "fixture") {
      return res.json({
        matchStatus: "Not Started",
        score: "",
        players: {},
        matchName: `${found.t1 || t1} vs ${found.t2 || t2}`,
        matchId: found.id,
        info: `Match scheduled for ${found.dateTimeGMT || "upcoming"}`,
      });
    }

    // Step 2: fetch scorecard (cached 5 min per matchId — all users share one API call)
    const scCacheKey = `scorecard:${found.id}`;
    let scData = cacheGet(scCacheKey, TTL_SCORECARD);
    if (!scData) {
      const scRes = await fetch(`${BASE}/match_scorecard?apikey=${KEY}&id=${found.id}`);
      scData = await scRes.json();
      if (scData.status === "success") cacheSet(scCacheKey, scData);
    }
    // Detect rain-abandoned / no-result match from cricScore status text or matchEnded flag
    const rawFoundStatus: string = found.status || found.ms || "";
    const isNoResult = /no result|abandoned|cancelled|called off/i.test(rawFoundStatus) ||
                       (found.matchEnded === true && /no result|abandoned/i.test(rawFoundStatus));

    if (scData.status !== "success") {
      const isRateLimit = (scData.info?.hitsToday ?? 0) >= (scData.info?.hitsLimit ?? 100);
      if (isRateLimit) {
        return res.status(502).json({
          error: "CricAPI daily limit reached (100/day). Resets at midnight UTC.",
          rateLimit: true,
        });
      }
      // Rain-abandoned / no-result — scorecard won't exist; return specific flag
      if (isNoResult) {
        return res.json({
          matchStatus: "No Result",
          noResult: true,
          scorecardUnavailable: true,
          score: found.score || "",
          players: {},
          matchId: found.id,
          info: "Match had no result (rain/abandoned) — no scorecard available.",
        });
      }
      // For completed matches: CricAPI has purged the scorecard, but we may have
      // saved it to our own DB during a live fetch earlier in the day. Try that first.
      if (found.ms === "result" || found.matchEnded === true) {
        const stored = await dbGet(`raw_scorecard:${found.id}`);
        if (stored && stored.players && Object.keys(stored.players).length > 0) {
          console.log(`[DB] Serving stored scorecard for ${t1} vs ${t2} (CricAPI expired)`);
          return res.json({
            matchStatus: "Complete",
            score: stored.score || "",
            players: stored.players,
            matchName: found.name,
            matchId: found.id,
            fromDb: true,
          });
        }
        return res.json({
          matchStatus: "Complete",
          scorecardUnavailable: true,
          score: "",
          players: {},
          matchId: found.id,
          info: "Scorecard no longer available from CricAPI for this completed match.",
        });
      }
      return res.status(502).json({
        error: "Scorecard error: " + scData.status,
        rateLimit: false,
      });
    }

    const info = scData.data;
    const scorecard: any[] = info?.scorecard || [];

    // Determine match status — use cricScore ms field first (most reliable for IPL)
    const ms: string = found.ms || "";  // "live" | "result" | "fixture" from cricScore
    const rawStatus: string = info?.status || found.status || "";
    let matchStatus = "Not Started";
    if (ms === "result" || /won/i.test(rawStatus)) matchStatus = "Complete";
    else if (ms === "live" || /live|progress/i.test(rawStatus) || info?.matchStarted) matchStatus = "Live";
    else if (/innings break/i.test(rawStatus)) matchStatus = "Innings Break";
    else if (ms === "fixture") matchStatus = "Not Started";
    else if (scorecard.length > 0) matchStatus = "Live";

    // Build score string — use top-level info.score[] which has r/w/o
    const scoreArr: any[] = info?.score || [];
    const scoreParts = scoreArr.map((s: any) => {
      const team = (s.inning || "").replace(/ Inning \d$/,"");
      return `${team} ${s.r}/${s.w} (${s.o})`;
    });
    const score = scoreParts.join(" | ") || info?.status || "";

    // Build player stats map: name → stats
    const players: Record<string, any> = {};

    for (const inn of scorecard) {
      // Batting rows
      for (const b of (inn.batting || [])) {
        const name: string = b.batsman?.name || "";
        if (!name) continue;
        const existing = players[name] || {};
        players[name] = {
          ...existing,
          r:   b.r   ?? 0,
          b:   b.b   ?? 0,
          "4s": b["4s"] ?? 0,
          "6s": b["6s"] ?? 0,
          sr:  b.sr  ?? 0,
          out: b.dismissal && b.dismissal !== "not out" && b.dismissal !== "",
          ov:  existing.ov  ?? 0,
          w:   existing.w   ?? 0,
          eco: existing.eco ?? 0,
          m:   existing.m   ?? 0,
          lb:  existing.lb  ?? 0,
          ct:  existing.ct  ?? 0,
          st:  existing.st  ?? 0,
        };
        // LBW / bowled wicket credit
        const dis = (b.dismissal || "").toLowerCase();
        if (dis === "lbw" || dis === "bowled") {
          const bowlerName: string = b.bowler?.name || "";
          if (bowlerName) {
            const bp = players[bowlerName] || {};
            players[bowlerName] = { ...bp, lb: (bp.lb || 0) + 1 };
          }
        }
        // Catch credit for fielder (fielding)
        if (dis.includes("catch") && b.catcher?.name) {
          const fn: string = b.catcher.name;
          const fp = players[fn] || {};
          players[fn] = { ...fp, ct: (fp.ct || 0) + 1 };
        }
        // Stumping credit
        if (dis.includes("stump") && b.catcher?.name) {
          const fn: string = b.catcher.name;
          const fp = players[fn] || {};
          players[fn] = { ...fp, st: (fp.st || 0) + 1 };
        }
      }
      // Bowling rows
      for (const bw of (inn.bowling || [])) {
        const name: string = bw.bowler?.name || "";
        if (!name) continue;
        const existing = players[name] || {};
        players[name] = {
          ...existing,
          ov:  bw.o   ?? 0,
          w:   bw.w   ?? 0,
          eco: bw.eco ?? 0,
          m:   bw.m   ?? 0,
          r:   existing.r   ?? 0,
          b:   existing.b   ?? 0,
          "4s": existing["4s"] ?? 0,
          "6s": existing["6s"] ?? 0,
          sr:  existing.sr  ?? 0,
          out: existing.out ?? false,
          lb:  existing.lb  ?? 0,
          ct:  existing.ct  ?? 0,
          st:  existing.st  ?? 0,
        };
      }
    }

    // ── Cricbuzz backup: fetch in parallel, compare per-player pts, swap if diff > 4 ──
    // Runs only when RAPIDAPI_KEY is set. Any failure is caught and silently ignored.
    if (RAPID_KEY) {
      try {
        const cbPlayers = await fetchCricbuzzPlayers(t1, t2);
        if (cbPlayers) {
          let swaps = 0;
          for (const name of Object.keys(players)) {
            const cbKey = findInPool(name, cbPlayers);
            if (!cbKey) continue;
            const ptsA = miniPts(players[name]);
            const ptsB = miniPts(cbPlayers[cbKey]);
            if (Math.abs(ptsA - ptsB) > 4) {
              console.log(`[CB swap] ${name}: CricAPI=${ptsA}pts  CB=${ptsB}pts  diff=${ptsB - ptsA > 0 ? "+" : ""}${ptsB - ptsA}`);
              players[name] = cbPlayers[cbKey];
              swaps++;
            }
          }
          if (swaps > 0) console.log(`[CB] ${swaps} player(s) updated from Cricbuzz backup`);
        }
      } catch (e: any) {
        console.error("[CB backup] merge error:", e.message);
      }
    }

    // ── Persist every successful fetch to DB immediately ──────────────────────
    // This means even a live/mid-match fetch is saved. When CricAPI expires the
    // scorecard after the match, we serve from our own DB — no data is ever lost.
    if (Object.keys(players).length > 0) {
      dbSet(`raw_scorecard:${found.id}`, { players, score, matchStatus, savedAt: Date.now() })
        .catch(() => {}); // fire-and-forget, never block the response
    }

    return res.json({ matchStatus, score, players, matchName: found.name, matchId: found.id });
  } catch (e: any) {
    return res.status(500).json({ error: e.message });
  }
});

// ── GET /cricapi/matchinfo — toss result + playing XI ────────────────────────
// Called at most 2x per match (enforced client-side).
// Returns: { tossWinner, tossChoice, players: { teamName: [{id,name}] }, xiFromScorecard }
// NOTE: CricAPI match_info always returns players:[] for IPL. We derive the
// playing XI from the scorecard (batters per inning + bowlers as the other team).
router.get("/cricapi/matchinfo", async (req, res) => {
  try {
    if (!KEY) return res.status(500).json({ error: "CRICAPI_KEY not set" });
    const { t1, t2, mid } = req.query as Record<string, string>;

    // Step 1: find the match ID — try cricScore first, then stored mid
    let matchId: string | null = mid || null;

    if (!matchId) {
      let csData = cacheGet("cricScore", TTL_MATCHES);
      if (!csData) {
        const r = await fetch(`${BASE}/cricScore?apikey=${KEY}`);
        csData = await r.json();
        if (csData.status === "success") cacheSet("cricScore", csData);
      }
      if (csData.status === "success") {
        const aliases = (code: string) => {
          const extras = Object.entries(BRACKET_ALIAS)
            .filter(([, v]) => v === code).map(([k]) => k);
          return [code, ...extras].map(c => `[${c}]`);
        };
        const tags1 = aliases(t1), tags2 = aliases(t2);
        const found = (csData.data || []).find((m: any) => {
          const a = m.t1 || "", b = m.t2 || "";
          return (tags1.some((t: string) => a.includes(t)) && tags2.some((t: string) => b.includes(t))) ||
                 (tags2.some((t: string) => a.includes(t)) && tags1.some((t: string) => b.includes(t))) ||
                 (matchesTeam(a, t1) && matchesTeam(b, t2)) ||
                 (matchesTeam(a, t2) && matchesTeam(b, t1));
        });
        if (found?.id) matchId = found.id;
      }
    }

    if (!matchId) {
      return res.status(404).json({ error: `Match ${t1} vs ${t2} not found in live feed` });
    }

    // Step 2: fetch match_info (toss data) and scorecard in parallel
    const cacheKey = `matchinfo:${matchId}`;
    const scCacheKey = `scorecard:${matchId}`;

    let [infoData, scData] = await Promise.all([
      (async () => {
        let d = cacheGet(cacheKey, TTL_SCORECARD);
        if (!d) {
          const r = await fetch(`${BASE}/match_info?apikey=${KEY}&id=${matchId}`);
          d = await r.json();
          if (d.status === "success") cacheSet(cacheKey, d);
        }
        return d;
      })(),
      (async () => {
        let d = cacheGet(scCacheKey, TTL_SCORECARD);
        if (!d) {
          const r = await fetch(`${BASE}/match_scorecard?apikey=${KEY}&id=${matchId}`);
          d = await r.json();
          if (d.status === "success") cacheSet(scCacheKey, d);
        }
        return d;
      })(),
    ]);

    if (infoData.status !== "success") {
      return res.status(502).json({ error: "match_info error: " + infoData.status });
    }

    const d = infoData.data || {};
    const tossWinner: string = d.tossWinner || "";
    const tossChoice: string = d.tossChoice || "";

    // Playing XI — derived from scorecard (CricAPI match_info players[] is always empty for IPL)
    const players: Record<string, any[]> = {};
    let xiFromScorecard = false;

    if (scData?.status === "success") {
      const scInfo = scData.data || {};
      // Known team names (from match_info or match_scorecard)
      const knownTeams: string[] = (scInfo.teams || d.teams || []) as string[];
      const scorecard: any[] = scInfo.scorecard || [];

      // Helper: title-case a raw inning team string like "rajasthan royals"
      const toTitle = (s: string) => s.split(" ").map((w: string) => w ? w[0].toUpperCase() + w.slice(1) : "").join(" ");

      for (const inn of scorecard) {
        // Inning string: "rajasthan royals Inning 1"
        const innRaw = (inn.inning || "").replace(/ Inning \d+$/i, "").trim().toLowerCase();

        // Match to a known team name (case-insensitive)
        const battingTeam =
          knownTeams.find(t => t.toLowerCase() === innRaw) ||
          knownTeams.find(t => innRaw.includes(t.toLowerCase().split(" ")[0])) ||
          toTitle(innRaw);

        const bowlingTeam = knownTeams.find(t => t !== battingTeam) || null;

        // Batters → batting team
        const batSeen = new Set(players[battingTeam]?.map((p: any) => p.name) || []);
        for (const b of (inn.batting || [])) {
          const name: string = b.batsman?.name || "";
          if (name && !batSeen.has(name)) {
            batSeen.add(name);
            if (!players[battingTeam]) players[battingTeam] = [];
            players[battingTeam].push({ id: b.batsman?.id || "", name });
          }
        }
        // Bowlers → the other (bowling) team
        if (bowlingTeam) {
          const bowlSeen = new Set(players[bowlingTeam]?.map((p: any) => p.name) || []);
          for (const bw of (inn.bowling || [])) {
            const name: string = bw.bowler?.name || "";
            if (name && !bowlSeen.has(name)) {
              bowlSeen.add(name);
              if (!players[bowlingTeam]) players[bowlingTeam] = [];
              players[bowlingTeam].push({ id: bw.bowler?.id || "", name });
            }
          }
          // Catchers / stumpers are fielders on the bowling team — add them too
          for (const b of (inn.batting || [])) {
            const cName: string = b.catcher?.name || "";
            if (cName && !bowlSeen.has(cName)) {
              bowlSeen.add(cName);
              if (!players[bowlingTeam]) players[bowlingTeam] = [];
              players[bowlingTeam].push({ id: b.catcher?.id || "", name: cName });
            }
          }
        }
      }
      if (Object.keys(players).length > 0) xiFromScorecard = true;
    }

    return res.json({ name: d.name || "", tossWinner, tossChoice, players, xiFromScorecard, matchId });
  } catch (e: any) {
    return res.status(500).json({ error: e.message });
  }
});

// ── Admin: backfill season player pts from all IPL 2026 scorecards ───────────
// Runs entirely server-side — uses production DB and CricAPI key.
// ADIPOLYGON-only trigger from the app. Safe to run multiple times (idempotent).
router.post("/admin/backfill-season-pts", async (req, res) => {
  if (!KEY) { res.status(500).json({ error: "CRICAPI_KEY not set" }); return; }
  try {
    // ── calcPts: same engine as frontend ───────────────────────────────────
    function calcPts(s: any): number {
      if (!s) return 0;
      let pts = 0;
      const runs = s.r ?? 0, balls = s.b ?? 0;
      const fours = s["4s"] ?? 0, sixes = s["6s"] ?? 0;
      const isOut = s.out ?? false, sr = s.sr ?? null;
      const wickets = s.w ?? 0, overs = s.ov ?? 0;
      const eco = s.eco ?? null, maidens = s.m ?? 0, lbw = s.lb ?? 0;
      const catches = s.ct ?? 0, stump = s.st ?? 0;
      pts += 4; // Playing XI
      const didBat = runs > 0 || balls > 0;
      if (didBat) {
        pts += runs + fours * 4 + sixes * 6;
        pts += runs >= 100 ? 16 : runs >= 75 ? 12 : runs >= 50 ? 8 : runs >= 25 ? 4 : 0;
        if (runs === 0 && isOut) pts -= 2;
        const useSR = balls >= 10 ? (sr ?? (balls > 0 ? runs / balls * 100 : 0)) : null;
        if (useSR !== null) pts += useSR >= 170 ? 6 : useSR > 150 ? 4 : useSR >= 130 ? 2 : useSR < 50 ? -6 : useSR < 60 ? -4 : useSR < 70 ? -2 : 0;
      }
      if (wickets > 0 || overs > 0) {
        pts += wickets * 30 + lbw * 8 + maidens * 12;
        pts += wickets >= 5 ? 12 : wickets >= 4 ? 8 : wickets >= 3 ? 4 : 0;
        if (eco !== null) pts += eco < 5 ? 6 : eco < 6 ? 4 : eco <= 7 ? 2 : eco > 12 ? -6 : eco > 11 ? -4 : eco >= 10 ? -2 : 0;
      }
      pts += catches * 8 + (catches >= 3 ? 4 : 0) + stump * 12;
      return pts;
    }

    // ── Parse scorecard innings ─────────────────────────────────────────────
    function parseScorecard(scorecard: any[]): Record<string, any> {
      const players: Record<string, any> = {};
      for (const inn of (scorecard || [])) {
        for (const b of (inn.batting || [])) {
          const name: string = b.batsman?.name || ""; if (!name) continue;
          const dis = (b.dismissal || "").toLowerCase();
          const ex = players[name] || {};
          players[name] = { ...ex, r: b.r ?? 0, b: b.b ?? 0, "4s": b["4s"] ?? 0, "6s": b["6s"] ?? 0, sr: b.sr ?? 0, out: dis && dis !== "not out" && dis !== "", ov: ex.ov ?? 0, w: ex.w ?? 0, eco: ex.eco ?? 0, m: ex.m ?? 0, lb: ex.lb ?? 0, ct: ex.ct ?? 0, st: ex.st ?? 0 };
          if ((dis === "lbw" || dis === "bowled") && b.bowler?.name) { const bn = b.bowler.name; const bp = players[bn] || {}; players[bn] = { ...bp, lb: (bp.lb || 0) + 1 }; }
          if (dis.includes("catch") && b.catcher?.name) { const fn = b.catcher.name; const fp = players[fn] || {}; players[fn] = { ...fp, ct: (fp.ct || 0) + 1 }; }
          if (dis.includes("stump") && b.catcher?.name) { const fn = b.catcher.name; const fp = players[fn] || {}; players[fn] = { ...fp, st: (fp.st || 0) + 1 }; }
        }
        for (const bw of (inn.bowling || [])) {
          const name: string = bw.bowler?.name || ""; if (!name) continue;
          const ex = players[name] || {};
          players[name] = { ...ex, ov: bw.o ?? 0, w: bw.w ?? 0, eco: bw.eco ?? 0, m: bw.m ?? 0, r: ex.r ?? 0, b: ex.b ?? 0, "4s": ex["4s"] ?? 0, "6s": ex["6s"] ?? 0, sr: ex.sr ?? 0, out: ex.out ?? false, lb: ex.lb ?? 0, ct: ex.ct ?? 0, st: ex.st ?? 0 };
        }
      }
      return players;
    }

    const totals: Record<string, number> = {};
    let matchesProcessed = 0;
    const log: string[] = [];

    // ── Step 1: Find IPL 2026 series ────────────────────────────────────────
    const sRes = await fetch(`${BASE}/series?apikey=${KEY}&search=Indian+Premier+League+2026`);
    const sData: any = await sRes.json();
    const iplSeries = (sData.data || []).find((s: any) => (s.name || "").toLowerCase().includes("indian premier"));
    if (!iplSeries) { res.status(404).json({ error: "IPL 2026 series not found" }); return; }
    log.push(`Series: ${iplSeries.name} (${iplSeries.id})`);
    await new Promise(r => setTimeout(r, 500));

    // ── Step 2: Get match list ───────────────────────────────────────────────
    const iRes = await fetch(`${BASE}/series_info?apikey=${KEY}&id=${iplSeries.id}`);
    const iData: any = await iRes.json();
    const matchList: any[] = (iData.data?.matchList || []);
    log.push(`Matches in series: ${matchList.length}`);
    await new Promise(r => setTimeout(r, 500));

    // ── Step 3: Per match — check DB cache first, then fetch from CricAPI ───
    for (const match of matchList) {
      const matchId = match.id;
      let players: Record<string, any> | null = null;

      // Check DB cache
      const cached: any = await dbGet(`raw_scorecard:${matchId}`);
      if (cached?.players && Object.keys(cached.players).length > 0) {
        players = cached.players;
        log.push(`[cache] ${match.name}`);
      } else {
        await new Promise(r => setTimeout(r, 600));
        const scRes = await fetch(`${BASE}/match_scorecard?apikey=${KEY}&id=${matchId}`);
        const scData: any = await scRes.json();
        if (scData.status !== "success") { log.push(`[skip] ${match.name} (${scData.status})`); continue; }
        const scorecard = scData.data?.scorecard || [];
        if (!scorecard.length) { log.push(`[skip] ${match.name} (no scorecard)`); continue; }
        players = parseScorecard(scorecard);
        // Cache to DB
        await dbSet(`raw_scorecard:${matchId}`, { players, matchStatus: "Complete", savedAt: Date.now() });
        log.push(`[fetch] ${match.name} → ${Object.keys(players).length} players`);
      }

      for (const [name, stats] of Object.entries(players!)) {
        if (!name) continue;
        totals[name] = (totals[name] || 0) + calcPts(stats);
      }
      matchesProcessed++;
    }

    // ── Step 4: Store totals ─────────────────────────────────────────────────
    await dbSet("season_player_pts:IPL2026", { totals, matchesProcessed, updatedAt: Date.now() });
    const top5 = Object.entries(totals).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([n, p]) => `${n}: ${p}pts`);
    log.push(`Stored ${Object.keys(totals).length} players across ${matchesProcessed} matches`);
    log.push(`Top 5: ${top5.join(" | ")}`);

    res.json({ ok: true, matchesProcessed, players: Object.keys(totals).length, log });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
