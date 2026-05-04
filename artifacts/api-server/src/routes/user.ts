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

/* ── Match schedule (IST) — mirrored from client SC constant ────────── */
/* Each entry: [month (0-based), day, hourIST, minuteIST], year = 2026   */
const MATCH_SCHEDULE: Record<number, [number, number, number, number]> = {
   1: [2,28,19,30],  2: [2,29,19,30],  3: [2,30,19,30],  4: [2,31,19,30],
   5: [3, 1,19,30],  6: [3, 2,19,30],  7: [3, 3,19,30],  8: [3, 4,15,30],
   9: [3, 4,19,30], 10: [3, 5,15,30], 11: [3, 5,19,30], 12: [3, 6,19,30],
  13: [3, 7,19,30], 14: [3, 8,19,30], 15: [3, 9,19,30], 16: [3,10,19,30],
  17: [3,11,15,30], 18: [3,11,19,30], 19: [3,12,15,30], 20: [3,12,19,30],
  21: [3,13,19,30], 22: [3,14,19,30], 23: [3,15,19,30], 24: [3,16,19,30],
  25: [3,17,19,30], 26: [3,18,15,30], 27: [3,18,19,30], 28: [3,19,15,30],
  29: [3,20,19,30], 30: [3,21,19,30], 31: [3,22,19,30], 32: [3,23,19,30],
  33: [3,24,19,30], 34: [3,25,19,30], 35: [3,26,15,30], 36: [3,26,19,30],
  37: [3,27,19,30], 38: [3,29,15,30], 39: [3,29,19,30], 40: [3,30,19,30],
  41: [4, 1,19,30], 42: [4, 2,19,30], 43: [4, 3,15,30], 44: [4, 4,15,30],
  45: [4, 4,19,30], 46: [4, 5,19,30], 47: [4, 6,19,30], 48: [4, 7,19,30],
  49: [4, 8,19,30], 50: [4, 9,19,30], 51: [4,10,15,30], 52: [4,10,19,30],
  53: [4,12,19,30], 54: [4,13,19,30], 55: [4,14,19,30], 56: [4,15,19,30],
  57: [4,16,19,30], 58: [4,17,15,30], 59: [4,17,19,30], 60: [4,18,19,30],
  61: [4,20,19,30], 62: [4,21,19,30], 63: [4,22,19,30], 64: [4,23,19,30],
  65: [4,24,15,30], 66: [4,24,19,30], 67: [4,25,19,30], 68: [4,26,19,30],
  69: [4,27,19,30], 70: [4,28,19,30], 71: [4,29,19,30], 72: [4,30,19,30],
  73: [5, 1,19,30], 74: [5, 2,19,30],
};

/* Returns the match start time in UTC milliseconds, or null if unknown */
function matchStartUtcMs(matchNum: number): number | null {
  const entry = MATCH_SCHEDULE[matchNum];
  if (!entry) return null;
  const [month, day, hh, mm] = entry;
  // IST = UTC+5:30 → UTC = IST − 5h30m
  const istMs = Date.UTC(2026, month, day, hh, mm, 0);
  return istMs - (5 * 60 + 30) * 60 * 1000;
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
    if (!isNaN(matchNum)) {
      const lockAt = matchStartUtcMs(matchNum);
      if (lockAt !== null && Date.now() >= lockAt) {
        res.status(423).json({ error: "Match has started — team is locked", locked: true });
        return;
      }
    }
    // 11-player roster guard: never accept a partial save that would
    // overwrite a complete team. Defense in depth — the client also enforces
    // this, but a stale/cached client could still POST a 10-player roster.
    const body = req.body as { selected?: unknown[] } | null;
    const sel  = Array.isArray(body?.selected) ? body!.selected : null;
    if (sel && sel.length !== 11) {
      res.status(400).json({ error: `Roster must have exactly 11 players (received ${sel.length})` });
      return;
    }
    // Don't allow stale client data to overwrite a newer server record.
    // If the existing record is newer (by savedAt) than what's being POSTed,
    // refuse. This prevents stale localStorage from clobbering live updates.
    const incomingSavedAt = (body as any)?.savedAt;
    if (typeof incomingSavedAt === "number") {
      const existing = await dbGet(`team:${u}:${req.params.matchId}`) as { savedAt?: number } | null;
      if (existing?.savedAt && existing.savedAt > incomingSavedAt) {
        res.status(409).json({
          error: "Server has newer team data — refresh and try again",
          serverSavedAt: existing.savedAt,
          clientSavedAt: incomingSavedAt,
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
