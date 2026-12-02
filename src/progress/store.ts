import { create } from 'zustand';
import { awardProgress, buildProgressView, emptyProgress, localDateKey, mergeProgress, parseProgress } from './model';
import type { ProgressAction, ProgressData, ProgressView } from './model';

export type { ProgressAction, ProgressView } from './model';
export const PROGRESS_STORAGE_KEY = 'beatguide.progress.v1';

interface StorageSnapshot { data: ProgressData; storage: Storage | null; raw: string | null }

function readStorage(): StorageSnapshot {
  try {
    const storage = globalThis.localStorage;
    if (!storage) return { data: emptyProgress(), storage: null, raw: null };
    const raw = storage.getItem(PROGRESS_STORAGE_KEY);
    return { data: parseProgress(raw), storage, raw };
  } catch {
    return { data: emptyProgress(), storage: null, raw: null };
  }
}

const initial = readStorage();
let progress = initial.data;
let viewData = progress;
const initialDate = new Date();
let viewDay = localDateKey(initialDate);
let viewStorageAvailable = initial.storage !== null;

export const useProgress = create<{ view: ProgressView }>(() => ({
  view: buildProgressView(progress, initialDate, viewStorageAvailable),
}));

function publish(saved: StorageSnapshot, now: Date): void {
  // Stable key order also prevents two tabs from repeatedly rewriting each other's data.
  const serialized = JSON.stringify({ version: 1, days: Object.fromEntries(Object.entries(progress.days).sort(([a], [b]) => a.localeCompare(b))) });
  let storageAvailable = saved.storage !== null;
  if (saved.storage && saved.raw !== serialized) {
    try {
      saved.storage.setItem(PROGRESS_STORAGE_KEY, serialized);
    } catch {
      // Private browsing, blocked storage or a full quota must never stop the studio.
      storageAvailable = false;
    }
  }
  const today = localDateKey(now);
  if (viewData === progress && viewDay === today && viewStorageAvailable === storageAvailable) return;
  viewData = progress;
  viewDay = today;
  viewStorageAvailable = storageAvailable;
  useProgress.setState({ view: buildProgressView(progress, now, storageAvailable) });
}

/** Returns just the newly earned XP, including a completion bonus when applicable. */
export function recordProgress(action: ProgressAction): number {
  const saved = readStorage();
  progress = mergeProgress(progress, saved.data);
  const now = new Date();
  const result = awardProgress(progress, action, now);
  progress = result.data;
  publish(saved, now);
  return result.awarded;
}

/** Recompute local-day quests and streaks, preserving XP through storage failures. */
export function refreshProgress(): void {
  const saved = readStorage();
  progress = mergeProgress(progress, saved.data);
  publish(saved, new Date());
}
