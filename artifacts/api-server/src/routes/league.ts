import { Router, type IRouter } from "express";
import { Pool } from "pg";
import { mergeFaceMap } from "../lib/faceMap";

const router: IRouter = Router();

// ── PostgreSQL connection pool ──────────────────────────────────────────────
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL?.includes("localhost") ? false : { rejectUnauthorized: false },
  max: 5,
});

// ── Cricbuzz fallback helpers ─────────────────────────────────────────────────
// Used in store-scorecard, refresh-stale, and backfill-season-pts to crosscheck
// CricAPI player stats against Cricbuzz and swap when the point diff > 4.
const RAPID_KEY = () => process.env.RAPIDAPI_KEY || "";
const CB_BASE   = "https://cricbuzz-cricket.p.rapidapi.com";

const TEAM_NAME_TO_CODE: Record<string, string> = {
  "royal challengers": "RCB",
  "sunrisers":         "SRH",
  "mumbai indians":    "MI",
  "kolkata knight":    "KKR",
  "chennai super":     "CSK",
  "rajasthan royals":  "RR",
  "gujarat titans":    "GT",
  "punjab kings":      "PBKS",
  "kings xi":          "PBKS",
  "delhi capitals":    "DC",
  "lucknow super":     "LSG",
};

const CB_SHORT: Record<string, string[]> = {
  RCB:  ["RCB","Royal Challengers"],
  SRH:  ["SRH","Sunrisers"],
  MI:   ["MI","Mumbai Indians"],
  KKR:  ["KKR","Kolkata Knight"],
  CSK:  ["CSK","Chennai Super Kings"],
  RR:   ["RR","Rajasthan Royals"],
  GT:   ["GT","Gujarat Titans"],
  PBKS: ["PBKS","Punjab Kings"],
  DC:   ["DC","Delhi Capitals"],
  LSG:  ["LSG","Lucknow Super Giants"],
};

function extractTeamCodes(matchName: string): [string, string] | null {
  const parts = matchName.toLowerCase().split(" vs ");
  if (parts.length < 2) return null;
  const resolve = (s: string) => {
    for (const [k, v] of Object.entries(TEAM_NAME_TO_CODE)) {
      if (s.includes(k)) return v;
    }
    return null;
  };
  const t1 = resolve(parts[0]);
  const t2 = resolve(parts[1].split(",")[0].trim());
  return t1 && t2 ? [t1, t2] : null;
}

function cbMatchTeam(name: string, code: string): boolean {
  return (CB_SHORT[code] || []).some(k => name.toLowerCase().includes(k.toLowerCase()));
}

function findCBName(target: string, cbPool: Record<string, any>): string | null {
  if (cbPool[target]) return target;
  const tl = target.toLowerCase();
  for (const k of Object.keys(cbPool)) { if (k.toLowerCase() === tl) return k; }
  const tail = tl.split(" ").slice(-1)[0];
  for (const k of Object.keys(cbPool)) {
    if (k.toLowerCase().split(" ").slice(-1)[0] === tail) return k;
  }
  return null;
}

function miniPtsL(s: any): number {
  if (!s) return 0;
  let p = 4;
  const r = s.r || 0, b = s.b || 0;
  p += r + (s["4s"] || 0) * 4 + (s["6s"] || 0) * 6;
  if      (r >= 100) p += 16;
  else if (r >=  75) p += 12;
  else if (r >=  50) p +=  8;
  else if (r >=  25) p +=  4;
  if (s.out && r === 0) p -= 2;
  if (b >= 10) {
    const sr = s.sr || (b > 0 ? (r / b) * 100 : 0);
    if      (sr >= 170) p += 6; else if (sr >= 150) p += 4; else if (sr >= 130) p += 2;
    else if (sr <   50) p -= 6; else if (sr <   60) p -= 4; else if (sr <   70) p -= 2;
  }
  const w = s.w || 0;
  p += w * 30 + (s.lb || 0) * 8;
  if      (w >= 5) p += 12;
  else if (w >= 4) p +=  8;
  else if (w >= 3) p +=  4;
  p += (s.m || 0) * 12;
  const ov = s.ov || 0;
  if (ov >= 2) {
    const eco = s.eco || 0;
    if      (eco <=  5) p += 6; else if (eco <=  6) p += 4; else if (eco <=  7) p += 2;
    else if (eco >= 12) p -= 6; else if (eco >= 11) p -= 4; else if (eco >=  9) p -= 2;
  }
  const ct = s.ct || 0;
  p += ct * 8 + (ct >= 3 ? 4 : 0) + (s.st || 0) * 12;
  return p;
}

// Fetch Cricbuzz scorecard for t1 vs t2 (recent matches only), returns parsed players or null
async function fetchCBScorecard(t1: string, t2: string): Promise<Record<string, any> | null> {
  const rk = RAPID_KEY(); if (!rk) return null;
  try {
    const hdrs = { "X-RapidAPI-Key": rk, "X-RapidAPI-Host": "cricbuzz-cricket.p.rapidapi.com" };

    function findInFeed(feed: any): number | null {
      for (const tm of (feed.typeMatches || [])) {
        for (const sm of (tm.seriesMatches || [])) {
          const sw = sm.seriesAdWrapper;
          if (!sw || !(sw.seriesName || "").toLowerCase().includes("premier league")) continue;
          for (const m of (sw.matches || [])) {
            const mi = m.matchInfo; if (!mi) continue;
            const n1 = mi.team1?.teamSName || mi.team1?.teamName || "";
            const n2 = mi.team2?.teamSName || mi.team2?.teamName || "";
            if ((cbMatchTeam(n1, t1) && cbMatchTeam(n2, t2)) ||
                (cbMatchTeam(n1, t2) && cbMatchTeam(n2, t1))) return mi.matchId;
          }
        }
      }
      return null;
    }

    const recentRes = await fetch(`${CB_BASE}/matches/v1/recent`, { headers: hdrs });
    if (!recentRes.ok) return null;
    const cbMatchId = findInFeed(await recentRes.json());
    if (!cbMatchId) return null;

    const scRes = await fetch(`${CB_BASE}/mcenter/v1/${cbMatchId}/scard`, { headers: hdrs });
    if (!scRes.ok) return null;
    const sc: any = await scRes.json();

    const blank = { r:0,b:0,"4s":0,"6s":0,sr:0,out:false,ov:0,w:0,eco:0,m:0,lb:0,ct:0,st:0 };
    const players: Record<string, any> = {};
    const faceUpdates: Record<string, string> = {};

    function cbShortToFull(short: string, scard: any[]): string | null {
      const sl = short.toLowerCase().trim();
      for (const inn of scard) {
        for (const row of [...(inn.batsman || []), ...(inn.bowler || [])]) {
          const full = (row.name || "").toLowerCase();
          if (full === sl || full.split(" ").slice(-1)[0] === sl.split(" ").slice(-1)[0]) return row.name || null;
        }
      }
      return null;
    }

    const scorecard: any[] = sc.scorecard || [];
    for (const inn of scorecard) {
      for (const bat of (inn.batsman || [])) {
        const name = bat.name || ""; if (!name) continue;
        if (bat.id) faceUpdates[name] = String(bat.id);
        const outdec = (bat.outdec || "").trim();
        const isOut  = outdec && outdec.toLowerCase() !== "not out";
        players[name] = { ...blank, ...(players[name] || {}),
          r: bat.runs ?? 0, b: bat.balls ?? 0,
          "4s": bat.fours ?? 0, "6s": bat.sixes ?? 0,
          sr: parseFloat(bat.strkrate) || 0, out: !!isOut };
        if (!isOut) continue;
        const ol = outdec.toLowerCase();
        if (ol.startsWith("c ") && !ol.startsWith("c & b") && !ol.startsWith("c&b")) {
          const m = outdec.match(/^c\s+(.+?)\s+b\s+/i);
          if (m) { const fn = cbShortToFull(m[1].trim(), scorecard) || m[1].trim(); const fp = players[fn] || {}; players[fn] = { ...blank, ...fp, ct: (fp.ct || 0) + 1 }; }
        } else if (ol.startsWith("st ")) {
          const m = outdec.match(/^st\s+(.+?)\s+b\s+/i);
          if (m) { const fn = cbShortToFull(m[1].trim(), scorecard) || m[1].trim(); const fp = players[fn] || {}; players[fn] = { ...blank, ...fp, st: (fp.st || 0) + 1 }; }
        } else if (ol.startsWith("lbw") || ol.startsWith("b ")) {
          const m = outdec.match(/\bb\s+(.+)$/i);
          if (m) { const fn = cbShortToFull(m[1].trim(), scorecard) || m[1].trim(); const fp = players[fn] || {}; players[fn] = { ...blank, ...fp, lb: (fp.lb || 0) + 1 }; }
        }
      }
      for (const bwl of (inn.bowler || [])) {
        const name = bwl.name || ""; if (!name) continue;
        if (bwl.id) faceUpdates[name] = String(bwl.id);
        const prev = players[name] || {};
        players[name] = { ...blank, ...prev,
          ov: parseFloat(bwl.overs) || 0, w: bwl.wickets ?? 0,
          eco: parseFloat(bwl.economy) || 0, m: bwl.maidens ?? 0 };
      }
    }

    mergeFaceMap(faceUpdates).catch(() => {});
    return Object.keys(players).length > 0 ? players : null;
  } catch (e: any) {
    console.error("[CB admin fallback]", e.message);
    return null;
  }
}

// Merge CricAPI players with Cricbuzz — swap any player where pts diff > 4
function mergeCBPlayers(caPlayers: Record<string, any>, cbPlayers: Record<string, any>): { players: Record<string, any>; swaps: number } {
  const players = { ...caPlayers };
  let swaps = 0;
  for (const name of Object.keys(players)) {
    const cbKey = findCBName(name, cbPlayers);
    if (!cbKey) continue;
    const ptsA = miniPtsL(players[name]);
    const ptsB = miniPtsL(cbPlayers[cbKey]);
    if (Math.abs(ptsA - ptsB) > 4) {
      console.log(`[CB admin] ${name}: CricAPI=${ptsA} CB=${ptsB} → using Cricbuzz`);
      players[name] = cbPlayers[cbKey];
      swaps++;
    }
  }
  return { players, swaps };
}

// ── Bootstrap: create table once if it doesn't exist ───────────────────────
const ready: Promise<void> = pool
  .query(`
    CREATE TABLE IF NOT EXISTS ipl_store (
      key        TEXT PRIMARY KEY,
      data       JSONB        NOT NULL,
      updated_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
    )
  `)
  .then(() => { /* table ready */ })
  .catch((err) => { console.error("ipl_store table init failed:", err.message); });

// ── Helpers ─────────────────────────────────────────────────────────────────

async function dbGet(key: string): Promise<Record<string, unknown> | null> {
  await ready;
  const res = await pool.query("SELECT data FROM ipl_store WHERE key = $1", [key]);
  return (res.rows[0]?.data as Record<string, unknown>) ?? null;
}

async function dbSet(key: string, data: unknown): Promise<void> {
  await ready;
  await pool.query(
    `INSERT INTO ipl_store (key, data, updated_at)
     VALUES ($1, $2::jsonb, NOW())
     ON CONFLICT (key) DO UPDATE
       SET data = EXCLUDED.data, updated_at = NOW()`,
    [key, JSON.stringify(data)]
  );
}

// ── League endpoints ─────────────────────────────────────────────────────────

router.get("/league/:code", async (req, res) => {
  try {
    const code = req.params.code.toUpperCase().trim();
    const lg   = await dbGet(`league:${code}`);
    if (!lg) { res.status(404).json({ error: "League not found" }); return; }
    res.json(lg);
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

// ── Server-side team corrections (survive any client-side overwrite) ─────────
// Keyed by "leagueCode:ownerName". Applied on every POST before persisting.
// Add an entry here whenever a client sync bug causes a known wrong selection.
// Each entry may have: remove/add (player swap), setCaptain, setVC.
const TEAM_CORRECTIONS: Record<string, {
  remove?: string;
  add?: Record<string, unknown>;
  setCaptain?: string;
  setVC?: string;
}[]> = {
  "PUB020:ADIPOLYGON": [
    {
      remove: "Josh Hazlewood",
      add:    { c: 9.5, n: "Philip Salt", r: "WK", os: true, team: "RCB" },
    },
    {
      remove: "Romario Shepherd",
      add:    { c: 10.5, n: "Jasprit Bumrah", r: "BWL", os: false, team: "MI" },
    },
    {
      remove: "Jitesh Sharma",
      add:    { c: 9.5, n: "Tim David", r: "AR", os: true, team: "RCB" },
    },
  ],
  // RAM's league entry had stale data (Hazlewood + Hardik) vs their saved team (Jacob Duffy + Krunal)
  "PUB020:RAM": [
    {
      remove: "Josh Hazlewood",
      add:    { c: 7, n: "Jacob Duffy", r: "BWL", os: true, team: "RCB" },
    },
    {
      remove: "Hardik Pandya",
      add:    { c: 9, n: "Krunal Pandya", r: "AR", os: false, team: "RCB" },
    },
  ],
  // THAM's league entry had Hazlewood instead of Jacob Duffy, and captain/VC were swapped
  "PUB020:THAM": [
    {
      remove: "Josh Hazlewood",
      add:    { c: 7, n: "Jacob Duffy", r: "BWL", os: true, team: "RCB" },
    },
    { setCaptain: "Rohit Sharma", setVC: "Virat Kohli" },
  ],
};

function applyTeamCorrections(code: string, teams: any[]): any[] {
  return teams.map(t => {
    const key = `${code}:${t.ownerName}`;
    const corrections = TEAM_CORRECTIONS[key];
    if (!corrections?.length) return t;
    let sel: any[] = t.selected ?? [];
    let captain = t.captain;
    let vc = t.vc;
    for (const { remove, add, setCaptain, setVC } of corrections) {
      if (remove && add) {
        if (sel.some((p: any) => p.n === remove)) {
          sel = sel.map((p: any) => p.n === remove ? add : p);
        }
      }
      if (setCaptain) captain = setCaptain;
      if (setVC) vc = setVC;
    }
    return { ...t, selected: sel, captain, vc };
  });
}

router.post("/league/:code", async (req, res) => {
  try {
    const code = req.params.code.toUpperCase().trim();
    const lg   = req.body as { code?: string; matchId?: number; teams?: any[] };
    if (!lg || !lg.code) { res.status(400).json({ error: "Invalid league data" }); return; }

    const existing = await dbGet(`league:${code}`) as typeof lg | null;

    if (existing?.teams) {
      const merged = [...existing.teams];
      (lg.teams ?? []).forEach(t => {
        const idx = merged.findIndex(e => e.ownerName === t.ownerName);
        if (idx >= 0) merged[idx] = t; else merged.push(t);
      });
      lg.teams = merged;
    }

    // ── Golden record: always source selected/captain/vc from the user's own
    // saved team record (team:{owner}:{matchId}) — this is the last thing they
    // saved before the match started and is the single source of truth.
    // Client-sent data may be stale (e.g. from localStorage); the DB record is not.
    const matchId = lg.matchId ?? (existing as any)?.matchId;
    if (matchId && lg.teams?.length) {
      const enrichedTeams = await Promise.all(
        (lg.teams as any[]).map(async (t) => {
          try {
            const savedTeam = await dbGet(`team:${t.ownerName}:${matchId}`);
            if (savedTeam && Array.isArray((savedTeam as any).selected) && (savedTeam as any).selected.length > 0) {
              return {
                ...t,
                selected: (savedTeam as any).selected,
                captain:  (savedTeam as any).captain  ?? t.captain,
                vc:       (savedTeam as any).vc       ?? t.vc,
              };
            }
          } catch { /* fall through to client data */ }
          return t;
        })
      );
      lg.teams = enrichedTeams;
    }

    // Enforce known-correct teams regardless of what the client sent
    if (lg.teams?.length) lg.teams = applyTeamCorrections(code, lg.teams);

    // ── Recompute points from authoritative selected × current score snapshot ──
    // The server just replaced selected/captain/vc with the real saved XI above.
    // The client's `points` were computed from its (possibly stale/wrong) copy of
    // selected — they are now wrong. Recompute from the actual saved XI so the
    // stored total always matches what the drill-down per-player sum will show.
    try {
      // STRICT: only use this league's own score or its raw_scorecard:<mid>.
      // Never cross-match from another match's scorecard via name overlap —
      // that wrongly inflated pre-match leagues (e.g. KKR vs DC picking up
      // DC players' stats from a prior DC vs RR scorecard).
      const hasReal = (pl: Record<string, any> | undefined) =>
        !!pl && Object.values(pl).some((s: any) => {
          if (!s || typeof s !== "object") return false;
          const v = (k: string) => Number(s[k] ?? 0);
          return v("r") > 0 || v("b") > 0 || v("w") > 0 || v("ov") > 0 ||
                 v("ct") > 0 || v("st") > 0 || v("4s") > 0 || v("6s") > 0;
        });
      const scoreSnap = await dbGet(`score:${code}`) as { players?: Record<string, any>; matchId?: string | number } | null;
      let playersForRecompute: Record<string, any> | null = null;
      if (hasReal(scoreSnap?.players)) {
        playersForRecompute = scoreSnap!.players!;
      } else if (scoreSnap?.matchId) {
        const cricMid = String(scoreSnap.matchId);
        const raw = await dbGet(`raw_scorecard:${cricMid}`) as { players?: Record<string, any> } | null;
        if (hasReal(raw?.players)) {
          playersForRecompute = raw!.players!;
          console.warn(`[league recompute] score:${code} has no real stats; using raw_scorecard:${cricMid}`);
        }
      }
      if (playersForRecompute) {
        const playerKeys = Object.keys(playersForRecompute);
        lg.teams = (lg.teams as any[]).map((t: any) => {
          if (!Array.isArray(t.selected) || t.selected.length !== 11) return t;
          const freshPts = t.selected.reduce((sum: number, p: any) => {
            const matchedKey = scoreFuzzyMatch(p.n, playerKeys);
            const rawStats   = matchedKey ? playersForRecompute![matchedKey] : null;
            const stats      = rawStats ?? (matchedKey ? {} : null);
            const base       = scoreCalcPts(stats);
            return sum + scoreApplyMul(base, p.n === t.captain, p.n === t.vc);
          }, 0);
          return { ...t, points: freshPts };
        });
      }
    } catch { /* non-fatal — at worst we keep client's value */ }

    await dbSet(`league:${code}`, lg);
    res.json({ ok: true, teams: lg.teams?.length ?? 0 });
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

// ── DELETE /league/:code — admin only (enforced client-side by owner check) ──
router.delete("/league/:code", async (req, res) => {
  try {
    const code = req.params.code.toUpperCase().trim();
    await pool.query("DELETE FROM ipl_store WHERE key = $1", [`league:${code}`]);
    await pool.query("DELETE FROM ipl_store WHERE key = $1", [`finalpts:${code}`]);
    await pool.query("DELETE FROM ipl_store WHERE key = $1", [`scores:${code}`]);
    res.json({ ok: true, deleted: code });
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

// ── User prefs endpoints ─────────────────────────────────────────────────────

router.get("/prefs/:key", async (req, res) => {
  try {
    const val = await dbGet(`prefs:${req.params.key}`);
    res.json(val ?? null);
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

router.post("/prefs/:key", async (req, res) => {
  try {
    await dbSet(`prefs:${req.params.key}`, req.body);
    res.json({ ok: true });
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

// ── Season stats endpoints ───────────────────────────────────────────────────

router.get("/season/:leagueCode", async (req, res) => {
  try {
    const base = (await dbGet(`season:${req.params.leagueCode}`)) as {
      players: Record<string, { matches: Record<string, any>; teamName?: string }>;
      knownMatches: Record<string, any>;
    } | null;
    const season = base ?? { players: {}, knownMatches: {} };

    // ── Live overlay: fetch finalpts:* and league:* from DB ──────────────────
    // For any match where leagueCode != "HIST" and not _manualOverride, replace
    // pts/rank with the live authoritative value — same approach as GET /leagues/all.
    const [fpRows, lgRows] = await Promise.all([
      pool.query("SELECT key, data FROM ipl_store WHERE key LIKE 'finalpts:%'"),
      pool.query("SELECT key, data FROM ipl_store WHERE key LIKE 'league:%' LIMIT 80"),
    ]);

    // Build map: leagueCode → sorted team list (finalpts preferred over league)
    const leagueMap = new Map<string, { ownerName: string; points: number }[]>();
    for (const r of lgRows.rows as any[]) {
      const d = r.data as any;
      const code: string = d.code || r.key.replace("league:", "");
      const teams: { ownerName: string; points: number }[] = (d.teams || []).map((t: any) => ({
        ownerName: t.ownerName,
        points: t.points || 0,
      }));
      leagueMap.set(code, teams);
    }
    // finalpts overrides league points
    for (const r of fpRows.rows as any[]) {
      const code: string = r.key.replace("finalpts:", "");
      const fpTeams: { ownerName: string; points: number }[] = ((r.data as any)?.teams || []).map((t: any) => ({
        ownerName: t.ownerName,
        points: t.points || 0,
      }));
      const existing = leagueMap.get(code) || [];
      // Merge: use finalpts for any team present there, keep league data otherwise
      const merged = existing.map(t => {
        const fp = fpTeams.find(f => f.ownerName === t.ownerName);
        return fp ?? t;
      });
      // Add any finalpts teams not in league
      fpTeams.forEach(f => { if (!merged.find(m => m.ownerName === f.ownerName)) merged.push(f); });
      leagueMap.set(code, merged);
    }

    // Overlay fresh points/ranks into season data for non-HIST, non-manual matches
    const players = season.players || {};
    for (const [playerKey, playerData] of Object.entries(players)) {
      const matches = playerData.matches || {};
      for (const [, m] of Object.entries(matches)) {
        if (!m || m.leagueCode === "HIST" || m._manualOverride) continue;
        const liveTeams = leagueMap.get(m.leagueCode);
        if (!liveTeams || liveTeams.length === 0) continue;
        // Rank all teams by descending points (consistent ordering)
        const sorted = [...liveTeams].sort((a, b) => b.points - a.points);
        // Match player by case-insensitive ownerName comparison
        // season:IPL2026 uses title-case keys ("Adipolygon") but league uses original case ("ADIPOLYGON")
        const playerKeyUpper = playerKey.toUpperCase();
        const idx = sorted.findIndex(t => t.ownerName.toUpperCase() === playerKeyUpper);
        if (idx < 0) continue;
        m.pts = sorted[idx].points;
        m.rank = idx + 1;
      }
    }

    res.json(season);
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

router.post("/season/:leagueCode", async (req, res) => {
  try {
    await dbSet(`season:${req.params.leagueCode}`, req.body);
    // Bust the win-forecast cache so the next view recomputes against fresh data
    await pool.query("DELETE FROM ipl_store WHERE key = $1", [`winforecast:${req.params.leagueCode}`]);
    res.json({ ok: true });
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

// ── Tournament winner forecast ───────────────────────────────────────────────
// Monte-Carlo projection of who finishes the season with the highest NET PROFIT
// (sum of prize_amt − entry_fee per match joined). Uses bootstrap sampling from
// each owner's actual per-match profit history, with the most recent 5 matches
// added back into the pool to weight current form 2× (momentum).
//
// Cached under winforecast:{leagueCode} for 6h. Pass ?force=1 to bypass cache,
// ?remaining=N to specify the number of league matches still to play.
router.get("/season/win-forecast/:leagueCode", async (req, res) => {
  try {
    const remaining = Math.max(0, parseInt(String(req.query.remaining || "0"), 10) || 0);
    const force = req.query.force === "1";
    const cacheKey = `winforecast:${req.params.leagueCode}`;
    const ENTRY_FEE = 10;
    const PLAYOFF_MID_MIN = 200;
    const PLAYOFF_ENTRY_FEE = 20;
    const PLAYOFF_PRIZE_6 = [60, 30, 20, 10, 0, 0];
    // Explicit set — mid 999 is a chronological sentinel for an Apr 19 PBKS vs LSG
    // game inserted between mids 28 and 29; it is NOT a playoff despite being >= 200.
    const PLAYOFF_MIDS = new Set([200, 201, 202, 203]);
    const isPlayoffMid = (mid: number | string | undefined) => PLAYOFF_MIDS.has(Number(mid));
    const getEntryFee = (mid: number | string | undefined) => isPlayoffMid(mid) ? PLAYOFF_ENTRY_FEE : ENTRY_FEE;
    const N_SIMS = 10000;
    // Prize structure must mirror getMatchPrize() in FantasyCricket.jsx so the
    // forecast matches what the season standings actually show. Many older
    // matches in the season table don't have _prizeAmt persisted — we have to
    // derive prize from rank + team count for those, otherwise we silently
    // count those matches as ₹0 wins and tank everyone's projected profit.
    const SEASON_PRIZE = [25, 15, 10, 0];
    function getMatchPrize(rank: number, pc: number, mid?: number | string): number {
      if (!rank) return 0;
      if (isPlayoffMid(mid) && pc === 6) return PLAYOFF_PRIZE_6[rank - 1] ?? 0;
      if (pc <= 2) return [30, 20][rank - 1] ?? 0;
      if (pc === 3) return [25, 15, 10][rank - 1] ?? 0;
      if (pc === 6) return [30, 15, 10, 5, 0, 0][rank - 1] ?? 0;
      return SEASON_PRIZE[rank - 1] ?? 0;
    }

    const cached = (await dbGet(cacheKey)) as any;
    if (!force && cached && Date.now() - (cached.updatedAt || 0) < 6 * 3600 * 1000
        && cached.remaining === remaining) {
      res.json({ ...cached, fromCache: true });
      return;
    }

    const season = (await dbGet(`season:${req.params.leagueCode}`)) as {
      players?: Record<string, { matches?: Record<string, any> }>;
    } | null;
    if (!season?.players) {
      res.json({ leader: null, winPct: 0, owners: [], remaining, updatedAt: Date.now() });
      return;
    }

    // Build per-owner historical per-match profit list (only matches actually joined)
    type Owner = { name: string; current: number; pool: number[]; played: number; recentCount: number };
    const owners: Owner[] = [];
    const allProfits: number[] = []; // league-wide pool, used to backfill thin samples
    for (const [name, pd] of Object.entries(season.players)) {
      const matches = pd.matches || {};
      const sortedKeys = Object.keys(matches).map(k => parseInt(k, 10))
        .filter(k => !isNaN(k)).sort((a, b) => a - b);
      const profits: number[] = [];
      let total = 0;
      for (const k of sortedKeys) {
        const m: any = matches[k];
        if (!m || m.joined === false) continue;
        const prize = typeof m._prizeAmt === "number"
          ? m._prizeAmt
          : getMatchPrize(m.rank, m._teamCount || 4, k);
        const profit = prize - getEntryFee(k);
        profits.push(profit);
        total += profit;
      }
      if (profits.length === 0) continue;
      // Momentum: the last 10 matches are added a second time so they get a
      // 2× weight when the bootstrap samples from this pool. This lets recent
      // form (hot streaks or slumps) shift the projection without ignoring
      // season-long history. If a player has fewer than 10 matches, slice(-10)
      // simply duplicates everything they've played.
      const recent = profits.slice(-10);
      const pool = [...profits, ...recent];
      owners.push({ name, current: total, pool, played: profits.length, recentCount: recent.length });
      allProfits.push(...profits);
    }
    // Small-sample correction: a brand-new joiner with only 1-2 matches has no
    // realistic variance — they'd otherwise sample the same value over and over
    // and dominate the projection (or tank it) deterministically. Blend their
    // pool with the league-wide pool so they project like an average player
    // until they accumulate enough personal history. Their `current` (actual
    // accumulated profit) is left untouched.
    const MIN_SAMPLES = 5;
    if (allProfits.length > 0) {
      for (const o of owners) {
        if (o.played < MIN_SAMPLES) {
          o.pool = [...o.pool, ...allProfits];
        }
      }
    }

    // Edge cases — no owners or no remaining matches → just return current leader
    if (owners.length === 0 || remaining === 0) {
      const sorted = [...owners].sort((a, b) => b.current - a.current);
      const leader = sorted[0]?.name || null;
      const result = {
        leader,
        winPct: leader ? 1 : 0,
        projected: sorted[0]?.current || 0,
        owners: sorted.map(o => ({
          name: o.name, current: o.current, projected: o.current, winPct: o.name === leader ? 1 : 0,
        })),
        remaining,
        sims: 0,
        updatedAt: Date.now(),
      };
      await dbSet(cacheKey, result);
      res.json({ ...result, fromCache: false });
      return;
    }

    // Monte-Carlo
    const winCounts = new Map<string, number>();
    const projTotals = new Map<string, number>();
    owners.forEach(o => { winCounts.set(o.name, 0); projTotals.set(o.name, 0); });

    for (let s = 0; s < N_SIMS; s++) {
      let bestName = "", bestTot = -Infinity;
      for (const o of owners) {
        let tot = o.current;
        const pool = o.pool, len = pool.length;
        for (let r = 0; r < remaining; r++) {
          tot += pool[(Math.random() * len) | 0];
        }
        projTotals.set(o.name, (projTotals.get(o.name) || 0) + tot);
        if (tot > bestTot) { bestTot = tot; bestName = o.name; }
      }
      winCounts.set(bestName, (winCounts.get(bestName) || 0) + 1);
    }

    const ownerResults = owners.map(o => ({
      name: o.name,
      current: o.current,
      projected: Math.round((projTotals.get(o.name) || 0) / N_SIMS),
      winPct: (winCounts.get(o.name) || 0) / N_SIMS,
    })).sort((a, b) => b.winPct - a.winPct);

    const result = {
      leader: ownerResults[0]?.name || null,
      winPct: ownerResults[0]?.winPct || 0,
      projected: ownerResults[0]?.projected || 0,
      owners: ownerResults,
      remaining,
      sims: N_SIMS,
      updatedAt: Date.now(),
    };
    await dbSet(cacheKey, result);
    res.json({ ...result, fromCache: false });
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

// ── Scoring helpers (mirrors client calcPts / applyMul exactly) ──────────────

function scoreCalcPts(stats: Record<string, any> | null | undefined): number {
  if (!stats) return 0;
  let pts = 0;
  const runs = stats.runs ?? stats.r ?? 0;
  const balls = stats.balls ?? stats.b ?? 0;
  const fours = stats.fours ?? stats["4s"] ?? 0;
  const sixes = stats.sixes ?? stats["6s"] ?? 0;
  const isOut = stats.isOut ?? stats.out ?? false;
  const strikeRate = stats.strikeRate ?? stats.sr ?? null;
  const wickets = stats.wickets ?? stats.w ?? 0;
  const oversBowled = stats.oversBowled ?? stats.ov ?? 0;
  const economyRate = stats.economyRate ?? stats.eco ?? null;
  const maidens = stats.maidens ?? stats.m ?? 0;
  const lbwBowled = stats.lbwBowled ?? stats.lb ?? 0;
  const catches = stats.catches ?? stats.ct ?? 0;
  const stumpings = stats.stumpings ?? stats.st ?? 0;
  const roDirect = stats.roDirect ?? 0;
  const roIndirect = stats.roIndirect ?? 0;
  const didBat = stats.didBat ?? (runs > 0 || balls > 0);
  const didBowl = stats.didBowl ?? (wickets > 0 || oversBowled > 0);
  pts += 4;
  if (didBat || balls > 0) {
    if (runs)  pts += runs;
    if (fours) pts += fours * 4;
    if (sixes) pts += sixes * 6;
    pts += runs >= 100 ? 16 : runs >= 75 ? 12 : runs >= 50 ? 8 : runs >= 25 ? 4 : 0;
    if (runs === 0 && isOut) pts -= 2;
    const sr = balls >= 10 ? (strikeRate !== null ? Number(strikeRate) : (runs / balls) * 100) : null;
    if (sr !== null) {
      pts += sr >= 170 ? 6 : sr > 150 ? 4 : sr >= 130 ? 2 : sr < 70 && sr >= 60 ? -2 : sr < 60 && sr >= 50 ? -4 : sr < 50 ? -6 : 0;
    }
  }
  if (didBowl || oversBowled > 0 || wickets > 0) {
    pts += wickets * 30;
    pts += lbwBowled * 8;
    pts += wickets >= 5 ? 12 : wickets >= 4 ? 8 : wickets >= 3 ? 4 : 0;
    pts += maidens * 12;
    const eco = economyRate !== null ? Number(economyRate)
      : (oversBowled >= 2 && stats.runsConceded !== undefined ? stats.runsConceded / oversBowled : null);
    if (eco !== null) {
      pts += eco < 5 ? 6 : eco < 6 ? 4 : eco <= 7 ? 2 : eco > 12 ? -6 : eco > 11 ? -4 : eco >= 10 ? -2 : 0;
    }
  }
  if (catches) { pts += catches * 8; if (catches >= 3) pts += 4; }
  if (stumpings)  pts += stumpings * 12;
  if (roDirect)   pts += roDirect * 12;
  if (roIndirect) pts += roIndirect * 6;
  return pts;
}

function scoreApplyMul(base: number, isCap: boolean, isVC: boolean): number {
  return isCap ? Math.round(base * 2) : isVC ? Math.round(base * 1.5) : base;
}

function scoreFuzzyMatch(name: string, keys: string[]): string | null {
  if (keys.includes(name)) return name;
  const norm = (s: string) => s.trim().toLowerCase();
  const lN = (s: string) => { const p = norm(s).split(/\s+/); return p[p.length - 1]; };
  const f3 = (s: string) => norm(s).slice(0, 3);
  const f1 = (s: string) => norm(s)[0] || "";
  const ws = (s: string) => norm(s).split(/\s+/);
  const last = lN(name), first3 = f3(name), first1 = f1(name);
  const ms1 = keys.filter(k => lN(k) === last && f3(k) === first3);
  if (ms1.length === 1) return ms1[0];
  const ms2 = keys.filter(k => lN(k) === last && f1(k) === first1);
  if (ms2.length === 1) return ms2[0];
  const myW = ws(name);
  const ms3 = keys.filter(k => myW.every(w => ws(k).includes(w)));
  if (ms3.length === 1) return ms3[0];
  // 4. Last name within 1-char edit distance + first 3 chars match.
  //    Handles single-letter spelling typos between squad data and the
  //    Cricbuzz feed, e.g. "Yash Raj Punia" (squad) vs "Yash Raj Punja"
  //    (scorecard). Without this, the squad name silently resolves to null
  //    in score:{leagueCode} and the user loses all of that player's points.
  const ed1 = (a: string, b: string): boolean => {
    if (a === b) return true;
    const la = a.length, lb = b.length;
    if (Math.abs(la - lb) > 1) return false;
    let i = 0, j = 0, edits = 0;
    while (i < la && j < lb) {
      if (a[i] === b[j]) { i++; j++; }
      else {
        edits++;
        if (edits > 1) return false;
        if (la === lb) { i++; j++; }
        else if (la > lb) { i++; }
        else { j++; }
      }
    }
    if (i < la || j < lb) edits++;
    return edits <= 1;
  };
  // Guard: require last name length > 3 to avoid collisions on short surnames
  // (e.g. "Khan" vs "Chan"). Three-char surnames typically have other tighter
  // matches available; this fallback is reserved for typo-class differences.
  const ms4 = last.length > 3
    ? keys.filter(k => f3(k) === first3 && lN(k).length > 3 && ed1(lN(k), last))
    : [];
  if (ms4.length === 1) return ms4[0];
  return null;
}

// ── Match scores — shared so all users see same player points ────────────────

const WINNER_NAMES_FOR: Record<string, string[]> = {
  RCB:  ["royal challengers"],
  SRH:  ["sunrisers"],
  MI:   ["mumbai indians"],
  KKR:  ["kolkata knight"],
  CSK:  ["chennai super kings"],
  RR:   ["rajasthan royals"],
  GT:   ["gujarat titans"],
  PBKS: ["punjab kings", "kings xi"],
  DC:   ["delhi capitals", "delhi daredevils"],
  LSG:  ["lucknow super giants"],
};

function parseWinnerServer(resultText: string, t1: string, t2: string): string | null {
  if (!resultText || !t1 || !t2) return null;
  const rt = resultText.toLowerCase();
  if (!rt.includes("won")) return null;
  const before = rt.substring(0, rt.indexOf("won"));
  const check = (code: string) =>
    (WINNER_NAMES_FOR[code] || [code.toLowerCase()]).some(n => before.includes(n));
  if (check(t1)) return t1;
  if (check(t2)) return t2;
  return null;
}

router.post("/scores/:leagueCode", async (req, res) => {
  try {
    const code     = req.params.leagueCode;
    const key      = `score:${code}`;
    const existing = await dbGet(key) as { matchId?: string; resultText?: string; matchStatus?: string; players?: Record<string, any> } | null;
    const resultText = req.body.resultText || existing?.resultText || null;

    // ── Empty-fetch guard ─────────────────────────────────────────────────
    // If the incoming scorecard has no real stats (every player value is null
    // or {}), and matchStatus is "Not Started" / empty, refuse to overwrite a
    // previously saved score that DID have data. This prevents a stale or
    // wrong-encounter API response from blowing away the real scoreboard.
    // Also: if a finalpts:CODE record exists, the match is finalized — never
    // accept an empty-stats overwrite for it.
    const incomingPlayers = (req.body.players ?? {}) as Record<string, any>;
    const hasRealStats = Object.values(incomingPlayers).some((s: any) => {
      if (!s || typeof s !== "object") return false;
      const v = (k: string) => Number(s[k] ?? 0);
      return v("r") > 0 || v("b") > 0 || v("w") > 0 || v("ov") > 0 ||
             v("ct") > 0 || v("st") > 0 || v("4s") > 0 || v("6s") > 0;
    });
    const incomingStatus = String(req.body.matchStatus || "").toLowerCase();
    const isEmptyFetch = !hasRealStats && (incomingStatus === "" || incomingStatus.includes("not started"));
    const finalLocked  = !!(await dbGet(`finalpts:${code}`));
    // Also refuse: incoming has player NAMES but every stat is null/empty (a
    // Playing XI lineup, not a real scorecard), AND the existing score record
    // already has real stats. This stops a post-match lineup fetch from
    // wiping out the real completed scorecard.
    const existingHasRealStats = existing?.players && Object.values(existing.players).some((s: any) => {
      if (!s || typeof s !== "object") return false;
      const v = (k: string) => Number(s[k] ?? 0);
      return v("r") > 0 || v("b") > 0 || v("w") > 0 || v("ov") > 0 ||
             v("ct") > 0 || v("st") > 0 || v("4s") > 0 || v("6s") > 0;
    });
    const isLineupOverwrite = !hasRealStats && Object.keys(incomingPlayers).length > 0 && existingHasRealStats;
    if (isEmptyFetch || (finalLocked && !hasRealStats) || isLineupOverwrite) {
      // No-op: don't update score:CODE, don't recompute league.points
      console.warn(
        { code, hadExisting: !!existing, finalLocked, incomingStatus, playerCount: Object.keys(incomingPlayers).length, reason: isLineupOverwrite ? "lineup-over-real" : (finalLocked ? "finalized" : "empty-fetch") },
        "[scores] Refusing empty/lineup overwrite — preserving existing data"
      );
      res.json({ ok: true, skipped: isLineupOverwrite ? "lineup-overwrite" : (finalLocked ? "finalized-no-stats" : "empty-fetch") });
      return;
    }

    // ── Cross-contamination guard ────────────────────────────────────────
    // If the league has a stored matchId and the incoming payload's matchId
    // differs, the write is suspect — BUT it may also be the self-heal
    // correcting bad data. Decide by comparing player-overlap with the
    // league's selected roster: whichever side overlaps more is the truth.
    const incomingMid = req.body.matchId ? String(req.body.matchId) : "";
    const existingMid = existing?.matchId ? String(existing.matchId) : "";
    if (incomingMid && existingMid && incomingMid !== existingMid) {
      let accept = false;
      let incomingOverlap = 0, existingOverlap = 0;
      try {
        const lgData = await dbGet(`league:${code}`) as any;
        const selectedNames = new Set<string>();
        for (const t of (lgData?.teams || [])) {
          if (Array.isArray(t.selected)) for (const p of t.selected) {
            if (p?.n) selectedNames.add(String(p.n).toLowerCase().trim());
          }
        }
        if (selectedNames.size > 0) {
          const countOverlap = (pl: Record<string, any>) => {
            let n = 0;
            for (const k of Object.keys(pl || {})) {
              if (selectedNames.has(k.toLowerCase().trim())) n++;
            }
            return n;
          };
          incomingOverlap = countOverlap(incomingPlayers);
          existingOverlap = countOverlap(existing?.players || {});
          if (incomingOverlap > existingOverlap + 1) accept = true; // strictly better
        }
      } catch { /* fall through to reject */ }
      if (!accept) {
        console.warn(
          { code, incomingMid, existingMid, incomingOverlap, existingOverlap },
          "[scores] Refusing matchId mismatch overwrite — incoming roster does not match league better"
        );
        res.json({ ok: true, skipped: "matchid-mismatch", incomingMid, existingMid });
        return;
      }
      console.warn(
        { code, incomingMid, existingMid, incomingOverlap, existingOverlap },
        "[scores] Accepting matchId mismatch overwrite — incoming roster matches league better (self-heal correction)"
      );
    }

    await dbSet(key, {
      players:     req.body.players,
      matchStatus: req.body.matchStatus,
      score:       req.body.score,
      resultText,
      matchId:     req.body.matchId || existing?.matchId || null,
      updatedAt:   Date.now(),
    });

    // ── Auto-resolve prediction winner server-side ───────────────────────────
    // The moment any user posts scores with a resultText, we immediately save
    // the match winner so the prediction never relies on client-side timing.
    if (resultText) {
      try {
        const predKey = `pred:${code}`;
        const pred = await dbGet(predKey) as { t1?: string; t2?: string; result?: string | null; picks?: Record<string, string> } | null;
        if (pred && pred.result === null && pred.t1 && pred.t2) {
          const winner = parseWinnerServer(resultText, pred.t1, pred.t2);
          if (winner) {
            await dbSet(predKey, { ...pred, result: winner });
            console.log(`[pred] Auto-saved winner ${winner} for ${code}`);
          }
        }
      } catch (pe: unknown) {
        console.error("[pred auto-resolve]", (pe as Error).message);
      }
    }

    // ── Atomically recompute league team.points from the new player stats ──────
    // This keeps standings totals and drill-down per-player sums in perfect sync:
    // both always come from the exact same snapshot of player data.
    const newPlayers = req.body.players as Record<string, any> | undefined;
    if (newPlayers && Object.keys(newPlayers).length > 0) {
      try {
        const lgData = await dbGet(`league:${code}`) as any;
        if (lgData?.teams?.length) {
          const playerKeys = Object.keys(newPlayers);
          let changed = false;
          const updatedTeams = (lgData.teams as any[]).map((team: any) => {
            if (!Array.isArray(team.selected) || team.selected.length !== 11) return team;
            const freshPts = team.selected.reduce((sum: number, p: any) => {
              const matchedKey = scoreFuzzyMatch(p.n, playerKeys);
              const rawStats   = matchedKey ? newPlayers[matchedKey] : null;
              // null entry (player in XI, no stats yet) → {} → 4pt XI bonus
              const stats      = rawStats ?? (matchedKey ? {} : null);
              const base       = scoreCalcPts(stats);
              return sum + scoreApplyMul(base, p.n === team.captain, p.n === team.vc);
            }, 0);
            if (freshPts !== team.points) { changed = true; return { ...team, points: freshPts }; }
            return team;
          });
          if (changed) await dbSet(`league:${code}`, { ...lgData, teams: updatedTeams });
        }
      } catch { /* non-fatal — score was already saved above */ }
    }

    res.json({ ok: true });
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

router.get("/scores/:leagueCode", async (req, res) => {
  try {
    res.set("Cache-Control", "no-store, no-cache, must-revalidate");
    const val = await dbGet(`score:${req.params.leagueCode}`);
    res.json(val ?? null);
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

// ── Finalized team points — permanent record for completed matches ────────────
// Written the first time any user fetches scores after a match is complete.
// These points are authoritative and override the raw league data in /leagues/all.
// Never goes back to zero once written.

router.post("/finalscores/:leagueCode", async (req, res) => {
  try {
    const key = `finalpts:${req.params.leagueCode}`;
    const existing = await dbGet(key) as { teams?: any[]; finalizedAt?: number } | null;
    const incoming: any[] = req.body.teams || [];
    // Merge: only upgrade points — never overwrite a non-zero score with zero.
    // This prevents stale re-fetches from wiping out correct finalized data.
    const merged = [...(existing?.teams || [])];
    for (const t of incoming) {
      const idx = merged.findIndex((e: any) => e.ownerName === t.ownerName);
      if (idx >= 0) {
        const prev = merged[idx];
        // Only update if the new points are higher, or the existing record has 0/missing points
        if ((t.points ?? 0) > (prev.points ?? 0) || (prev.points ?? 0) === 0) {
          merged[idx] = t;
        }
      } else {
        merged.push(t);
      }
    }
    await dbSet(key, { teams: merged, finalizedAt: Date.now() });
    res.json({ ok: true });
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

router.get("/finalscores/:leagueCode", async (req, res) => {
  try {
    res.set("Cache-Control", "no-store, no-cache, must-revalidate");
    const val = await dbGet(`finalpts:${req.params.leagueCode}`);
    res.json(val ?? null);
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

// ── Archive endpoints ────────────────────────────────────────────────────────
// Stores a frozen snapshot of final league standings for each owner.
// Archives are additive only — never deletes existing league data.

router.post("/archives/:ownerKey", async (req, res) => {
  try {
    const ownerKey = req.params.ownerKey;
    const entry = req.body as { leagueCode: string; name: string; matchTitle: string; teams: unknown[]; archivedAt: number };
    if (!entry?.leagueCode) { res.status(400).json({ error: "Missing leagueCode" }); return; }
    const existing = await dbGet(`archivelist:${ownerKey}`) as typeof entry[] | null;
    const list = Array.isArray(existing) ? [...existing] : [];
    const idx = list.findIndex((e: any) => e.leagueCode === entry.leagueCode);
    if (idx >= 0) list[idx] = entry; else list.push(entry);
    await dbSet(`archivelist:${ownerKey}`, list);
    res.json({ ok: true, count: list.length });
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

router.get("/archives/:ownerKey", async (req, res) => {
  try {
    const val = await dbGet(`archivelist:${req.params.ownerKey}`);
    res.json(Array.isArray(val) ? val : []);
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

// ── GET /leagues/all — list all leagues from ipl_store ──────────────────────
// Returns a lightweight summary of all leagues (code, name, matchTitle, teams list).
// Finalized points (finalpts:*) always override raw league points so completed
// match scores never revert to zero across sessions or devices.
router.get("/leagues/all", async (req, res) => {
  try {
    await ready;
    const [lgRows, fpRows] = await Promise.all([
      pool.query("SELECT key, data FROM ipl_store WHERE key LIKE 'league:%' ORDER BY updated_at DESC LIMIT 50"),
      pool.query("SELECT key, data FROM ipl_store WHERE key LIKE 'finalpts:%'"),
    ]);
    // Build map of leagueCode → finalized teams
    const finalMap = new Map<string, any[]>();
    for (const r of fpRows.rows as any[]) {
      const code = r.key.replace("finalpts:", "");
      finalMap.set(code, (r.data as any)?.teams || []);
    }
    const leagues = lgRows.rows.map((r: any) => {
      const d = r.data as Record<string, any>;
      const code = d.code || r.key.replace("league:", "");
      const finalTeams = finalMap.get(code) || [];
      return {
        code,
        name: d.name || d.matchTitle || d.code,
        matchTitle: d.matchTitle || "",
        matchId: d.matchId || null,
        createdAt: d.createdAt || 0,
        teams: (d.teams || []).map((t: any) => {
          // Use finalized points when available — they never go back to zero
          const ft = finalTeams.find((f: any) => f.ownerName === t.ownerName);
          return {
            ownerName: t.ownerName,
            teamName: t.teamName,
            points: ft?.points ?? t.points ?? 0,
            selected: t.selected || [],
            captain: ft?.captain ?? t.captain ?? t.cap ?? null,
            vc: ft?.vc ?? t.vc ?? null,
          };
        }),
      };
    });
    res.json(leagues);
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

// ── Season player points — aggregated from all matches ──────────────────────
router.get("/season-player-pts", async (req, res) => {
  try {
    const val = await dbGet("season_player_pts:IPL2026");
    if (!val) { res.json({ totals: {}, matchesProcessed: 0 }); return; }
    res.json(val);
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

router.post("/season-player-pts", async (req, res) => {
  try {
    const { totals, matchesProcessed } = req.body;
    if (!totals || typeof totals !== "object") { res.status(400).json({ error: "Invalid data" }); return; }
    await dbSet("season_player_pts:IPL2026", { totals, matchesProcessed, updatedAt: Date.now() });
    res.json({ ok: true, players: Object.keys(totals).length });
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

// ── Admin: Repair a corrupted league score ──────────────────────────────────
// When a league's score:CODE has been overwritten with a wrong-match scorecard
// (e.g. PUB059 DC vs RR got CSK vs SRH stats), this endpoint:
//   1. Deletes score:CODE entirely (clears the bad cache + bad matchId)
//   2. Resets league:CODE.teams[].points to 0
//   3. Deletes finalpts:CODE if present (unfinalizes)
// After running this, the admin reopens the league in the app and taps "Load
// Final Scores" — fetchLive() goes through Cricbuzz primary with the league's
// real t1/t2, fetches the correct scorecard, and POSTs to /api/scores/CODE
// which recomputes team points cleanly.
// POST /league/:code/recompute
// Cheap, idempotent: re-runs the points calculation for ONE league using the
// current score:CODE (or best-overlap raw_scorecard:* as fallback) and writes
// the result back. Used by ⚡ in the client to heal every league at once.
router.post("/league/:code/recompute", async (req, res) => {
  try {
    const code = (req.params.code || "").toUpperCase().trim();
    if (!code) { res.status(400).json({ error: "code required" }); return; }
    const lg = await dbGet(`league:${code}`) as any;
    if (!lg || !Array.isArray(lg.teams) || lg.teams.length === 0) {
      res.json({ ok: true, code, skipped: "no-league-or-teams" });
      return;
    }

    const hasReal = (pl: Record<string, any> | undefined) =>
      !!pl && Object.values(pl).some((s: any) => {
        if (!s || typeof s !== "object") return false;
        const v = (k: string) => Number(s[k] ?? 0);
        return v("r") > 0 || v("b") > 0 || v("w") > 0 || v("ov") > 0 ||
               v("ct") > 0 || v("st") > 0 || v("4s") > 0 || v("6s") > 0;
      });

    // Build the set of player names this league actually selected, so we can
    // verify that whichever scorecard we use actually MATCHES this league's
    // match. Cross-match contamination (e.g. score:PUB059 pointing at the
    // wrong matchId 152196=May 18 when PUB059 is May 17 DC vs RR) gives
    // every team 0 points and ties them all at rank 1.
    const selectedNames = new Set<string>();
    for (const t of (lg.teams as any[])) {
      if (Array.isArray(t.selected)) for (const p of t.selected) {
        if (p?.n) selectedNames.add(String(p.n).toLowerCase().trim());
      }
    }
    const overlap = (pl: Record<string, any> | undefined | null) => {
      if (!pl) return 0;
      let n = 0;
      for (const k of Object.keys(pl)) if (selectedNames.has(k.toLowerCase().trim())) n++;
      return n;
    };
    const MIN_OVERLAP = 4; // need at least 4 league players present in the scorecard

    // Choose source — STRICT + ROSTER-VERIFIED:
    //  1) score:CODE has real stats AND ≥4 league players present → use it.
    //  2) score:CODE.matchId points at a raw_scorecard that overlaps ≥4 → use that.
    //  3) Scan recent raw_scorecard:* for the best overlap with this league's
    //     selected players. If best ≥4 → use that. Heals the case where
    //     score:CODE was overwritten with a wrong/stub match.
    //  4) Otherwise → EMPTY stats → recompute baseline (~50 pre-match XI bonus).
    let playersForRecompute: Record<string, any> = {};
    let source = "empty-baseline";
    const scoreSnap = await dbGet(`score:${code}`) as { players?: Record<string, any>; matchId?: string | number } | null;
    const scoreOv = hasReal(scoreSnap?.players) ? overlap(scoreSnap!.players) : 0;
    if (scoreOv >= MIN_OVERLAP) {
      playersForRecompute = scoreSnap!.players!;
      source = `score (overlap=${scoreOv})`;
    } else if (scoreSnap?.matchId) {
      const cricMid = String(scoreSnap.matchId);
      const raw = await dbGet(`raw_scorecard:${cricMid}`) as { players?: Record<string, any> } | null;
      const rawOv = hasReal(raw?.players) ? overlap(raw!.players) : 0;
      if (rawOv >= MIN_OVERLAP) {
        playersForRecompute = raw!.players!;
        source = `raw_scorecard:${cricMid} (overlap=${rawOv})`;
      }
    }
    // Fallback scan — find best-overlap raw_scorecard if nothing above worked
    if (source === "empty-baseline" && selectedNames.size > 0) {
      try {
        const cached = await pool.query(
          `SELECT key, data FROM ipl_store
           WHERE key LIKE 'raw_scorecard:%'
           ORDER BY updated_at DESC LIMIT 80`
        );
        let best: { key: string; players: Record<string, any>; ov: number } | null = null;
        for (const row of cached.rows) {
          const pl = (row.data as any)?.players as Record<string, any> | undefined;
          if (!pl || typeof pl !== "object") continue;
          if (Object.keys(pl).length < 10) continue;
          const ov = overlap(pl);
          if (!best || ov > best.ov) best = { key: row.key, players: pl, ov };
        }
        if (best && best.ov >= MIN_OVERLAP) {
          playersForRecompute = best.players;
          source = `${best.key} scan (overlap=${best.ov})`;
        }
      } catch (e: any) {
        console.warn(`[league /recompute] ${code} raw_scorecard scan failed: ${e.message}`);
      }
    }

    const playerKeys = Object.keys(playersForRecompute);
    let totalDelta = 0;
    lg.teams = (lg.teams as any[]).map((t: any) => {
      if (!Array.isArray(t.selected) || t.selected.length !== 11) return t;
      const freshPts = t.selected.reduce((sum: number, p: any) => {
        const matchedKey = scoreFuzzyMatch(p.n, playerKeys);
        const rawStats   = matchedKey ? playersForRecompute![matchedKey] : null;
        const stats      = rawStats ?? (matchedKey ? {} : null);
        const base       = scoreCalcPts(stats);
        return sum + scoreApplyMul(base, p.n === t.captain, p.n === t.vc);
      }, 0);
      totalDelta += Math.abs(freshPts - (t.points || 0));
      return { ...t, points: freshPts };
    });

    if (totalDelta > 0) {
      await dbSet(`league:${code}`, lg);
      console.warn(`[league /recompute] ${code} updated via ${source}, totalDelta=${totalDelta}`);
    }
    res.json({ ok: true, code, source, totalDelta, teams: lg.teams.length });
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

router.post("/admin/repair-league-score/:code", async (req, res) => {
  try {
    const username = (req.session as any)?.username;
    if (username !== "ADIPOLYGON") { res.status(403).json({ error: "Admin only" }); return; }
    const code = (req.params.code || "").toUpperCase().trim();
    if (!code) { res.status(400).json({ error: "league code required" }); return; }

    const lg = await dbGet(`league:${code}`) as any;
    if (!lg) { res.status(404).json({ error: `league:${code} not found` }); return; }

    const scoreKey = `score:${code}`;
    const finalKey = `finalpts:${code}`;
    const before = await dbGet(scoreKey) as any;

    await pool.query("DELETE FROM ipl_store WHERE key = $1", [scoreKey]);
    await pool.query("DELETE FROM ipl_store WHERE key = $1", [finalKey]);

    // ── Parse t1/t2 from league.matchTitle (e.g. "DC vs RR - May 17") ──
    const codes = extractTeamCodes(String(lg.matchTitle || lg.name || ""));
    if (!codes) {
      console.warn({ code, matchTitle: lg.matchTitle }, "[admin repair] Could not extract t1/t2");
      res.json({ ok: true, code, cleared: true, refetched: false,
        warning: `Could not parse teams from matchTitle "${lg.matchTitle}". Open the league and tap Load Final Scores manually.` });
      return;
    }
    const [t1, t2] = codes;

    // ── Build the set of player names the league's teams selected ──
    const selectedNames = new Set<string>();
    if (Array.isArray(lg.teams)) {
      for (const t of lg.teams) {
        if (Array.isArray(t.selected)) for (const p of t.selected) {
          if (p?.n) selectedNames.add(String(p.n).toLowerCase().trim());
        }
      }
    }

    // ── SMART: scan cached raw_scorecard:* rows first; find the best match ──
    //   We pick the cached scorecard whose player roster overlaps the most with
    //   the league's selected players. This avoids a live Cricbuzz call entirely
    //   when the correct scorecard is already cached (the common case).
    let players: Record<string, any> | null = null;
    let source = "";
    let cachedKey = "";
    try {
      const cached = await pool.query(
        `SELECT key, data FROM ipl_store
         WHERE key LIKE 'raw_scorecard:%'
         ORDER BY updated_at DESC LIMIT 50`
      );
      let best: { key: string; players: Record<string, any>; overlap: number } | null = null;
      for (const row of cached.rows) {
        const pl = (row.data as any)?.players as Record<string, any> | undefined;
        if (!pl || typeof pl !== "object") continue;
        const keys = Object.keys(pl);
        if (keys.length < 10) continue; // ignore stubs
        let overlap = 0;
        for (const k of keys) if (selectedNames.has(k.toLowerCase().trim())) overlap++;
        if (!best || overlap > best.overlap) best = { key: row.key, players: pl, overlap };
      }
      if (best && best.overlap >= 4) {
        players = best.players;
        cachedKey = best.key;
        source = `cache:${best.key} (overlap=${best.overlap})`;
        console.warn({ code, ...best, overlap: best.overlap }, "[admin repair] Using cached raw_scorecard");
      }
    } catch (e: any) {
      console.warn({ code, err: e.message }, "[admin repair] Cache scan failed, will try live");
    }

    // ── Fallback: live Cricbuzz fetch if nothing usable in cache ──
    if (!players) {
      players = await fetchCBScorecard(t1, t2);
      source = "cricbuzz-live";
    }
    if (!players || Object.keys(players).length === 0) {
      console.warn({ code, t1, t2 }, "[admin repair] No scorecard found in cache or live");
      res.json({ ok: true, code, cleared: true, refetched: false,
        warning: `No scorecard found in DB cache or Cricbuzz live for ${t1} vs ${t2}. Use Load Final Scores manually.` });
      return;
    }

    // ── Save fresh score:CODE with correct matchName ──
    const matchName = `${t1} vs ${t2}`;
    await dbSet(scoreKey, { players, matchName, matchStatus: "Complete", source: `admin-repair:${source}`, cachedFrom: cachedKey || undefined, cachedAt: Date.now() });

    // ── Recompute every team's points from authoritative scorecard ──
    const playerKeys = Object.keys(players);
    let recomputed = 0;
    if (Array.isArray(lg.teams)) {
      lg.teams = lg.teams.map((t: any) => {
        if (!Array.isArray(t.selected) || t.selected.length !== 11) return { ...t, points: 0 };
        const pts = t.selected.reduce((sum: number, p: any) => {
          const matched = scoreFuzzyMatch(p.n, playerKeys);
          const stats   = matched ? (players as Record<string, any>)[matched] : null;
          const base    = scoreCalcPts(stats);
          return sum + scoreApplyMul(base, p.n === t.captain, p.n === t.vc);
        }, 0);
        recomputed++;
        return { ...t, points: pts };
      });
      await dbSet(`league:${code}`, lg);
    }

    console.warn({ code, t1, t2, players: playerKeys.length, recomputed, source, prevMatchId: before?.matchId || null }, "[admin] Repaired league score");
    res.json({
      ok: true, code, cleared: true, refetched: true,
      matchName, players: playerKeys.length, teamsRecomputed: recomputed,
      source, cachedFrom: cachedKey || null,
      prevMatchId: before?.matchId || null,
      message: `Repaired ${code}: ${t1} vs ${t2} (${source}), recomputed ${recomputed} teams.`,
    });
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

router.post("/admin/store-scorecard", async (req, res) => {
  try {
    const username = (req.session as any)?.username;
    if (username !== "ADIPOLYGON") { res.status(403).json({ error: "Admin only" }); return; }
    const { matchId } = req.body as { matchId?: string };
    if (!matchId?.trim()) { res.status(400).json({ error: "matchId required" }); return; }
    const apiKey = process.env.CRICAPI_KEY;
    if (!apiKey) { res.status(500).json({ error: "CRICAPI_KEY not set" }); return; }

    const resp = await fetch(`https://api.cricapi.com/v1/match_scorecard?apikey=${apiKey}&id=${matchId.trim()}`);
    const json: any = await resp.json();
    if (json.status !== "success") { res.status(502).json({ error: `CricAPI: ${json.status}` }); return; }
    if (!json.data?.scorecard?.length) { res.status(404).json({ error: "No scorecard data yet — match may still be live" }); return; }

    const matchStatus: string = json.data.status ?? "";
    const isComplete = /won|tied|no result|abandoned/i.test(matchStatus);

    const pl: Record<string, Record<string, any>> = {};
    const ens = (n: string) => { if (!pl[n]) pl[n] = { r:0,b:0,"4s":0,"6s":0,sr:null,out:false,w:0,ov:0,eco:null,m:0,lb:0,ct:0,st:0 }; return pl[n]; };
    for (const inn of json.data.scorecard) {
      for (const bt of (inn.batting ?? [])) {
        const nm: string = bt.batsman?.name; if (!nm) continue;
        const p = ens(nm);
        p.r = bt.r??0; p.b = bt.b??0; p["4s"] = bt["4s"]??0; p["6s"] = bt["6s"]??0; p.sr = bt.sr??null;
        p.out = bt.dismissal != null && bt.dismissal !== "not out";
        if ((bt.dismissal==="catch"||bt.dismissal==="caught") && bt.catcher?.name) ens(bt.catcher.name).ct += 1;
        if (bt.dismissal==="stumped" && bt.catcher?.name) ens(bt.catcher.name).st += 1;
        if ((bt.dismissal==="lbw"||bt.dismissal==="bowled") && bt.bowler?.name) ens(bt.bowler.name).lb += 1;
      }
      for (const bw of (inn.bowling ?? [])) {
        const nm: string = bw.bowler?.name ?? bw.name; if (!nm) continue;
        const p = ens(nm);
        p.w += bw.w??0; p.ov += parseFloat(bw.o??"0")||0; p.m += bw.m??0;
        if (bw.eco != null) p.eco = bw.eco;
      }
    }

    // ── Cricbuzz crosscheck ──────────────────────────────────────────────────
    let cbSwaps = 0;
    const codes = extractTeamCodes(json.data.name || "");
    if (codes) {
      const cbPlayers = await fetchCBScorecard(codes[0], codes[1]);
      if (cbPlayers) {
        const { players: merged, swaps } = mergeCBPlayers(pl, cbPlayers);
        cbSwaps = swaps;
        if (swaps > 0) Object.assign(pl, merged);
      }
    }

    const key = `raw_scorecard:${matchId.trim()}`;
    await pool.query(
      `INSERT INTO ipl_store (key, data, updated_at) VALUES ($1, $2::jsonb, NOW())
       ON CONFLICT (key) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()`,
      [key, JSON.stringify({ players: pl, matchStatus: isComplete ? "Complete" : matchStatus, matchName: json.data.name, cachedAt: Date.now() })]
    );
    res.json({ ok: true, matchName: json.data.name, result: matchStatus, players: Object.keys(pl).length, isComplete, cbSwaps });
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

// ── Admin: Re-fetch stale (non-Complete) raw scorecards from CricAPI ─────────
// Finds every raw_scorecard:* stored with matchStatus != "Complete", re-fetches
// the final scorecard from CricAPI, parses batting/bowling/fielding into our
// compact {r,b,4s,6s,sr,out,w,ov,eco,m,lb,ct,st} format, and overwrites the DB
// entry.  Returns {updated, skipped, errors[]}.
router.post("/admin/refresh-stale-scorecards", async (req, res) => {
  try {
    const username = (req.session as any)?.username;
    const isInternal = req.hostname === "localhost" || req.ip === "127.0.0.1" || req.ip === "::1";
    if (username !== "ADIPOLYGON" && !isInternal) {
      res.status(403).json({ error: "Admin only" });
      return;
    }

    const apiKey = process.env.CRICAPI_KEY;
    if (!apiKey) { res.status(500).json({ error: "CRICAPI_KEY not set" }); return; }

    // Find all raw_scorecard:* whose matchStatus is not "Complete"
    const rows = await pool.query(
      `SELECT key, data->>'matchStatus' as status
       FROM ipl_store WHERE key LIKE 'raw_scorecard:%'
       AND (data->>'matchStatus' IS NULL OR data->>'matchStatus' != 'Complete')`
    );

    let updated = 0, skipped = 0;
    const errors: string[] = [];

    for (const row of rows.rows as any[]) {
      const matchId: string = row.key.replace("raw_scorecard:", "");
      try {
        const url = `https://api.cricapi.com/v1/match_scorecard?apikey=${apiKey}&id=${matchId}`;
        const resp = await fetch(url);
        const json: any = await resp.json();
        if (json.status !== "success" || !json.data?.scorecard?.length) {
          skipped++;
          errors.push(`${matchId}: no scorecard (${json.status})`);
          continue;
        }

        const matchStatus: string = json.data.status ?? "";
        const isComplete = matchStatus.toLowerCase().includes("won") ||
                           matchStatus.toLowerCase().includes("tied") ||
                           matchStatus.toLowerCase().includes("no result") ||
                           matchStatus.toLowerCase().includes("abandoned");
        if (!isComplete) { skipped++; continue; } // truly still live

        // Parse all innings into our compact players format
        const players: Record<string, Record<string, any>> = {};
        const ensure = (n: string) => { if (!players[n]) players[n] = { r:0,b:0,"4s":0,"6s":0,sr:null,out:false,w:0,ov:0,eco:null,m:0,lb:0,ct:0,st:0 }; return players[n]; };

        for (const inn of json.data.scorecard) {
          for (const bt of (inn.batting ?? [])) {
            const name: string = bt.batsman?.name; if (!name) continue;
            const p = ensure(name);
            p.r  = bt.r  ?? 0;
            p.b  = bt.b  ?? 0;
            p["4s"] = bt["4s"] ?? 0;
            p["6s"] = bt["6s"] ?? 0;
            p.sr = bt.sr  ?? null;
            p.out = bt.dismissal != null && bt.dismissal !== "not out";
            // Fielding: catcher/stumper
            if ((bt.dismissal === "catch" || bt.dismissal === "caught") && bt.catcher?.name)
              ensure(bt.catcher.name).ct += 1;
            if (bt.dismissal === "stumped" && bt.catcher?.name)
              ensure(bt.catcher.name).st += 1;
            // LBW / bowled bonus for bowler
            if ((bt.dismissal === "lbw" || bt.dismissal === "bowled") && bt.bowler?.name)
              ensure(bt.bowler.name).lb += 1;
          }
          for (const bw of (inn.bowling ?? [])) {
            const name: string = bw.bowler?.name ?? bw.name; if (!name) continue;
            const p = ensure(name);
            p.w  += bw.w ?? 0;
            p.ov += parseFloat(bw.o ?? "0") || 0;
            p.m  += bw.m ?? 0;
            if (bw.eco != null) p.eco = bw.eco; // last bowled eco wins
          }
        }

        // ── Cricbuzz crosscheck ────────────────────────────────────────────
        const matchName: string = json.data.name || "";
        const codes = extractTeamCodes(matchName);
        if (codes) {
          const cbPlayers = await fetchCBScorecard(codes[0], codes[1]);
          if (cbPlayers) {
            const { players: merged, swaps } = mergeCBPlayers(players, cbPlayers);
            if (swaps > 0) { Object.assign(players, merged); console.log(`[CB refresh] ${matchName}: ${swaps} swap(s)`); }
          }
        }

        await pool.query(
          `INSERT INTO ipl_store (key, data, updated_at) VALUES ($1, $2::jsonb, NOW())
           ON CONFLICT (key) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()`,
          [row.key, JSON.stringify({ players, matchStatus: "Complete", refreshedAt: Date.now() })]
        );
        updated++;
      } catch (e: any) {
        errors.push(`${matchId}: ${e.message}`);
      }
    }

    res.json({ ok: true, updated, skipped, total: rows.rows.length, errors });
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

// ── Admin: Backfill season player pts from all stored raw scorecards ──────────
// Reads raw_scorecard:* keys (saved during every live/final scorecard fetch),
// computes fantasy points for every player in every match, aggregates per player,
// and stores the result in season_player_pts:IPL2026.
// Falls back to score:* (per-league snapshots) for any match not in raw_scorecard.
// Deduplicates by matchId so each match only counts once per player.
// Admin-only — or internal localhost call from the daily cron.
router.post("/admin/backfill-season-pts", async (req, res) => {
  try {
    const username = (req.session as any)?.username;
    const isInternal = req.hostname === "localhost" || req.ip === "127.0.0.1" || req.ip === "::1";
    if (username !== "ADIPOLYGON" && !isInternal) {
      res.status(403).json({ error: "Admin only" });
      return;
    }

    // ── Step 0: re-fetch any stale (non-Complete) raw scorecards from CricAPI ─
    const apiKey = process.env.CRICAPI_KEY;
    let staleRefreshed = 0;
    if (apiKey) {
      const staleRows = await pool.query(
        `SELECT key FROM ipl_store WHERE key LIKE 'raw_scorecard:%'
         AND (data->>'matchStatus' IS NULL OR data->>'matchStatus' != 'Complete')`
      );
      for (const sRow of staleRows.rows as any[]) {
        const mId: string = sRow.key.replace("raw_scorecard:", "");
        try {
          const resp = await fetch(`https://api.cricapi.com/v1/match_scorecard?apikey=${apiKey}&id=${mId}`);
          const json: any = await resp.json();
          if (json.status !== "success" || !json.data?.scorecard?.length) continue;
          const ms: string = json.data.status ?? "";
          if (!/won|tied|no result|abandoned/i.test(ms)) continue;
          const pl: Record<string, Record<string, any>> = {};
          const ens = (n: string) => { if (!pl[n]) pl[n] = { r:0,b:0,"4s":0,"6s":0,sr:null,out:false,w:0,ov:0,eco:null,m:0,lb:0,ct:0,st:0 }; return pl[n]; };
          for (const inn of json.data.scorecard) {
            for (const bt of (inn.batting ?? [])) {
              const nm: string = bt.batsman?.name; if (!nm) continue;
              const p = ens(nm);
              p.r = bt.r??0; p.b = bt.b??0; p["4s"] = bt["4s"]??0; p["6s"] = bt["6s"]??0; p.sr = bt.sr??null;
              p.out = bt.dismissal != null && bt.dismissal !== "not out";
              if ((bt.dismissal==="catch"||bt.dismissal==="caught") && bt.catcher?.name) ens(bt.catcher.name).ct += 1;
              if (bt.dismissal==="stumped" && bt.catcher?.name) ens(bt.catcher.name).st += 1;
              if ((bt.dismissal==="lbw"||bt.dismissal==="bowled") && bt.bowler?.name) ens(bt.bowler.name).lb += 1;
            }
            for (const bw of (inn.bowling ?? [])) {
              const nm: string = bw.bowler?.name ?? bw.name; if (!nm) continue;
              const p = ens(nm);
              p.w += bw.w??0; p.ov += parseFloat(bw.o??"0")||0; p.m += bw.m??0;
              if (bw.eco != null) p.eco = bw.eco;
            }
          }
          // ── Cricbuzz crosscheck ──────────────────────────────────────────
          const mName: string = json.data.name || "";
          const mCodes = extractTeamCodes(mName);
          if (mCodes) {
            const cbP = await fetchCBScorecard(mCodes[0], mCodes[1]);
            if (cbP) {
              const { players: merged, swaps } = mergeCBPlayers(pl, cbP);
              if (swaps > 0) { Object.assign(pl, merged); console.log(`[CB backfill] ${mName}: ${swaps} swap(s)`); }
            }
          }

          await pool.query(
            `INSERT INTO ipl_store (key, data, updated_at) VALUES ($1, $2::jsonb, NOW())
             ON CONFLICT (key) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()`,
            [sRow.key, JSON.stringify({ players: pl, matchStatus: "Complete", refreshedAt: Date.now() })]
          );
          staleRefreshed++;
        } catch {}
      }
    }

    // ── Step 1: aggregate from raw_scorecard:* (keyed by CricAPI matchId) ──
    const rawRows = await pool.query(
      "SELECT key, data FROM ipl_store WHERE key LIKE 'raw_scorecard:%' ORDER BY updated_at DESC"
    );
    const seenMatchIds = new Set<string>();
    const totals: Record<string, number> = {};

    for (const row of rawRows.rows as any[]) {
      const matchId: string = row.key.replace("raw_scorecard:", "");
      if (seenMatchIds.has(matchId)) continue;
      seenMatchIds.add(matchId);
      const data = row.data as { players?: Record<string, any>; matchStatus?: string };
      if (!data?.players || Object.keys(data.players).length === 0) continue;
      for (const [name, stats] of Object.entries(data.players)) {
        const pts = scoreCalcPts(stats as Record<string, any>);
        if (pts > 0) totals[name] = (totals[name] || 0) + pts;
      }
    }

    // ── Step 2: supplement with score:* for matches not in raw_scorecard ──
    // score:* is keyed by leagueCode — may have multiple per match. Use matchId to dedup.
    const scoreRows = await pool.query(
      "SELECT key, data FROM ipl_store WHERE key LIKE 'score:%' ORDER BY updated_at DESC"
    );
    for (const row of scoreRows.rows as any[]) {
      const data = row.data as { players?: Record<string, any>; matchId?: string; matchStatus?: string };
      if (!data?.players || Object.keys(data.players).length === 0) continue;
      const mId = data.matchId || row.key; // fall back to key if no matchId
      if (seenMatchIds.has(mId)) continue; // already counted this match from raw_scorecard
      seenMatchIds.add(mId);
      for (const [name, stats] of Object.entries(data.players)) {
        const pts = scoreCalcPts(stats as Record<string, any>);
        if (pts > 0) totals[name] = (totals[name] || 0) + pts;
      }
    }

    const matchesProcessed = seenMatchIds.size;
    const players = Object.keys(totals).length;
    await dbSet("season_player_pts:IPL2026", { totals, matchesProcessed, updatedAt: Date.now() });
    res.json({ ok: true, players, matchesProcessed, staleRefreshed });
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

// ── Match predictions ─────────────────────────────────────────────────────────
// pred:{leagueCode} → { picks: {ownerName: teamAbbr}, result: null|teamAbbr, t1: string, t2: string, matchId: string }

router.get("/pred/:code", async (req, res) => {
  try {
    // Never let browsers/proxies cache prediction state — picks/results change
    // throughout match day and a stale empty response was causing the FE to
    // show "No predictions made" even when picks existed in the DB.
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");
    const key = `pred:${req.params.code.toUpperCase()}`;
    const val = (await dbGet(key)) as any;
    if (!val) { res.json({ picks: {}, result: null, t1: null, t2: null }); return; }
    // If caller passes ?matchId= and it differs from stored → new match, same teams
    // Return clean slate WITHOUT touching DB — old result stays in history.
    // IMPORTANT: coerce both to string — stored matchId may be a number (legacy)
    // while query params are always strings. Strict !== on 41 vs "41" was wiping picks.
    const reqMatchId = req.query.matchId as string | undefined;
    if (reqMatchId && val.matchId != null && String(val.matchId) !== String(reqMatchId)) {
      res.json({ picks: {}, result: null, t1: val.t1, t2: val.t2, matchId: reqMatchId });
      return;
    }
    res.json(val);
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

router.post("/pred/:code", async (req, res) => {
  try {
    const code = req.params.code.toUpperCase();
    const { ownerName, pick, t1, t2, matchId } = req.body as { ownerName: string; pick: string | null; t1?: string; t2?: string; matchId?: string };
    if (!ownerName) { res.status(400).json({ error: "Missing ownerName" }); return; }
    const key = `pred:${code}`;
    const existing = (await dbGet(key)) as any ?? { picks: {}, result: null, t1: null, t2: null };
    existing.picks = existing.picks || {};

    // If matchId changed (same teams, new match) — save as fresh record, old matchId's data stays intact
    // Coerce to string to avoid 41 vs "41" mismatch (legacy records stored matchId as number)
    const matchChanged = matchId != null && existing.matchId != null && String(existing.matchId) !== String(matchId);
    const teamsChanged = !matchChanged && ((t1 && existing.t1 && existing.t1 !== t1) || (t2 && existing.t2 && existing.t2 !== t2));
    if (matchChanged || teamsChanged) {
      // Start fresh for new match — don't overwrite, the old pred data is effectively
      // superseded by the new matchId key going forward
      existing.picks = {};
      existing.result = null;
    }

    if (pick === null) {
      delete existing.picks[ownerName];
    } else {
      existing.picks[ownerName] = pick;
    }
    if (t1) existing.t1 = t1;
    if (t2) existing.t2 = t2;
    if (matchId) existing.matchId = matchId;
    await dbSet(key, existing);
    res.json({ ok: true, picks: existing.picks });
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

router.post("/pred/:code/result", async (req, res) => {
  try {
    const code = req.params.code.toUpperCase();
    const { result } = req.body as { result: string | null };
    const key = `pred:${code}`;
    const existing = (await dbGet(key)) as any ?? { picks: {}, result: null, t1: null, t2: null };
    existing.result = result ?? null;
    await dbSet(key, existing);
    res.json({ ok: true, result: existing.result });
  } catch (e: unknown) {
    res.status(500).json({ error: (e as Error).message });
  }
});

export default router;
