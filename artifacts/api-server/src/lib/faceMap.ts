// Cricbuzz player face-image map (player name → faceImageId)
// Image URL pattern: https://www.cricbuzz.com/a/img/v1/192x192/i1/c{faceImageId}/.jpg
//
// IMPORTANT: faceImageId ≠ playerId. The scorecard returns playerId; we must
// resolve it to faceImageId via the player profile endpoint, otherwise the
// image URL serves a random unrelated image.
//
// New storage key 'faceMap:cricbuzz:v2' — the old 'faceMap:cricbuzz' row held
// playerIds (wrong) and is intentionally abandoned.
import { Pool } from "pg";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL?.includes("localhost") ? false : { rejectUnauthorized: false },
  max: 2,
});

const KEY = "faceMap:cricbuzz:v2";
const RAPID_KEY = process.env.RAPIDAPI_KEY || "";
const CB_BASE = "https://cricbuzz-cricket.p.rapidapi.com";

let CACHE: Record<string, string> | null = null;
const RESOLVED_PLAYER_IDS = new Set<string>(); // playerIds we've already tried to resolve

async function load(): Promise<Record<string, string>> {
  if (CACHE) return CACHE;
  try {
    const res = await pool.query("SELECT data FROM ipl_store WHERE key = $1", [KEY]);
    CACHE = (res.rows[0]?.data as Record<string, string>) || {};
  } catch {
    CACHE = {};
  }
  return CACHE;
}

async function save(map: Record<string, string>): Promise<void> {
  await pool.query(
    `INSERT INTO ipl_store (key, data, updated_at) VALUES ($1, $2::jsonb, NOW())
     ON CONFLICT (key) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()`,
    [KEY, JSON.stringify(map)]
  );
}

// Resolve a Cricbuzz playerId → faceImageId via the profile endpoint.
async function fetchFaceImageId(playerId: string): Promise<string | null> {
  if (!RAPID_KEY) return null;
  try {
    const res = await fetch(`${CB_BASE}/stats/v1/player/${playerId}`, {
      headers: { "x-rapidapi-key": RAPID_KEY, "x-rapidapi-host": "cricbuzz-cricket.p.rapidapi.com" },
    });
    if (!res.ok) { console.log(`[FACE] profile ${playerId} HTTP ${res.status}`); return null; }
    const data: any = await res.json();
    const fid = data?.faceImageId ?? data?.image_id ?? null;
    return fid ? String(fid) : null;
  } catch (e: any) {
    console.error(`[FACE] profile ${playerId}`, e.message);
    return null;
  }
}

// Given a list of {playerId, name} pairs from a scorecard, look up each player's
// real faceImageId (one HTTP call per *new* player) and persist the mapping.
// Fire-and-forget; safe to call without await.
export async function enrichFaceMap(players: Array<{ id: string; name: string }>): Promise<void> {
  const map = await load();
  const todo = players.filter(p => p.id && p.name && !RESOLVED_PLAYER_IDS.has(p.id) && !map[p.name]);
  if (todo.length === 0) return;
  let added = 0;
  for (const { id, name } of todo) {
    RESOLVED_PLAYER_IDS.add(id);
    const fid = await fetchFaceImageId(id);
    if (fid && map[name] !== fid) { map[name] = fid; added++; }
  }
  if (added > 0) {
    try {
      await save(map);
      console.log(`[FACE] +${added} faceImageId(s) (total ${Object.keys(map).length})`);
    } catch (e: any) {
      console.error("[FACE save]", e.message);
    }
  }
}

// Legacy entry point: callers used to pass {name: playerId}. Convert to enrich shape.
export async function mergeFaceMap(updates: Record<string, string>): Promise<void> {
  const players = Object.entries(updates).filter(([n, id]) => n && id).map(([name, id]) => ({ id, name }));
  if (players.length === 0) return;
  return enrichFaceMap(players);
}

export async function getFaceMap(): Promise<Record<string, string>> {
  return await load();
}

// Cricbuzz player search: 1 call per name, returns faceImageId directly.
// Picks the best match by simple name-similarity.
async function searchFaceImageId(name: string): Promise<string | null> {
  if (!RAPID_KEY || !name) return null;
  try {
    const res = await fetch(`${CB_BASE}/stats/v1/player/search?plrN=${encodeURIComponent(name)}`, {
      headers: { "x-rapidapi-key": RAPID_KEY, "x-rapidapi-host": "cricbuzz-cricket.p.rapidapi.com" },
    });
    if (!res.ok) { console.log(`[FACE] search "${name}" HTTP ${res.status}`); return null; }
    const data: any = await res.json();
    const list: any[] = data?.player || [];
    if (list.length === 0) return null;
    // Prefer an exact (case-insensitive) match; otherwise first result.
    const lc = name.toLowerCase();
    const exact = list.find(p => (p?.name || "").toLowerCase() === lc);
    const pick = exact || list[0];
    const fid = pick?.faceImageId ?? null;
    return fid ? String(fid) : null;
  } catch (e: any) {
    console.error(`[FACE] search "${name}"`, e.message);
    return null;
  }
}

// Bulk backfill: for every name not already in the map, call player search and persist.
// Returns counts so the admin UI can show progress. Throttled at 3 concurrent + 250ms gap.
export async function backfillFaceMapByName(names: string[]): Promise<{ added: number; skipped: number; failed: number; total: number }> {
  const map = await load();
  const todo = names.filter(n => n && !map[n]);
  let added = 0, failed = 0;
  const CONCURRENCY = 3;
  for (let i = 0; i < todo.length; i += CONCURRENCY) {
    const batch = todo.slice(i, i + CONCURRENCY);
    const results = await Promise.all(batch.map(n => searchFaceImageId(n).then(fid => ({ n, fid }))));
    for (const { n, fid } of results) {
      if (fid) { map[n] = fid; added++; } else { failed++; }
    }
    if (i + CONCURRENCY < todo.length) await new Promise(r => setTimeout(r, 250));
  }
  if (added > 0) {
    try { await save(map); } catch (e: any) { console.error("[FACE backfill save]", e.message); }
  }
  console.log(`[FACE] backfill: scanned=${names.length} new=${todo.length} added=${added} failed=${failed}`);
  return { added, skipped: names.length - todo.length, failed, total: Object.keys(map).length };
}

// Admin: wipe the cached map (in-memory + DB). Useful when the stored data is corrupt.
export async function resetFaceMap(): Promise<number> {
  CACHE = {};
  RESOLVED_PLAYER_IDS.clear();
  try {
    const r = await pool.query("DELETE FROM ipl_store WHERE key = $1", [KEY]);
    return r.rowCount || 0;
  } catch { return 0; }
}
