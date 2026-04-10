import { Router } from "express";
import { Pool } from "pg";

const router = Router();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL?.includes("localhost") ? false : { rejectUnauthorized: false },
  max: 2,
});

async function dbGet(key: string): Promise<any | null> {
  try {
    const res = await pool.query("SELECT data FROM ipl_store WHERE key = $1", [key]);
    return res.rows[0]?.data ?? null;
  } catch { return null; }
}

async function dbGetAll(pattern: string): Promise<Record<string, any>> {
  try {
    const res = await pool.query(
      "SELECT key, data FROM ipl_store WHERE key LIKE $1 ORDER BY updated_at DESC",
      [pattern]
    );
    const result: Record<string, any> = {};
    for (const row of res.rows) result[row.key] = row.data;
    return result;
  } catch { return {}; }
}

function getISTDate(): string {
  const now = new Date();
  const ist = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().split("T")[0];
}

async function uploadToDrive(filename: string, content: unknown): Promise<string | null> {
  try {
    const { ReplitConnectors } = await import("@replit/connectors-sdk");
    const connectors = new ReplitConnectors();
    const jsonStr = JSON.stringify(content, null, 2);

    // Step 1: Create file metadata → get fileId
    const metaRes = await connectors.proxy("google-drive", "/drive/v3/files", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: filename, mimeType: "application/json" }),
    });
    const metaData: any = await metaRes.json();
    const fileId: string = metaData.id;
    if (!fileId) {
      console.error("[Backup] Drive create failed:", JSON.stringify(metaData));
      return null;
    }

    // Step 2: Upload content via media upload
    const uploadRes = await connectors.proxy(
      "google-drive",
      `/upload/drive/v3/files/${fileId}?uploadType=media`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: jsonStr,
      }
    );
    const uploadData: any = await uploadRes.json();
    const finalId: string = uploadData.id || fileId;
    console.log(`[Backup] ✓ ${filename} → Drive ID ${finalId}`);
    return finalId;
  } catch (e: any) {
    console.error("[Backup] Drive upload error:", e.message);
    return null;
  }
}

export async function runBackup(): Promise<{ success: boolean; files: string[]; date: string; error?: string }> {
  const date = getISTDate();
  const files: string[] = [];
  const errors: string[] = [];

  try {
    // ── 1. Season backup ─────────────────────────────────────────────────────
    const [seasonData, seasonPts] = await Promise.all([
      dbGet("season:IPL2026"),
      dbGet("season_player_pts:IPL2026"),
    ]);

    if (seasonData || seasonPts) {
      const payload = {
        backedUpAt: new Date().toISOString(),
        dateIST: date,
        season: seasonData,
        playerPoints: seasonPts,
      };
      const fn = `IPL2026_season_${date}.json`;
      const id = await uploadToDrive(fn, payload);
      if (id) files.push(fn);
      else errors.push("season upload failed");
    }

    // ── 2. Standings backup (all leagues + scores) ───────────────────────────
    const [leagues, scores] = await Promise.all([
      dbGetAll("league:%"),
      dbGetAll("score:%"),
    ]);

    if (Object.keys(leagues).length > 0) {
      const payload = {
        backedUpAt: new Date().toISOString(),
        dateIST: date,
        leagues,
        scores,
      };
      const fn = `IPL2026_standings_${date}.json`;
      const id = await uploadToDrive(fn, payload);
      if (id) files.push(fn);
      else errors.push("standings upload failed");
    }

    const success = files.length > 0;
    return { success, files, date, ...(errors.length ? { error: errors.join("; ") } : {}) };
  } catch (e: any) {
    console.error("[Backup] runBackup error:", e.message);
    return { success: false, files, date, error: e.message };
  }
}

// POST /backup/drive — manual trigger, ADIPOLYGON only
router.post("/backup/drive", async (req, res) => {
  const username = (req.session as any)?.username;
  if (username !== "ADIPOLYGON") {
    return res.status(403).json({ error: "Admin only" });
  }
  const result = await runBackup();
  return res.json(result);
});

export default router;
