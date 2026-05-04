import { Router } from "express";
import { Pool } from "pg";
import { matchStartUtcMs } from "@workspace/match-schedule";

const router = Router();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL?.includes("localhost") ? false : { rejectUnauthorized: false },
  max: 5,
});

function getUser(req: { session: Record<string, unknown> }): string | null {
  return (req.session.username as string) ?? null;
}

async function dbGet(key: string) {
  const res = await pool.query("SELECT data FROM ipl_store WHERE key = $1", [key]);
  return (res.rows[0]?.data as Record<string, unknown>) ?? null;
}

async function dbSet(key: string, data: unknown) {
  await pool.query(
    `INSERT INTO ipl_store (key, data, updated_at)
     VALUES ($1, $2::jsonb, NOW())
     ON CONFLICT (key) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()`,
    [key, JSON.stringify(data)]
  );
}

/* ── Team: selection per user per match ─────────────────────────────── */

router.get("/user/team/:matchId", async (req, res) => {
  const u = getUser(req as Parameters<typeof getUser>[0]);
  if (!u) { res.status(401).json({ error: "Not logged in" }); return; }
  try {
    const data = await dbGet(`team:${u}:${req.params.matchId}`);
    if (!data) { res.status(404).json({ error: "No team found" }); return; }
    res.json(data);
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

router.post("/user/team/:matchId", async (req, res) => {
  const u = getUser(req as Parameters<typeof getUser>[0]);
  if (!u) { res.status(401).json({ error: "Not logged in" }); return; }
  try {
    const matchNum = parseInt(req.params.matchId, 10);
    const body = req.body as { selected?: unknown[] } | null;
    const sel  = Array.isArray(body?.selected) ? body!.selected : null;

    // 11-player roster guard. If the client posts a partial roster
    // (anything other than 11), refuse — but ONLY if the server already
    // holds a complete 11-player team for this user/match. This prevents
    // an in-progress edit from clobbering a fully-saved XI while still
    // letting users save their first incomplete draft (so they can come
    // back and finish it).
    if (sel && sel.length !== 11) {
      const existing = await dbGet(`team:${u}:${req.params.matchId}`) as
        { selected?: unknown[] } | null;
      const existingLen = Array.isArray(existing?.selected)
        ? existing!.selected!.length
        : 0;
      if (existingLen === 11) {
        res.status(400).json({
          error: `Roster must have exactly 11 players (received ${sel.length}); existing 11-player team preserved`,
        });
        return;
      }
    }

    // Match-lock guard: once the match has started, freeze the team.
    // Schedule comes from @workspace/match-schedule — single source of
    // truth shared with the client, so this can't drift again.
    if (!isNaN(matchNum)) {
      const lockAt = matchStartUtcMs(matchNum);
      if (lockAt !== null && Date.now() >= lockAt) {
        res.status(423).json({
          error: "Match has started — team is locked",
          locked: true,
          lockAt,
        });
        return;
      }
    }

    await dbSet(`team:${u}:${req.params.matchId}`, req.body);
    res.json({ ok: true });
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

/* List all matchIds that the user has a team for */
router.get("/user/teams", async (req, res) => {
  const u = getUser(req as Parameters<typeof getUser>[0]);
  if (!u) { res.status(401).json({ error: "Not logged in" }); return; }
  try {
    const result = await pool.query(
      "SELECT key FROM ipl_store WHERE key LIKE $1 ORDER BY updated_at DESC",
      [`team:${u}:%`]
    );
    const matchIds = result.rows
      .map((r) => Number(r.key.split(":")[2]))
      .filter((n) => n > 0);
    res.json({ matchIds });
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

/* ── Preferences: per user ──────────────────────────────────────────── */

router.get("/user/prefs", async (req, res) => {
  const u = getUser(req as Parameters<typeof getUser>[0]);
  if (!u) { res.status(401).json({ error: "Not logged in" }); return; }
  try {
    const data = await dbGet(`prefs:${u}`);
    res.json(data ?? {});
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

router.post("/user/prefs", async (req, res) => {
  const u = getUser(req as Parameters<typeof getUser>[0]);
  if (!u) { res.status(401).json({ error: "Not logged in" }); return; }
  try {
    const existing = (await dbGet(`prefs:${u}`)) ?? {};
    await dbSet(`prefs:${u}`, { ...existing, ...req.body });
    res.json({ ok: true });
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

/* ── All leagues where this user is a member ───────────────────────── */
router.get("/user/leagues", async (req, res) => {
  const u = getUser(req as Parameters<typeof getUser>[0]);
  if (!u) { res.status(401).json({ error: "Not logged in" }); return; }
  try {
    const result = await pool.query(
      `SELECT key, data FROM ipl_store WHERE key LIKE 'league:%'
       AND data->'teams' @> $1::jsonb ORDER BY updated_at DESC`,
      [JSON.stringify([{ ownerName: u }])]
    );
    const leagues = result.rows.map((r) => r.data);
    res.json({ leagues });
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

export default router;
