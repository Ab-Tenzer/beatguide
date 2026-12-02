import { describe, expect, it } from 'vitest';
import { awardProgress, buildProgressView, dayNumber, emptyProgress, localDateKey, mergeProgress, parseProgress } from './model';
import type { ProgressAction, ProgressData } from './model';

const at = (year: number, month: number, day: number, hour = 12, minute = 0) => new Date(year, month - 1, day, hour, minute);
const view = (data: ProgressData, now = at(2026, 12, 2)) => buildProgressView(data, now, true);
const earn = (data: ProgressData, action: ProgressAction, now = at(2026, 12, 2)) => awardProgress(data, action, now).data;

describe('music rewards', () => {
  it('starts with real empty progress and no earned badges', () => {
    const result = view(emptyProgress());
    expect(result).toMatchObject({ xp: 0, level: 1, levelXp: 0, nextLevelXp: 250, streak: 0, bestStreak: 0, activeToday: false });
    expect(result.quests.map((quest) => [quest.id, quest.xp, quest.complete])).toEqual([['create', 50, false], ['practice', 25, false], ['export', 75, false]]);
    expect(result.badges.every((badge) => !badge.earned)).toBe(true);
  });

  it('awards each daily action once and exactly one all-quests bonus', () => {
    let data = emptyProgress();
    for (const [action, xp] of [['create', 50], ['practice', 25], ['export', 100]] as const) {
      const next = awardProgress(data, action, at(2026, 12, 2));
      expect(next.awarded).toBe(xp);
      data = next.data;
      expect(awardProgress(data, action, at(2026, 12, 2)).awarded).toBe(0);
    }
    expect(view(data)).toMatchObject({ xp: 175, streak: 1, bestStreak: 1, activeToday: true });
    expect(view(data).quests.every((quest) => quest.complete)).toBe(true);
    expect(view(data).badges.find((badge) => badge.id === 'complete-session')?.earned).toBe(true);
  });

  it('gives the bonus regardless of which quest is finished last', () => {
    let data = earn(emptyProgress(), 'export');
    data = earn(data, 'practice');
    expect(awardProgress(data, 'create', at(2026, 12, 2)).awarded).toBe(75);
  });

  it('starts a fresh quest day at local midnight without losing lifetime XP', () => {
    let data = earn(emptyProgress(), 'create', at(2026, 12, 2, 23, 59));
    expect(view(data, at(2026, 12, 3, 0)).quests.every((quest) => !quest.complete)).toBe(true);
    const next = awardProgress(data, 'create', at(2026, 12, 3, 0));
    expect(next.awarded).toBe(50);
    data = next.data;
    expect(view(data, at(2026, 12, 3))).toMatchObject({ xp: 100, streak: 2, bestStreak: 2 });
  });

  it('allows two automatic rest days without adding XP or fake creative days', () => {
    let data = earn(emptyProgress(), 'practice', at(2026, 12, 1));
    data = earn(data, 'create', at(2026, 12, 2));
    expect(view(data, at(2026, 12, 4))).toMatchObject({ streak: 2, bestStreak: 2, xp: 75, activeToday: false });
    expect(view(data, at(2026, 12, 5))).toMatchObject({ streak: 2, bestStreak: 2, xp: 75 });
    data = earn(data, 'export', at(2026, 12, 5));
    expect(view(data, at(2026, 12, 5))).toMatchObject({ streak: 3, bestStreak: 3, xp: 150, weeklyDays: 3 });
    expect(view(data, at(2026, 12, 5)).week.filter((day) => day.complete)).toHaveLength(3);
    expect(view(parseProgress(JSON.stringify(data)), at(2026, 12, 7)).streak).toBe(3);
  });

  it('starts a fresh streak after a longer break, retaining all XP and earned milestones', () => {
    let data = emptyProgress();
    for (let day = 1; day <= 3; day++) data = earn(data, 'create', at(2026, 12, day));
    const before = view(data, at(2026, 12, 3));
    const rested = view(data, at(2026, 12, 7));
    expect(rested).toMatchObject({ streak: 0, bestStreak: 3, xp: 150 });
    expect(rested.badges).toEqual(before.badges);
    data = earn(data, 'practice', at(2026, 12, 7));
    expect(view(data, at(2026, 12, 7))).toMatchObject({ streak: 1, bestStreak: 3, xp: 175 });
  });

  it('does not re-award quests or bonuses after the clock rolls back, including after reload', () => {
    let data = emptyProgress();
    for (const action of ['create', 'practice', 'export'] as const) data = earn(data, action);
    data = earn(data, 'create', at(2026, 12, 3));
    data = parseProgress(JSON.stringify(data));
    for (const action of ['create', 'practice', 'export'] as const) expect(awardProgress(data, action, at(2026, 12, 2)).awarded).toBe(0);
    expect(view(data).xp).toBe(225);
  });

  it('levels up every 250 XP without spending lifetime XP or losing earned badges', () => {
    let data = emptyProgress();
    for (let day = 1; day <= 7; day++) {
      for (const action of ['create', 'practice', 'export'] as const) data = earn(data, action, at(2026, 12, day));
    }
    expect(view(data, at(2026, 12, 7))).toMatchObject({ xp: 1225, level: 5, levelXp: 225, nextLevelXp: 250, streak: 7 });
    expect(view(data, at(2026, 12, 20)).badges.every((badge) => badge.earned)).toBe(true);
  });

  it('shows Monday through Sunday, including month boundaries and one local today', () => {
    const data = earn(emptyProgress(), 'create', at(2026, 11, 30));
    const week = view(data).week;
    expect(week.map((day) => day.date)).toEqual(['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
    expect(week.map((day) => day.label)).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
    expect(week.filter((day) => day.today).map((day) => day.date)).toEqual(['2026-12-02']);
    expect(week[0].complete).toBe(true);
  });

  it('uses local date components even when the UTC day differs', () => {
    const now = at(2026, 12, 2, 0, 5);
    expect(localDateKey(now)).toBe('2026-12-02');
    expect(earn(emptyProgress(), 'create', now).days).toEqual({ '2026-12-02': 1 });
  });

  it('treats calendar dates across spring-forward and fall-back as consecutive days', () => {
    for (const dates of [[at(2026, 3, 7), at(2026, 3, 8), at(2026, 3, 9)], [at(2026, 10, 31), at(2026, 11, 1), at(2026, 11, 2)]]) {
      let data = emptyProgress();
      for (const date of dates) data = earn(data, 'practice', date);
      expect(view(data, dates[2]).streak).toBe(3);
    }
    expect(dayNumber('2026-03-09')! - dayNumber('2026-03-08')!).toBe(1);
    expect(dayNumber('2026-11-02')! - dayNumber('2026-11-01')!).toBe(1);
  });
});

describe('progress data validation', () => {
  it.each([null, '{oops', 'null', '[]', '{}', '{"version":2,"days":{"2026-12-02":7}}', '{"version":1,"days":[]}'])('recovers safely from invalid storage: %s', (raw) => {
    expect(view(parseProgress(raw)).xp).toBe(0);
  });

  it('salvages valid days and ignores invalid dates, masks and untrusted totals', () => {
    const data = parseProgress(JSON.stringify({
      version: 1,
      xp: 999999,
      bestStreak: 999,
      days: { '2026-12-02': 3, '2026-02-30': 7, '2026-13-01': 7, '2026-12-03': '7', '2026-12-04': 8, '2026-12-05': -1, '2026-12-06': 1.5, bad: 7 },
    }));
    expect(data.days).toEqual({ '2026-12-02': 3 });
    expect(view(data)).toMatchObject({ xp: 75, bestStreak: 1 });
  });

  it('validates leap years and low-numbered years without Date.UTC’s 1900 offset', () => {
    expect(dayNumber('2024-02-29')).not.toBeNull();
    expect(dayNumber('2026-02-29')).toBeNull();
    expect(dayNumber('0099-01-02')! - dayNumber('0099-01-01')!).toBe(1);
    expect(dayNumber('0000-01-01')).toBeNull();
  });

  it('merges separately saved actions without counting one quest twice', () => {
    const left = earn(emptyProgress(), 'create');
    const right = earn(earn(emptyProgress(), 'create'), 'export');
    const merged = mergeProgress(left, right);
    expect(view(merged).xp).toBe(125);
    expect(awardProgress(merged, 'create', at(2026, 12, 2)).awarded).toBe(0);
    expect(awardProgress(merged, 'practice', at(2026, 12, 2)).awarded).toBe(50);
  });
});
