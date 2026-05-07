import { Router } from "express";
import bcrypt from "bcryptjs";
import { Pool } from "pg";

const router = Router();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL?.includes("localhost") ? false : { rejectUnauthorized: false },
  max: 5,
});

const ready = pool
  .query(`
    CREATE TABLE IF NOT EXISTS ipl_users (
      username     TEXT PRIMARY KEY,
      password_hash TEXT NOT NULL,
      created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `)
  .then(() => {})
  .catch((e) => console.error("ipl_users init failed:", e.message));

router.post("/auth/register", async (req, res) => {
  await ready;
  const { username, password } = req.body as { username?: string; password?: string };
  if (!username?.trim() || !password?.trim()) {
    res.status(400).json({ error: "Username and password are required" });
    return;
  }
  const u = username.trim().toUpperCase();
  if (u.length < 2 || u.length > 20) {
    res.status(400).json({ error: "Username must be 2–20 characters" });
    return;
  }
  const hash = await bcrypt.hash(password, 10);
  try {
    await pool.query(
      "INSERT INTO ipl_users (username, password_hash) VALUES ($1, $2)",
      [u, hash]
    );
    (req.session as Record<string, unknown>).username = u;
    res.json({ ok: true, username: u });
  } catch (e: unknown) {
    if ((e as { code?: string }).code === "23505") {
      res.status(409).json({ error: "Name already taken — try a different one" });
    } else {
      res.status(500).json({ error: (e as Error).message });
    }
  }
});

router.post("/auth/login", async (req, res) => {
  await ready;
  const { username, password } = req.body as { username?: string; password?: string };
  if (!username?.trim() || !password?.trim()) {
    res.status(400).json({ error: "Username and password are required" });
    return;
  }
  const u = username.trim().toUpperCase();
  const result = await pool.query(
    "SELECT password_hash FROM ipl_users WHERE username = $1",
    [u]
  );
  if (!result.rows[0]) {
    res.status(401).json({ error: "No account with that name" });
    return;
  }
  const valid = await bcrypt.compare(password, result.rows[0].password_hash);
  if (!valid) {
    res.status(401).json({ error: "Wrong password" });
    return;
  }
  (req.session as Record<string, unknown>).username = u;
  res.json({ ok: true, username: u });
});

router.post("/auth/reset-password", async (req, res) => {
  await ready;
  const { username, newPassword, adminKey } = req.body as {
    username?: string; newPassword?: string; adminKey?: string;
  };
  const expectedKey = process.env.ADMIN_RESET_KEY || "ipl2026reset";
  if (!adminKey || adminKey !== expectedKey) {
    res.status(403).json({ error: "Invalid admin reset code" });
    return;
  }
  if (!username?.trim() || !newPassword?.trim()) {
    res.status(400).json({ error: "Username and new password are required" });
    return;
  }
  const u = username.trim().toUpperCase();
  const result = await pool.query("SELECT 1 FROM ipl_users WHERE username=$1", [u]);
  if (!result.rows[0]) {
    res.status(404).json({ error: "No account with that name" });
    return;
  }
  const hash = await bcrypt.hash(newPassword, 10);
  await pool.query("UPDATE ipl_users SET password_hash=$1 WHERE username=$2", [hash, u]);
  res.json({ ok: true });
});

// POST /auth/admin-delete-user — remove a user account + their team data + their
// entries in every league. Used to merge duplicate accounts (e.g. VIJAY2 → VIJAY).
// Requires the same adminKey as reset-password.
router.post("/auth/admin-delete-user", async (req, res) => {
  await ready;
  const { username, adminKey } = req.body as { username?: string; adminKey?: string };
  const expectedKey = process.env.ADMIN_RESET_KEY || "ipl2026reset";
  if (!adminKey || adminKey !== expectedKey) {
    res.status(403).json({ error: "Invalid admin key" });
    return;
  }
  if (!username?.trim()) {
    res.status(400).json({ error: "Username is required" });
    return;
  }
  const u = username.trim().toUpperCase();
  const summary: Record<string, unknown> = { username: u };
  try {
    // 1. Strip user from every league.teams array (case-insensitive ownerName match)
    const lgRes = await pool.query(
      `SELECT key, data FROM ipl_store WHERE key LIKE 'league:%' AND data::text ILIKE $1`,
      [`%${u}%`]
    );
    const updatedLeagues: string[] = [];
    for (const row of lgRes.rows) {
      const lg = row.data as { teams?: Array<{ ownerName?: string }> };
      if (!Array.isArray(lg.teams)) continue;
      const before = lg.teams.length;
      lg.teams = lg.teams.filter(
        (t) => String(t.ownerName || "").toUpperCase() !== u
      );
      if (lg.teams.length !== before) {
        await pool.query(
          `UPDATE ipl_store SET data=$1, updated_at=NOW() WHERE key=$2`,
          [JSON.stringify(lg), row.key]
        );
        updatedLeagues.push(row.key);
      }
    }
    summary.updatedLeagues = updatedLeagues;

    // 2. Delete team:USERNAME:* and prefs:USERNAME
    const delStore = await pool.query(
      `DELETE FROM ipl_store WHERE key LIKE $1 OR key=$2 RETURNING key`,
      [`team:${u}:%`, `prefs:${u}`]
    );
    summary.deletedKeys = delStore.rows.map((r) => r.key);

    // 3. Delete user account
    const delUser = await pool.query(
      `DELETE FROM ipl_users WHERE username=$1 RETURNING username`,
      [u]
    );
    summary.deletedUser = delUser.rows.length > 0;

    res.json({ ok: true, ...summary });
  } catch (e) {
    res.status(500).json({ error: (e as Error).message, ...summary });
  }
});

router.post("/auth/logout", (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

router.get("/auth/me", (req, res) => {
  const u = (req.session as Record<string, unknown>).username as string | undefined;
  if (!u) { res.status(401).json({ error: "Not logged in" }); return; }
  res.json({ username: u });
});

export default router;
