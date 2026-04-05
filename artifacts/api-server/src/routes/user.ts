import { Router } from "express";
import { Pool } from "pg";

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
