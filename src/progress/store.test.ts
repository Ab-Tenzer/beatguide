import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

function memoryStorage() {
  const values = new Map<string, string>();
  return {
    getItem: vi.fn((key: string) => values.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => { values.set(key, value); }),
    removeItem: vi.fn((key: string) => { values.delete(key); }),
    clear: vi.fn(() => values.clear()),
    key: vi.fn((index: number) => [...values.keys()][index] ?? null),
    get length() { return values.size; },
  } satisfies Storage;
}

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 2, 12));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('browser progress persistence', () => {
  it('does not rewrite storage or notify subscribers when periodic refresh changes nothing', async () => {
    const storage = memoryStorage();
    vi.stubGlobal('localStorage', storage);
    const progress = await import('./store');
    progress.recordProgress('create');
    const savedView = progress.useProgress.getState().view;
    const observer = vi.fn();
    const unsubscribe = progress.useProgress.subscribe(observer);
    storage.setItem.mockClear();
    for (let second = 1; second <= 5; second++) {
      vi.setSystemTime(new Date(2026, 11, 2, 12, 0, second));
      progress.refreshProgress();
    }
    expect(progress.useProgress.getState().view).toBe(savedView);
    expect(observer).not.toHaveBeenCalled();
    expect(storage.setItem).not.toHaveBeenCalled();
    unsubscribe();
  });

  it('persists awards and prevents repeats after a full module reload', async () => {
    const storage = memoryStorage();
    vi.stubGlobal('localStorage', storage);
    const first = await import('./store');
    expect(first.recordProgress('create')).toBe(50);
    vi.resetModules();
    const reloaded = await import('./store');
    expect(reloaded.useProgress.getState().view.xp).toBe(50);
    expect(reloaded.recordProgress('create')).toBe(0);
    expect(reloaded.recordProgress('practice')).toBe(25);
    expect(reloaded.recordProgress('export')).toBe(100);
    expect(reloaded.useProgress.getState().view.xp).toBe(175);
  });

  it('refreshes midnight without awarding unearned XP', async () => {
    vi.stubGlobal('localStorage', memoryStorage());
    const progress = await import('./store');
    progress.recordProgress('create');
    vi.setSystemTime(new Date(2026, 11, 3, 0, 1));
    progress.refreshProgress();
    expect(progress.useProgress.getState().view).toMatchObject({ xp: 50, streak: 1, activeToday: false });
    expect(progress.useProgress.getState().view.quests.every((quest) => !quest.complete)).toBe(true);
    expect(progress.recordProgress('create')).toBe(50);
    vi.setSystemTime(new Date(2026, 11, 2, 12));
    progress.refreshProgress();
    expect(progress.recordProgress('create')).toBe(0);
    expect(progress.useProgress.getState().view.xp).toBe(100);
  });

  it('keeps working in memory when storage is unavailable', async () => {
    vi.stubGlobal('localStorage', undefined);
    const progress = await import('./store');
    expect(progress.recordProgress('create')).toBe(50);
    expect(progress.recordProgress('create')).toBe(0);
    expect(() => progress.refreshProgress()).not.toThrow();
    expect(progress.useProgress.getState().view).toMatchObject({ xp: 50, storageAvailable: false });
  });

  it('retains XP when writes exceed quota and persists it when storage recovers', async () => {
    const storage = memoryStorage();
    storage.setItem.mockImplementation(() => { throw new DOMException('Full', 'QuotaExceededError'); });
    vi.stubGlobal('localStorage', storage);
    const progress = await import('./store');
    expect(progress.recordProgress('create')).toBe(50);
    progress.refreshProgress();
    expect(progress.recordProgress('create')).toBe(0);
    expect(progress.recordProgress('practice')).toBe(25);
    expect(progress.useProgress.getState().view).toMatchObject({ xp: 75, storageAvailable: false });
    const recovered = memoryStorage();
    vi.stubGlobal('localStorage', recovered);
    progress.refreshProgress();
    expect(progress.useProgress.getState().view).toMatchObject({ xp: 75, storageAvailable: true });
    expect(JSON.parse(recovered.getItem(progress.PROGRESS_STORAGE_KEY)!)).toEqual({ version: 1, days: { '2026-12-02': 3 } });
  });

  it('handles blocked reads without losing existing in-memory awards', async () => {
    const storage = memoryStorage();
    vi.stubGlobal('localStorage', storage);
    const progress = await import('./store');
    progress.recordProgress('export');
    storage.getItem.mockImplementation(() => { throw new DOMException('Blocked', 'SecurityError'); });
    expect(progress.recordProgress('export')).toBe(0);
    expect(progress.recordProgress('practice')).toBe(25);
    expect(progress.useProgress.getState().view).toMatchObject({ xp: 100, storageAvailable: false });
  });

  it('recovers from corrupt persisted JSON without crashing or inventing progress', async () => {
    const storage = memoryStorage();
    storage.setItem('beatguide.progress.v1', '{corrupt');
    vi.stubGlobal('localStorage', storage);
    const progress = await import('./store');
    expect(progress.useProgress.getState().view.xp).toBe(0);
    expect(progress.recordProgress('practice')).toBe(25);
    expect(JSON.parse(storage.getItem(progress.PROGRESS_STORAGE_KEY)!)).toEqual({ version: 1, days: { '2026-12-02': 2 } });
  });

  it('merges an action saved by another tab before deciding whether to award it', async () => {
    const storage = memoryStorage();
    vi.stubGlobal('localStorage', storage);
    const progress = await import('./store');
    progress.recordProgress('create');
    storage.setItem(progress.PROGRESS_STORAGE_KEY, JSON.stringify({ version: 1, days: { '2026-12-02': 5 } }));
    expect(progress.recordProgress('export')).toBe(0);
    expect(progress.recordProgress('practice')).toBe(50);
    expect(progress.useProgress.getState().view.xp).toBe(175);
  });
});
