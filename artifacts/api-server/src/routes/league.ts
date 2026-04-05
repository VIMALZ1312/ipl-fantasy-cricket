import { Router, type IRouter } from "express";
import fs from "fs";
import path from "path";

const router: IRouter = Router();

// Store data inside the workspace root — Replit persists this across container restarts.
// /home/runner/workspace is the Replit-managed persistent volume (unlike ~ which is wiped on recycle).
// DATA_DIR env var lets production deployments point elsewhere if needed.
const DATA_DIR = process.env.DATA_DIR || "/home/runner/workspace/.ipl-data";
try { fs.mkdirSync(DATA_DIR, { recursive: true }); } catch {}

const LEAGUES_FILE = path.join(DATA_DIR, "leagues.json");
const SEASON_FILE  = path.join(DATA_DIR, "season_stats.json");
const PREFS_FILE   = path.join(DATA_DIR, "user_prefs.json");
const SCORES_FILE  = path.join(DATA_DIR, "match_scores.json");

function readJson(file: string): Record<string, unknown> {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); }
  catch { return {}; }
}
function writeJson(file: string, data: Record<string, unknown>) {
  try { fs.writeFileSync(file, JSON.stringify(data)); } catch {}
}

// ── League endpoints ──────────────────────────────────────────────────────

router.get("/league/:code", (req, res) => {
  try {
    const code = req.params.code.toUpperCase().trim();
    const all  = readJson(LEAGUES_FILE);
    const lg   = all[code];
    if (!lg) { res.status(404).json({ error: "League not found" }); return; }
    res.json(lg);
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

router.post("/league/:code", (req, res) => {
  try {
    const code = req.params.code.toUpperCase().trim();
    const lg   = req.body as { code?: string; teams?: { ownerName: string }[] };
    if (!lg || !lg.code) { res.status(400).json({ error: "Invalid league data" }); return; }

    const all      = readJson(LEAGUES_FILE) as Record<string, typeof lg>;
    const existing = all[code] as typeof lg | undefined;

    if (existing?.teams) {
      const merged = [...existing.teams];
      (lg.teams ?? []).forEach(t => {
        const idx = merged.findIndex(e => e.ownerName === t.ownerName);
        if (idx >= 0) merged[idx] = t; else merged.push(t);
      });
      lg.teams = merged;
    }

    all[code] = lg;
    writeJson(LEAGUES_FILE, all as Record<string, unknown>);
    res.json({ ok: true, teams: lg.teams?.length ?? 0 });
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

// ── User prefs endpoints (teamName etc, keyed by ownerName+leagueCode) ───

router.get("/prefs/:key", (req, res) => {
  try {
    const all = readJson(PREFS_FILE);
    res.json(all[req.params.key] ?? null);
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

router.post("/prefs/:key", (req, res) => {
  try {
    const all = readJson(PREFS_FILE);
    all[req.params.key] = req.body;
    writeJson(PREFS_FILE, all);
    res.json({ ok: true });
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

// ── Season stats endpoints ────────────────────────────────────────────────

router.get("/season/:leagueCode", (req, res) => {
  try {
    const all = readJson(SEASON_FILE);
    res.json(all[req.params.leagueCode] ?? { players: {}, knownMatches: {} });
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

router.post("/season/:leagueCode", (req, res) => {
  try {
    const all = readJson(SEASON_FILE);
    all[req.params.leagueCode] = req.body;
    writeJson(SEASON_FILE, all);
    res.json({ ok: true });
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

// ── Match scores — shared so all users see same player points ─────────────

router.post("/scores/:leagueCode", (req, res) => {
  try {
    const all = readJson(SCORES_FILE);
    all[req.params.leagueCode] = {
      players:     req.body.players,
      matchStatus: req.body.matchStatus,
      score:       req.body.score,
      matchId:     req.body.matchId || (all[req.params.leagueCode] as any)?.matchId || null,
      updatedAt:   Date.now(),
    };
    writeJson(SCORES_FILE, all);
    res.json({ ok: true });
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

router.get("/scores/:leagueCode", (req, res) => {
  try {
    const all = readJson(SCORES_FILE);
    res.json(all[req.params.leagueCode] ?? null);
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

export default router;
