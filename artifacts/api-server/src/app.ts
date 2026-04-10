import express, { type Express, type Request, type Response, type NextFunction } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import session from "express-session";
import connectPg from "connect-pg-simple";
import pg from "pg";
import router from "./routes";
import { logger } from "./lib/logger";
import { trackCall } from "./lib/apiMetrics";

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

export default app;
