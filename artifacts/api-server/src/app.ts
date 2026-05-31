import express, { type Express, type Request, type Response, type NextFunction } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import session from "express-session";
import connectPg from "connect-pg-simple";
import pg from "pg";
import router from "./routes";
import { logger } from "./lib/logger";
import { trackCall } from "./lib/apiMetrics";

// ── Startup: fix any pred:* records where result is null but winner is knowable ──
// Runs in the production container using the production DATABASE_URL.
const WINNER_NAMES_STARTUP: Record<string, string[]> = {
  RCB:  ["royal challengers"], SRH:  ["sunrisers"],   MI:   ["mumbai indians"],
  KKR:  ["kolkata knight"],    CSK:  ["chennai super kings"], RR:  ["rajasthan royals"],
  GT:   ["gujarat titans"],    PBKS: ["punjab kings", "kings xi"],
  DC:   ["delhi capitals", "delhi daredevils"], LSG: ["lucknow super giants"],
};

function parseWinnerStartup(resultText: string, t1: string, t2: string): string | null {
  if (!resultText || !t1 || !t2) return null;
  const rt = resultText.toLowerCase();
  if (!rt.includes("won")) return null;
  const before = rt.substring(0, rt.indexOf("won"));
  const check = (c: string) => (WINNER_NAMES_STARTUP[c] || [c.toLowerCase()]).some(n => before.includes(n));
  return check(t1) ? t1 : check(t2) ? t2 : null;
}

function inferWinnerFromScore(scoreStr: string, t1: string, t2: string): string | null {
  // Format: "Team Name R/W (O) | Team Name R/W (O)"
  const parts = scoreStr.split("|").map((s: string) => s.trim());
  if (parts.length < 2) return null;
  const getR = (s: string) => { const m = s.match(/(\d+)\/\d+\s*\(\d/); return m ? parseInt(m[1]) : null; };
  const r1 = getR(parts[0]), r2 = getR(parts[1]);
  if (r1 === null || r2 === null || r1 === r2) return null;
  const check = (s: string, c: string) => (WINNER_NAMES_STARTUP[c] || [c.toLowerCase()]).some(n => s.toLowerCase().includes(n));
  const winner = r1 > r2 ? parts[0] : parts[1];
  if (check(winner, t1)) return t1;
  if (check(winner, t2)) return t2;
  return null;
}

async function patchMissingPredResults(pool: pg.Pool): Promise<void> {
  try {
    const predRows = await pool.query(`
      SELECT key, data FROM ipl_store
      WHERE key LIKE 'pred:%' AND (
        data->>'result' = 'null'
        OR (data->>'result') IS NULL
      )
    `);
    if (!predRows.rows.length) return;

    for (const row of predRows.rows as any[]) {
      const pred = row.data as any;
      if (pred.result !== null && pred.result !== undefined) continue;
      if (!pred.t1 || !pred.t2) continue;

      const code = (row.key as string).replace("pred:", "");
      const scoreRow = await pool.query("SELECT data FROM ipl_store WHERE key = $1", [`score:${code}`]);
      const score = scoreRow.rows[0]?.data as any;
      if (!score || score.matchStatus !== "Complete") continue;

      let winner: string | null = null;

      // 1. Try stored resultText on the score record
      if (score.resultText) winner = parseWinnerStartup(score.resultText, pred.t1, pred.t2);

      // 2. Try raw_scorecard resultText (saved by cricapi route during live fetch)
      if (!winner && score.matchId) {
        const rawRow = await pool.query("SELECT data FROM ipl_store WHERE key = $1", [`raw_scorecard:${score.matchId}`]);
        const raw = rawRow.rows[0]?.data as any;
        if (raw?.resultText) winner = parseWinnerStartup(raw.resultText, pred.t1, pred.t2);
      }

      // 3. Infer from score string (higher runs wins in T20)
      if (!winner && score.score) winner = inferWinnerFromScore(score.score, pred.t1, pred.t2);

      if (winner) {
        pred.result = winner;
        await pool.query(
          "UPDATE ipl_store SET data = $1::jsonb, updated_at = NOW() WHERE key = $2",
          [JSON.stringify(pred), row.key]
        );
        logger.info({ code, winner }, "[startup] Patched missing pred result");
      }
    }
  } catch (e: any) {
    logger.error({ err: e.message }, "[startup] patchMissingPredResults failed");
  }
}

// ── ONE-TIME: restore all corrected PUB020 XIs (Apr 12 2026) ────────────────
// Applied at every startup until teams are confirmed correct.
// ADIPOLYGON: screenshot-confirmed (Philip Salt, not Hazlewood). C: Kohli, VC: SKY.
// RAM: individual save at 19:24 IST had Jacob Duffy + Krunal Pandya (league had Hazlewood + Hardik).
// THAM: individual save had Jacob Duffy (not Hazlewood) and Rohit C / Kohli VC (league had them swapped).

const PUB020_CORRECT_TEAMS: Record<string, {
  selected: any[];
  captain: string;
  vc: string;
}> = {
  ADIPOLYGON: {
    captain: "Virat Kohli",
    vc:      "Suryakumar Yadav",
    selected: [
      { c: 10,   n: "Rohit Sharma",      r: "BAT", os: false, team: "MI"  },
      { c: 8.5,  n: "Ryan Rickelton",    r: "WK",  os: true,  team: "MI"  },
      { c: 10.5, n: "Suryakumar Yadav",  r: "BAT", os: false, team: "MI"  },
      { c: 10.5, n: "Virat Kohli",       r: "BAT", os: false, team: "RCB" },
      { c: 9.5,  n: "Philip Salt",       r: "WK",  os: true,  team: "RCB" },
      { c: 9.5,  n: "Rajat Patidar",     r: "BAT", os: false, team: "RCB" },
      { c: 8.5,  n: "Devdutt Padikkal",  r: "BAT", os: false, team: "RCB" },
      { c: 7,    n: "Jacob Duffy",       r: "BWL", os: true,  team: "RCB" },
      { c: 10,   n: "Hardik Pandya",     r: "AR",  os: false, team: "MI"  },
      { c: 9.5,  n: "Tim David",         r: "AR",  os: true,  team: "RCB" },
      { c: 10.5, n: "Jasprit Bumrah",    r: "BWL", os: false, team: "MI"  },
    ],
  },
  RAM: {
    captain: "Virat Kohli",
    vc:      "Devdutt Padikkal",
    selected: [
      { c: 8.5,  n: "Devdutt Padikkal",  r: "BAT", os: false, team: "RCB" },
      { c: 9.5,  n: "Rajat Patidar",     r: "BAT", os: false, team: "RCB" },
      { c: 9.5,  n: "Tim David",         r: "AR",  os: true,  team: "RCB" },
      { c: 10.5, n: "Virat Kohli",       r: "BAT", os: false, team: "RCB" },
      { c: 10,   n: "Rohit Sharma",      r: "BAT", os: false, team: "MI"  },
      { c: 8.5,  n: "Ryan Rickelton",    r: "WK",  os: true,  team: "MI"  },
      { c: 10.5, n: "Suryakumar Yadav",  r: "BAT", os: false, team: "MI"  },
      { c: 10.5, n: "Jasprit Bumrah",    r: "BWL", os: false, team: "MI"  },
      { c: 8.5,  n: "Bhuvneshwar Kumar", r: "BWL", os: false, team: "RCB" },
      { c: 7,    n: "Jacob Duffy",       r: "BWL", os: true,  team: "RCB" },
      { c: 9,    n: "Krunal Pandya",     r: "AR",  os: false, team: "RCB" },
    ],
  },
  THAM: {
    captain: "Rohit Sharma",
    vc:      "Virat Kohli",
    selected: [
      { c: 10.5, n: "Virat Kohli",       r: "BAT", os: false, team: "RCB" },
      { c: 9.5,  n: "Rajat Patidar",     r: "BAT", os: false, team: "RCB" },
      { c: 10.5, n: "Suryakumar Yadav",  r: "BAT", os: false, team: "MI"  },
      { c: 10,   n: "Rohit Sharma",      r: "BAT", os: false, team: "MI"  },
      { c: 10,   n: "Hardik Pandya",     r: "AR",  os: false, team: "MI"  },
      { c: 8.5,  n: "Devdutt Padikkal",  r: "BAT", os: false, team: "RCB" },
      { c: 8.5,  n: "Ryan Rickelton",    r: "WK",  os: true,  team: "MI"  },
      { c: 9,    n: "Krunal Pandya",     r: "AR",  os: false, team: "RCB" },
      { c: 10.5, n: "Jasprit Bumrah",    r: "BWL", os: false, team: "MI"  },
      { c: 7,    n: "Jacob Duffy",       r: "BWL", os: true,  team: "RCB" },
      { c: 9.5,  n: "Tilak Varma",       r: "BAT", os: false, team: "MI"  },
    ],
  },
};

async function restorePub020Teams(pool: pg.Pool): Promise<void> {
  try {
    const row = await pool.query("SELECT data FROM ipl_store WHERE key = 'league:PUB020'");
    if (!row.rows.length) return;
    const lg = row.rows[0].data as any;
    const teams: any[] = lg.teams ?? [];
    let changed = false;

    for (const [owner, correct] of Object.entries(PUB020_CORRECT_TEAMS)) {
      const idx = teams.findIndex((t: any) => t.ownerName === owner);
      if (idx < 0) continue;

      const existing = teams[idx];
      const existingNames = (existing.selected ?? []).map((p: any) => p.n).sort().join(",");
      const correctNames  = correct.selected.map(p => p.n).sort().join(",");
      const captainOk     = existing.captain === correct.captain;
      const vcOk          = existing.vc === correct.vc;

      if (existingNames === correctNames && captainOk && vcOk) {
        logger.info({ owner }, "[startup] PUB020 team already correct — skipping");
        continue;
      }

      teams[idx] = { ...existing, selected: correct.selected, captain: correct.captain, vc: correct.vc };
      changed = true;
      logger.info({ owner, captain: correct.captain, vc: correct.vc }, "[startup] Restored PUB020 team");

      // ── Also sync the personal team record ───────────────────────────────
      await pool.query(
        `UPDATE ipl_store
         SET data = data
           || jsonb_build_object('selected', $1::jsonb, 'captain', $2::text, 'vc', $3::text),
           updated_at = NOW()
         WHERE key = $4`,
        [JSON.stringify(correct.selected), correct.captain, correct.vc, `team:${owner}:20`]
      );
    }

    if (changed) {
      lg.teams = teams;
      await pool.query(
        "UPDATE ipl_store SET data = $1::jsonb, updated_at = NOW() WHERE key = 'league:PUB020'",
        [JSON.stringify(lg)]
      );
      logger.info("[startup] league:PUB020 teams written to DB");
    }
  } catch (e: any) {
    logger.error({ err: e.message }, "[startup] restorePub020Teams failed");
  }
}

// ── Server-side point calculation (mirrors client calcPts + applyMul exactly) ─
function calcPtsServer(stats: Record<string, any> | null | undefined): number {
  if (!stats) return 0;
  let pts = 0;
  const runs       = stats.runs       ?? stats.r    ?? 0;
  const balls      = stats.balls      ?? stats.b    ?? 0;
  const fours      = stats.fours      ?? stats["4s"] ?? 0;
  const sixes      = stats.sixes      ?? stats["6s"] ?? 0;
  const isOut      = stats.isOut      ?? stats.out  ?? false;
  const strikeRate = stats.strikeRate ?? stats.sr   ?? null;
  const wickets    = stats.wickets    ?? stats.w    ?? 0;
  const oversBowled = stats.oversBowled ?? stats.ov ?? 0;
  const economyRate = stats.economyRate ?? stats.eco ?? null;
  const maidens    = stats.maidens    ?? stats.m    ?? 0;
  const lbwBowled  = stats.lbwBowled  ?? stats.lb   ?? 0;
  const catches    = stats.catches    ?? stats.ct   ?? 0;
  const stumpings  = stats.stumpings  ?? stats.st   ?? 0;
  const roDirect   = stats.roDirect   ?? 0;
  const roIndirect = stats.roIndirect ?? 0;
  const didBat  = stats.didBat  ?? (runs > 0 || balls > 0);
  const didBowl = stats.didBowl ?? (wickets > 0 || oversBowled > 0);

  pts += 4; // Playing XI bonus

  if (didBat || balls > 0) {
    if (runs)  pts += runs;
    if (fours) pts += fours * 4;
    if (sixes) pts += sixes * 6;
    const ms = runs >= 100 ? 16 : runs >= 75 ? 12 : runs >= 50 ? 8 : runs >= 25 ? 4 : 0;
    pts += ms;
    if (runs === 0 && isOut) pts -= 2;
    const sr = balls >= 10 ? (strikeRate !== null ? Number(strikeRate) : (runs / balls) * 100) : null;
    if (sr !== null) {
      const sp = sr >= 170 ? 6 : sr > 150 ? 4 : sr >= 130 ? 2 : sr < 70 && sr >= 60 ? -2 : sr < 60 && sr >= 50 ? -4 : sr < 50 ? -6 : 0;
      pts += sp;
    }
  }

  if (didBowl || oversBowled > 0 || wickets > 0) {
    pts += wickets * 30;
    pts += lbwBowled * 8;
    const h = wickets >= 5 ? 12 : wickets >= 4 ? 8 : wickets >= 3 ? 4 : 0;
    pts += h;
    pts += maidens * 12;
    const eco = economyRate !== null ? Number(economyRate)
      : (oversBowled >= 2 && stats.runsConceded !== undefined ? stats.runsConceded / oversBowled : null);
    if (eco !== null) {
      const ep = eco < 5 ? 6 : eco < 6 ? 4 : eco <= 7 ? 2 : eco > 12 ? -6 : eco > 11 ? -4 : eco >= 10 ? -2 : 0;
      pts += ep;
    }
  }

  if (catches)   { pts += catches * 8;    if (catches >= 3) pts += 4; }
  if (stumpings)   pts += stumpings * 12;
  if (roDirect)    pts += roDirect * 12;
  if (roIndirect)  pts += roIndirect * 6;
  return pts;
}

function applyMulServer(base: number, isCap: boolean, isVC: boolean): number {
  return isCap ? Math.round(base * 2) : isVC ? Math.round(base * 1.5) : base;
}

function fuzzyMatchServer(name: string, playerKeys: string[]): string | null {
  if (playerKeys.includes(name)) return name;
  const norm = (s: string) => s.trim().toLowerCase();
  const lN   = (s: string) => { const p = norm(s).split(/\s+/); return p[p.length - 1]; };
  const f3   = (s: string) => norm(s).slice(0, 3);
  const f1   = (s: string) => norm(s)[0] || "";
  const ws   = (s: string) => norm(s).split(/\s+/);
  const last = lN(name), first3 = f3(name), first1 = f1(name);

  const ms1 = playerKeys.filter(k => lN(k) === last && f3(k) === first3);
  if (ms1.length === 1) return ms1[0];

  const ms2 = playerKeys.filter(k => lN(k) === last && f1(k) === first1);
  if (ms2.length === 1) return ms2[0];

  const myW = ws(name);
  const ms3 = playerKeys.filter(k => myW.every(w => ws(k).includes(w)));
  if (ms3.length === 1) return ms3[0];

  return null;
}

// ── Recalculate PUB020 team.points from stored scorecard after team corrections ──
// Merges score:PUB020 + raw_scorecard so we have the most complete player dataset
// available, regardless of whether matchStatus has been updated to "Complete" yet.
async function recomputePub020Points(pool: pg.Pool): Promise<void> {
  try {
    // Collect player stats from BOTH stored sources and merge (later source wins per player)
    const playerStats: Record<string, any> = {};

    const scoreRow = await pool.query("SELECT data FROM ipl_store WHERE key = 'score:PUB020'");
    if (scoreRow.rows.length) {
      const scoreData = scoreRow.rows[0].data as any;
      Object.assign(playerStats, scoreData.players || {});
    }

    // Also pull from raw_scorecard for the SAME match (strict match ID check)
    const scoreMatchId = scoreRow.rows[0]?.data?.matchId as string | undefined;
    if (scoreMatchId) {
      const rawRow = await pool.query(
        "SELECT data FROM ipl_store WHERE key = $1",
        [`raw_scorecard:${scoreMatchId}`]
      );
      if (rawRow.rows.length) {
        Object.assign(playerStats, rawRow.rows[0].data?.players || {});
      }
    }

    const playerKeys = Object.keys(playerStats);
    if (playerKeys.length === 0) {
      logger.info("[startup] No player stats available for PUB020 — skipping recalculation");
      return;
    }

    const lgRow = await pool.query("SELECT data FROM ipl_store WHERE key = 'league:PUB020'");
    if (!lgRow.rows.length) return;
    const lg = lgRow.rows[0].data as any;
    const teams: any[] = lg.teams ?? [];
    let changed = false;

    for (const team of teams) {
      const sel: any[] = team.selected || [];
      if (sel.length !== 11) continue;
      const cap = team.captain;
      const vc  = team.vc;

      const freshPts = sel.reduce((sum, p) => {
        const matched = fuzzyMatchServer(p.n, playerKeys);
        // If matched but stats are null (player in XI, no stats yet), fall back to {}
        // so calcPtsServer still grants the 4-pt Playing XI bonus — matches client behaviour.
        const rawStats = matched ? playerStats[matched] : null;
        const stats    = rawStats ?? (matched ? {} : null);
        const base     = calcPtsServer(stats);
        return sum + applyMulServer(base, p.n === cap, p.n === vc);
      }, 0);

      if (freshPts !== (team.points || 0)) {
        logger.info({ owner: team.ownerName, old: team.points, fresh: freshPts },
          "[startup] PUB020 recalculated points");
        team.points = freshPts;
        changed = true;
      }
    }

    if (changed) {
      lg.teams = teams;
      await pool.query(
        "UPDATE ipl_store SET data = $1::jsonb, updated_at = NOW() WHERE key = 'league:PUB020'",
        [JSON.stringify(lg)]
      );
      logger.info("[startup] PUB020 team.points updated in DB");
    } else {
      logger.info("[startup] PUB020 team.points already consistent — no update needed");
    }
  } catch (e: any) {
    logger.error({ err: e.message }, "[startup] recomputePub020Points failed");
  }
}

// ── One-time fix: finalpts:PUB020 was locked before points were corrected ──────
// league:PUB020 now has correct points (ADIPOLYGON=930, rank 1) but finalpts was
// frozen at 774 (rank 3) because it was locked before the XI-correction fix ran.
// This upgrades finalpts and patches season:IPL2026 match 20 rankings.
async function fixFinalptsPUB020AndSeason(pool: pg.Pool): Promise<void> {
  try {
    const lgRow = await pool.query("SELECT data FROM ipl_store WHERE key = 'league:PUB020'");
    if (!lgRow.rows.length) return;
    const lg = lgRow.rows[0].data as any;
    const lgTeams: any[] = lg.teams ?? [];
    if (!lgTeams.length) return;

    const fpRow = await pool.query("SELECT data FROM ipl_store WHERE key = 'finalpts:PUB020'");
    if (!fpRow.rows.length) return;
    const fp = fpRow.rows[0].data as any;
    const fpTeams: any[] = fp.teams ?? [];

    // Upgrade finalpts: if league has higher points for any team, update it
    let fpChanged = false;
    const updatedFpTeams = fpTeams.map((ft: any) => {
      const lt = lgTeams.find((t: any) => t.ownerName === ft.ownerName);
      if (lt && (lt.points || 0) > (ft.points || 0)) {
        logger.info({ owner: ft.ownerName, old: ft.points, fresh: lt.points },
          "[startup] Upgrading finalpts:PUB020");
        fpChanged = true;
        return { ...ft, points: lt.points };
      }
      return ft;
    });
    if (fpChanged) {
      await pool.query(
        "UPDATE ipl_store SET data = $1::jsonb, updated_at = NOW() WHERE key = 'finalpts:PUB020'",
        [JSON.stringify({ ...fp, teams: updatedFpTeams })]
      );
      logger.info("[startup] finalpts:PUB020 upgraded");
    }

    // Also fix season:IPL2026 match 20 ranks/pts from the corrected teams
    const seasonRow = await pool.query("SELECT data FROM ipl_store WHERE key = 'season:IPL2026'");
    if (!seasonRow.rows.length) return;
    const season = seasonRow.rows[0].data as any;
    const players = season.players as Record<string, any>;

    // Build corrected match 20 scores: map ownerName → league points
    const correctPts: Record<string, number> = {};
    lgTeams.forEach((t: any) => { correctPts[t.ownerName.toUpperCase()] = t.points || 0; });

    // Sort to determine new ranks
    const ranked = Object.entries(correctPts).sort((a, b) => b[1] - a[1]);
    const rankMap: Record<string, number> = {};
    ranked.forEach(([owner, _], i) => { rankMap[owner] = i + 1; });

    let seasonChanged = false;
    Object.entries(players).forEach(([playerKey, playerData]: [string, any]) => {
      const m20 = playerData?.matches?.["20"];
      if (!m20 || m20.leagueCode !== "PUB020") return;
      const ownerUpper = playerKey.toUpperCase();
      const newPts  = correctPts[ownerUpper];
      const newRank = rankMap[ownerUpper];
      if (newPts === undefined) return;
      if (m20.pts !== newPts || m20.rank !== newRank) {
        players[playerKey].matches["20"] = { ...m20, pts: newPts, rank: newRank };
        logger.info({ player: playerKey, oldPts: m20.pts, newPts, oldRank: m20.rank, newRank },
          "[startup] Fixed season:IPL2026 match 20");
        seasonChanged = true;
      }
    });
    if (seasonChanged) {
      await pool.query(
        "UPDATE ipl_store SET data = $1::jsonb, updated_at = NOW() WHERE key = 'season:IPL2026'",
        [JSON.stringify({ ...season, players })]
      );
      logger.info("[startup] season:IPL2026 match 20 fixed");
    }
  } catch (e: any) {
    logger.error({ err: e.message }, "[startup] fixFinalptsPUB020AndSeason failed");
  }
}

// ── One-shot startup: clean stale "previous-encounter" score data ────────────
// Bug: fetchCricbuzzMatch used to check /recent before /upcoming, so when
// today's RCB vs GT (mid 151965) hadn't started, the matcher grabbed last
// week's same-pair encounter (mid 151889, "RCB won by 5 wkts") and persisted
// its full scorecard into score:PUB040. This wipes that stale snapshot once
// (subsequent fetches hit the corrected fetchCricbuzzMatch and store fresh data).
// Idempotent: tracked via a marker key so it only runs once per deploy target.
async function clearStaleScorePUB040(pool: pg.Pool): Promise<void> {
  try {
    const markerKey = "migration:clearStaleScorePUB040_v1";
    const marker = await pool.query("SELECT 1 FROM ipl_store WHERE key = $1", [markerKey]);
    if (marker.rows.length) return; // already ran

    // Only act if score:PUB040 actually points at the stale prior-encounter mid.
    const stale = await pool.query(
      "SELECT data->>'matchId' AS mid FROM ipl_store WHERE key = 'score:PUB040'"
    );
    const staleMid = stale.rows[0]?.mid;
    if (staleMid && staleMid !== "151965") {
      await pool.query("DELETE FROM ipl_store WHERE key = 'score:PUB040'");
      logger.info({ staleMid }, "[startup] Cleared stale score:PUB040 (prior-encounter data)");
    }

    // Also clear the team-pair CB cache so fresh fetch resolves today's match.
    await pool.query("DELETE FROM ipl_store WHERE key = 'cb_scorecard:GT:RCB'");

    // Reset team.points in league:PUB040 to 0 so the leaderboard starts clean.
    await pool.query(`
      UPDATE ipl_store
      SET data = jsonb_set(
        data, '{teams}',
        (SELECT jsonb_agg(
          CASE WHEN team ? 'points' THEN jsonb_set(team, '{points}', '0'::jsonb) ELSE team END
        ) FROM jsonb_array_elements(data->'teams') AS team)
      )
      WHERE key = 'league:PUB040'
        AND jsonb_typeof(data->'teams') = 'array'
    `);

    // Mark migration done.
    await pool.query(
      "INSERT INTO ipl_store (key, data, updated_at) VALUES ($1, $2::jsonb, NOW()) ON CONFLICT (key) DO NOTHING",
      [markerKey, JSON.stringify({ ranAt: new Date().toISOString() })]
    );
    logger.info("[startup] clearStaleScorePUB040 complete");
  } catch (e: any) {
    logger.error({ err: e.message }, "[startup] clearStaleScorePUB040 failed");
  }
}

// ── Score helpers (mirror of the same functions in routes/league.ts) ────────
// Duplicated here so the recovery migration can run without importing route
// internals (avoids circular deps and keeps the migration self-contained).
function migScoreCalcPts(stats: Record<string, any> | null | undefined): number {
  if (!stats) return 0;
  let pts = 0;
  const runs = stats.runs ?? stats.r ?? 0;
  const balls = stats.balls ?? stats.b ?? 0;
  const fours = stats.fours ?? stats["4s"] ?? 0;
  const sixes = stats.sixes ?? stats["6s"] ?? 0;
  const isOut = stats.isOut ?? stats.out ?? false;
  const strikeRate = stats.strikeRate ?? stats.sr ?? null;
  const wickets = stats.wickets ?? stats.w ?? 0;
  const oversBowled = stats.oversBowled ?? stats.ov ?? 0;
  const economyRate = stats.economyRate ?? stats.eco ?? null;
  const maidens = stats.maidens ?? stats.m ?? 0;
  const lbwBowled = stats.lbwBowled ?? stats.lb ?? 0;
  const catches = stats.catches ?? stats.ct ?? 0;
  const stumpings = stats.stumpings ?? stats.st ?? 0;
  const roDirect = stats.roDirect ?? 0;
  const roIndirect = stats.roIndirect ?? 0;
  const didBat = stats.didBat ?? (runs > 0 || balls > 0);
  const didBowl = stats.didBowl ?? (wickets > 0 || oversBowled > 0);
  pts += 4;
  if (didBat || balls > 0) {
    if (runs)  pts += runs;
    if (fours) pts += fours * 4;
    if (sixes) pts += sixes * 6;
    pts += runs >= 100 ? 16 : runs >= 75 ? 12 : runs >= 50 ? 8 : runs >= 25 ? 4 : 0;
    if (runs === 0 && isOut) pts -= 2;
    const sr = balls >= 10 ? (strikeRate !== null ? Number(strikeRate) : (runs / balls) * 100) : null;
    if (sr !== null) {
      pts += sr >= 170 ? 6 : sr > 150 ? 4 : sr >= 130 ? 2 : sr < 70 && sr >= 60 ? -2 : sr < 60 && sr >= 50 ? -4 : sr < 50 ? -6 : 0;
    }
  }
  if (didBowl || oversBowled > 0 || wickets > 0) {
    pts += wickets * 30;
    pts += lbwBowled * 8;
    pts += wickets >= 5 ? 12 : wickets >= 4 ? 8 : wickets >= 3 ? 4 : 0;
    pts += maidens * 12;
    const eco = economyRate !== null ? Number(economyRate)
      : (oversBowled >= 2 && stats.runsConceded !== undefined ? stats.runsConceded / oversBowled : null);
    if (eco !== null) {
      pts += eco < 5 ? 6 : eco < 6 ? 4 : eco <= 7 ? 2 : eco > 12 ? -6 : eco > 11 ? -4 : eco >= 10 ? -2 : 0;
    }
  }
  if (catches) { pts += catches * 8; if (catches >= 3) pts += 4; }
  if (stumpings)  pts += stumpings * 12;
  if (roDirect)   pts += roDirect * 12;
  if (roIndirect) pts += roIndirect * 6;
  return pts;
}
function migScoreApplyMul(base: number, isCap: boolean, isVC: boolean): number {
  return isCap ? Math.round(base * 2) : isVC ? Math.round(base * 1.5) : base;
}
function migScoreFuzzyMatch(name: string, keys: string[]): string | null {
  if (keys.includes(name)) return name;
  const norm = (s: string) => s.trim().toLowerCase();
  const lN = (s: string) => { const p = norm(s).split(/\s+/); return p[p.length - 1]; };
  const f3 = (s: string) => norm(s).slice(0, 3);
  const f1 = (s: string) => norm(s)[0] || "";
  const ws = (s: string) => norm(s).split(/\s+/);
  const last = lN(name), first3 = f3(name), first1 = f1(name);
  const ms1 = keys.filter(k => lN(k) === last && f3(k) === first3);
  if (ms1.length === 1) return ms1[0];
  const ms2 = keys.filter(k => lN(k) === last && f1(k) === first1);
  if (ms2.length === 1) return ms2[0];
  const myW = ws(name);
  const ms3 = keys.filter(k => myW.every(w => ws(k).includes(w)));
  if (ms3.length === 1) return ms3[0];
  return null;
}

// One-shot recovery for PUB068 (GT vs PBKS, May 03 2026):
// Background: a prior migration (injectRashidIntoTHAMpub068_v1) deleted
// score:PUB068 and finalpts:PUB068 to "bust caches". A user then clicked
// "Fetch Scores" today (May 04). The CricBuzz live API returned matchStatus
// "Not Started" with null player stats (it had moved on to the next GT vs
// PBKS encounter). The score recompute path then assigned every player the
// 4-pt XI bonus, totalling exactly 50 pts for every team. ALL real points
// were lost.
//
// Recovery: rebuild league:PUB068 team.points + finalpts:PUB068 + score:PUB068
// from cb_scorecard:GT:PBKS, which still holds the COMPLETE scorecard saved
// at 2026-05-03 18:18 UTC (right after the match ended). Also restore THAM's
// 11-player roster (Rashid Khan was missing — same fix as v1).
//
// Idempotent via marker key. Aborts if cb_scorecard isn't Complete to avoid
// recovering with bad data.
async function recoverPUB068_v2(pool: pg.Pool): Promise<void> {
  try {
    const markerKey = "migration:recoverPUB068_v2";
    const marker = await pool.query("SELECT 1 FROM ipl_store WHERE key = $1", [markerKey]);
    if (marker.rows.length) return;

    const cbR = await pool.query("SELECT data FROM ipl_store WHERE key = 'cb_scorecard:GT:PBKS'");
    const cb: any = cbR.rows[0]?.data;
    if (!cb || cb.matchStatus !== "Complete" || !cb.players || Object.keys(cb.players).length < 10) {
      logger.warn({ status: cb?.status, mStatus: cb?.matchStatus }, "[startup] recoverPUB068_v2: cb_scorecard not Complete or no players, skipping");
      // Don't mark done — try again on next deploy in case data lands later
      return;
    }

    const lgR = await pool.query("SELECT data FROM ipl_store WHERE key = 'league:PUB068'");
    const lg: any = lgR.rows[0]?.data;
    if (!lg?.teams?.length) {
      logger.warn("[startup] recoverPUB068_v2: league:PUB068 missing, skipping");
      return;
    }

    // Restore THAM with 11 players (add Rashid if absent)
    const RASHID = { c: 10.5, n: "Rashid Khan", r: "AR", os: true, team: "GT" };
    const playerKeys = Object.keys(cb.players);
    let thamRestored = false;
    const teamsWithTHAMRestored = lg.teams.map((t: any) => {
      if (t.ownerName !== "THAM") return t;
      const sel = Array.isArray(t.selected) ? t.selected : [];
      if (sel.length === 11 && sel.some((p: any) => p?.n === "Rashid Khan")) return t;
      const newSel = sel.some((p: any) => p?.n === "Rashid Khan") ? sel : [...sel, RASHID];
      thamRestored = true;
      return { ...t, selected: newSel };
    });

    // Recompute every team's points from cb_scorecard
    const recomputed = teamsWithTHAMRestored.map((t: any) => {
      if (!Array.isArray(t.selected) || t.selected.length !== 11) return t;
      const pts = t.selected.reduce((sum: number, p: any) => {
        const k = migScoreFuzzyMatch(p.n, playerKeys);
        const stats = k ? cb.players[k] : null;
        const base = migScoreCalcPts(stats ?? (k ? {} : null));
        return sum + migScoreApplyMul(base, p.n === t.captain, p.n === t.vc);
      }, 0);
      return { ...t, points: pts };
    });

    const updatedLg = { ...lg, teams: recomputed };
    await pool.query(
      "UPDATE ipl_store SET data = $1::jsonb, updated_at = NOW() WHERE key = 'league:PUB068'",
      [JSON.stringify(updatedLg)]
    );

    // Also restore team:THAM:68 to 11 players so the golden-record overlay
    // in POST /api/league/:code keeps producing the right roster.
    if (thamRestored) {
      const thamR = await pool.query("SELECT data FROM ipl_store WHERE key = 'team:THAM:68'");
      const tham: any = thamR.rows[0]?.data;
      if (tham && Array.isArray(tham.selected) && tham.selected.length === 10 && !tham.selected.some((p: any) => p?.n === "Rashid Khan")) {
        const updatedTham = { ...tham, selected: [...tham.selected, RASHID], savedAt: Date.now() };
        await pool.query(
          "UPDATE ipl_store SET data = $1::jsonb, updated_at = NOW() WHERE key = 'team:THAM:68'",
          [JSON.stringify(updatedTham)]
        );
      }
    }

    // Write finalpts:PUB068 — locks the recovered points permanently
    const finalTeams = recomputed
      .filter((t: any) => Array.isArray(t.selected) && t.selected.length === 11)
      .map((t: any) => ({
        ownerName: t.ownerName,
        teamName:  t.teamName,
        points:    t.points || 0,
        captain:   t.captain || null,
        vc:        t.vc || null,
      }));
    await pool.query(
      `INSERT INTO ipl_store (key, data, updated_at) VALUES ('finalpts:PUB068', $1::jsonb, NOW())
       ON CONFLICT (key) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()`,
      [JSON.stringify({ teams: finalTeams, finalizedAt: Date.now() })]
    );

    // Restore score:PUB068 with real cb data
    await pool.query(
      `INSERT INTO ipl_store (key, data, updated_at) VALUES ('score:PUB068', $1::jsonb, NOW())
       ON CONFLICT (key) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()`,
      [JSON.stringify({
        players:     cb.players,
        matchStatus: cb.matchStatus,
        score:       cb.score,
        resultText:  cb.resultText || `GT won by 4 wkts`,
        matchId:     cb.matchId || null,
        updatedAt:   Date.now(),
      })]
    );

    await pool.query(
      "INSERT INTO ipl_store (key, data, updated_at) VALUES ($1, $2::jsonb, NOW()) ON CONFLICT (key) DO NOTHING",
      [markerKey, JSON.stringify({
        ranAt: new Date().toISOString(),
        thamRestored,
        teamsRecomputed: recomputed.map((t: any) => ({ owner: t.ownerName, points: t.points })),
      })]
    );
    logger.info(
      { teams: recomputed.map((t: any) => `${t.ownerName}:${t.points}`).join(",") },
      "[startup] recoverPUB068_v2 complete — points restored from cb_scorecard"
    );
  } catch (e: any) {
    logger.error({ err: e.message, stack: e.stack }, "[startup] recoverPUB068_v2 failed");
  }
}

// ── One-shot startup: clean stale "previous-encounter" data for PUB200 ──────
// Same class of bug as clearStaleScorePUB040. Today's RCB vs GT (mid 200,
// Qualifier 1, May 26 2026) had not started yet, but a stale
// cb_scorecard:GT:RCB from the Apr 30 regular-season encounter was being
// reused to score the live league, giving THAM=832 and RAM=826 points
// from a completely different match. Delete the stale scorecard and zero
// league:PUB200 team.points so the leaderboard starts clean.
// Idempotent via marker key.
async function clearStaleScorePUB200(pool: pg.Pool): Promise<void> {
  try {
    const markerKey = "migration:clearStaleScorePUB200_v1";
    const marker = await pool.query("SELECT 1 FROM ipl_store WHERE key = $1", [markerKey]);
    if (marker.rows.length) return;

    // Clear the team-pair CB cache so fresh fetch resolves today's match.
    await pool.query("DELETE FROM ipl_store WHERE key IN ('cb_scorecard:GT:RCB','cb_scorecard:RCB:GT')");

    // Clear any stale score:PUB200 snapshot.
    await pool.query("DELETE FROM ipl_store WHERE key = 'score:PUB200'");

    // Reset team.points in league:PUB200 to 50 (the app's pre-match baseline,
    // matching what Vijay and Adi already show). Live scoring will overwrite
    // this with real points once the fresh today's-match scorecard arrives.
    await pool.query(`
      UPDATE ipl_store
      SET data = jsonb_set(
        data, '{teams}',
        (SELECT jsonb_agg(
          CASE WHEN team ? 'points' THEN jsonb_set(team, '{points}', '50'::jsonb) ELSE team END
        ) FROM jsonb_array_elements(data->'teams') AS team)
      ),
      updated_at = NOW()
      WHERE key = 'league:PUB200'
        AND jsonb_typeof(data->'teams') = 'array'
    `);

    await pool.query(
      "INSERT INTO ipl_store (key, data, updated_at) VALUES ($1, $2::jsonb, NOW()) ON CONFLICT (key) DO NOTHING",
      [markerKey, JSON.stringify({ ranAt: new Date().toISOString() })]
    );
    logger.info("[startup] clearStaleScorePUB200 complete — stale GT:RCB scorecard cleared, PUB200 team.points reset");
  } catch (e: any) {
    logger.error({ err: e.message, stack: e.stack }, "[startup] clearStaleScorePUB200 failed");
  }
}

// ── One-shot: same stale-prior-encounter bug, this time PUB201 (Eliminator) ──
// SRH vs RR May 27. Stale cb_scorecard:RR:SRH from Apr 25 was contaminating
// today's league. The fetchCricbuzzMatch fromDb helper now refuses snapshots
// older than 24h, but the bad team.points in league:PUB201 were already
// persisted by an earlier scoring pass — reset them and let live scoring
// repopulate from today's real data. Idempotent.
async function clearStaleScorePUB201(pool: pg.Pool): Promise<void> {
  try {
    const markerKey = "migration:clearStaleScorePUB201_v1";
    const marker = await pool.query("SELECT 1 FROM ipl_store WHERE key = $1", [markerKey]);
    if (marker.rows.length) return;

    await pool.query("DELETE FROM ipl_store WHERE key IN ('cb_scorecard:RR:SRH','cb_scorecard:SRH:RR','cb:matchPair:RR-SRH','cb:matchPair:SRH-RR')");
    await pool.query("DELETE FROM ipl_store WHERE key = 'score:PUB201'");

    await pool.query(`
      UPDATE ipl_store
      SET data = jsonb_set(
        data, '{teams}',
        (SELECT jsonb_agg(
          CASE WHEN team ? 'points' THEN jsonb_set(team, '{points}', '50'::jsonb) ELSE team END
        ) FROM jsonb_array_elements(data->'teams') AS team)
      ),
      updated_at = NOW()
      WHERE key = 'league:PUB201'
        AND jsonb_typeof(data->'teams') = 'array'
    `);

    await pool.query(
      "INSERT INTO ipl_store (key, data, updated_at) VALUES ($1, $2::jsonb, NOW()) ON CONFLICT (key) DO NOTHING",
      [markerKey, JSON.stringify({ ranAt: new Date().toISOString() })]
    );
    logger.info("[startup] clearStaleScorePUB201 complete — stale RR:SRH scorecard cleared, PUB201 team.points reset to 50");
  } catch (e: any) {
    logger.error({ err: e.message, stack: e.stack }, "[startup] clearStaleScorePUB201 failed");
  }
}

// One-shot fix: season:IPL2026 mid 999 (PBKS vs LSG, Apr 19) had its
// _prizeAmt values incorrectly DOUBLED by the playoff prize logic because
// `isPlayoffMid` used a >= 200 threshold and mid 999 is a chronological
// sentinel (not an actual playoff). Correct prizes for a 6-player league:
// rank 1=30, 2=15, 3=10, 4=5, 5=0, 6=0. Restore stored values.
// Idempotent via marker.
async function fixMid999PlayoffPrizeCorruption(pool: pg.Pool): Promise<void> {
  try {
    const markerKey = "migration:fixMid999PlayoffPrizeCorruption_v1";
    const marker = await pool.query("SELECT 1 FROM ipl_store WHERE key = $1", [markerKey]);
    if (marker.rows.length) return;

    const r = await pool.query("SELECT data FROM ipl_store WHERE key = 'season:IPL2026'");
    const season: any = r.rows[0]?.data;
    if (!season?.players) {
      logger.warn("[startup] fixMid999PlayoffPrizeCorruption: season:IPL2026 missing, skipping");
      return;
    }

    const LEAGUE_PRIZE_6 = [30, 15, 10, 5, 0, 0];
    const fixed: Record<string, { rank: number; before: any; after: number }> = {};
    let anyChanged = false;
    for (const [name, p] of Object.entries(season.players) as [string, any][]) {
      const m999 = p?.matches?.["999"];
      if (!m999 || typeof m999.rank !== "number") continue;
      const correct = LEAGUE_PRIZE_6[m999.rank - 1] ?? 0;
      if (m999._prizeAmt !== correct) {
        fixed[name] = { rank: m999.rank, before: m999._prizeAmt, after: correct };
        m999._prizeAmt = correct;
        anyChanged = true;
      }
    }

    if (anyChanged) {
      await pool.query(
        "UPDATE ipl_store SET data = $1::jsonb, updated_at = NOW() WHERE key = 'season:IPL2026'",
        [JSON.stringify(season)]
      );
    }

    await pool.query(
      "INSERT INTO ipl_store (key, data, updated_at) VALUES ($1, $2::jsonb, NOW()) ON CONFLICT (key) DO NOTHING",
      [markerKey, JSON.stringify({ ranAt: new Date().toISOString(), fixed })]
    );
    logger.info({ fixed }, "[startup] fixMid999PlayoffPrizeCorruption complete");
  } catch (e: any) {
    logger.error({ err: e.message, stack: e.stack }, "[startup] fixMid999PlayoffPrizeCorruption failed");
  }
}

// One-shot fix for PUB068 (GT vs PBKS, May 03 2026): THAM saved a 10-player
// roster (missing 1 BWL/AR slot) before the saveTeam guard was deployed.
// Match started, team locked, and his standings froze at 50 points. Inject
// Rashid Khan as the 11th player so live points start counting for him too.
// Idempotent: only runs once per deploy, only if the team still has 10 players
// AND Rashid Khan isn't already in the selected list.
async function injectRashidIntoTHAMpub068(pool: pg.Pool): Promise<void> {
  try {
    const markerKey = "migration:injectRashidIntoTHAMpub068_v1";
    const marker = await pool.query("SELECT 1 FROM ipl_store WHERE key = $1", [markerKey]);
    if (marker.rows.length) return; // already ran

    const teamKey = "team:THAM:68";
    const cur = await pool.query("SELECT data FROM ipl_store WHERE key = $1", [teamKey]);
    const t: any = cur.rows[0]?.data;
    if (!t || !Array.isArray(t.selected)) {
      logger.info("[startup] injectRashidIntoTHAMpub068: no team:THAM:68 record found, skipping");
      // Mark done anyway so we don't keep re-running
      await pool.query(
        "INSERT INTO ipl_store (key, data, updated_at) VALUES ($1, $2::jsonb, NOW()) ON CONFLICT (key) DO NOTHING",
        [markerKey, JSON.stringify({ ranAt: new Date().toISOString(), action: "noop-no-record" })]
      );
      return;
    }
    if (t.selected.length !== 10) {
      logger.info({ count: t.selected.length }, "[startup] injectRashidIntoTHAMpub068: team already has != 10 players, skipping");
      await pool.query(
        "INSERT INTO ipl_store (key, data, updated_at) VALUES ($1, $2::jsonb, NOW()) ON CONFLICT (key) DO NOTHING",
        [markerKey, JSON.stringify({ ranAt: new Date().toISOString(), action: "noop-wrong-count", count: t.selected.length })]
      );
      return;
    }
    if (t.selected.some((p: any) => p?.n === "Rashid Khan")) {
      logger.info("[startup] injectRashidIntoTHAMpub068: Rashid Khan already present, skipping");
      await pool.query(
        "INSERT INTO ipl_store (key, data, updated_at) VALUES ($1, $2::jsonb, NOW()) ON CONFLICT (key) DO NOTHING",
        [markerKey, JSON.stringify({ ranAt: new Date().toISOString(), action: "noop-already-present" })]
      );
      return;
    }

    // Player object format mirrors the other PUB068 teams (CROWKILLER, VINAY K, ADIPOLYGON)
    const rashid = { c: 10.5, n: "Rashid Khan", r: "AR", os: true, team: "GT" };
    const updated = {
      ...t,
      selected: [...t.selected, rashid],
      savedAt: Date.now(),
    };

    await pool.query(
      "UPDATE ipl_store SET data = $1::jsonb, updated_at = NOW() WHERE key = $2",
      [JSON.stringify(updated), teamKey]
    );

    // Bust per-match score caches so live recompute picks up the new 11-player XI.
    await pool.query("DELETE FROM ipl_store WHERE key IN ('score:PUB068', 'finalpts:PUB068')");

    await pool.query(
      "INSERT INTO ipl_store (key, data, updated_at) VALUES ($1, $2::jsonb, NOW()) ON CONFLICT (key) DO NOTHING",
      [markerKey, JSON.stringify({ ranAt: new Date().toISOString(), action: "injected", player: "Rashid Khan" })]
    );
    logger.info("[startup] injectRashidIntoTHAMpub068 complete — Rashid Khan added to THAM, score caches busted");
  } catch (e: any) {
    logger.error({ err: e.message }, "[startup] injectRashidIntoTHAMpub068 failed");
  }
}

// One-shot fix: season profit column wasn't summing to zero (was −₹20). Root
// cause — the prize-pool size was derived from how many owners *showed up* a
// match instead of how many owners were *in the league and owed an entry fee*
// that match. Two distinct failures, both from using a raw mid-number compare
// against SEASON_LOCK_MID (68) instead of chronological order:
//
//   • mid 999 (PBKS vs LSG, Apr 19) — a chronological sentinel that sorts
//     BEFORE the 6-player lock. Only 5 owners existed then (Crowkiller joined
//     May 03), so only ₹50 was collected, but it was paid out as a 6-player
//     ₹60 pool → +₹10 overpaid. Correct: 5-player table [25,15,10,0,0], ₹50.
//     (This supersedes fixMid999PlayoffPrizeCorruption, which had wrongly
//     assumed mid 999 was a 6-player match.)
//
//   • mids 48 / 57 / 62 (May 07 / 16 / 21) — numerically below 68 but
//     chronologically AFTER it, so they belong to the 6-player era. Each had
//     one no-show, so only 5 owners played and the pool was distributed with
//     the 5-player table (₹50). But all 6 owe ₹10 (the no-show fee still
//     counts), so the pool must be the 6-player ₹60 table [30,15,10,5,0,0],
//     with the 5 who played taking ranks 1-5 and the absentee getting ₹0.
//     −₹10 each, −₹30 total.
//
// Net correction: +10 − 30 = −20, landing the season profit column on ₹0.
// The frontend now compares by chronoMid so this can't recur. Idempotent.
async function fixZeroSumPrizePools(pool: pg.Pool): Promise<void> {
  try {
    const markerKey = "migration:fixZeroSumPrizePools_v1";
    const marker = await pool.query("SELECT 1 FROM ipl_store WHERE key = $1", [markerKey]);
    if (marker.rows.length) return;

    const r = await pool.query("SELECT data FROM ipl_store WHERE key = 'season:IPL2026'");
    const season: any = r.rows[0]?.data;
    if (!season?.players) {
      logger.warn("[startup] fixZeroSumPrizePools: season:IPL2026 missing, skipping");
      await pool.query(
        "INSERT INTO ipl_store (key, data, updated_at) VALUES ($1, $2::jsonb, NOW()) ON CONFLICT (key) DO NOTHING",
        [markerKey, JSON.stringify({ ranAt: new Date().toISOString(), action: "noop-no-season" })]
      );
      return;
    }

    // mid → { table, teamCount }. Prize assigned by stored rank (no ties exist
    // in these four matches, mirroring the direct-rank approach used elsewhere).
    const TABLE_5 = [25, 15, 10, 0, 0];      // 5-player ₹50 pool
    const TABLE_6 = [30, 15, 10, 5, 0, 0];   // 6-player ₹60 pool
    const corrections: Record<number, { table: number[]; teamCount: number }> = {
      999: { table: TABLE_5, teamCount: 5 },
      48:  { table: TABLE_6, teamCount: 6 },
      57:  { table: TABLE_6, teamCount: 6 },
      62:  { table: TABLE_6, teamCount: 6 },
    };

    const fixed: Record<string, any> = {};
    let anyChanged = false;
    for (const [midStr, cfg] of Object.entries(corrections)) {
      for (const [name, p] of Object.entries(season.players) as [string, any][]) {
        const m = p?.matches?.[midStr];
        if (!m || typeof m.rank !== "number" || m.joined === false) continue;
        const correctPrize = cfg.table[m.rank - 1] ?? 0;
        if (m._prizeAmt !== correctPrize || m._teamCount !== cfg.teamCount) {
          fixed[`${midStr}:${name}`] = {
            rank: m.rank,
            prizeBefore: m._prizeAmt, prizeAfter: correctPrize,
            tcBefore: m._teamCount ?? null, tcAfter: cfg.teamCount,
          };
          m._prizeAmt = correctPrize;
          m._teamCount = cfg.teamCount;
          anyChanged = true;
        }
      }
    }

    if (anyChanged) {
      await pool.query(
        "UPDATE ipl_store SET data = $1::jsonb, updated_at = NOW() WHERE key = 'season:IPL2026'",
        [JSON.stringify(season)]
      );
    }

    await pool.query(
      "INSERT INTO ipl_store (key, data, updated_at) VALUES ($1, $2::jsonb, NOW()) ON CONFLICT (key) DO NOTHING",
      [markerKey, JSON.stringify({ ranAt: new Date().toISOString(), fixed })]
    );
    logger.info({ fixed }, "[startup] fixZeroSumPrizePools complete — season profit column rebalanced to ₹0");
  } catch (e: any) {
    logger.error({ err: e.message, stack: e.stack }, "[startup] fixZeroSumPrizePools failed");
  }
}

const PgSession = connectPg(session);

const sessionPool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL?.includes("localhost") ? false : { rejectUnauthorized: false },
  max: 3,
});

// Create the session table manually (avoids connect-pg-simple's SQL file lookup which fails after esbuild bundling)
sessionPool.query(`
  CREATE TABLE IF NOT EXISTS ipl_sessions (
    sid    VARCHAR    NOT NULL PRIMARY KEY,
    sess   JSON       NOT NULL,
    expire TIMESTAMP(6) NOT NULL
  );
  CREATE INDEX IF NOT EXISTS ipl_sessions_expire_idx ON ipl_sessions (expire);
`).catch((e) => console.error("Session table init warning:", e.message));

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    store: new PgSession({
      pool: sessionPool,
      tableName: "ipl_sessions",
    }),
    secret: process.env.SESSION_SECRET ?? "ipl-fantasy-dev-secret",
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
      httpOnly: true,
      sameSite: "lax",
    },
  })
);

// Track API call counts per route for the current IST day
app.use("/api", (req: Request, _res: Response, next: NextFunction) => {
  const parts = req.path.replace(/^\//, "").split("/");
  const label = parts[0] || "root"; // e.g. "cricapi", "intel", "league", "auth"
  trackCall(label);
  next();
});

app.use("/api", router);

export { sessionPool, patchMissingPredResults, restorePub020Teams, recomputePub020Points, fixFinalptsPUB020AndSeason, clearStaleScorePUB040, injectRashidIntoTHAMpub068, recoverPUB068_v2, fixMid999PlayoffPrizeCorruption, clearStaleScorePUB200, clearStaleScorePUB201, fixZeroSumPrizePools };
export default app;
