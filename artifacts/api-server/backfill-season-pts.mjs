// ─────────────────────────────────────────────────────────────────────────────
// backfill-season-pts.mjs
// Run ONCE in Replit Shell: node backfill-season-pts.mjs
// Fetches all IPL 2026 scorecards from CricAPI, calculates fantasy points
// using the same scoring engine as the app, stores in DB.
// ─────────────────────────────────────────────────────────────────────────────

import pg from "pg";
const { Pool } = pg;

const KEY  = process.env.CRICAPI_KEY;
const BASE = "https://api.cricapi.com/v1";
const DB   = new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });

if (!KEY) { console.error("❌ CRICAPI_KEY not set"); process.exit(1); }

// ── Same calcPts engine as the frontend ──────────────────────────────────────
function calcPts(stats) {
  if (!stats) return 0;
  let pts = 0;
  const runs  = stats.r  ?? 0;
  const balls = stats.b  ?? 0;
  const fours = stats["4s"] ?? 0;
  const sixes = stats["6s"] ?? 0;
  const isOut = stats.out ?? false;
  const sr    = stats.sr ?? null;
  const wickets = stats.w ?? 0;
  const overs   = stats.ov ?? 0;
  const eco     = stats.eco ?? null;
  const maidens = stats.m ?? 0;
  const lbw     = stats.lb ?? 0;
  const catches = stats.ct ?? 0;
  const stump   = stats.st ?? 0;

  // Playing XI bonus
  pts += 4;

  // Batting
  const didBat = runs > 0 || balls > 0;
  if (didBat) {
    pts += runs;
    pts += fours * 4;
    pts += sixes * 6;
    const ms = runs >= 100 ? 16 : runs >= 75 ? 12 : runs >= 50 ? 8 : runs >= 25 ? 4 : 0;
    pts += ms;
    if (runs === 0 && isOut) pts -= 2;
    const useSR = balls >= 10 ? (sr !== null ? sr : (balls > 0 ? runs / balls * 100 : 0)) : null;
    if (useSR !== null) {
      const sp = useSR >= 170 ? 6 : useSR > 150 ? 4 : useSR >= 130 ? 2 : useSR < 50 ? -6 : useSR < 60 ? -4 : useSR < 70 ? -2 : 0;
      pts += sp;
    }
  }

  // Bowling
  const didBowl = wickets > 0 || overs > 0;
  if (didBowl) {
    pts += wickets * 30;
    pts += lbw * 8;
    const haul = wickets >= 5 ? 12 : wickets >= 4 ? 8 : wickets >= 3 ? 4 : 0;
    pts += haul;
    pts += maidens * 12;
    if (eco !== null) {
      const ep = eco < 5 ? 6 : eco < 6 ? 4 : eco <= 7 ? 2 : eco > 12 ? -6 : eco > 11 ? -4 : eco >= 10 ? -2 : 0;
      pts += ep;
    }
  }

  // Fielding
  pts += catches * 8;
  if (catches >= 3) pts += 4;
  pts += stump * 12;

  return pts;
}

// ── Parse scorecard innings into player stats map ────────────────────────────
function parseScorecard(scorecard) {
  const players = {};
  for (const inn of (scorecard || [])) {
    // Batting
    for (const b of (inn.batting || [])) {
      const name = b.batsman?.name || ""; if (!name) continue;
      const existing = players[name] || {};
      const dis = (b.dismissal || "").toLowerCase();
      players[name] = {
        ...existing,
        r: b.r ?? 0, b: b.b ?? 0, "4s": b["4s"] ?? 0, "6s": b["6s"] ?? 0,
        sr: b.sr ?? 0, out: dis && dis !== "not out" && dis !== "",
        ov: existing.ov ?? 0, w: existing.w ?? 0, eco: existing.eco ?? 0,
        m: existing.m ?? 0, lb: existing.lb ?? 0, ct: existing.ct ?? 0, st: existing.st ?? 0,
      };
      // LBW/Bowled credit to bowler
      if ((dis === "lbw" || dis === "bowled") && b.bowler?.name) {
        const bn = b.bowler.name;
        const bp = players[bn] || {};
        players[bn] = { ...bp, lb: (bp.lb || 0) + 1 };
      }
      // Catch credit
      if (dis.includes("catch") && b.catcher?.name) {
        const fn = b.catcher.name;
        const fp = players[fn] || {};
        players[fn] = { ...fp, ct: (fp.ct || 0) + 1 };
      }
      // Stumping credit
      if (dis.includes("stump") && b.catcher?.name) {
        const fn = b.catcher.name;
        const fp = players[fn] || {};
        players[fn] = { ...fp, st: (fp.st || 0) + 1 };
      }
    }
    // Bowling
    for (const bw of (inn.bowling || [])) {
      const name = bw.bowler?.name || ""; if (!name) continue;
      const existing = players[name] || {};
      players[name] = {
        ...existing,
        ov: bw.o ?? 0, w: bw.w ?? 0, eco: bw.eco ?? 0, m: bw.m ?? 0,
        r: existing.r ?? 0, b: existing.b ?? 0, "4s": existing["4s"] ?? 0,
        "6s": existing["6s"] ?? 0, sr: existing.sr ?? 0, out: existing.out ?? false,
        lb: existing.lb ?? 0, ct: existing.ct ?? 0, st: existing.st ?? 0,
      };
    }
  }
  return players;
}

// ── sleep helper to avoid rate limits ───────────────────────────────────────
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ── DB helpers ───────────────────────────────────────────────────────────────
async function dbGet(key) {
  const r = await DB.query("SELECT data FROM ipl_store WHERE key=$1", [key]);
  return r.rows[0]?.data ?? null;
}
async function dbSet(key, data) {
  await DB.query(
    `INSERT INTO ipl_store(key,data,updated_at) VALUES($1,$2,NOW())
     ON CONFLICT(key) DO UPDATE SET data=$2, updated_at=NOW()`,
    [key, data]
  );
}

async function main() {
  console.log("── IPL 2026 Season Points Backfill ─────────────────────────");

  // ── Step 1: Find IPL 2026 series ID ──────────────────────────────────────
  console.log("\n[1] Finding IPL 2026 series ID...");
  const seriesRes = await fetch(`${BASE}/series?apikey=${KEY}&search=Indian+Premier+League+2026`);
  const seriesData = await seriesRes.json();
  if (seriesData.status !== "success") {
    // Try without search filter and find manually
    const allSeries = await fetch(`${BASE}/series?apikey=${KEY}`);
    const allData = await allSeries.json();
    console.log("Series search status:", allData.status, "| Trying to find IPL 2026 in list...");
    const ipl = (allData.data || []).find(s =>
      (s.name || "").toLowerCase().includes("indian premier") &&
      (s.name || "").includes("2026")
    );
    if (!ipl) { console.error("❌ Could not find IPL 2026 series. Available:", (allData.data||[]).map(s=>s.name).slice(0,5)); process.exit(1); }
    console.log("✓ Found:", ipl.name, "| ID:", ipl.id);
    seriesData.data = [ipl];
  }

  const iplSeries = (seriesData.data || []).find(s =>
    (s.name || "").toLowerCase().includes("indian premier")
  );
  if (!iplSeries) { console.error("❌ IPL 2026 not found in series list"); process.exit(1); }
  console.log("✓ Series:", iplSeries.name, "| ID:", iplSeries.id);
  await sleep(1000);

  // ── Step 2: Get all match IDs from series ────────────────────────────────
  console.log("\n[2] Fetching match list for series...");
  const infoRes = await fetch(`${BASE}/series_info?apikey=${KEY}&id=${iplSeries.id}`);
  const infoData = await infoRes.json();
  if (infoData.status !== "success") { console.error("❌ series_info failed:", infoData.status); process.exit(1); }

  const matchList = (infoData.data?.matchList || [])
    .filter(m => m.matchType === "T20" || !m.matchType); // only T20 matches
  console.log(`✓ Found ${matchList.length} matches in series`);
  await sleep(1000);

  // ── Step 3: Load any already-stored scorecards from DB ───────────────────
  console.log("\n[3] Loading cached scorecards from DB...");
  const totals = {}; // playerName → totalPts
  let matchesProcessed = 0;

  for (const match of matchList) {
    const matchId = match.id;
    const matchName = match.name || matchId;

    // Check DB cache first — raw_scorecard:{matchId}
    let players = null;
    const cached = await dbGet(`raw_scorecard:${matchId}`);
    if (cached?.players && Object.keys(cached.players).length > 0) {
      players = cached.players;
      console.log(`  [cache] ${matchName}`);
    } else {
      // Fetch from CricAPI
      await sleep(500);
      console.log(`  [fetch] ${matchName}...`);
      const scRes = await fetch(`${BASE}/match_scorecard?apikey=${KEY}&id=${matchId}`);
      const scData = await scRes.json();
      if (scData.status !== "success") {
        console.log(`         ⚠ skipped (${scData.status})`);
        continue;
      }
      const scorecard = scData.data?.scorecard || [];
      if (scorecard.length === 0) { console.log("         ⚠ no scorecard yet"); continue; }
      players = parseScorecard(scorecard);
      // Cache to DB
      await dbSet(`raw_scorecard:${matchId}`, { players, matchStatus: "Complete", savedAt: Date.now() });
    }

    // Accumulate fantasy points
    let playersInMatch = 0;
    for (const [name, stats] of Object.entries(players)) {
      if (!name || typeof stats !== "object") continue;
      const pts = calcPts(stats);
      totals[name] = (totals[name] || 0) + pts;
      playersInMatch++;
    }
    matchesProcessed++;
    console.log(`         ✓ ${playersInMatch} players scored`);
  }

  // ── Step 4: Store totals in DB ────────────────────────────────────────────
  console.log(`\n[4] Storing totals for ${Object.keys(totals).length} players across ${matchesProcessed} matches...`);
  await dbSet("season_player_pts:IPL2026", {
    totals,
    matchesProcessed,
    updatedAt: Date.now(),
  });

  // Print top 10
  const top10 = Object.entries(totals)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);
  console.log("\nTop 10 players by total fantasy pts:");
  top10.forEach(([name, pts], i) => console.log(`  ${i+1}. ${name}: ${pts} pts`));
  console.log("\n✓ Done. Now restart the server and the team picker will show pts.");

  await DB.end();
}

main().catch(e => { console.error("Error:", e.message); process.exit(1); });
