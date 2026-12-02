import { useStore } from '../store';
import type { Project } from '../types';
import { coachProjectScope, type CoachSuggestion } from './model';

export type InspectResult = 'opened' | 'changed' | 'missing';

/** Navigate only. Refuse an old review after any project edit or project switch. */
export function inspectCoachSuggestion(suggestion: CoachSuggestion, reviewedProject: Project): InspectResult {
  const state = useStore.getState();
  if (state.project !== reviewedProject || coachProjectScope(state.project) !== suggestion.projectScope) return 'changed';
  const action = suggestion.action;
  if (action.kind === 'editor') {
    const region = state.project.regions.find((item) => item.id === action.regionId);
    if (!region || !state.project.tracks.some((track) => track.id === region.trackId)) return 'missing';
    state.selectRegion(region);
    state.set({ bottom: 'editor' });
  } else if (action.kind === 'mixer') {
    if (!state.project.tracks.some((track) => track.id === action.trackId)) return 'missing';
    state.set({ bottom: 'mixer', selectedTrackId: action.trackId, selectedRegionId: null, selectedNoteIds: [] });
  } else {
    state.set({ libraryOpen: true });
  }
  return 'opened';
}
