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

function matchesTeam(name: string, code: string): boolean {
  return (TEAM_MAP[code] || []).some(t =>
    name.toLowerCase().includes(t.toLowerCase())
  );
}

router.get("/cricapi/score", async (req, res) => {
  try {
    if (!KEY) return res.status(500).json({ error: "CRICAPI_KEY not set" });

    const { t1, t2, mid } = req.query as Record<string, string>;

    // Step 1: get current matches list (cached 2 min — all users share one API call)
    let mData = cacheGet("currentMatches", TTL_MATCHES);
    if (!mData) {
      const mRes = await fetch(`${BASE}/currentMatches?apikey=${KEY}&offset=0`);
      mData = await mRes.json();
      if (mData.status === "success") cacheSet("currentMatches", mData);
    }
    if (mData.status !== "success") {
      const isRateLimit = mData.info?.hitsToday >= mData.info?.hitsLimit;
      return res.status(502).json({
        error: isRateLimit
          ? "CricAPI daily limit reached (100/day). Resets at midnight UTC. Stored scores still work."
          : "CricAPI error: " + mData.status,
        rateLimit: isRateLimit,
        info: mData.info,
      });
    }

    // Find the IPL match for these two teams
    const matches: any[] = mData.data || [];
    let found = matches.find((m: any) => {
      const n = m.name || "";
      return (matchesTeam(n, t1) && matchesTeam(n, t2)) ||
             (matchesTeam(n, t2) && matchesTeam(n, t1));
    });

    // Fallback: any IPL T20 match today involving either team
    if (!found) {
      found = matches.find((m: any) => {
        const n = m.name || "";
        return m.matchType === "t20" &&
          n.toLowerCase().includes("indian premier") &&
          (matchesTeam(n, t1) || matchesTeam(n, t2));
      });
    }

    // Fallback: if match not in currentMatches (already completed), use stored matchId
    // to fetch scorecard directly — this recovers stats after the match ends
    if (!found && mid) {
      found = { id: mid, name: `${t1} vs ${t2}` };
    }

    if (!found) {
      return res.json({
        matchStatus: "Not Started",
        score: "",
        players: {},
        info: "Match not found in CricAPI current matches",
        available: matches
          .filter((m: any) => m.matchType === "t20")
          .map((m: any) => m.name)
          .slice(0, 8),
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

    // Determine match status
    const rawStatus: string = info?.status || found.status || "";
    let matchStatus = "Not Started";
    if (/won/i.test(rawStatus) || /result/i.test(rawStatus)) matchStatus = "Complete";
    else if (/live|progress/i.test(rawStatus) || info?.matchStarted) matchStatus = "Live";
    else if (/innings break/i.test(rawStatus)) matchStatus = "Innings Break";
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

export default router;
