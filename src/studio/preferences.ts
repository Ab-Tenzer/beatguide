import { create } from 'zustand';

export type StudioLook = 'studio' | 'flow';
export interface StudioPreferences { look: StudioLook; showProgress: boolean; showHints: boolean }
export const STUDIO_PREFERENCES_KEY = 'beatguide.studio-preferences.v1';
const defaults: StudioPreferences = { look: 'studio', showProgress: true, showHints: true };

export function parseStudioPreferences(raw: string | null): StudioPreferences {
  try {
    const value: unknown = JSON.parse(raw ?? 'null');
    if (!value || typeof value !== 'object' || Array.isArray(value)) return { ...defaults };
    const candidate = value as Record<string, unknown>;
    return {
      look: candidate.look === 'flow' ? 'flow' : 'studio',
      showProgress: typeof candidate.showProgress === 'boolean' ? candidate.showProgress : true,
      showHints: typeof candidate.showHints === 'boolean' ? candidate.showHints : true,
    };
  } catch { return { ...defaults }; }
}
function read(): StudioPreferences {
  try { return parseStudioPreferences(globalThis.localStorage?.getItem(STUDIO_PREFERENCES_KEY) ?? null); }
  catch { return { ...defaults }; }
}

// Appearance is deliberately separate from song state. Changing a look never replaces music.
export const useStudioPreferences = create<StudioPreferences>(() => read());
export function setStudioPreferences(update: Partial<StudioPreferences>): void {
  const next = { ...useStudioPreferences.getState(), ...update };
  useStudioPreferences.setState(next);
  try { globalThis.localStorage?.setItem(STUDIO_PREFERENCES_KEY, JSON.stringify(next)); }
  catch { /* The studio remains usable when browser storage is unavailable. */ }
}
