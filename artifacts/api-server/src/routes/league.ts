import { Router, type IRouter } from "express";
import { Pool } from "pg";

const router: IRouter = Router();

// ── PostgreSQL connection pool ──────────────────────────────────────────────
// DATABASE_URL is injected by Replit for both dev and production automatically.
// This pool persists across restarts/redeploys — data survives forever.
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL?.includes("localhost") ? false : { rejectUnauthorized: false },
  max: 5,
});

// ── Bootstrap: create table once if it doesn't exist ───────────────────────
const ready: Promise<void> = pool
  .query(`
    CREATE TABLE IF NOT EXISTS ipl_store (
      key        TEXT PRIMARY KEY,
      data       JSONB        NOT NULL,
      updated_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
    )
  `)
  .then(() => { /* table ready */ })
  .catch((err) => { console.error("ipl_store table init failed:", err.message); });

// ── Helpers ─────────────────────────────────────────────────────────────────

async function dbGet(key: string): Promise<Record<string, unknown> | null> {
  await ready;
  const res = await pool.query("SELECT data FROM ipl_store WHERE key = $1", [key]);
  return (res.rows[0]?.data as Record<string, unknown>) ?? null;
}

async function dbSet(key: string, data: unknown): Promise<void> {
  await ready;
  await pool.query(
    `INSERT INTO ipl_store (key, data, updated_at)
     VALUES ($1, $2::jsonb, NOW())
     ON CONFLICT (key) DO UPDATE
       SET data = EXCLUDED.data, updated_at = NOW()`,
    [key, JSON.stringify(data)]
  );
}

// ── League endpoints ─────────────────────────────────────────────────────────

router.get("/league/:code", async (req, res) => {
  try {
    const code = req.params.code.toUpperCase().trim();
    const lg   = await dbGet(`league:${code}`);
    if (!lg) { res.status(404).json({ error: "League not found" }); return; }
    res.json(lg);
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

// ── Server-side team corrections (survive any client-side overwrite) ─────────
// Keyed by "leagueCode:ownerName". Applied on every POST before persisting.
// Add an entry here whenever a client sync bug causes a known wrong selection.
// Each entry may have: remove/add (player swap), setCaptain, setVC.
const TEAM_CORRECTIONS: Record<string, {
  remove?: string;
  add?: Record<string, unknown>;
  setCaptain?: string;
  setVC?: string;
}[]> = {
  "PUB020:ADIPOLYGON": [
    {
      remove: "Josh Hazlewood",
      add:    { c: 9.5, n: "Philip Salt", r: "WK", os: true, team: "RCB" },
    },
    {
      remove: "Romario Shepherd",
      add:    { c: 10.5, n: "Jasprit Bumrah", r: "BWL", os: false, team: "MI" },
    },
    {
      remove: "Jitesh Sharma",
      add:    { c: 9.5, n: "Tim David", r: "AR", os: true, team: "RCB" },
    },
  ],
  // RAM's league entry had stale data (Hazlewood + Hardik) vs their saved team (Jacob Duffy + Krunal)
  "PUB020:RAM": [
    {
      remove: "Josh Hazlewood",
      add:    { c: 7, n: "Jacob Duffy", r: "BWL", os: true, team: "RCB" },
    },
    {
      remove: "Hardik Pandya",
      add:    { c: 9, n: "Krunal Pandya", r: "AR", os: false, team: "RCB" },
    },
  ],
  // THAM's league entry had Hazlewood instead of Jacob Duffy, and captain/VC were swapped
  "PUB020:THAM": [
    {
      remove: "Josh Hazlewood",
      add:    { c: 7, n: "Jacob Duffy", r: "BWL", os: true, team: "RCB" },
    },
    { setCaptain: "Rohit Sharma", setVC: "Virat Kohli" },
  ],
};

function applyTeamCorrections(code: string, teams: any[]): any[] {
  return teams.map(t => {
    const key = `${code}:${t.ownerName}`;
    const corrections = TEAM_CORRECTIONS[key];
    if (!corrections?.length) return t;
    let sel: any[] = t.selected ?? [];
    let captain = t.captain;
    let vc = t.vc;
    for (const { remove, add, setCaptain, setVC } of corrections) {
      if (remove && add) {
        if (sel.some((p: any) => p.n === remove)) {
          sel = sel.map((p: any) => p.n === remove ? add : p);
        }
      }
      if (setCaptain) captain = setCaptain;
      if (setVC) vc = setVC;
    }
    return { ...t, selected: sel, captain, vc };
  });
}

router.post("/league/:code", async (req, res) => {
  try {
    const code = req.params.code.toUpperCase().trim();
    const lg   = req.body as { code?: string; matchId?: number; teams?: any[] };
    if (!lg || !lg.code) { res.status(400).json({ error: "Invalid league data" }); return; }

    const existing = await dbGet(`league:${code}`) as typeof lg | null;

    if (existing?.teams) {
      const merged = [...existing.teams];
      (lg.teams ?? []).forEach(t => {
        const idx = merged.findIndex(e => e.ownerName === t.ownerName);
        if (idx >= 0) merged[idx] = t; else merged.push(t);
      });
      lg.teams = merged;
    }

    // ── Golden record: always source selected/captain/vc from the user's own
    // saved team record (team:{owner}:{matchId}) — this is the last thing they
    // saved before the match started and is the single source of truth.
    // Client-sent data may be stale (e.g. from localStorage); the DB record is not.
    const matchId = lg.matchId ?? (existing as any)?.matchId;
    if (matchId && lg.teams?.length) {
      const enrichedTeams = await Promise.all(
        (lg.teams as any[]).map(async (t) => {
          try {
            const savedTeam = await dbGet(`team:${t.ownerName}:${matchId}`);
            if (savedTeam && Array.isArray((savedTeam as any).selected) && (savedTeam as any).selected.length > 0) {
              return {
                ...t,
                selected: (savedTeam as any).selected,
                captain:  (savedTeam as any).captain  ?? t.captain,
                vc:       (savedTeam as any).vc       ?? t.vc,
              };
            }
          } catch { /* fall through to client data */ }
          return t;
        })
      );
      lg.teams = enrichedTeams;
    }

    // Enforce known-correct teams regardless of what the client sent
    if (lg.teams?.length) lg.teams = applyTeamCorrections(code, lg.teams);

    // ── Recompute points from authoritative selected × current score snapshot ──
    // The server just replaced selected/captain/vc with the real saved XI above.
    // The client's `points` were computed from its (possibly stale/wrong) copy of
    // selected — they are now wrong. Recompute from the actual saved XI so the
    // stored total always matches what the drill-down per-player sum will show.
    try {
      const scoreSnap = await dbGet(`score:${code}`) as { players?: Record<string, any> } | null;
      if (scoreSnap?.players && Object.keys(scoreSnap.players).length > 0) {
        const playerKeys = Object.keys(scoreSnap.players);
        lg.teams = (lg.teams as any[]).map((t: any) => {
          if (!Array.isArray(t.selected) || t.selected.length !== 11) return t;
          const freshPts = t.selected.reduce((sum: number, p: any) => {
            const matchedKey = scoreFuzzyMatch(p.n, playerKeys);
            const rawStats   = matchedKey ? (scoreSnap.players as Record<string, any>)[matchedKey] : null;
            const stats      = rawStats ?? (matchedKey ? {} : null);
            const base       = scoreCalcPts(stats);
            return sum + scoreApplyMul(base, p.n === t.captain, p.n === t.vc);
          }, 0);
          return { ...t, points: freshPts };
        });
      }
    } catch { /* non-fatal — at worst we keep client's value */ }

    await dbSet(`league:${code}`, lg);
    res.json({ ok: true, teams: lg.teams?.length ?? 0 });
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

// ── DELETE /league/:code — admin only (enforced client-side by owner check) ──
router.delete("/league/:code", async (req, res) => {
  try {
    const code = req.params.code.toUpperCase().trim();
    await pool.query("DELETE FROM ipl_store WHERE key = $1", [`league:${code}`]);
    await pool.query("DELETE FROM ipl_store WHERE key = $1", [`finalpts:${code}`]);
    await pool.query("DELETE FROM ipl_store WHERE key = $1", [`scores:${code}`]);
    res.json({ ok: true, deleted: code });
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

// ── User prefs endpoints ─────────────────────────────────────────────────────

router.get("/prefs/:key", async (req, res) => {
  try {
    const val = await dbGet(`prefs:${req.params.key}`);
    res.json(val ?? null);
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

router.post("/prefs/:key", async (req, res) => {
  try {
    await dbSet(`prefs:${req.params.key}`, req.body);
    res.json({ ok: true });
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

// ── Season stats endpoints ───────────────────────────────────────────────────

router.get("/season/:leagueCode", async (req, res) => {
  try {
    const base = (await dbGet(`season:${req.params.leagueCode}`)) as {
      players: Record<string, { matches: Record<string, any>; teamName?: string }>;
      knownMatches: Record<string, any>;
    } | null;
    const season = base ?? { players: {}, knownMatches: {} };

    // ── Live overlay: fetch finalpts:* and league:* from DB ──────────────────
    // For any match where leagueCode != "HIST" and not _manualOverride, replace
    // pts/rank with the live authoritative value — same approach as GET /leagues/all.
    const [fpRows, lgRows] = await Promise.all([
      pool.query("SELECT key, data FROM ipl_store WHERE key LIKE 'finalpts:%'"),
      pool.query("SELECT key, data FROM ipl_store WHERE key LIKE 'league:%' LIMIT 80"),
    ]);

    // Build map: leagueCode → sorted team list (finalpts preferred over league)
    const leagueMap = new Map<string, { ownerName: string; points: number }[]>();
    for (const r of lgRows.rows as any[]) {
      const d = r.data as any;
      const code: string = d.code || r.key.replace("league:", "");
      const teams: { ownerName: string; points: number }[] = (d.teams || []).map((t: any) => ({
        ownerName: t.ownerName,
        points: t.points || 0,
      }));
      leagueMap.set(code, teams);
    }
    // finalpts overrides league points
    for (const r of fpRows.rows as any[]) {
      const code: string = r.key.replace("finalpts:", "");
      const fpTeams: { ownerName: string; points: number }[] = ((r.data as any)?.teams || []).map((t: any) => ({
        ownerName: t.ownerName,
        points: t.points || 0,
      }));
      const existing = leagueMap.get(code) || [];
      // Merge: use finalpts for any team present there, keep league data otherwise
      const merged = existing.map(t => {
        const fp = fpTeams.find(f => f.ownerName === t.ownerName);
        return fp ?? t;
      });
      // Add any finalpts teams not in league
      fpTeams.forEach(f => { if (!merged.find(m => m.ownerName === f.ownerName)) merged.push(f); });
      leagueMap.set(code, merged);
    }

    // Overlay fresh points/ranks into season data for non-HIST, non-manual matches
    const players = season.players || {};
    for (const [playerKey, playerData] of Object.entries(players)) {
      const matches = playerData.matches || {};
      for (const [, m] of Object.entries(matches)) {
        if (!m || m.leagueCode === "HIST" || m._manualOverride) continue;
        const liveTeams = leagueMap.get(m.leagueCode);
        if (!liveTeams || liveTeams.length === 0) continue;
        // Rank all teams by descending points (consistent ordering)
        const sorted = [...liveTeams].sort((a, b) => b.points - a.points);
        // Match player by case-insensitive ownerName comparison
        // season:IPL2026 uses title-case keys ("Adipolygon") but league uses original case ("ADIPOLYGON")
        const playerKeyUpper = playerKey.toUpperCase();
        const idx = sorted.findIndex(t => t.ownerName.toUpperCase() === playerKeyUpper);
        if (idx < 0) continue;
        m.pts = sorted[idx].points;
        m.rank = idx + 1;
      }
    }

    res.json(season);
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

router.post("/season/:leagueCode", async (req, res) => {
  try {
    await dbSet(`season:${req.params.leagueCode}`, req.body);
    res.json({ ok: true });
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

// ── Scoring helpers (mirrors client calcPts / applyMul exactly) ──────────────

function scoreCalcPts(stats: Record<string, any> | null | undefined): number {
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

function scoreApplyMul(base: number, isCap: boolean, isVC: boolean): number {
  return isCap ? Math.round(base * 2) : isVC ? Math.round(base * 1.5) : base;
}

function scoreFuzzyMatch(name: string, keys: string[]): string | null {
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

// ── Match scores — shared so all users see same player points ────────────────

const WINNER_NAMES_FOR: Record<string, string[]> = {
  RCB:  ["royal challengers"],
  SRH:  ["sunrisers"],
  MI:   ["mumbai indians"],
  KKR:  ["kolkata knight"],
  CSK:  ["chennai super kings"],
  RR:   ["rajasthan royals"],
  GT:   ["gujarat titans"],
  PBKS: ["punjab kings", "kings xi"],
  DC:   ["delhi capitals", "delhi daredevils"],
  LSG:  ["lucknow super giants"],
};

function parseWinnerServer(resultText: string, t1: string, t2: string): string | null {
  if (!resultText || !t1 || !t2) return null;
  const rt = resultText.toLowerCase();
  if (!rt.includes("won")) return null;
  const before = rt.substring(0, rt.indexOf("won"));
  const check = (code: string) =>
    (WINNER_NAMES_FOR[code] || [code.toLowerCase()]).some(n => before.includes(n));
  if (check(t1)) return t1;
  if (check(t2)) return t2;
  return null;
}

router.post("/scores/:leagueCode", async (req, res) => {
  try {
    const code     = req.params.leagueCode;
    const key      = `score:${code}`;
    const existing = await dbGet(key) as { matchId?: string; resultText?: string } | null;
    const resultText = req.body.resultText || existing?.resultText || null;

    await dbSet(key, {
      players:     req.body.players,
      matchStatus: req.body.matchStatus,
      score:       req.body.score,
      resultText,
      matchId:     req.body.matchId || existing?.matchId || null,
      updatedAt:   Date.now(),
    });

    // ── Auto-resolve prediction winner server-side ───────────────────────────
    // The moment any user posts scores with a resultText, we immediately save
    // the match winner so the prediction never relies on client-side timing.
    if (resultText) {
      try {
        const predKey = `pred:${code}`;
        const pred = await dbGet(predKey) as { t1?: string; t2?: string; result?: string | null; picks?: Record<string, string> } | null;
        if (pred && pred.result === null && pred.t1 && pred.t2) {
          const winner = parseWinnerServer(resultText, pred.t1, pred.t2);
          if (winner) {
            await dbSet(predKey, { ...pred, result: winner });
            console.log(`[pred] Auto-saved winner ${winner} for ${code}`);
          }
        }
      } catch (pe: unknown) {
        console.error("[pred auto-resolve]", (pe as Error).message);
      }
    }

    // ── Atomically recompute league team.points from the new player stats ──────
    // This keeps standings totals and drill-down per-player sums in perfect sync:
    // both always come from the exact same snapshot of player data.
    const newPlayers = req.body.players as Record<string, any> | undefined;
    if (newPlayers && Object.keys(newPlayers).length > 0) {
      try {
        const lgData = await dbGet(`league:${code}`) as any;
        if (lgData?.teams?.length) {
          const playerKeys = Object.keys(newPlayers);
          let changed = false;
          const updatedTeams = (lgData.teams as any[]).map((team: any) => {
            if (!Array.isArray(team.selected) || team.selected.length !== 11) return team;
            const freshPts = team.selected.reduce((sum: number, p: any) => {
              const matchedKey = scoreFuzzyMatch(p.n, playerKeys);
              const rawStats   = matchedKey ? newPlayers[matchedKey] : null;
              // null entry (player in XI, no stats yet) → {} → 4pt XI bonus
              const stats      = rawStats ?? (matchedKey ? {} : null);
              const base       = scoreCalcPts(stats);
              return sum + scoreApplyMul(base, p.n === team.captain, p.n === team.vc);
            }, 0);
            if (freshPts !== team.points) { changed = true; return { ...team, points: freshPts }; }
            return team;
          });
          if (changed) await dbSet(`league:${code}`, { ...lgData, teams: updatedTeams });
        }
      } catch { /* non-fatal — score was already saved above */ }
    }

    res.json({ ok: true });
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

router.get("/scores/:leagueCode", async (req, res) => {
  try {
    const val = await dbGet(`score:${req.params.leagueCode}`);
    res.json(val ?? null);
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

// ── Finalized team points — permanent record for completed matches ────────────
// Written the first time any user fetches scores after a match is complete.
// These points are authoritative and override the raw league data in /leagues/all.
// Never goes back to zero once written.

router.post("/finalscores/:leagueCode", async (req, res) => {
  try {
    const key = `finalpts:${req.params.leagueCode}`;
    const existing = await dbGet(key) as { teams?: any[]; finalizedAt?: number } | null;
    const incoming: any[] = req.body.teams || [];
    // Merge: only upgrade points — never overwrite a non-zero score with zero.
    // This prevents stale re-fetches from wiping out correct finalized data.
    const merged = [...(existing?.teams || [])];
    for (const t of incoming) {
      const idx = merged.findIndex((e: any) => e.ownerName === t.ownerName);
      if (idx >= 0) {
        const prev = merged[idx];
        // Only update if the new points are higher, or the existing record has 0/missing points
        if ((t.points ?? 0) > (prev.points ?? 0) || (prev.points ?? 0) === 0) {
          merged[idx] = t;
        }
      } else {
        merged.push(t);
      }
    }
    await dbSet(key, { teams: merged, finalizedAt: Date.now() });
    res.json({ ok: true });
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

router.get("/finalscores/:leagueCode", async (req, res) => {
  try {
    const val = await dbGet(`finalpts:${req.params.leagueCode}`);
    res.json(val ?? null);
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

// ── Archive endpoints ────────────────────────────────────────────────────────
// Stores a frozen snapshot of final league standings for each owner.
// Archives are additive only — never deletes existing league data.

router.post("/archives/:ownerKey", async (req, res) => {
  try {
    const ownerKey = req.params.ownerKey;
    const entry = req.body as { leagueCode: string; name: string; matchTitle: string; teams: unknown[]; archivedAt: number };
    if (!entry?.leagueCode) { res.status(400).json({ error: "Missing leagueCode" }); return; }
    const existing = await dbGet(`archivelist:${ownerKey}`) as typeof entry[] | null;
    const list = Array.isArray(existing) ? [...existing] : [];
    const idx = list.findIndex((e: any) => e.leagueCode === entry.leagueCode);
    if (idx >= 0) list[idx] = entry; else list.push(entry);
    await dbSet(`archivelist:${ownerKey}`, list);
    res.json({ ok: true, count: list.length });
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

router.get("/archives/:ownerKey", async (req, res) => {
  try {
    const val = await dbGet(`archivelist:${req.params.ownerKey}`);
    res.json(Array.isArray(val) ? val : []);
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

// ── GET /leagues/all — list all leagues from ipl_store ──────────────────────
// Returns a lightweight summary of all leagues (code, name, matchTitle, teams list).
// Finalized points (finalpts:*) always override raw league points so completed
// match scores never revert to zero across sessions or devices.
router.get("/leagues/all", async (req, res) => {
  try {
    await ready;
    const [lgRows, fpRows] = await Promise.all([
      pool.query("SELECT key, data FROM ipl_store WHERE key LIKE 'league:%' ORDER BY updated_at DESC LIMIT 50"),
      pool.query("SELECT key, data FROM ipl_store WHERE key LIKE 'finalpts:%'"),
    ]);
    // Build map of leagueCode → finalized teams
    const finalMap = new Map<string, any[]>();
    for (const r of fpRows.rows as any[]) {
      const code = r.key.replace("finalpts:", "");
      finalMap.set(code, (r.data as any)?.teams || []);
    }
    const leagues = lgRows.rows.map((r: any) => {
      const d = r.data as Record<string, any>;
      const code = d.code || r.key.replace("league:", "");
      const finalTeams = finalMap.get(code) || [];
      return {
        code,
        name: d.name || d.matchTitle || d.code,
        matchTitle: d.matchTitle || "",
        matchId: d.matchId || null,
        createdAt: d.createdAt || 0,
        teams: (d.teams || []).map((t: any) => {
          // Use finalized points when available — they never go back to zero
          const ft = finalTeams.find((f: any) => f.ownerName === t.ownerName);
          return {
            ownerName: t.ownerName,
            teamName: t.teamName,
            points: ft?.points ?? t.points ?? 0,
            selected: t.selected || [],
            captain: ft?.captain ?? t.captain ?? t.cap ?? null,
            vc: ft?.vc ?? t.vc ?? null,
          };
        }),
      };
    });
    res.json(leagues);
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

// ── Season player points — aggregated from all matches ──────────────────────
router.get("/season-player-pts", async (req, res) => {
  try {
    const val = await dbGet("season_player_pts:IPL2026");
    if (!val) { res.json({ totals: {}, matchesProcessed: 0 }); return; }
    res.json(val);
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

router.post("/season-player-pts", async (req, res) => {
  try {
    const { totals, matchesProcessed } = req.body;
    if (!totals || typeof totals !== "object") { res.status(400).json({ error: "Invalid data" }); return; }
    await dbSet("season_player_pts:IPL2026", { totals, matchesProcessed, updatedAt: Date.now() });
    res.json({ ok: true, players: Object.keys(totals).length });
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

// ── Admin: Backfill season player pts from all stored raw scorecards ──────────
// Reads raw_scorecard:* keys (saved during every live/final scorecard fetch),
// computes fantasy points for every player in every match, aggregates per player,
// and stores the result in season_player_pts:IPL2026.
// Falls back to score:* (per-league snapshots) for any match not in raw_scorecard.
// Deduplicates by matchId so each match only counts once per player.
// Admin-only — or internal localhost call from the daily cron.
router.post("/admin/backfill-season-pts", async (req, res) => {
  try {
    const username = (req.session as any)?.username;
    const isInternal = req.hostname === "localhost" || req.ip === "127.0.0.1" || req.ip === "::1";
    if (username !== "ADIPOLYGON" && !isInternal) {
      res.status(403).json({ error: "Admin only" });
      return;
    }

    // ── Step 1: aggregate from raw_scorecard:* (keyed by CricAPI matchId) ──
    const rawRows = await pool.query(
      "SELECT key, data FROM ipl_store WHERE key LIKE 'raw_scorecard:%' ORDER BY updated_at DESC"
    );
    const seenMatchIds = new Set<string>();
    const totals: Record<string, number> = {};

    for (const row of rawRows.rows as any[]) {
      const matchId: string = row.key.replace("raw_scorecard:", "");
      if (seenMatchIds.has(matchId)) continue;
      seenMatchIds.add(matchId);
      const data = row.data as { players?: Record<string, any>; matchStatus?: string };
      if (!data?.players || Object.keys(data.players).length === 0) continue;
      // Only count completed matches — live/incomplete stats should not be baked in
      if (data.matchStatus && data.matchStatus !== "Complete") continue;
      for (const [name, stats] of Object.entries(data.players)) {
        const pts = scoreCalcPts(stats as Record<string, any>);
        if (pts > 0) totals[name] = (totals[name] || 0) + pts;
      }
    }

    // ── Step 2: supplement with score:* for matches not in raw_scorecard ──
    // score:* is keyed by leagueCode — may have multiple per match. Use matchId to dedup.
    const scoreRows = await pool.query(
      "SELECT key, data FROM ipl_store WHERE key LIKE 'score:%' ORDER BY updated_at DESC"
    );
    for (const row of scoreRows.rows as any[]) {
      const data = row.data as { players?: Record<string, any>; matchId?: string; matchStatus?: string };
      if (!data?.players || Object.keys(data.players).length === 0) continue;
      if (data.matchStatus && data.matchStatus !== "Complete") continue;
      const mId = data.matchId || row.key; // fall back to key if no matchId
      if (seenMatchIds.has(mId)) continue; // already counted this match from raw_scorecard
      seenMatchIds.add(mId);
      for (const [name, stats] of Object.entries(data.players)) {
        const pts = scoreCalcPts(stats as Record<string, any>);
        if (pts > 0) totals[name] = (totals[name] || 0) + pts;
      }
    }

    const matchesProcessed = seenMatchIds.size;
    const players = Object.keys(totals).length;
    await dbSet("season_player_pts:IPL2026", { totals, matchesProcessed, updatedAt: Date.now() });
    res.json({ ok: true, players, matchesProcessed });
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

// ── Match predictions ─────────────────────────────────────────────────────────
// pred:{leagueCode} → { picks: {ownerName: teamAbbr}, result: null|teamAbbr, t1: string, t2: string }

router.get("/pred/:code", async (req, res) => {
  try {
    const val = await dbGet(`pred:${req.params.code.toUpperCase()}`);
    res.json(val ?? { picks: {}, result: null, t1: null, t2: null });
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

router.post("/pred/:code", async (req, res) => {
  try {
    const code = req.params.code.toUpperCase();
    const { ownerName, pick, t1, t2 } = req.body as { ownerName: string; pick: string | null; t1?: string; t2?: string };
    if (!ownerName) { res.status(400).json({ error: "Missing ownerName" }); return; }
    const key = `pred:${code}`;
    const existing = (await dbGet(key)) as any ?? { picks: {}, result: null, t1: null, t2: null };
    existing.picks = existing.picks || {};
    if (pick === null) {
      delete existing.picks[ownerName];
    } else {
      existing.picks[ownerName] = pick;
    }
    if (t1) existing.t1 = t1;
    if (t2) existing.t2 = t2;
    await dbSet(key, existing);
    res.json({ ok: true, picks: existing.picks });
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

router.post("/pred/:code/result", async (req, res) => {
  try {
    const code = req.params.code.toUpperCase();
    const { result } = req.body as { result: string | null };
    const key = `pred:${code}`;
    const existing = (await dbGet(key)) as any ?? { picks: {}, result: null, t1: null, t2: null };
    existing.result = result ?? null;
    await dbSet(key, existing);
    res.json({ ok: true, result: existing.result });
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

export default router;
