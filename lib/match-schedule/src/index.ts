/**
 * Single source of truth for the IPL 2026 match schedule.
 *
 * Both the Vite client (artifacts/fantasy-cricket) and the Express API
 * (artifacts/api-server) import from here so the team-save lock-time logic
 * cannot drift between client and server. Any change to a match's date or
 * start-time MUST be made here once, never re-typed in another file.
 */

export type Match = {
  /** stable match id used as DB key suffix (e.g. team:USER:44) */
  m: number;
  /** human display date, e.g. "Mar 28", "Apr 04", "May 19" (year is SEASON_YEAR) */
  d: string;
  /** team-1 short code (e.g. "MI") */
  t1: string;
  /** team-2 short code (e.g. "LSG") */
  t2: string;
  /** venue */
  v: string;
  /** start hour in IST (24h) */
  hh: number;
  /** start minute in IST */
  mm: number;
};

export const SEASON_YEAR = 2026;

const MONTH_IDX: Record<string, number> = {
  Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5,
  Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11,
};

/** IST = UTC+5:30 */
const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;

/**
 * Full match list. Order is roughly chronological but match IDs are NOT
 * monotonically increasing (e.g. m:73 sits between m:33 and m:34, m:999
 * is the rescheduled PBKS-vs-LSG of Apr 19, m:67-72 are make-up fixtures
 * inserted after the regular numbering). Do not assume id order == date order;
 * use chronoMid() helpers in the client when ordering matters.
 */
export const SCHEDULE: Match[] = [
  {m:1,d:"Mar 28",t1:"RCB",t2:"SRH",v:"Chinnaswamy, Bengaluru",hh:19,mm:30},
  {m:2,d:"Mar 29",t1:"MI",t2:"KKR",v:"Wankhede, Mumbai",hh:19,mm:30},
  {m:3,d:"Mar 30",t1:"RR",t2:"CSK",v:"Barsapara, Guwahati",hh:19,mm:30},
  {m:4,d:"Mar 31",t1:"PBKS",t2:"GT",v:"MYS, Chandigarh",hh:19,mm:30},
  {m:5,d:"Apr 01",t1:"LSG",t2:"DC",v:"Ekana, Lucknow",hh:19,mm:30},
  {m:6,d:"Apr 02",t1:"KKR",t2:"SRH",v:"Eden Gardens, Kolkata",hh:19,mm:30},
  {m:7,d:"Apr 03",t1:"CSK",t2:"PBKS",v:"Chepauk, Chennai",hh:19,mm:30},
  {m:8,d:"Apr 04",t1:"DC",t2:"MI",v:"Arun Jaitley, Delhi",hh:15,mm:30},
  {m:9,d:"Apr 04",t1:"GT",t2:"RR",v:"NM Stadium, Ahmedabad",hh:19,mm:30},
  {m:10,d:"Apr 05",t1:"SRH",t2:"LSG",v:"RGI Stadium, Hyderabad",hh:15,mm:30},
  {m:11,d:"Apr 05",t1:"RCB",t2:"CSK",v:"Chinnaswamy, Bengaluru",hh:19,mm:30},
  {m:12,d:"Apr 06",t1:"KKR",t2:"PBKS",v:"Eden Gardens, Kolkata",hh:19,mm:30},
  {m:13,d:"Apr 07",t1:"RR",t2:"MI",v:"Barsapara, Guwahati",hh:19,mm:30},
  {m:14,d:"Apr 08",t1:"DC",t2:"GT",v:"Arun Jaitley, Delhi",hh:19,mm:30},
  {m:15,d:"Apr 09",t1:"KKR",t2:"LSG",v:"Eden Gardens, Kolkata",hh:19,mm:30},
  {m:16,d:"Apr 10",t1:"RR",t2:"RCB",v:"Barsapara, Guwahati",hh:19,mm:30},
  {m:17,d:"Apr 11",t1:"PBKS",t2:"SRH",v:"MYS, Chandigarh",hh:15,mm:30},
  {m:18,d:"Apr 11",t1:"CSK",t2:"DC",v:"Chepauk, Chennai",hh:19,mm:30},
  {m:19,d:"Apr 12",t1:"LSG",t2:"GT",v:"Ekana, Lucknow",hh:15,mm:30},
  {m:20,d:"Apr 12",t1:"MI",t2:"RCB",v:"Wankhede, Mumbai",hh:19,mm:30},
  {m:21,d:"Apr 13",t1:"SRH",t2:"RR",v:"RGI Stadium, Hyderabad",hh:19,mm:30},
  {m:22,d:"Apr 14",t1:"CSK",t2:"KKR",v:"Chepauk, Chennai",hh:19,mm:30},
  {m:23,d:"Apr 15",t1:"RCB",t2:"LSG",v:"Chinnaswamy, Bengaluru",hh:19,mm:30},
  {m:24,d:"Apr 16",t1:"MI",t2:"PBKS",v:"Wankhede, Mumbai",hh:19,mm:30},
  {m:25,d:"Apr 17",t1:"GT",t2:"KKR",v:"NM Stadium, Ahmedabad",hh:19,mm:30},
  {m:26,d:"Apr 18",t1:"RCB",t2:"DC",v:"Chinnaswamy, Bengaluru",hh:15,mm:30},
  {m:27,d:"Apr 18",t1:"SRH",t2:"CSK",v:"RGI Stadium, Hyderabad",hh:19,mm:30},
  {m:28,d:"Apr 19",t1:"KKR",t2:"RR",v:"Eden Gardens, Kolkata",hh:15,mm:30},
  {m:999,d:"Apr 19",t1:"PBKS",t2:"LSG",v:"MYS, Chandigarh",hh:19,mm:30},
  {m:29,d:"Apr 20",t1:"GT",t2:"MI",v:"NM Stadium, Ahmedabad",hh:19,mm:30},
  {m:30,d:"Apr 21",t1:"SRH",t2:"DC",v:"RGI Stadium, Hyderabad",hh:19,mm:30},
  {m:31,d:"Apr 22",t1:"LSG",t2:"RR",v:"Ekana, Lucknow",hh:19,mm:30},
  {m:32,d:"Apr 23",t1:"MI",t2:"CSK",v:"Wankhede, Mumbai",hh:19,mm:30},
  {m:33,d:"Apr 24",t1:"RCB",t2:"GT",v:"Chinnaswamy, Bengaluru",hh:19,mm:30},
  {m:73,d:"Apr 25",t1:"DC",t2:"PBKS",v:"Arun Jaitley, Delhi",hh:15,mm:30},
  {m:34,d:"Apr 25",t1:"SRH",t2:"RR",v:"Sawai Mansingh, Jaipur",hh:19,mm:30},
  {m:35,d:"Apr 26",t1:"GT",t2:"CSK",v:"NM Stadium, Ahmedabad",hh:15,mm:30},
  {m:36,d:"Apr 26",t1:"LSG",t2:"KKR",v:"Ekana, Lucknow",hh:19,mm:30},
  {m:37,d:"Apr 27",t1:"DC",t2:"RCB",v:"Arun Jaitley, Delhi",hh:19,mm:30},
  {m:67,d:"Apr 28",t1:"PBKS",t2:"RR",v:"MYS, Chandigarh",hh:19,mm:30},
  {m:39,d:"Apr 29",t1:"MI",t2:"SRH",v:"Wankhede, Mumbai",hh:19,mm:30},
  {m:40,d:"Apr 30",t1:"GT",t2:"RCB",v:"NM Stadium, Ahmedabad",hh:19,mm:30},
  {m:41,d:"May 01",t1:"RR",t2:"DC",v:"Sawai Mansingh, Jaipur",hh:19,mm:30},
  {m:42,d:"May 02",t1:"CSK",t2:"MI",v:"Chepauk, Chennai",hh:19,mm:30},
  {m:43,d:"May 03",t1:"SRH",t2:"KKR",v:"RGI Stadium, Hyderabad",hh:15,mm:30},
  {m:68,d:"May 03",t1:"GT",t2:"PBKS",v:"NM Stadium, Ahmedabad",hh:19,mm:30},
  {m:44,d:"May 04",t1:"MI",t2:"LSG",v:"Wankhede, Mumbai",hh:19,mm:30},
  {m:46,d:"May 05",t1:"DC",t2:"CSK",v:"Arun Jaitley, Delhi",hh:19,mm:30},
  {m:47,d:"May 06",t1:"SRH",t2:"PBKS",v:"RGI Stadium, Hyderabad",hh:19,mm:30},
  {m:48,d:"May 07",t1:"LSG",t2:"RCB",v:"Ekana, Lucknow",hh:19,mm:30},
  {m:49,d:"May 08",t1:"DC",t2:"KKR",v:"Arun Jaitley, Delhi",hh:19,mm:30},
  {m:69,d:"May 09",t1:"RR",t2:"GT",v:"Sawai Mansingh, Jaipur",hh:19,mm:30},
  {m:51,d:"May 10",t1:"CSK",t2:"LSG",v:"Chepauk, Chennai",hh:15,mm:30},
  {m:52,d:"May 10",t1:"RCB",t2:"MI",v:"Raipur Cricket Stadium",hh:19,mm:30},
  {m:70,d:"May 11",t1:"PBKS",t2:"DC",v:"HPCA, Dharamsala",hh:19,mm:30},
  {m:53,d:"May 12",t1:"GT",t2:"SRH",v:"NM Stadium, Ahmedabad",hh:19,mm:30},
  {m:54,d:"May 13",t1:"RCB",t2:"KKR",v:"Raipur Cricket Stadium",hh:19,mm:30},
  {m:55,d:"May 14",t1:"PBKS",t2:"MI",v:"HPCA, Dharamsala",hh:19,mm:30},
  {m:56,d:"May 15",t1:"LSG",t2:"CSK",v:"Ekana, Lucknow",hh:19,mm:30},
  {m:57,d:"May 16",t1:"KKR",t2:"GT",v:"Eden Gardens, Kolkata",hh:19,mm:30},
  {m:58,d:"May 17",t1:"PBKS",t2:"RCB",v:"HPCA, Dharamsala",hh:15,mm:30},
  {m:59,d:"May 17",t1:"DC",t2:"RR",v:"Arun Jaitley, Delhi",hh:19,mm:30},
  {m:60,d:"May 18",t1:"CSK",t2:"SRH",v:"Chepauk, Chennai",hh:19,mm:30},
  {m:71,d:"May 19",t1:"RR",t2:"LSG",v:"Sawai Mansingh, Jaipur",hh:19,mm:30},
  {m:61,d:"May 20",t1:"KKR",t2:"MI",v:"Eden Gardens, Kolkata",hh:19,mm:30},
  {m:62,d:"May 21",t1:"CSK",t2:"GT",v:"Chepauk, Chennai",hh:19,mm:30},
  {m:63,d:"May 22",t1:"SRH",t2:"RCB",v:"RGI Stadium, Hyderabad",hh:19,mm:30},
  {m:72,d:"May 23",t1:"LSG",t2:"PBKS",v:"Ekana, Lucknow",hh:19,mm:30},
  {m:65,d:"May 24",t1:"KKR",t2:"DC",v:"Eden Gardens, Kolkata",hh:19,mm:30},
  {m:66,d:"May 24",t1:"MI",t2:"RR",v:"Wankhede, Mumbai",hh:15,mm:30},
  // ── Playoffs (IPL 2026) — teams may show as TBC until preceding game decides ──
  {m:200,d:"May 26",t1:"RCB",t2:"GT", v:"HPCA, Dharamsala",            hh:19,mm:30}, // Qualifier 1
  {m:201,d:"May 27",t1:"SRH",t2:"RR", v:"Maharaja Yadavindra, Mullanpur",hh:19,mm:30}, // Eliminator
  {m:202,d:"May 29",t1:"GT", t2:"RR", v:"Maharaja Yadavindra, Mullanpur",hh:19,mm:30}, // Qualifier 2 (Q1 loser vs Eliminator winner)
  {m:203,d:"May 31",t1:"RCB",t2:"GT", v:"Narendra Modi Stadium, Ahmedabad",hh:19,mm:30}, // Final (Q1 winner vs Q2 winner)
];

const _byMid = new Map<number, Match>(SCHEDULE.map(m => [m.m, m]));

/** Lookup match by id, or undefined if unknown. */
export function getMatch(mid: number): Match | undefined {
  return _byMid.get(mid);
}

/**
 * Returns the match start time as a UTC millis epoch, or null if the mid
 * is not in the schedule. Used by the server-side "is the match locked?"
 * guard and any client-side countdown logic that wants the canonical time.
 */
export function matchStartUtcMs(mid: number): number | null {
  const match = _byMid.get(mid);
  if (!match) return null;
  const parts = match.d.split(/\s+/);
  if (parts.length !== 2) return null;
  const monIdx = MONTH_IDX[parts[0]];
  if (monIdx === undefined) return null;
  const day = parseInt(parts[1], 10);
  if (Number.isNaN(day)) return null;
  const istMs = Date.UTC(SEASON_YEAR, monIdx, day, match.hh, match.mm, 0);
  return istMs - IST_OFFSET_MS;
}
