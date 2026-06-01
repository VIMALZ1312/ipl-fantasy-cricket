import app, { sessionPool, patchMissingPredResults, restorePub020Teams, recomputePub020Points, fixFinalptsPUB020AndSeason, clearStaleScorePUB040, injectRashidIntoTHAMpub068, recoverPUB068_v2, clearStaleScorePUB200, clearStaleScorePUB201, fixZeroSumPrizePools } from "./app";
import { logger } from "./lib/logger";
import { runBackup } from "./routes/backup";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

app.listen(port, (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");

  // ── One-time startup: patch pred records missing a winner result ─────────────
  patchMissingPredResults(sessionPool).catch(() => {});
  // ── One-time: restore all corrected PUB020 XIs, then recalculate points ──────────
  // Chained: points must recalculate AFTER teams are corrected in the DB.
  // fixZeroSumPrizePools is chained LAST so it re-asserts the corrected season
  // blob AFTER fixFinalptsPUB020AndSeason (the other season:IPL2026 writer),
  // avoiding a last-write-wins race that would silently revert the correction.
  restorePub020Teams(sessionPool)
    .then(() => recomputePub020Points(sessionPool))
    .then(() => fixFinalptsPUB020AndSeason(sessionPool))
    .then(() => fixZeroSumPrizePools(sessionPool))
    .catch(() => {});
  // ── One-time: clear PUB040 score data that was poisoned by prior-encounter bug ──
  clearStaleScorePUB040(sessionPool).catch(() => {});
  // ── One-time: add Rashid Khan as THAM's 11th player in PUB068 (saved with 10) ─
  injectRashidIntoTHAMpub068(sessionPool).catch(() => {});
  // ── One-time: recover PUB068 points wiped by empty CricBuzz fetch (May 04 2026) ─
  recoverPUB068_v2(sessionPool).catch(() => {});
  // ── One-time: clear stale GT:RCB scorecard polluting PUB200 (Qualifier 1) ─────
  clearStaleScorePUB200(sessionPool).catch(() => {});
  // ── One-time: clear stale RR:SRH scorecard polluting PUB201 (Eliminator) ──────
  clearStaleScorePUB201(sessionPool).catch(() => {});
  // (fixZeroSumPrizePools is chained after the PUB020/season writer above.)

  // ── Daily backfill: rebuild season_player_pts at 8am IST (2:30am UTC) ──────
  // Reads only from DB cache (raw_scorecard:* keys) — no CricAPI calls during cron.
  // Falls back gracefully if any match is missing.
  function scheduleDailyBackfill() {
    const now = new Date();
    const next = new Date();
    next.setUTCHours(2, 30, 0, 0); // 8am IST = 2:30am UTC
    if (next <= now) next.setUTCDate(next.getUTCDate() + 1);
    const delay = next.getTime() - now.getTime();
    logger.info({ nextRun: next.toISOString() }, "Daily season pts backfill scheduled");
    setTimeout(async () => {
      logger.info("Running daily season pts backfill...");
      try {
        const r = await fetch(`http://localhost:${port}/api/admin/backfill-season-pts`, {
          method: "POST", headers: { "Content-Type": "application/json" }
        });
        const d: any = await r.json();
        if (r.ok) logger.info({ players: d.players, matches: d.matchesProcessed }, "Daily backfill complete");
        else logger.warn({ error: d.error }, "Daily backfill failed");
      } catch (e: any) {
        logger.warn({ error: e.message }, "Daily backfill error");
      }
      scheduleDailyBackfill(); // schedule next day
    }, delay);
  }
  // DISABLED (tournament over, May 2026): no automatic daily backfill — avoids
  // burning compute on a recurring timer. Re-enable by uncommenting this call.
  // scheduleDailyBackfill();

  // ── Nightly Drive backup: standings + season at 11:30 PM IST (18:00 UTC) ──
  function scheduleNightlyBackup() {
    const now = new Date();
    const next = new Date();
    next.setUTCHours(18, 0, 0, 0); // 11:30 PM IST = 18:00 UTC
    if (next <= now) next.setUTCDate(next.getUTCDate() + 1);
    const delay = next.getTime() - now.getTime();
    logger.info({ nextRun: next.toISOString() }, "Nightly Drive backup scheduled");
    setTimeout(async () => {
      logger.info("Running nightly Drive backup...");
      try {
        const result = await runBackup();
        if (result.success) logger.info({ files: result.files, date: result.date }, "Drive backup complete");
        else logger.warn({ error: result.error, date: result.date }, "Drive backup failed");
      } catch (e: any) {
        logger.warn({ error: e.message }, "Drive backup error");
      }
      scheduleNightlyBackup(); // schedule next day
    }, delay);
  }
  // DISABLED (tournament over, May 2026): no automatic nightly Drive backup —
  // avoids burning compute on a recurring timer. Re-enable by uncommenting.
  // scheduleNightlyBackup();
});
