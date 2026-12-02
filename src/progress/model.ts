export type ProgressAction = 'create' | 'practice' | 'export';

/** Keep the day ledger: a clock change must never make an earned quest new again. */
export interface ProgressData {
  version: 1;
  days: Record<string, number>;
}

export interface ProgressView {
  xp: number;
  level: number;
  levelXp: number;
  /** XP needed within each level, rather than a lifetime XP threshold. */
  nextLevelXp: number;
  streak: number;
  bestStreak: number;
  activeToday: boolean;
  weeklyDays: number;
  storageAvailable: boolean;
  week: { date: string; label: string; complete: boolean; today: boolean }[];
  quests: { id: ProgressAction; title: string; description: string; xp: number; complete: boolean }[];
  badges: { id: string; title: string; description: string; earned: boolean }[];
}

const DAY_MS = 86_400_000;
const LEVEL_XP = 250;
/** Two automatic rest days between creative days, with no payment or daily check-in. */
export const STREAK_REST_DAYS = 2;
const COMPLETE_DAY = 7;
const COMPLETE_BONUS = 25;
const ACTION_BITS: Record<ProgressAction, number> = { create: 1, practice: 2, export: 4 };
const QUESTS = [
  { id: 'create', title: 'Shape your sound', description: 'Edit a beat or melody.', xp: 50 },
  { id: 'practice', title: 'Find your groove', description: 'Listen to your track for 30 seconds.', xp: 25 },
  { id: 'export', title: 'Finish a track', description: 'Download a WAV.', xp: 75 },
] as const;

export const emptyProgress = (): ProgressData => ({ version: 1, days: {} });

/** Use the listener's local calendar, not UTC or elapsed 24-hour intervals. */
export function localDateKey(now: Date): string {
  return `${String(now.getFullYear()).padStart(4, '0')}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

/** A civil-day ordinal; DST never changes the distance between calendar dates. */
export function dayNumber(key: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return null;
  const [year, month, day] = key.split('-').map(Number);
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return date.getTime() / DAY_MS;
}

function keyFromDay(day: number): string {
  const date = new Date(day * DAY_MS);
  return `${String(date.getUTCFullYear()).padStart(4, '0')}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
}

/** XP and streaks are derived from validated actions, never trusted stored totals. */
export function parseProgress(raw: string | null): ProgressData {
  if (!raw) return emptyProgress();
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object' || Array.isArray(value)) return emptyProgress();
    const candidate = value as Record<string, unknown>;
    if (candidate.version !== 1 || !candidate.days || typeof candidate.days !== 'object' || Array.isArray(candidate.days)) return emptyProgress();
    const days: Record<string, number> = {};
    for (const [key, mask] of Object.entries(candidate.days)) {
      if (dayNumber(key) !== null && typeof mask === 'number' && Number.isInteger(mask) && mask >= 1 && mask <= COMPLETE_DAY) {
        days[key] = mask;
      }
    }
    return { version: 1, days };
  } catch {
    return emptyProgress();
  }
}

/** Merge other tabs' saved actions without losing unsaved in-memory progress. */
export function mergeProgress(left: ProgressData, right: ProgressData): ProgressData {
  let days = left.days;
  for (const [key, mask] of Object.entries(right.days)) {
    const merged = (days[key] ?? 0) | mask;
    if (merged === days[key]) continue;
    if (days === left.days) days = { ...days };
    days[key] = merged;
  }
  return days === left.days ? left : { version: 1, days };
}

function dayXp(mask: number): number {
  return QUESTS.reduce((xp, quest) => xp + ((mask & ACTION_BITS[quest.id]) ? quest.xp : 0), 0)
    + (mask === COMPLETE_DAY ? COMPLETE_BONUS : 0);
}

export function awardProgress(data: ProgressData, action: ProgressAction, now: Date): { data: ProgressData; awarded: number } {
  const key = localDateKey(now);
  const bit = ACTION_BITS[action];
  if (!bit || dayNumber(key) === null) return { data, awarded: 0 };
  const previous = data.days[key] ?? 0;
  if (previous & bit) return { data, awarded: 0 };
  const next = previous | bit;
  return {
    data: { version: 1, days: { ...data.days, [key]: next } },
    awarded: dayXp(next) - dayXp(previous),
  };
}

export function buildProgressView(data: ProgressData, now: Date, storageAvailable: boolean): ProgressView {
  const today = localDateKey(now);
  const todayNumber = dayNumber(today) ?? 0;
  const todayMask = data.days[today] ?? 0;
  const entries = Object.entries(data.days);
  const days = entries.map(([key]) => dayNumber(key)).filter((day): day is number => day !== null).sort((a, b) => a - b);
  const activeDays = new Set(days);
  let bestStreak = 0;
  let run = 0;
  let previous: number | undefined;
  for (const day of days) {
    run = previous !== undefined && day - previous <= STREAK_REST_DAYS + 1 ? run + 1 : 1;
    bestStreak = Math.max(bestStreak, run);
    previous = day;
  }
  // Count creative days only. Rest days bridge a streak, but never add days or XP.
  // Today remains available after two full rest days; clock rollback cannot count future activity.
  const pastDays = days.filter((day) => day <= todayNumber);
  let streak = 0;
  const latest = pastDays[pastDays.length - 1];
  if (latest !== undefined && todayNumber - latest <= STREAK_REST_DAYS + 1) {
    for (let i = pastDays.length - 1; i >= 0; i--) {
      if (i < pastDays.length - 1 && pastDays[i + 1] - pastDays[i] > STREAK_REST_DAYS + 1) break;
      streak++;
    }
  }
  const xp = entries.reduce((total, [, mask]) => total + dayXp(mask), 0);
  const level = Math.floor(xp / LEVEL_XP) + 1;
  const weekStart = todayNumber - ((new Date(todayNumber * DAY_MS).getUTCDay() + 6) % 7);
  const weekdayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const hasAction = (action: ProgressAction) => entries.some(([, mask]) => Boolean(mask & ACTION_BITS[action]));
  return {
    xp,
    level,
    levelXp: xp % LEVEL_XP,
    nextLevelXp: LEVEL_XP,
    streak,
    bestStreak,
    activeToday: todayMask > 0,
    weeklyDays: days.filter((day) => day >= weekStart && day <= todayNumber).length,
    storageAvailable,
    week: weekdayLabels.map((label, index) => {
      const day = weekStart + index;
      return { date: keyFromDay(day), label, complete: day <= todayNumber && activeDays.has(day), today: day === todayNumber };
    }),
    quests: QUESTS.map((quest) => ({ ...quest, complete: Boolean(todayMask & ACTION_BITS[quest.id]) })),
    badges: [
      { id: 'first-sound', title: 'First sound', description: 'Edit your first beat or melody.', earned: hasAction('create') },
      { id: 'first-export', title: 'Track finisher', description: 'Export your first WAV.', earned: hasAction('export') },
      { id: 'complete-session', title: 'Full session', description: 'Complete all three quests in one day.', earned: entries.some(([, mask]) => mask === COMPLETE_DAY) },
      { id: 'three-day', title: 'Finding rhythm', description: 'Build a three-day creative streak. Rest days are welcome.', earned: bestStreak >= 3 },
      { id: 'seven-day', title: 'In the groove', description: 'Build a seven-day creative streak. Rest days are welcome.', earned: bestStreak >= 7 },
      { id: 'level-five', title: 'Growing artist', description: 'Reach level five.', earned: level >= 5 },
    ],
  };
}
