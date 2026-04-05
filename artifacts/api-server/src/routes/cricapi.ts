import { Router } from "express";
const router = Router();

const KEY = process.env.CRICAPI_KEY || "";
const BASE = "https://api.cricapi.com/v1";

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
    if (scData.status !== "success") {
      const isRateLimit = (scData.info?.hitsToday ?? 0) >= (scData.info?.hitsLimit ?? 100);
      return res.status(502).json({
        error: isRateLimit
          ? "CricAPI daily limit reached (100/day). Resets at midnight UTC."
          : "Scorecard error: " + scData.status,
        rateLimit: isRateLimit,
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

export default router;
