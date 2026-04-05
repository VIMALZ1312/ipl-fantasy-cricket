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

router.post("/auth/logout", (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

router.get("/auth/me", (req, res) => {
  const u = (req.session as Record<string, unknown>).username as string | undefined;
  if (!u) { res.status(401).json({ error: "Not logged in" }); return; }
  res.json({ username: u });
});

export default router;
