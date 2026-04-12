import express, { type Express, type Request, type Response, type NextFunction } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import session from "express-session";
import connectPg from "connect-pg-simple";
import pg from "pg";
import router from "./routes";
import { logger } from "./lib/logger";
import { trackCall } from "./lib/apiMetrics";

// ── Startup: fix any pred:* records where result is null but winner is knowable ──
// Runs in the production container using the production DATABASE_URL.
const WINNER_NAMES_STARTUP: Record<string, string[]> = {
  RCB:  ["royal challengers"], SRH:  ["sunrisers"],   MI:   ["mumbai indians"],
  KKR:  ["kolkata knight"],    CSK:  ["chennai super kings"], RR:  ["rajasthan royals"],
  GT:   ["gujarat titans"],    PBKS: ["punjab kings", "kings xi"],
  DC:   ["delhi capitals", "delhi daredevils"], LSG: ["lucknow super giants"],
};

function parseWinnerStartup(resultText: string, t1: string, t2: string): string | null {
  if (!resultText || !t1 || !t2) return null;
  const rt = resultText.toLowerCase();
  if (!rt.includes("won")) return null;
  const before = rt.substring(0, rt.indexOf("won"));
  const check = (c: string) => (WINNER_NAMES_STARTUP[c] || [c.toLowerCase()]).some(n => before.includes(n));
  return check(t1) ? t1 : check(t2) ? t2 : null;
}

function inferWinnerFromScore(scoreStr: string, t1: string, t2: string): string | null {
  // Format: "Team Name R/W (O) | Team Name R/W (O)"
  const parts = scoreStr.split("|").map((s: string) => s.trim());
  if (parts.length < 2) return null;
  const getR = (s: string) => { const m = s.match(/(\d+)\/\d+\s*\(\d/); return m ? parseInt(m[1]) : null; };
  const r1 = getR(parts[0]), r2 = getR(parts[1]);
  if (r1 === null || r2 === null || r1 === r2) return null;
  const check = (s: string, c: string) => (WINNER_NAMES_STARTUP[c] || [c.toLowerCase()]).some(n => s.toLowerCase().includes(n));
  const winner = r1 > r2 ? parts[0] : parts[1];
  if (check(winner, t1)) return t1;
  if (check(winner, t2)) return t2;
  return null;
}

async function patchMissingPredResults(pool: pg.Pool): Promise<void> {
  try {
    const predRows = await pool.query(`
      SELECT key, data FROM ipl_store
      WHERE key LIKE 'pred:%' AND (
        data->>'result' = 'null'
        OR (data->>'result') IS NULL
      )
    `);
    if (!predRows.rows.length) return;

    for (const row of predRows.rows as any[]) {
      const pred = row.data as any;
      if (pred.result !== null && pred.result !== undefined) continue;
      if (!pred.t1 || !pred.t2) continue;

      const code = (row.key as string).replace("pred:", "");
      const scoreRow = await pool.query("SELECT data FROM ipl_store WHERE key = $1", [`score:${code}`]);
      const score = scoreRow.rows[0]?.data as any;
      if (!score || score.matchStatus !== "Complete") continue;

      let winner: string | null = null;

      // 1. Try stored resultText on the score record
      if (score.resultText) winner = parseWinnerStartup(score.resultText, pred.t1, pred.t2);

      // 2. Try raw_scorecard resultText (saved by cricapi route during live fetch)
      if (!winner && score.matchId) {
        const rawRow = await pool.query("SELECT data FROM ipl_store WHERE key = $1", [`raw_scorecard:${score.matchId}`]);
        const raw = rawRow.rows[0]?.data as any;
        if (raw?.resultText) winner = parseWinnerStartup(raw.resultText, pred.t1, pred.t2);
      }

      // 3. Infer from score string (higher runs wins in T20)
      if (!winner && score.score) winner = inferWinnerFromScore(score.score, pred.t1, pred.t2);

      if (winner) {
        pred.result = winner;
        await pool.query(
          "UPDATE ipl_store SET data = $1::jsonb, updated_at = NOW() WHERE key = $2",
          [JSON.stringify(pred), row.key]
        );
        logger.info({ code, winner }, "[startup] Patched missing pred result");
      }
    }
  } catch (e: any) {
    logger.error({ err: e.message }, "[startup] patchMissingPredResults failed");
  }
}

// ── ONE-TIME: restore all corrected PUB020 XIs (Apr 12 2026) ────────────────
// Applied at every startup until teams are confirmed correct.
// ADIPOLYGON: screenshot-confirmed (Philip Salt, not Hazlewood). C: Kohli, VC: SKY.
// RAM: individual save at 19:24 IST had Jacob Duffy + Krunal Pandya (league had Hazlewood + Hardik).
// THAM: individual save had Jacob Duffy (not Hazlewood) and Rohit C / Kohli VC (league had them swapped).

const PUB020_CORRECT_TEAMS: Record<string, {
  selected: any[];
  captain: string;
  vc: string;
}> = {
  ADIPOLYGON: {
    captain: "Virat Kohli",
    vc:      "Suryakumar Yadav",
    selected: [
      { c: 10,   n: "Rohit Sharma",      r: "BAT", os: false, team: "MI"  },
      { c: 8.5,  n: "Ryan Rickelton",    r: "WK",  os: true,  team: "MI"  },
      { c: 10.5, n: "Suryakumar Yadav",  r: "BAT", os: false, team: "MI"  },
      { c: 10.5, n: "Virat Kohli",       r: "BAT", os: false, team: "RCB" },
      { c: 9.5,  n: "Philip Salt",       r: "WK",  os: true,  team: "RCB" },
      { c: 9.5,  n: "Rajat Patidar",     r: "BAT", os: false, team: "RCB" },
      { c: 8.5,  n: "Devdutt Padikkal",  r: "BAT", os: false, team: "RCB" },
      { c: 7,    n: "Jacob Duffy",       r: "BWL", os: true,  team: "RCB" },
      { c: 10,   n: "Hardik Pandya",     r: "AR",  os: false, team: "MI"  },
      { c: 9.5,  n: "Tim David",         r: "AR",  os: true,  team: "RCB" },
      { c: 10.5, n: "Jasprit Bumrah",    r: "BWL", os: false, team: "MI"  },
    ],
  },
  RAM: {
    captain: "Virat Kohli",
    vc:      "Devdutt Padikkal",
    selected: [
      { c: 8.5,  n: "Devdutt Padikkal",  r: "BAT", os: false, team: "RCB" },
      { c: 9.5,  n: "Rajat Patidar",     r: "BAT", os: false, team: "RCB" },
      { c: 9.5,  n: "Tim David",         r: "AR",  os: true,  team: "RCB" },
      { c: 10.5, n: "Virat Kohli",       r: "BAT", os: false, team: "RCB" },
      { c: 10,   n: "Rohit Sharma",      r: "BAT", os: false, team: "MI"  },
      { c: 8.5,  n: "Ryan Rickelton",    r: "WK",  os: true,  team: "MI"  },
      { c: 10.5, n: "Suryakumar Yadav",  r: "BAT", os: false, team: "MI"  },
      { c: 10.5, n: "Jasprit Bumrah",    r: "BWL", os: false, team: "MI"  },
      { c: 8.5,  n: "Bhuvneshwar Kumar", r: "BWL", os: false, team: "RCB" },
      { c: 7,    n: "Jacob Duffy",       r: "BWL", os: true,  team: "RCB" },
      { c: 9,    n: "Krunal Pandya",     r: "AR",  os: false, team: "RCB" },
    ],
  },
  THAM: {
    captain: "Rohit Sharma",
    vc:      "Virat Kohli",
    selected: [
      { c: 10.5, n: "Virat Kohli",       r: "BAT", os: false, team: "RCB" },
      { c: 9.5,  n: "Rajat Patidar",     r: "BAT", os: false, team: "RCB" },
      { c: 10.5, n: "Suryakumar Yadav",  r: "BAT", os: false, team: "MI"  },
      { c: 10,   n: "Rohit Sharma",      r: "BAT", os: false, team: "MI"  },
      { c: 10,   n: "Hardik Pandya",     r: "AR",  os: false, team: "MI"  },
      { c: 8.5,  n: "Devdutt Padikkal",  r: "BAT", os: false, team: "RCB" },
      { c: 8.5,  n: "Ryan Rickelton",    r: "WK",  os: true,  team: "MI"  },
      { c: 9,    n: "Krunal Pandya",     r: "AR",  os: false, team: "RCB" },
      { c: 10.5, n: "Jasprit Bumrah",    r: "BWL", os: false, team: "MI"  },
      { c: 7,    n: "Jacob Duffy",       r: "BWL", os: true,  team: "RCB" },
      { c: 9.5,  n: "Tilak Varma",       r: "BAT", os: false, team: "MI"  },
    ],
  },
};

async function restorePub020Teams(pool: pg.Pool): Promise<void> {
  try {
    const row = await pool.query("SELECT data FROM ipl_store WHERE key = 'league:PUB020'");
    if (!row.rows.length) return;
    const lg = row.rows[0].data as any;
    const teams: any[] = lg.teams ?? [];
    let changed = false;

    for (const [owner, correct] of Object.entries(PUB020_CORRECT_TEAMS)) {
      const idx = teams.findIndex((t: any) => t.ownerName === owner);
      if (idx < 0) continue;

      const existing = teams[idx];
      const existingNames = (existing.selected ?? []).map((p: any) => p.n).sort().join(",");
      const correctNames  = correct.selected.map(p => p.n).sort().join(",");
      const captainOk     = existing.captain === correct.captain;
      const vcOk          = existing.vc === correct.vc;

      if (existingNames === correctNames && captainOk && vcOk) {
        logger.info({ owner }, "[startup] PUB020 team already correct — skipping");
        continue;
      }

      teams[idx] = { ...existing, selected: correct.selected, captain: correct.captain, vc: correct.vc };
      changed = true;
      logger.info({ owner, captain: correct.captain, vc: correct.vc }, "[startup] Restored PUB020 team");

      // ── Also sync the personal team record ───────────────────────────────
      await pool.query(
        `UPDATE ipl_store
         SET data = data
           || jsonb_build_object('selected', $1::jsonb, 'captain', $2::text, 'vc', $3::text),
           updated_at = NOW()
         WHERE key = $4`,
        [JSON.stringify(correct.selected), correct.captain, correct.vc, `team:${owner}:20`]
      );
    }

    if (changed) {
      lg.teams = teams;
      await pool.query(
        "UPDATE ipl_store SET data = $1::jsonb, updated_at = NOW() WHERE key = 'league:PUB020'",
        [JSON.stringify(lg)]
      );
      logger.info("[startup] league:PUB020 teams written to DB");
    }
  } catch (e: any) {
    logger.error({ err: e.message }, "[startup] restorePub020Teams failed");
  }
}

const PgSession = connectPg(session);

const sessionPool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL?.includes("localhost") ? false : { rejectUnauthorized: false },
  max: 3,
});

// Create the session table manually (avoids connect-pg-simple's SQL file lookup which fails after esbuild bundling)
sessionPool.query(`
  CREATE TABLE IF NOT EXISTS ipl_sessions (
    sid    VARCHAR    NOT NULL PRIMARY KEY,
    sess   JSON       NOT NULL,
    expire TIMESTAMP(6) NOT NULL
  );
  CREATE INDEX IF NOT EXISTS ipl_sessions_expire_idx ON ipl_sessions (expire);
`).catch((e) => console.error("Session table init warning:", e.message));

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    store: new PgSession({
      pool: sessionPool,
      tableName: "ipl_sessions",
    }),
    secret: process.env.SESSION_SECRET ?? "ipl-fantasy-dev-secret",
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
      httpOnly: true,
      sameSite: "lax",
    },
  })
);

// Track API call counts per route for the current IST day
app.use("/api", (req: Request, _res: Response, next: NextFunction) => {
  const parts = req.path.replace(/^\//, "").split("/");
  const label = parts[0] || "root"; // e.g. "cricapi", "intel", "league", "auth"
  trackCall(label);
  next();
});

app.use("/api", router);

export { sessionPool, patchMissingPredResults, restorePub020Teams };
export default app;
