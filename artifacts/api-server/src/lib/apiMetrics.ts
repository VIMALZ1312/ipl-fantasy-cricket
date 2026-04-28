// In-memory API call counter.
// • Daily counters reset at midnight IST.
// • Monthly provider counters reset on the 1st of each IST month.
// • Per-match call breakdown is kept for the current IST day only.

type RouteCounters = Record<string, number>;

interface ProviderHits {
  cb: number;             // /cricapi/score served from Cricbuzz (primary)
  cricapi: number;        // /cricapi/score served from CricAPI (fallback)
  cb_fail: number;        // Cricbuzz attempted but failed → fell back to CricAPI
  stub: number;           // Off-hours stub returned (no upstream call)
  db: number;             // Off-hours DB snapshot returned
}

// Per-match daily breakdown — keyed by matchId (or "unknown" if no mid).
interface PerMatchEntry {
  matchId: string;
  matchName: string;
  cb: number;
  cricapi: number;
  cb_fail: number;
  total: number;
  lastAt: string;         // ISO timestamp of most recent call
}

interface DayMetrics {
  date: string;           // "YYYY-MM-DD" in IST
  counts: RouteCounters;
  total: number;
  since: string;          // ISO timestamp when this day's counter was started
  providers: ProviderHits;
  perMatch: PerMatchEntry[];
  // Monthly view (carried separately so it survives day rollovers within a month)
  month: string;          // "YYYY-MM" in IST
  monthSince: string;
  providersMonth: ProviderHits;
}

const blankProviders = (): ProviderHits => ({ cb: 0, cricapi: 0, cb_fail: 0, stub: 0, db: 0 });

function todayIST(): string {
  return new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
}
function monthIST(): string {
  return todayIST().slice(0, 7);
}

const perMatch = new Map<string, PerMatchEntry>();

let metrics: DayMetrics = {
  date: todayIST(),
  counts: {},
  total: 0,
  since: new Date().toISOString(),
  providers: blankProviders(),
  perMatch: [],
  month: monthIST(),
  monthSince: new Date().toISOString(),
  providersMonth: blankProviders(),
};

function checkRollover() {
  const today = todayIST();
  const month = monthIST();
  // Day rollover: clear daily counters + per-match
  if (metrics.date !== today) {
    perMatch.clear();
    metrics = {
      ...metrics,
      date: today,
      counts: {},
      total: 0,
      since: new Date().toISOString(),
      providers: blankProviders(),
      perMatch: [],
    };
  }
  // Month rollover: clear monthly providers
  if (metrics.month !== month) {
    metrics.month = month;
    metrics.monthSince = new Date().toISOString();
    metrics.providersMonth = blankProviders();
  }
}

/** Increment the counter for a route label (call from Express middleware). */
export function trackCall(label: string): void {
  checkRollover();
  metrics.counts[label] = (metrics.counts[label] ?? 0) + 1;
  metrics.total += 1;
}

/** Increment a provider counter. Optionally attribute to a specific match. */
export function trackProvider(
  name: keyof ProviderHits,
  match?: { matchId?: string; matchName?: string }
): void {
  checkRollover();
  metrics.providers[name] = (metrics.providers[name] ?? 0) + 1;
  metrics.providersMonth[name] = (metrics.providersMonth[name] ?? 0) + 1;

  // Per-match breakdown: only count meaningful upstream calls (cb / cricapi /
  // cb_fail). Skip stub & db — those are free and would just add noise.
  if (name === "stub" || name === "db") return;
  const mid = match?.matchId || "unknown";
  const existing = perMatch.get(mid) || {
    matchId: mid,
    matchName: match?.matchName || mid,
    cb: 0, cricapi: 0, cb_fail: 0, total: 0,
    lastAt: new Date().toISOString(),
  };
  if (match?.matchName && existing.matchName === mid) existing.matchName = match.matchName;
  (existing as any)[name] += 1;
  existing.total += 1;
  existing.lastAt = new Date().toISOString();
  perMatch.set(mid, existing);
}

/** Return a snapshot of today's metrics (also includes month-to-date totals). */
export function getMetrics(): DayMetrics {
  checkRollover();
  return {
    ...metrics,
    counts: { ...metrics.counts },
    providers: { ...metrics.providers },
    providersMonth: { ...metrics.providersMonth },
    perMatch: Array.from(perMatch.values()).sort((a, b) => b.total - a.total),
  };
}
