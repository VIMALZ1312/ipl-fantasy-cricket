// In-memory API call counter. Resets daily at midnight IST (18:30 UTC prev day).
// Tracks hits per normalized route label for the current IST calendar day.

type RouteCounters = Record<string, number>;

interface DayMetrics {
  date: string;           // "YYYY-MM-DD" in IST
  counts: RouteCounters;
  total: number;
  since: string;          // ISO timestamp when this day's counter was started
}

function todayIST(): string {
  return new Date(Date.now() + 5.5 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
}

let metrics: DayMetrics = {
  date: todayIST(),
  counts: {},
  total: 0,
  since: new Date().toISOString(),
};

function checkRollover() {
  const today = todayIST();
  if (metrics.date !== today) {
    metrics = { date: today, counts: {}, total: 0, since: new Date().toISOString() };
  }
}

/** Increment the counter for a route label (call from Express middleware). */
export function trackCall(label: string): void {
  checkRollover();
  metrics.counts[label] = (metrics.counts[label] ?? 0) + 1;
  metrics.total += 1;
}

/** Return a snapshot of today's metrics. */
export function getMetrics(): DayMetrics {
  checkRollover();
  return { ...metrics, counts: { ...metrics.counts } };
}
