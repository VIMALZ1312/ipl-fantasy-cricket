---
name: Fantasy cricket zero-sum prize pools
description: How season profit must balance to ₹0 and why match-id ordering must use chronoMid, not raw numbers
---

# Season profit must sum to ₹0 (zero-sum money model)

The Season tab profit column = prizes won − entry fees owed, and across all
owners it MUST total ₹0. Money model: every owner owes the entry fee for every
match from their first-joined match onward (chronological), even no-shows. The
full pool is paid to winners.

**The pool size for a match is keyed off owners OBLIGATED (in the league that
match), not owners who showed up.** A post-lock match always pays the fixed
6-player pool [30,15,10,5,0,0]=₹60 even if someone is a no-show (the absentee
gets ₹0 but still owes ₹10). A pre-lock match (only 5 owners existed) pays the
5-player pool [25,15,10,0,0]=₹50.

## Match ids are NOT chronological — always classify era with chronoMid()
**Why:** Sentinel mid 999 (Apr 19 PBKS vs LSG) sorts numerically huge but is
chronologically BEFORE the 6-player lock. Mids 48/57/62 are numerically < the
lock mid (68) but chronologically AFTER it. A raw `matchId >= SEASON_LOCK_MID`
compare misclassifies all four, picking the wrong pool size and breaking
zero-sum (was −₹20).
**How to apply:** Any era / lock / pool-size decision keyed on a match id must
use `chronoMid(id) >= chronoMid(SEASON_LOCK_MID)`, never the raw number. The
chronological order map (chronoMid) is the single source of truth for "before
vs after" across this app (also used for first-joined fee obligation).

## Two prize-recompute paths must stay in lockstep
**Why:** The Season tab recomputes `_prizeAmt`/`_teamCount` in TWO places: the
single-match sync (`updateSeasonStatsFromLeague`) AND the "Lightning" full
rebuild (scans `/api/leagues/all`, rebuilds every match from scratch). The
Lightning button is NOT incremental — it rewrites all past matches' prizes. The
single-match path was fixed to use chronoMid but the full-rebuild path was
missed, so every Lightning click re-corrupted mids 999/48/57/62 and undid the
one-shot migration. A data-only migration cannot survive a code path that keeps
recomputing wrong.
**How to apply:** Fix the COMPUTATION, not just the stored data. Any change to
pool-era / team-count logic must be applied to BOTH recompute paths identically.

## Startup migration race rule
**Why:** Startup one-shots are fire-and-forget (`.catch(()=>{})`, no await), so
they run concurrently. Two migrations that write the SAME key with conflicting
intent can interleave: the superseded one can overwrite the corrected value
AFTER the new one's idempotency marker is already written, making the bad value
permanent on a fresh restore.
**How to apply:** When a new migration supersedes an old one on the same data,
STOP invoking the old one (remove its startup call) rather than relying on
textual ordering. Server-side win-forecast reads stored `_prizeAmt` first, so
correcting the persisted season data is what actually fixes displayed numbers.

## Concurrent season writers must be chained, not fired in parallel
**Why:** Multiple startup tasks do read-modify-write of the WHOLE
`season:IPL2026` JSON blob (e.g. `fixFinalptsPUB020AndSeason` and
`fixZeroSumPrizePools`). Fired in parallel, the one that finishes last with a
stale snapshot overwrites the other's edits (last-write-wins) — this silently
reverts a correction every restart and looks like "the fix didn't stick".
**How to apply:** Any startup task that corrects the season blob must be CHAINED
(`.then(...)`) AFTER every other season-blob writer so it reads the freshest
data and writes last. The corrective migration goes at the END of the chain.

## Prod DB is read-only from agent tooling — fix prod via startup migration
**Why:** `executeSql({environment:"production"})` rejects writes ("production is
read-only"). The only thing that can write prod data is the deployed server
itself. So a one-shot in-sandbox data patch CANNOT repair production.
**How to apply:** To correct already-saved production data, make the deployed
server do it: a self-healing startup migration (runs every boot, writes only
when a value is actually wrong) that the user deploys via Publish. Self-healing
(not one-shot) also survives any future re-corruption automatically.
