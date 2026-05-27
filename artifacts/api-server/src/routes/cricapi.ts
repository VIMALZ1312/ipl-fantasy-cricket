import { Router } from "express";
import { Pool } from "pg";
import { mergeFaceMap, getFaceMap, backfillFaceMapByName } from "../lib/faceMap";
import { trackProvider } from "../lib/apiMetrics";
const router = Router();

// Map raw Cricbuzz state (matchInfo.state / matchHeader.state) → our matchStatus enum.
// CB states observed: Preview, Toss, In Progress, Innings Break, Stumps, Tea, Lunch,
//                     Drinks, Rain, Bad Light, Abandon, Complete, Cancelled
function cbStateToMatchStatus(state: string): string {
  const s = (state || "").toLowerCase().trim();
  if (!s) return "";
  if (s === "complete" || s === "result") return "Complete";
  if (s === "cancelled" || s === "abandon" || s === "abandoned" || s === "no result") return "Complete";
  if (s === "in progress" || s === "live") return "Live";
  if (s === "innings break") return "Innings Break";
  // Mid-match interruptions where ball 1 has already been bowled → still "Live"
  if (s === "stumps" || s === "tea" || s === "lunch" || s === "drinks") return "Live";
  // Pre-ball-1: lock should NOT engage
  if (s === "preview" || s === "toss" || s === "rain" || s === "bad light" || s === "delayed") return "Not Started";
  return "";
}

const KEY       = process.env.CRICAPI_KEY  || "";
const BASE      = "https://api.cricapi.com/v1";
const RAPID_KEY = process.env.RAPIDAPI_KEY || "";
const CB_BASE   = "https://cricbuzz-cricket.p.rapidapi.com";

// Map of IPL team short codes → full names that may appear in CricAPI matchName.
// Used by the off-hours cross-contamination guard to verify a cached scorecard
// actually belongs to the requested t1/t2 before serving it.
const CB_ALIAS: Record<string, string> = {
  CSK: "chennai", MI: "mumbai", RCB: "bangalore", KKR: "kolkata",
  SRH: "hyderabad", RR: "rajasthan", GT: "gujarat", PBKS: "punjab",
  DC: "delhi", LSG: "lucknow",
};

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

// ── Cricbuzz player face-image map endpoint (data updated by mergeFaceMap) ──
router.get("/face-map", async (_req, res) => {
  try {
    res.json(await getFaceMap());
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// Admin: walk every league in the DB, collect every unique selected player name,
// and resolve each unknown name to a real Cricbuzz faceImageId via player search.
// One-shot bulk backfill — keeps faces correct across all leagues forever.
router.post("/face-map/backfill", async (_req, res) => {
  try {
    const r = await pool.query("SELECT data FROM ipl_store WHERE key LIKE 'league:%'");
    const names = new Set<string>();
    for (const row of r.rows) {
      const teams = (row.data?.teams) || [];
      for (const t of teams) {
        for (const p of (t?.selected || [])) {
          if (p?.n && typeof p.n === "string") names.add(p.n.trim());
        }
      }
    }
    const result = await backfillFaceMapByName([...names]);
    res.json({ ok: true, scanned: names.size, ...result });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// ── Server-side cache — shared across ALL users, dramatically cuts API calls ──
// Each CricAPI key gets 100 calls/day free. Without cache, every user fetch = 2 calls.
// With cache: all users share one fetch per TTL window.
interface CacheEntry { data: any; ts: number; }
const CACHE: Record<string, CacheEntry> = {};
const TTL_MATCHES        = 2 * 60 * 1000;  // 2 min — currentMatches list
const TTL_SCORECARD      = 5 * 60 * 1000;  // 5 min — completed match scorecard
const TTL_SCORECARD_LIVE = 60 * 1000;      // 60 s  — live match (minimise lag on top of CricAPI delay)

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

// Rich Cricbuzz fetch: players + state + score + matchId + matchName.
// Returns null on hard failure (no key, no match found, network down with no DB cache).
interface CbMatchData {
  players: Record<string, any>;
  state: string;          // raw CB state ("Preview", "In Progress", etc.)
  matchStatus: string;    // mapped enum ("Live", "Complete", "Not Started", "Innings Break")
  status: string;         // human text ("MI won by 5 wickets", "Match starts at 19:30")
  score: string;          // "MI 180/4 (20.0) | CSK 145/8 (18.2)"
  matchId: number | null;
  matchName: string;
}

async function fetchCricbuzzMatch(t1: string, t2: string): Promise<CbMatchData | null> {
  if (!RAPID_KEY) return null;
  const cacheKey = `cb_full:${t1}:${t2}`;
  const dbKey    = `cb_scorecard:${[t1,t2].sort().join(":")}`;
  const cached   = cacheGet(cacheKey, 60 * 1000); // 60s cache for live data
  if (cached) return cached;

  // Helper: when CB live API fails (429 / network), fall back to last good DB snapshot.
  // ROOT-CAUSE GUARD: cb_scorecard:T1:T2 is keyed only by the team pair — every rematch
  // (regular-season repeat, playoffs) reuses the same slot. Without an age cap, today's
  // not-yet-started match silently serves last week's completed scorecard, corrupting
  // league.team.points with phantom values. Cap stale data at 24h: real live matches
  // refresh every ~60s, so a snapshot older than 24h is by definition a prior encounter
  // we must NOT serve as live data. Past-match recovery paths (recoverPUB068_v2, etc.)
  // bypass this helper and read cb_scorecard directly via pool.query, so they're unaffected.
  const STALE_SNAPSHOT_MAX_AGE_MS = 24 * 60 * 60 * 1000;
  const fromDb = async (): Promise<CbMatchData | null> => {
    const stored = await dbGet(dbKey);
    if (stored?.players && Object.keys(stored.players).length > 0) {
      const ageMs = Date.now() - (stored.savedAt || 0);
      if (ageMs > STALE_SNAPSHOT_MAX_AGE_MS) {
        console.log(`[CB] REFUSING stored snapshot for ${t1} vs ${t2} — age ${Math.round(ageMs/3600000)}h > 24h cap (likely a prior encounter, not today's match)`);
        return null;
      }
      console.log(`[CB] serving stored snapshot for ${t1} vs ${t2} (${Object.keys(stored.players).length} players, age ${Math.round(ageMs/60000)}m)`);
      return {
        players:     stored.players,
        state:       stored.state || "Complete",
        matchStatus: stored.matchStatus || "Complete",
        status:      stored.status || "",
        score:       stored.score || "",
        matchId:     stored.matchId || null,
        matchName:   stored.matchName || `${t1} vs ${t2}`,
      };
    }
    return null;
  };

  try {
    const hdrs = {
      "X-RapidAPI-Key":  RAPID_KEY,
      "X-RapidAPI-Host": "cricbuzz-cricket.p.rapidapi.com",
    };

    // ── 1. Find Cricbuzz match — order matters! ─────────────────────────
    // CRITICAL: Same two teams play each other multiple times per season. We MUST
    // pick today's fixture, not last week's completed one. Two safeguards:
    //   (a) Feed order: live → upcoming → recent → results. Live/upcoming
    //       contain today's match by definition, so we find it before falling
    //       through to /recent (which still has prior encounters).
    //   (b) Date tiebreak: collect ALL pair-matching games from a feed, then
    //       return the one with the latest startDate. Defends against /recent
    //       and /results listing multiple historical encounters together.
    function findInFeed(feed: any): any | null {
      const candidates: any[] = [];
      for (const tm of (feed.typeMatches || [])) {
        for (const sm of (tm.seriesMatches || [])) {
          const sw = sm.seriesAdWrapper;
          if (!sw || !(sw.seriesName || "").toLowerCase().includes("premier league")) continue;
          for (const m of (sw.matches || [])) {
            const mi = m.matchInfo; if (!mi) continue;
            const n1 = mi.team1?.teamSName || mi.team1?.teamName || "";
            const n2 = mi.team2?.teamSName || mi.team2?.teamName || "";
            if ((cbMatchesTeam(n1, t1) && cbMatchesTeam(n2, t2)) ||
                (cbMatchesTeam(n1, t2) && cbMatchesTeam(n2, t1))) {
              candidates.push(mi);
            }
          }
        }
      }
      if (candidates.length === 0) return null;
      // Pick the most recent (largest startDate / matchStartTimestamp)
      candidates.sort((a, b) => {
        const da = Number(a.startDate || a.matchStartTimestamp || 0);
        const db = Number(b.startDate || b.matchStartTimestamp || 0);
        return db - da;
      });
      return candidates[0];
    }

    // Live first — only in-progress matches are here, so no date ambiguity.
    let mi: any = null;
    const liveRes = await fetch(`${CB_BASE}/matches/v1/live`, { headers: hdrs });
    if (liveRes.ok) {
      const txt = await liveRes.text();
      if (txt) { try { mi = findInFeed(JSON.parse(txt)); } catch {} }
    }

    // Upcoming — picks up today's pre-toss / post-toss-pre-first-ball match.
    // Without this, /recent returns last week's same-pair completed game.
    if (!mi) {
      const upRes = await fetch(`${CB_BASE}/matches/v1/upcoming`, { headers: hdrs });
      if (upRes.ok) {
        const txt = await upRes.text();
        if (txt) { try { mi = findInFeed(JSON.parse(txt)); } catch {} }
      }
    }

    // Recent — only fall here for just-finished matches (today's after stumps).
    if (!mi) {
      const recentRes = await fetch(`${CB_BASE}/matches/v1/recent`, { headers: hdrs });
      if (!recentRes.ok) {
        console.log(`[CB] recent HTTP ${recentRes.status}`);
        return await fromDb();  // 429 / network → use DB snapshot
      }
      mi = findInFeed(await recentRes.json());
    }

    // After a match ends, Cricbuzz drops it from /recent and /live within hours
    // → also check /results so points stay visible for past completed matches.
    if (!mi) {
      const resultsRes = await fetch(`${CB_BASE}/matches/v1/results`, { headers: hdrs });
      if (resultsRes.ok) mi = findInFeed(await resultsRes.json());
    }

    if (!mi) {
      console.log(`[CB] no match for ${t1} vs ${t2}`);
      return await fromDb();  // can't find match live → use DB snapshot
    }
    const cbMatchId: number = mi.matchId;
    const feedState: string = mi.state || "";
    const feedStatus: string = mi.status || "";
    const matchName = `${mi.team1?.teamSName || mi.team1?.teamName || t1} vs ${mi.team2?.teamSName || mi.team2?.teamName || t2}`;

    // ── 2. Fetch scorecard ──────────────────────────────────────────────────
    const scRes = await fetch(`${CB_BASE}/mcenter/v1/${cbMatchId}/scard`, { headers: hdrs });
    if (!scRes.ok) {
      console.log(`[CB] scard HTTP ${scRes.status}`);
      return await fromDb();  // 429 → use DB snapshot
    }
    const sc: any = await scRes.json();

    const blank = { r:0, b:0, "4s":0, "6s":0, sr:0, out:false, ov:0, w:0, eco:0, m:0, lb:0, ct:0, st:0, roDirect:0, roIndirect:0 };
    const players: Record<string, any> = {};
    const faceUpdates: Record<string, string> = {};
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
        if (bat.id) faceUpdates[name] = String(bat.id);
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
        if (bwl.id) faceUpdates[name] = String(bwl.id);
        const prev = players[name] || {};
        players[name] = {
          ...blank, ...prev,
          ov: parseFloat(bwl.overs) || 0, w: bwl.wickets ?? 0,
          eco: parseFloat(bwl.economy) || 0, m: bwl.maidens ?? 0,
        };
      }
    }

    // Fire-and-forget face-image map update
    mergeFaceMap(faceUpdates).catch(() => {});

    // ── 3. Build score string from innings totals ──────────────────────────
    // CB scard innings expose runs/wickets/overs at innings level (field names vary
    // across endpoints — defensively read each possible shape).
    const scoreParts: string[] = [];
    for (const inn of scorecard) {
      const team = inn.batteamsname || inn.batteamname || inn.batTeamName || "";
      const runs = inn.score ?? inn.runs ?? inn.totalRuns;
      const wkts = inn.wickets ?? inn.totalWickets ?? 0;
      const ovs  = inn.overs ?? inn.totalOvers ?? 0;
      if (team && runs !== undefined && runs !== null) {
        scoreParts.push(`${team} ${runs}/${wkts} (${ovs})`);
      }
    }
    const score = scoreParts.join(" | ");

    // ── 4. Determine match state — prefer matchHeader (most authoritative for completed
    // matches), fall back to feed state which is always present.
    const headerState  = sc.matchHeader?.state || "";
    const headerStatus = sc.matchHeader?.status || "";
    const rawState  = headerState  || feedState;
    const rawStatus = headerStatus || feedStatus;
    const matchStatus = cbStateToMatchStatus(rawState) || "Live"; // default Live if state unknown but scorecard exists

    const result: CbMatchData = {
      players, state: rawState, matchStatus, status: rawStatus,
      score, matchId: cbMatchId, matchName,
    };

    cacheSet(cacheKey, result);
    // Persist Cricbuzz snapshot to DB — full rich object so we can serve everything
    // back from disk when CB later returns 429 or drops the match from its feeds.
    if (Object.keys(players).length > 0) {
      dbSet(dbKey, { ...result, savedAt: Date.now() }).catch(() => {});
    }
    return result;
  } catch (e: any) {
    console.error("[CB backup] error:", e.message);
    return null;
  }
}

// Backward-compat alias: callers that only need players (matchinfo route etc.)
async function fetchCricbuzzPlayers(t1: string, t2: string): Promise<Record<string, any> | null> {
  const r = await fetchCricbuzzMatch(t1, t2);
  return r?.players || null;
}

router.get("/cricapi/score", async (req, res) => {
  // Never cache: stale browser caches caused PUB059 to keep showing wrong/empty
  // data even after server-side fixes were deployed.
  res.set("Cache-Control", "no-store, no-cache, must-revalidate");
  try {
    if (!KEY) return res.status(500).json({ error: "CRICAPI_KEY not set" });

    const { t1, t2, mid, code } = req.query as Record<string, string>;

    // Self-heal: when off-hours and the mid-based lookup fails or returns the
    // wrong match, scan cached scorecards for the one whose players overlap
    // best with the league's selected players. Only runs off-hours; live
    // fetches for upcoming matches are unchanged.
    async function findScorecardByLeagueOverlap(): Promise<any | null> {
      if (!code) return null;
      try {
        const lg = await dbGet(`league:${String(code).toUpperCase().trim()}`);
        if (!lg || !Array.isArray((lg as any).teams)) return null;
        const selectedNames = new Set<string>();
        for (const t of (lg as any).teams) {
          if (Array.isArray(t.selected)) for (const p of t.selected) {
            if (p?.n) selectedNames.add(String(p.n).toLowerCase().trim());
          }
        }
        if (selectedNames.size === 0) return null;
        const rows = await pool.query(
          `SELECT key, data FROM ipl_store
           WHERE key LIKE 'raw_scorecard:%'
           ORDER BY updated_at DESC LIMIT 50`
        );
        let best: { key: string; data: any; overlap: number } | null = null;
        for (const row of rows.rows) {
          const pl = row.data?.players;
          if (!pl || typeof pl !== "object") continue;
          const keys = Object.keys(pl);
          if (keys.length < 10) continue;
          let overlap = 0;
          for (const k of keys) if (selectedNames.has(k.toLowerCase().trim())) overlap++;
          if (!best || overlap > best.overlap) best = { key: row.key, data: row.data, overlap };
        }
        if (best && best.overlap >= 4) {
          console.warn(`[cricapi/score] self-heal: league ${code} → ${best.key} (overlap=${best.overlap})`);
          return best;
        }
      } catch (e: any) {
        console.warn(`[cricapi/score] self-heal scan failed: ${e.message}`);
      }
      return null;
    }

    // ── Match-window gate: skip ALL upstream work outside IPL match hours ─────
    // Only 7:30pm IST matches matter. Toss/anthems start ~7:25pm IST (13:55 UTC).
    // A T20 + DLS/super-over runs up to 6h, so primary window: UTC 13:55 → 19:55.
    //
    // Extended window (UTC 19:55 → 23:00 = 1:25-4:30am IST): if a saved scorecard
    // for `mid` is still partial (< 18 players), we keep fetching until both innings
    // are fully captured. This guarantees no match closes the day with a partial DB
    // snapshot (the SRH-DC bug we hit earlier).
    //
    // Outside both windows: return cheap stub so each poll costs ~5ms instead of 2-3s.
    const utcH = new Date().getUTCHours();
    const utcM = new Date().getUTCMinutes();
    const utcMins = utcH * 60 + utcM;
    const inPrimary  = utcMins >= 13 * 60 + 55 && utcMins <= 19 * 60 + 55;
    const inExtended = utcMins >  19 * 60 + 55 && utcMins <= 23 * 60;

    let allowFullFetch = inPrimary;
    if (!inPrimary && inExtended && mid) {
      const stored = await dbGet(`raw_scorecard:${mid}`);
      const playerCount = stored?.players ? Object.keys(stored.players).length : 0;
      // 18 players = both innings effectively complete. Keep fetching if below.
      if (playerCount < 18) {
        console.log(`[gate] Extended-window fetch: scorecard for ${mid} only has ${playerCount} players, completing…`);
        allowFullFetch = true;
      }
    }

    if (!allowFullFetch) {
      // Off-hours: serve DB snapshot if present (so leaderboards still render),
      // otherwise a cheap "Not Started" stub.
      let midServedOk = false;
      if (mid) {
        const stored = await dbGet(`raw_scorecard:${mid}`);
        if (stored?.players && Object.keys(stored.players).length > 0) {
          // ── Cross-contamination guard ────────────────────────────────────
          // If the cached scorecard's matchName clearly belongs to a DIFFERENT
          // pair of teams than requested (t1/t2), refuse to serve it (and try
          // self-heal below). Prevents bugs like score:PUB059 (DC vs RR) getting
          // overwritten with cached CSK vs SRH because client passed stale mid.
          const storedName: string = String(stored.matchName || "").toLowerCase();
          let mismatch = false;
          if (t1 && t2 && storedName) {
            const reqHas = (cc: string) =>
              storedName.includes(cc.toLowerCase()) ||
              storedName.includes((CB_ALIAS as any)[cc]?.toLowerCase?.() || "___");
            if (!reqHas(t1) || !reqHas(t2)) {
              console.warn(`[cricapi/score] off-hours mid=${mid} cache is "${stored.matchName}" but request is ${t1} vs ${t2} — refusing`);
              mismatch = true;
            }
          }
          if (!mismatch) {
            trackProvider("db");
            return res.json({
              matchStatus: stored.matchStatus || "Complete",
              score: stored.score || "",
              players: stored.players,
              matchName: `${t1} vs ${t2}`,
              matchId: mid,
              fromDb: true,
              offHours: true,
              source: "db",
            });
          }
        } else if (!stored) {
          // mid points to nothing cached; fall through to self-heal
        } else { midServedOk = true; } // mid had stored but no players
      }

      // ── Self-heal: find the right cached scorecard by league overlap ──
      const healed = await findScorecardByLeagueOverlap();
      if (healed?.data?.players) {
        trackProvider("db");
        return res.json({
          matchStatus: healed.data.matchStatus || "Complete",
          score: healed.data.score || "",
          players: healed.data.players,
          matchName: `${t1} vs ${t2}`,
          matchId: String(healed.key).replace(/^raw_scorecard:/, ""),
          fromDb: true, offHours: true, selfHealed: true,
          source: "db-selfheal",
        });
      }

      trackProvider("stub");
      return res.json({
        matchStatus: "Not Started",
        score: "",
        players: {},
        matchName: `${t1} vs ${t2}`,
        offHours: true,
        info: midServedOk ? "Cached scorecard for this match is empty." : "Outside match hours — polling paused to save compute.",
        source: "stub",
      });
    }

    // ── PHASE 1: CRICBUZZ PRIMARY ─────────────────────────────────────────────
    // Cricbuzz scorecards are more accurate, faster to update, and rarely partial.
    // We try CB first; on success we return immediately. If CB returns null
    // (no key, no match found, network down with no DB cache), we fall through
    // to the CricAPI path below as a safety net.
    if (RAPID_KEY) {
      try {
        const cb = await fetchCricbuzzMatch(t1, t2);
        if (cb && Object.keys(cb.players).length > 0) {
          // Merge with stored players to preserve any names captured in earlier
          // fetches (defensive — CB shouldn't drop players, but belt and braces).
          let outPlayers = cb.players;
          if (cb.matchId) {
            const stored = await dbGet(`raw_scorecard:${cb.matchId}`);
            const storedPlayers = (stored?.players && typeof stored.players === "object") ? stored.players : {};
            outPlayers = { ...storedPlayers, ...cb.players };
            // Persist with CricAPI-compatible key for off-hours DB serving
            dbSet(`raw_scorecard:${cb.matchId}`, {
              players: outPlayers, score: cb.score, matchStatus: cb.matchStatus,
              resultText: cb.status, savedAt: Date.now(),
            }).catch(() => {});
          }
          trackProvider("cb", { matchId: String(cb.matchId), matchName: cb.matchName });
          return res.json({
            matchStatus: cb.matchStatus,
            score:       cb.score,
            players:     outPlayers,
            matchName:   cb.matchName,
            matchId:     cb.matchId,
            resultText:  cb.status,
            cbState:     cb.state,
            source:      "cb",
          });
        }
        // CB returned nothing useful — log and fall through
        if (cb === null) {
          console.log(`[CB primary] no data for ${t1} vs ${t2}, falling back to CricAPI`);
          trackProvider("cb_fail", { matchId: mid, matchName: `${t1} vs ${t2}` });
        }
      } catch (e: any) {
        console.error("[CB primary] error:", e.message);
        trackProvider("cb_fail", { matchId: mid, matchName: `${t1} vs ${t2}` });
      }
    }

    // ── PHASE 2: CRICAPI FALLBACK (legacy primary, kept for safety) ──────────
    // Step 1a: cricScore feed — primary source for IPL ──────────────────────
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
      const aliases = (code: string) => {
        const extras = Object.entries(BRACKET_ALIAS)
          .filter(([, v]) => v === code).map(([k]) => k);
        return [code, ...extras].map(c => `[${c}]`);
      };
      const tags1 = aliases(t1), tags2 = aliases(t2);

      // Collect ALL matches between these two teams, then pick best one.
      // Priority: live > result (most recent date) > fixture
      // This prevents a completed prior encounter from beating today's live match.
      const statusRank = (ms: string) => ms === "live" ? 0 : ms === "result" ? 1 : ms === "fixture" ? 2 : 3;
      const pairMatches = csMatches.filter((m: any) => {
        const a = m.t1 || "", b = m.t2 || "";
        return (tags1.some(t => a.includes(t)) && tags2.some(t => b.includes(t))) ||
               (tags2.some(t => a.includes(t)) && tags1.some(t => b.includes(t)));
      });
      // Fallback: match by full team name
      if (pairMatches.length === 0) {
        csMatches.filter((m: any) => {
          const a = m.t1 || "", b = m.t2 || "";
          return (matchesTeam(a, t1) && matchesTeam(b, t2)) ||
                 (matchesTeam(a, t2) && matchesTeam(b, t1));
        }).forEach(m => pairMatches.push(m));
      }
      if (pairMatches.length > 0) {
        // Sort: live first, then by most recent date descending
        pairMatches.sort((a: any, b: any) => {
          const sr = statusRank(a.ms) - statusRank(b.ms);
          if (sr !== 0) return sr;
          const da = new Date(a.dateTimeGMT || 0).getTime();
          const db2 = new Date(b.dateTimeGMT || 0).getTime();
          return db2 - da; // newer first
        });
        found = pairMatches[0];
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

    // Step 2: fetch scorecard — 60s TTL for live, 5 min for completed (minimise stale data lag)
    const scCacheKey = `scorecard:${found.id}`;
    const scTTL = (found.ms === "live") ? TTL_SCORECARD_LIVE : TTL_SCORECARD;
    let scData = cacheGet(scCacheKey, scTTL);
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
      // For LIVE matches: CricAPI scorecard not available yet — try Cricbuzz as primary source
      if (found.ms === "live" && RAPID_KEY) {
        const cbPlayers = await fetchCricbuzzPlayers(t1, t2);
        if (cbPlayers && Object.keys(cbPlayers).length > 0) {
          console.log(`[CB primary] Live scorecard for ${t1} vs ${t2} (CricAPI not ready)`);
          const scoreStr = [found.t1s, found.t2s].filter(Boolean).join(" | ");
          return res.json({
            matchStatus: "Live",
            score: scoreStr,
            players: cbPlayers,
            matchName: found.name || `${t1} vs ${t2}`,
            matchId: found.id,
            fromCricbuzz: true,
          });
        }
      }
      // Scorecard not yet published by CricAPI (typical right at match start
      // before first ball, or briefly between innings). The match clearly
      // exists in cricScore (`found` is set), so don't surface this as a
      // hard error — return a stub so the client keeps polling without
      // showing a "Score fetch failed" toast. The next poll usually succeeds
      // within 30-60s once stats are pushed by the upstream feed.
      //
      // Rain-delay handling: if upstream marks ms="live" but there is NO
      // score string AND NO scorecard data yet, no ball has actually been
      // bowled. Surface as "Not Started" so the client keeps team editing
      // unlocked. Once even one ball is bowled, t1s/t2s populate and we
      // flip to "Live" — locking teams as expected.
      const scoreStr = [found.t1s, found.t2s].filter(Boolean).join(" | ");
      const noPlayYet = found.ms === "live" && !scoreStr;
      const stubStatus =
        found.ms === "result" ? "Complete"
      : noPlayYet             ? "Not Started"
      : found.ms === "live"   ? "Live"
      :                          "Not Started";
      return res.json({
        matchStatus: stubStatus,
        score: scoreStr,
        players: {},
        matchName: found.name || `${t1} vs ${t2}`,
        matchId: found.id,
        scorecardPending: true,
        info: noPlayYet
          ? "Match not started yet (toss/rain delay) — team editing still open."
          : "Scorecard not yet published — usually appears within the first over.",
        source: "stub",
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
    // For LIVE matches also adds any CB players entirely missing from the CricAPI scorecard
    // (CricAPI scorecard can lag several overs behind; CB tends to be more current).
    // Runs only when RAPIDAPI_KEY is set. Any failure is caught and silently ignored.
    if (RAPID_KEY) {
      try {
        const cbPlayers = await fetchCricbuzzPlayers(t1, t2);
        if (cbPlayers) {
          let swaps = 0, adds = 0;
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
          // Live only: add CB players absent from CricAPI's (potentially stale) scorecard
          if (matchStatus === "Live") {
            for (const cbName of Object.keys(cbPlayers)) {
              const alreadyCovered = findInPool(cbName, players) !== null;
              if (!alreadyCovered) {
                console.log(`[CB add] ${cbName}: added from Cricbuzz (missing in CricAPI scorecard)`);
                players[cbName] = cbPlayers[cbName];
                adds++;
              }
            }
          }
          if (swaps > 0 || adds > 0) console.log(`[CB] ${swaps} swap(s), ${adds} add(s) from Cricbuzz`);
        }
      } catch (e: any) {
        console.error("[CB backup] merge error:", e.message);
      }
    }

    // ── Persist every successful fetch to DB immediately ──────────────────────
    // This means even a live/mid-match fetch is saved. When CricAPI expires the
    // scorecard after the match, we serve from our own DB — no data is ever lost.
    //
    // CRITICAL: MERGE with stored players — never lose anyone from a previous fetch.
    // Why: CricAPI sometimes returns only the 1st innings during a live match, and
    // when Cricbuzz is rate-limited (HTTP 429) we can't backfill the missing players.
    // Without merging, the good stored data (22 players) gets overwritten with the
    // partial fresh data (10 players), zeroing out points for half the squad.
    let outPlayers = players;
    if (Object.keys(players).length > 0) {
      const stored = await dbGet(`raw_scorecard:${found.id}`);
      const storedPlayers = (stored?.players && typeof stored.players === "object") ? stored.players : {};
      // Fresh `players` wins on conflict (more recent stats), stored fills gaps
      outPlayers = { ...storedPlayers, ...players };
      dbSet(`raw_scorecard:${found.id}`, { players: outPlayers, score, matchStatus, resultText: rawStatus, savedAt: Date.now() })
        .catch(() => {}); // fire-and-forget, never block the response
    }

    trackProvider("cricapi", { matchId: String(found.id), matchName: found.name });
    return res.json({ matchStatus, score, players: outPlayers, matchName: found.name, matchId: found.id, resultText: rawStatus, source: "cricapi" });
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

    // Step 2: fetch match_info (toss data) and scorecard in parallel — but only if we
    // resolved a CricAPI matchId. CricAPI's free cricScore feed often misses pre-toss
    // matches, so when matchId is null we skip CricAPI entirely and fall straight through
    // to the Cricbuzz fallback below (which uses t1/t2 + its own discovery).
    let infoData: any = { status: "skipped", data: {} };
    let scData: any = { status: "skipped", data: {} };
    if (matchId) {
      const cacheKey = `matchinfo:${matchId}`;
      const scCacheKey = `scorecard:${matchId}`;
      [infoData, scData] = await Promise.all([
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
    }

    const d = (infoData?.status === "success" ? infoData.data : {}) || {};
    let tossWinner: string = d.tossWinner || "";
    let tossChoice: string = d.tossChoice || "";

    // Playing XI — derived from scorecard (CricAPI match_info players[] is always empty for IPL)
    const players: Record<string, any[]> = {};
    // Impact substitutes — only available from Cricbuzz mcenter (scorecard has no concept of subs)
    const subs: Record<string, any[]> = {};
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

    // ── Cricbuzz fallback: announced XI immediately after toss (before first ball) ──
    // CricAPI's scorecard derivation only works once the match has started. Cricbuzz
    // publishes the official Playing XI as soon as teams confirm it post-toss, via
    // /mcenter/v1/{matchId}/team/{teamId} → j.player[0].player[] (always exactly 11).
    // Only attempted when CricAPI returned no players AND we have an API key.
    let xiFromCricbuzz = false;
    let xiSource: "scorecard" | "cricbuzz" | "" = xiFromScorecard ? "scorecard" : "";
    if (Object.keys(players).length === 0 && RAPID_KEY) {
      try {
        const cbHdrs = {
          "X-RapidAPI-Key":  RAPID_KEY,
          "X-RapidAPI-Host": "cricbuzz-cricket.p.rapidapi.com",
        };
        // Resolve Cricbuzz matchId for t1-vs-t2. Cache by team-pair for 30 min.
        // Look in live first (current matches), then recent (just-finished). Skip results.
        const pairKey = `cb:matchPair:${[t1, t2].sort().join("-")}`;
        const PAIR_TTL = 30 * 60 * 1000;
        let pairCached: any = await dbGet(pairKey);
        if (pairCached && (Date.now() - (pairCached.savedAt || 0) > PAIR_TTL)) pairCached = null;
        let cbMid: number | null = pairCached?.matchId || null;
        let cbT1Id: number | null = pairCached?.t1Id || null;
        let cbT2Id: number | null = pairCached?.t2Id || null;

        // Re-discover if ANY of the three is missing — guards against partial / legacy cache writes
        const cacheIncomplete = !cbMid || !cbT1Id || !cbT2Id;
        if (cacheIncomplete) {
          cbMid = null; cbT1Id = null; cbT2Id = null;
          // Order matters: "live" (in-progress, has Playing XI), then "upcoming"
          // (pre-toss + post-toss-pre-first-ball — Cricbuzz publishes XI here too once
          // teams confirm post-toss), then "recent" (just-finished). The previous
          // ["live","recent"] order missed every match in the toss → first-ball window.
          for (const feed of ["live", "upcoming", "recent"]) {
            if (cbMid) break;
            try {
              const r = await fetch(`${CB_BASE}/matches/v1/${feed}`, { headers: cbHdrs });
              if (!r.ok) continue;
              trackProvider("cb", { matchId: `xi-discover-${feed}`, matchName: `xi discovery ${feed}` });
              const j: any = await r.json();
              for (const tm of (j.typeMatches || [])) {
                for (const sm of (tm.seriesMatches || [])) {
                  const sw = sm.seriesAdWrapper;
                  if (!sw || !(sw.seriesName || "").toLowerCase().includes("premier league")) continue;
                  for (const m of (sw.matches || [])) {
                    const mi = m.matchInfo; if (!mi) continue;
                    const a = mi.team1?.teamSName, b = mi.team2?.teamSName;
                    if ((a === t1 && b === t2) || (a === t2 && b === t1)) {
                      cbMid = mi.matchId;
                      cbT1Id = a === t1 ? mi.team1?.teamId : mi.team2?.teamId;
                      cbT2Id = a === t1 ? mi.team2?.teamId : mi.team1?.teamId;
                      break;
                    }
                  }
                  if (cbMid) break;
                }
                if (cbMid) break;
              }
            } catch {}
          }
          if (cbMid) await dbSet(pairKey, { matchId: cbMid, t1Id: cbT1Id, t2Id: cbT2Id, savedAt: Date.now() });
        }

        if (cbMid && cbT1Id && cbT2Id) {
          // Cache the per-match XI snapshot for 1 hour. Refreshes faster than series-long roster
          // because lineups can change after toss (impact substitutes etc).
          const xiKey = `cb:xi:${cbMid}`;
          const XI_TTL = 60 * 60 * 1000;
          let xiCached: any = await dbGet(xiKey);
          if (xiCached && (Date.now() - (xiCached.savedAt || 0) > XI_TTL)) xiCached = null;

          let t1Players: any[] = xiCached?.[t1] || [];
          let t2Players: any[] = xiCached?.[t2] || [];
          let t1Subs: any[] = xiCached?.subs?.[t1] || [];
          let t2Subs: any[] = xiCached?.subs?.[t2] || [];

          if (!t1Players.length || !t2Players.length) {
            // /mcenter/v1/{mid}/team/{tid} returns nested sections, each tagged with a
            // `category` field. Verified shape (May 2026):
            //   { player: [
            //       { category: "playing XI",   player: [...11 players] },
            //       { category: "substitutes",  player: [...5] },
            //       { category: "bench",        player: [...9] },
            //       { category: "support staff", player: [...] }
            //   ] }
            // Pre-toss, the "playing XI" section is absent (or the response only has the
            // full squad). We trust the category label — no player-count guessing needed.
            const fetchTeamXI = async (tid: number): Promise<{ xi: any[]; subs: any[] }> => {
              try {
                const r = await fetch(`${CB_BASE}/mcenter/v1/${cbMid}/team/${tid}`, { headers: cbHdrs });
                if (!r.ok) return { xi: [], subs: [] };
                trackProvider("cb", { matchId: `xi-${cbMid}-${tid}`, matchName: `xi ${cbMid} team ${tid}` });
                const j: any = await r.json();
                const sections: any[] = j.player || [];
                const norm = (s: any) => String(s || "").toLowerCase().replace(/\s+/g, "");
                const extract = (cat: string) => {
                  const sec = sections.find((s: any) => norm(s?.category) === cat);
                  if (!sec) return [];
                  return (sec.player || [])
                    .filter((p: any) => p && p.name && p.id && !(p.isheader || p.isHeader))
                    .map((p: any) => ({ id: String(p.id), name: p.name }));
                };
                const xi = extract("playingxi");
                if (!xi.length) return { xi: [], subs: [] }; // pre-toss
                const subs = extract("substitutes");
                return { xi, subs };
              } catch { return { xi: [], subs: [] }; }
            };
            const [a, b] = await Promise.all([fetchTeamXI(cbT1Id), fetchTeamXI(cbT2Id)]);
            t1Players = a.xi; t2Players = b.xi;
            t1Subs = a.subs;  t2Subs = b.subs;
            if (t1Players.length || t2Players.length) {
              await dbSet(xiKey, {
                [t1]: t1Players, [t2]: t2Players,
                subs: { [t1]: t1Subs, [t2]: t2Subs },
                savedAt: Date.now(),
              });
            }
          }

          // Accept partial XI (8+) — Impact Sub announcements can delay the 11th player
          if (t1Players.length >= 8 && t2Players.length >= 8) {
            players[t1] = t1Players;
            players[t2] = t2Players;
            subs[t1] = t1Subs;
            subs[t2] = t2Subs;
            xiFromCricbuzz = true;
            xiSource = "cricbuzz";
            // Also pull toss from Cricbuzz mcenter when CricAPI didn't have it
            if (!tossWinner || !tossChoice) {
              try {
                const r = await fetch(`${CB_BASE}/mcenter/v1/${cbMid}`, { headers: cbHdrs });
                if (r.ok) {
                  trackProvider("cb", { matchId: `xi-toss-${cbMid}`, matchName: `xi toss ${cbMid}` });
                  const j: any = await r.json();
                  const ts: string = j.tossstatus || "";
                  // "Lucknow Super Giants opt to bowl" → winner=Lucknow Super Giants, choice=bowl
                  const m = ts.match(/^(.+?)\s+(?:opt(?:ed)?|elect(?:ed)?|chose|choose)\s+to\s+(bat|bowl|field)/i);
                  if (m) {
                    if (!tossWinner) tossWinner = m[1].trim();
                    if (!tossChoice) tossChoice = m[2].toLowerCase() === "field" ? "bowl" : m[2].toLowerCase();
                  }
                }
              } catch {}
            }
          }
        }
      } catch {}
    }

    const debug = Object.keys(players).length === 0
      ? (!RAPID_KEY ? "No RapidAPI key — Cricbuzz fallback disabled" : !matchId ? "Match not found in live feeds yet" : "XI not announced yet")
      : "";

    return res.json({
      name: d.name || "",
      tossWinner, tossChoice,
      players,
      subs,
      xiFromScorecard,
      xiFromCricbuzz,
      xiSource,
      matchId,
      debug,
    });
  } catch (e: any) {
    return res.status(500).json({ error: e.message });
  }
});

// ── GET /cricapi/cbroster — pull current Cricbuzz season squads for all IPL teams ──
// Compares Cricbuzz's official 25-player rosters against our hardcoded SQUADS so we
// can detect mid-season replacements (e.g. injury replacements signed after auction)
// BEFORE they appear in a scorecard. ADIPOLYGON-only.
//
// Cost: 10 CB calls per click (1 per team) + 1 discovery call if teamId map cold.
// Total: 11 calls cold / 10 calls warm against our 20K/mo Cricbuzz quota.
router.get("/cricapi/cbroster", async (_req, res) => {
  try {
    if (!RAPID_KEY) return res.status(500).json({ error: "RAPIDAPI_KEY not set" });
    const hdrs = {
      "X-RapidAPI-Key":  RAPID_KEY,
      "X-RapidAPI-Host": "cricbuzz-cricket.p.rapidapi.com",
    };

    // ── 1. Resolve teamSName → teamId AND series squadId map (cached in DB) ──
    // teamId is used for /teams/v1/{tid}/results (latest match lookup).
    // squadId is used for /series/v1/{sid}/squads/{sqid} (season-specific 25-player roster
    // including mid-season replacement signings — the auction-time /teams/v1/{tid}/players
    // endpoint does NOT include these).
    const IPL_SERIES_ID = 9241; // IPL 2026 — update when season changes
    const MAP_KEY = "cb:teamIdMap:v1";
    const SQUAD_MAP_KEY = `cb:squadIdMap:${IPL_SERIES_ID}`;
    let teamIdMap: Record<string, number> = (await dbGet(MAP_KEY)) || {};
    let squadIdMap: Record<string, number> = (await dbGet(SQUAD_MAP_KEY)) || {};
    const ourTeams = ["RCB","SRH","MI","KKR","CSK","RR","GT","PBKS","DC","LSG"];
    // Map Cricbuzz full team name → our short code (used to interpret /series/v1/{sid}/squads payload)
    const fullToShort: Record<string, string> = {
      "Royal Challengers Bengaluru":"RCB", "Royal Challengers Bangalore":"RCB",
      "Sunrisers Hyderabad":"SRH", "Mumbai Indians":"MI", "Kolkata Knight Riders":"KKR",
      "Chennai Super Kings":"CSK", "Rajasthan Royals":"RR", "Gujarat Titans":"GT",
      "Punjab Kings":"PBKS", "Delhi Capitals":"DC", "Lucknow Super Giants":"LSG",
    };

    const missingTeamIds = ourTeams.filter(t => !teamIdMap[t]);
    if (missingTeamIds.length > 0) {
      // Scan recent / live / results IPL matches to discover teamIds
      for (const feed of ["recent","live","results"]) {
        if (missingTeamIds.every(t => teamIdMap[t])) break;
        try {
          const r = await fetch(`${CB_BASE}/matches/v1/${feed}`, { headers: hdrs });
          if (!r.ok) continue;
          trackProvider("cb", { matchId: "roster-discover", matchName: `cb roster discovery (${feed})` });
          const j: any = await r.json();
          for (const tm of (j.typeMatches || [])) {
            for (const sm of (tm.seriesMatches || [])) {
              const sw = sm.seriesAdWrapper;
              if (!sw || !(sw.seriesName || "").toLowerCase().includes("premier league")) continue;
              for (const m of (sw.matches || [])) {
                const mi = m.matchInfo; if (!mi) continue;
                const t1n = mi.team1?.teamSName, t1id = mi.team1?.teamId;
                const t2n = mi.team2?.teamSName, t2id = mi.team2?.teamId;
                if (t1n && t1id && ourTeams.includes(t1n)) teamIdMap[t1n] = t1id;
                if (t2n && t2id && ourTeams.includes(t2n)) teamIdMap[t2n] = t2id;
              }
            }
          }
        } catch {}
      }
      await dbSet(MAP_KEY, teamIdMap);
    }

    // Discover series squadIds (one extra CB call — cached forever for the season)
    const missingSquadIds = ourTeams.filter(t => !squadIdMap[t]);
    if (missingSquadIds.length > 0) {
      try {
        const r = await fetch(`${CB_BASE}/series/v1/${IPL_SERIES_ID}/squads`, { headers: hdrs });
        if (r.ok) {
          trackProvider("cb", { matchId: "roster-squads-discover", matchName: "ipl series squads discovery" });
          const j: any = await r.json();
          for (const sq of (j.squads || [])) {
            if (sq.isHeader || !sq.squadId || !sq.squadType) continue;
            const short = fullToShort[sq.squadType];
            if (short) squadIdMap[short] = sq.squadId;
          }
          await dbSet(SQUAD_MAP_KEY, squadIdMap);
        }
      } catch {}
    }

    // ── 2. Fetch each team's full season squad in parallel ─────────────────
    // Map a CB section header label (e.g. "WICKETKEEPER", "All Rounder") to our role code.
    // Strips non-alphanum then matches keywords. Returns "AR" if header text is unknown.
    const cbHeaderToRole = (label: string): "WK" | "AR" | "BWL" | "BAT" => {
      const k = (label || "").toLowerCase().replace(/[^a-z0-9]/g, "");
      if (k.includes("wicketkeeper")) return "WK";
      if (k.includes("allrounder")) return "AR";
      if (k.includes("bowler")) return "BWL";
      if (k.includes("batsman") || k.includes("batter")) return "BAT";
      return "AR";
    };
    type CbPlayer = { name: string; role: "WK" | "AR" | "BWL" | "BAT"; source: "roster" | "scorecard" };
    const fetchTeam = async (team: string): Promise<{ team: string; players: CbPlayer[]; error?: string }> => {
      // Prefer season-specific squad endpoint — captures mid-season replacement signings
      // that the team-level endpoint /teams/v1/{tid}/players misses.
      const sqid = squadIdMap[team];
      const tid = teamIdMap[team];
      const url = sqid
        ? `${CB_BASE}/series/v1/${IPL_SERIES_ID}/squads/${sqid}`
        : (tid ? `${CB_BASE}/teams/v1/${tid}/players` : null);
      if (!url) return { team, players: [], error: "no squadId or teamId" };
      try {
        const r = await fetch(url, { headers: hdrs });
        if (!r.ok) return { team, players: [], error: `HTTP ${r.status}` };
        trackProvider("cb", { matchId: `roster-${team}`, matchName: `${team} roster check (${sqid?"series":"team"})` });
        const j: any = await r.json();
        const players: CbPlayer[] = [];
        let currentRole: "WK" | "AR" | "BWL" | "BAT" = "AR"; // default before any header seen
        let sawHeader = false;
        for (const p of (j.player || [])) {
          // CB uses both `isHeader` (series squads) and `isheader` (team rosters) — handle both
          if (p.isHeader || p.isheader) {
            currentRole = cbHeaderToRole(p.name || "");
            sawHeader = true;
            continue;
          }
          if (!p.name || !p.id) continue;  // real players have both
          players.push({ name: p.name, role: sawHeader ? currentRole : "AR", source: "roster" });
        }
        return { team, players };
      } catch (e: any) {
        return { team, players: [], error: e.message };
      }
    };

    const results = await Promise.all(ourTeams.map(fetchTeam));

    // ── 3. Augment with players from each team's most recent match scorecard ──
    // Catches mid-season signings (e.g. injury replacements like George Linde for LSG)
    // that haven't been added to Cricbuzz's auction-time roster page yet.
    const ONE_HOUR = 60 * 60 * 1000;
    const LATEST_MATCH_KEY = "cb:teamLatestMatch:v1";
    type LatestMatchEntry = { matchId: number | null; ts: number };
    const latestMatchMap: Record<string, LatestMatchEntry> = (await dbGet(LATEST_MATCH_KEY)) || {};
    let latestMatchMapDirty = false;

    const getLatestMatchId = async (team: string): Promise<{ matchId: number | null; error?: string }> => {
      const tid = teamIdMap[team];
      if (!tid) return { matchId: null, error: "teamId unknown" };
      const cached = latestMatchMap[team];
      if (cached && Date.now() - cached.ts < ONE_HOUR) {
        return { matchId: cached.matchId };
      }
      try {
        const r = await fetch(`${CB_BASE}/teams/v1/${tid}/results`, { headers: hdrs });
        if (!r.ok) return { matchId: null, error: `results HTTP ${r.status}` };
        trackProvider("cb", { matchId: `roster-results-${team}`, matchName: `${team} latest match lookup` });
        const j: any = await r.json();
        let mid: number | null = null;
        outer: for (const tm of (j.teamMatchesData || [])) {
          const md = tm?.matchDetailsMap;
          for (const m of (md?.match || [])) {
            const id = m?.matchInfo?.matchId;
            if (id) { mid = Number(id); break outer; }
          }
        }
        latestMatchMap[team] = { matchId: mid, ts: Date.now() };
        latestMatchMapDirty = true;
        return { matchId: mid };
      } catch (e: any) {
        return { matchId: null, error: e.message };
      }
    };

    // Resolve latest matchId for every team. Cricbuzz throttles aggressive parallel
    // calls (HTTP 429) — run with concurrency=2 + tiny inter-call delay, plus a single
    // 600ms backoff retry on 429 so transient throttles don't leave teams un-resolved.
    const teamLatest: Record<string, { matchId: number | null; error?: string }> = {};
    const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const resolveOne = async (team: string) => {
      let res = await getLatestMatchId(team);
      if (res.error && /HTTP 429/.test(res.error)) {
        await sleep(600);
        res = await getLatestMatchId(team);
      }
      teamLatest[team] = res;
    };
    const CONCURRENCY = 2;
    for (let i = 0; i < ourTeams.length; i += CONCURRENCY) {
      const batch = ourTeams.slice(i, i + CONCURRENCY);
      await Promise.all(batch.map(resolveOne));
      if (i + CONCURRENCY < ourTeams.length) await sleep(120);
    }
    if (latestMatchMapDirty) await dbSet(LATEST_MATCH_KEY, latestMatchMap);

    // Dedup matchIds across teams (T1 vs T2 share the same scard) and fetch each once.
    // Cache each scard payload in DB key cb:scard:{mid} with savedAt for 1h TTL.
    const uniqueMatchIds = Array.from(new Set(
      Object.values(teamLatest).map(v => v.matchId).filter((x): x is number => !!x)
    ));
    const scards: Record<number, { sc?: any; error?: string }> = {};
    await Promise.all(uniqueMatchIds.map(async (mid) => {
      const dbKey = `cb:scard:${mid}`;
      const stored = await dbGet(dbKey);
      if (stored && stored.savedAt && (Date.now() - stored.savedAt < ONE_HOUR) && stored.sc) {
        scards[mid] = { sc: stored.sc };
        return;
      }
      try {
        const r = await fetch(`${CB_BASE}/mcenter/v1/${mid}/scard`, { headers: hdrs });
        if (!r.ok) { scards[mid] = { error: `scard HTTP ${r.status}` }; return; }
        trackProvider("cb", { matchId: `roster-scard-${mid}`, matchName: `roster scard ${mid}` });
        const sc: any = await r.json();
        scards[mid] = { sc };
        dbSet(dbKey, { sc, savedAt: Date.now() }).catch(() => {});
      } catch (e: any) {
        scards[mid] = { error: e.message };
      }
    }));

    // Build per-team scorecard player map: { TEAM: Map<normName, {name, role}> }
    // Walk every cached scard. Each innings has batteamsname (short code matching ourTeams);
    // batsmen belong to that team, bowlers belong to the OTHER innings' batteamsname.
    const norm = (s: string) => (s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    type ScPlayerInfo = { name: string; batted: boolean; bowled: boolean; isKeeper: boolean };
    const scPlayersByTeam: Record<string, Map<string, ScPlayerInfo>> = {};
    for (const team of ourTeams) scPlayersByTeam[team] = new Map();

    for (const mid of uniqueMatchIds) {
      const sc = scards[mid]?.sc;
      if (!sc) continue;
      // Support both response shapes — current API uses lowercase `scorecard` with
      // `batsman[]/bowler[]` arrays and `batteamsname` short code per innings.
      const innings: any[] = sc.scorecard || sc.scoreCard || [];
      // Pre-compute innings → batting team short, so we can find the bowling team
      // (= the OTHER innings' batting team) for any bowler row.
      const battingTeamPerInn: string[] = innings.map((inn: any) => {
        const fromDetails = inn?.batTeamDetails?.batTeamShortName;
        return (fromDetails || inn?.batteamsname || inn?.batTeamSName || "").toUpperCase();
      });
      const allBattingTeams = battingTeamPerInn.filter(Boolean);

      for (let i = 0; i < innings.length; i++) {
        const inn = innings[i];
        const batTeam = battingTeamPerInn[i];
        // Bowling team = the (single) other batting team in this match. If 2 innings,
        // it's the other one; if more (super over), use any other team.
        const bowlTeam = allBattingTeams.find(t => t && t !== batTeam) || "";

        // Batsmen — current shape: inn.batsman[] with .name; alt shape: batsmenData dict with batName
        const batRows: any[] = Array.isArray(inn?.batsman)
          ? inn.batsman
          : Object.values(inn?.batTeamDetails?.batsmenData || {});
        if (batTeam && scPlayersByTeam[batTeam]) {
          for (const b of batRows) {
            const name: string = b?.name || b?.batName || "";
            if (!name) continue;
            const k = norm(name);
            if (!k) continue;
            const isKeeper = !!(b?.iskeeper || b?.isKeeper);
            const prev = scPlayersByTeam[batTeam].get(k);
            if (prev) { prev.batted = true; if (isKeeper) prev.isKeeper = true; }
            else scPlayersByTeam[batTeam].set(k, { name, batted: true, bowled: false, isKeeper });
          }
        }

        // Bowlers — current shape: inn.bowler[] with .name; alt: bowlersData dict with bowlName
        const bowlRows: any[] = Array.isArray(inn?.bowler)
          ? inn.bowler
          : Object.values(inn?.bowlTeamDetails?.bowlersData || {});
        if (bowlTeam && scPlayersByTeam[bowlTeam]) {
          for (const b of bowlRows) {
            const name: string = b?.name || b?.bowlName || "";
            if (!name) continue;
            const k = norm(name);
            if (!k) continue;
            const prev = scPlayersByTeam[bowlTeam].get(k);
            if (prev) { prev.bowled = true; }
            else scPlayersByTeam[bowlTeam].set(k, { name, batted: false, bowled: true, isKeeper: false });
          }
        }
      }
    }

    // ── 4. Build per-team roster payload — client will diff against its SQUADS ─────
    const teams: Record<string, {
      players: CbPlayer[];
      error?: string;
      teamId?: number;
      latestMatchId?: string;
      scardError?: string;
    }> = {};
    for (const r of results) {
      const rosterPlayers = r.players;
      const have = new Set(rosterPlayers.map(p => norm(p.name)));
      const teamScMap = scPlayersByTeam[r.team] || new Map();
      const merged: CbPlayer[] = [...rosterPlayers];
      for (const [k, info] of teamScMap.entries()) {
        if (have.has(k)) continue;
        let role: "WK" | "AR" | "BWL" | "BAT";
        if (info.isKeeper) role = "WK";
        else if (info.batted && info.bowled) role = "AR";
        else if (info.batted) role = "BAT";
        else if (info.bowled) role = "BWL";
        else role = "AR";
        merged.push({ name: info.name, role, source: "scorecard" });
      }
      const latest = teamLatest[r.team];
      const scErr = latest?.matchId ? scards[latest.matchId]?.error : undefined;
      teams[r.team] = {
        players: merged,
        error: r.error,
        teamId: teamIdMap[r.team],
        latestMatchId: latest?.matchId ? String(latest.matchId) : undefined,
        scardError: latest?.error || scErr,
      };
    }

    res.json({ teams, fetchedAt: Date.now() });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// ── GET /cricapi/namecheck — scan all raw scorecards, return unique player names ──
// Used by Intel tab (ADIPOLYGON only) to detect squad name mismatches vs CricAPI
router.get("/cricapi/namecheck", async (_req, res) => {
  try {
    // Fetch all raw_scorecard keys from DB
    const { rows } = await pool.query(
      "SELECT key, data FROM ipl_store WHERE key LIKE 'raw_scorecard:%' ORDER BY key"
    );

    // Collect all unique player names across all scorecards
    const playerMap: Record<string, string[]> = {}; // name → [matchId, matchId...]
    for (const row of rows) {
      const matchId = row.key.replace("raw_scorecard:", "");
      const players: Record<string, any> = row.data?.players || {};
      for (const name of Object.keys(players)) {
        if (!playerMap[name]) playerMap[name] = [];
        playerMap[name].push(matchId);
      }
    }

    const uniqueNames = Object.keys(playerMap).sort();
    res.json({
      total: uniqueNames.length,
      matchesScanned: rows.length,
      players: playerMap, // { playerName: [matchId1, matchId2] }
    });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// ── POST /cricapi/cbroster/apply — append missing players into the squads:overrides DB blob ──
// Body: { additions: { TEAM: [{name, role}, ...], ... }, existingNames: { TEAM: [name, ...], ... } }
// For each team, append entries `{n, r, c:7.0, os:false}` into the team's overrides array, deduping
// (case+punctuation insensitive) against BOTH the team's existing overrides and `existingNames`
// (the client's hardcoded SQUADS names). Saves the merged overrides to DB key `squads:overrides:v1`.
// Returns { success, added: { TEAM: [{name, role}] }, totalAdded, overrides }.
type SquadOverride = { n: string; r: string; c: number; os: boolean };
type SquadOverrides = Record<string, SquadOverride[]>;
const OVERRIDES_KEY = "squads:overrides:v1";

router.post("/cricapi/cbroster/apply", async (req, res): Promise<void> => {
  try {
    const body = (req.body || {}) as {
      additions?: Record<string, Array<{ name: string; role: string }>>;
      existingNames?: Record<string, string[]>;
    };
    const additions = body.additions || {};
    const existingNames = body.existingNames || {};
    if (typeof additions !== "object" || Array.isArray(additions)) {
      res.status(400).json({ error: "Invalid payload — expected { additions, existingNames }" });
      return;
    }

    const norm = (s: string) => (s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    const overrides: SquadOverrides = (await dbGet(OVERRIDES_KEY)) || {};
    const added: Record<string, Array<{ name: string; role: string }>> = {};
    let totalAdded = 0;

    for (const team of Object.keys(additions)) {
      const incoming = (additions[team] || []).filter(
        (p) => p && typeof p.name === "string" && p.name.trim().length > 0
      );
      if (incoming.length === 0) continue;

      const teamOverrides = Array.isArray(overrides[team]) ? overrides[team] : [];
      const dedupSet = new Set<string>();
      for (const o of teamOverrides) dedupSet.add(norm(o.n));
      for (const n of (existingNames[team] || [])) dedupSet.add(norm(n));

      const teamAdded: Array<{ name: string; role: string }> = [];
      for (const p of incoming) {
        const name = p.name.trim();
        const k = norm(name);
        if (!k || dedupSet.has(k)) continue;
        dedupSet.add(k);
        const role = (p.role || "AR").toUpperCase();
        const r = (role === "WK" || role === "BAT" || role === "BWL" || role === "AR") ? role : "AR";
        teamOverrides.push({ n: name, r, c: 7.0, os: false });
        teamAdded.push({ name, role: r });
      }

      if (teamAdded.length > 0) {
        overrides[team] = teamOverrides;
        added[team] = teamAdded;
        totalAdded += teamAdded.length;
      }
    }

    if (totalAdded > 0) {
      await dbSet(OVERRIDES_KEY, overrides);
    }

    res.json({ success: true, added, totalAdded, overrides });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

// ── GET /cricapi/squads/overrides — return the squads:overrides DB blob for client hydration ──
// Frontend fetches this on app boot and merges entries into its hardcoded SQUADS const so
// CB-imported mid-season signings appear in the Teams tab without code changes.
router.get("/cricapi/squads/overrides", async (_req, res) => {
  try {
    const overrides = (await dbGet(OVERRIDES_KEY)) || {};
    res.json(overrides);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
