import { Router } from "express";
const router = Router();

const KEY = process.env.CRICAPI_KEY || "";
const BASE = "https://api.cricapi.com/v1";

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

    const { t1, t2 } = req.query as Record<string, string>;

    // Step 1: get current matches list
    const mRes = await fetch(`${BASE}/currentMatches?apikey=${KEY}&offset=0`);
    const mData = await mRes.json();
    if (mData.status !== "success") {
      return res.status(502).json({ error: "CricAPI error: " + mData.status, info: mData.info });
    }

    // Find the IPL match for these two teams
    const matches: any[] = mData.data || [];
    let found = matches.find(m => {
      const n = m.name || "";
      return (matchesTeam(n, t1) && matchesTeam(n, t2)) ||
             (matchesTeam(n, t2) && matchesTeam(n, t1));
    });

    // Fallback: any IPL T20 match today involving either team
    if (!found) {
      found = matches.find(m => {
        const n = m.name || "";
        return m.matchType === "t20" &&
          n.toLowerCase().includes("indian premier") &&
          (matchesTeam(n, t1) || matchesTeam(n, t2));
      });
    }

    if (!found) {
      return res.json({
        matchStatus: "Not Started",
        score: "",
        players: {},
        info: "Match not found in CricAPI current matches",
        available: matches
          .filter(m => m.matchType === "t20")
          .map(m => m.name)
          .slice(0, 8),
      });
    }

    // Step 2: fetch scorecard
    const scRes = await fetch(`${BASE}/match_scorecard?apikey=${KEY}&id=${found.id}`);
    const scData = await scRes.json();
    if (scData.status !== "success") {
      return res.status(502).json({ error: "Scorecard error: " + scData.status });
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
        if (dis === "catch" && b.catcher?.name) {
          const fn: string = b.catcher.name;
          const fp = players[fn] || {};
          players[fn] = { ...fp, ct: (fp.ct || 0) + 1 };
        }
        // Stumping credit
        if (dis === "stumped" && b.catcher?.name) {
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

// ── match_info — toss result + playing XI ──────────────────────────────────
// Cached permanently once toss is detected (toss data never changes mid-match)
interface MatchInfoCache { data: any; hasToss: boolean; }
const MATCH_INFO_CACHE: Record<string, MatchInfoCache> = {};

router.get("/cricapi/matchinfo", async (req, res) => {
  try {
    if (!KEY) return res.status(500).json({ error: "CRICAPI_KEY not set" });

    const { t1, t2, mid } = req.query as Record<string, string>;

    // Step 1: resolve match ID — use stored mid, or look up from cricScore cache
    let matchId: string | null = mid || null;

    if (!matchId) {
      // Reuse cached cricScore to avoid extra API call
      const csData = cacheGet("cricScore", TTL_MATCHES) ||
        await (async () => {
          const r = await fetch(`${BASE}/cricScore?apikey=${KEY}`);
          const d = await r.json();
          if (d.status === "success") cacheSet("cricScore", d);
          return d;
        })();

      if (csData?.status === "success") {
        const aliases = (code: string) => {
          const extras = Object.entries(BRACKET_ALIAS)
            .filter(([, v]) => v === code).map(([k]) => k);
          return [code, ...extras].map(c => `[${c}]`);
        };
        const tags1 = aliases(t1), tags2 = aliases(t2);
        const found = (csData.data || []).find((m: any) => {
          const a = m.t1 || "", b = m.t2 || "";
          return (tags1.some((t: string) => a.includes(t)) && tags2.some((t: string) => b.includes(t))) ||
                 (tags2.some((t: string) => a.includes(t)) && tags1.some((t: string) => b.includes(t)));
        }) || (csData.data || []).find((m: any) => {
          const a = m.t1 || "", b = m.t2 || "";
          return (matchesTeam(a, t1) && matchesTeam(b, t2)) ||
                 (matchesTeam(a, t2) && matchesTeam(b, t1));
        });
        if (found) matchId = found.id;
      }
    }

    if (!matchId) return res.status(404).json({ error: `Match not found for ${t1} vs ${t2}` });

    // Step 2: return cache if toss already confirmed (permanent)
    if (MATCH_INFO_CACHE[matchId]?.hasToss) {
      return res.json(MATCH_INFO_CACHE[matchId].data);
    }

    // Step 3: fetch match_info (costs 1 CricAPI credit)
    const r = await fetch(`${BASE}/match_info?apikey=${KEY}&id=${matchId}`);
    const d = await r.json();
    if (d.status !== "success") {
      return res.status(502).json({ error: "match_info error: " + d.status });
    }

    const info = d.data;
    const hasToss = !!(info?.tossWinner);
    MATCH_INFO_CACHE[matchId] = { data: info, hasToss };

    return res.json(info || {});
  } catch (e: any) {
    return res.status(500).json({ error: e.message });
  }
});

export default router;
