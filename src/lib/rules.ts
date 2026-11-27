//Every tunable number from the SRS business rules lives here, so OI-04 tuning is a one-file change

//BRL-01, FR-04
export const INVITE_TTL_DAYS = 7;

//FR-06
export const SESSION_IDLE_MINUTES = 30;

//NFR-03
export const MAX_FAILED_LOGINS = 5;
export const LOCKOUT_MINUTES = 15;

//BRL-05
export const XP = {
  SUBMIT_QUEST: 10,
  COMPLETE_REVIEW: 25,
  RESOLVE_FAST: 10,
  HELPFUL_RATING: 15,
  //CR-02: the reviewer whose comment the submitter thanked
  COIN: 5,
  //CR-03: a Guild Master confirmed the comment was right
  SEAL_ENDORSED: 10,
} as const;
//CHALLENGE and COMMENDATION pay whatever the Guild Master set, so they have no fixed amount here
export type XpAction = keyof typeof XP | "CHALLENGE" | "COMMENDATION";

//CR-03 commendations: a few fixed sizes, at most one per student per Manila day,
//and a daily limit per Guild Master, so bonus XP cannot swamp earned XP
export const COMMEND_XP = [10, 25, 50] as const;
export const COMMENDS_PER_GM_PER_DAY = 10;

//Only the first few quests a day earn submit XP, so junk quests cannot farm points.
//Submitting more still works; it just pays nothing.
export const SUBMIT_XP_DAILY_CAP = 3;

//Manila has no daylight saving, so its day starts at a fixed 16:00 UTC
const MANILA_OFFSET_MS = 8 * 3_600_000;
export function manilaDayStart(now = Date.now()) {
  return new Date(Math.floor((now + MANILA_OFFSET_MS) / 86_400_000) * 86_400_000 - MANILA_OFFSET_MS);
}

//Weeks run Monday to Sunday, Manila time (streaks FR-29, dashboard FR-44)
export function manilaWeekStart(now = Date.now()) {
  const day = manilaDayStart(now);
  const dow = new Date(day.getTime() + MANILA_OFFSET_MS).getUTCDay();
  return new Date(day.getTime() - ((dow + 6) % 7) * 86_400_000);
}

//"YYYY-MM-DD" of a Manila calendar day, for date columns and labels
export function manilaDateKey(d: Date) {
  return new Date(d.getTime() + MANILA_OFFSET_MS).toISOString().slice(0, 10);
}

export const FAST_RESOLVE_HOURS = 48;

export const RANKS = [
  { rank: "APPRENTICE", label: "Apprentice", min: 0 },
  { rank: "JOURNEYMAN", label: "Journeyman", min: 100 },
  { rank: "ADEPT", label: "Adept", min: 300 },
  { rank: "EXPERT", label: "Expert", min: 600 },
  { rank: "MASTER", label: "Master", min: 1000 },
] as const;
export type RankCode = (typeof RANKS)[number]["rank"];

export function rankFor(xp: number): RankCode {
  let current: RankCode = "APPRENTICE";
  for (const r of RANKS) if (xp >= r.min) current = r.rank;
  return current;
}

export function rankProgress(xp: number) {
  const idx = RANKS.findLastIndex((r) => xp >= r.min);
  const cur = RANKS[idx];
  const next = RANKS[idx + 1];
  if (!next) return { label: cur.label, next: null, pct: 100, toNext: 0 };
  const pct = Math.round(((xp - cur.min) / (next.min - cur.min)) * 100);
  return { label: cur.label, next: next.label, pct, toNext: next.min - xp };
}

//BRL-08 (used by the Release 3 daily job)
export const STALE_HOURS = 72;
export const REASSIGN_DAYS = 7;

export function isStale(status: string, assignedAt: Date | null, now = Date.now()) {
  return status === "IN_REVIEW" && !!assignedAt && now - assignedAt.getTime() > STALE_HOURS * 3_600_000;
}

//BRL-06
export const STREAK_BADGE_WEEKS = 3;
export const HELPFUL_BADGE_COUNT = 10;

//FR-09, SEC-06
export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;

//Data dictionary 7.3
export const LIMITS = {
  name: 100,
  title: 120,
  contextMin: 10,
  context: 500,
  notes: 1000,
  link: 300,
  snippet: 10000,
  comment: 2000,
  reason: 500,
} as const;

export function formatRef(refNo: number) {
  return `QS-${String(refNo).padStart(6, "0")}`;
}

//Languages accepted during the pilot (CR-01 scope). Key is what is stored; label is what people see.
export const LANGUAGES = { c: { label: "C", ext: "c" }, cpp: { label: "C++", ext: "cpp" } } as const;
export type Language = keyof typeof LANGUAGES;
