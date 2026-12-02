import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { emptyProject, makeTrack, useStore } from '../store';
import { inspectCoachSuggestion } from './actions';
import { coachProjectScope, keepCoachChoice, reviewProject } from './model';

beforeEach(() => {
  vi.useFakeTimers();
  const project = emptyProject('Session');
  const track = makeTrack(project, 'instrument', 'felt-piano', 'Keys');
  track.mute = true;
  project.tracks = [track];
  project.regions = [{ id: 'clip', name: 'Phrase', trackId: track.id, start: 0, length: 4, notes: [{ id: 'note', pitch: 60, start: 0, duration: 1, velocity: 0.8 }] }];
  useStore.setState({ project, past: [], future: [], activeTransaction: null, selectedTrackId: null, selectedRegionId: null, selectedNoteIds: [], bottom: 'smart', libraryOpen: false });
});
afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
});

describe('coach inspection stays read-only', () => {
  it('review, dismissal and mixer navigation preserve the project and undo history', () => {
    const before = useStore.getState();
    const [suggestion] = reviewProject(before.project);
    const kept = keepCoachChoice(new Set(), suggestion);
    expect(reviewProject(before.project, kept)).toEqual([]);
    expect(inspectCoachSuggestion(suggestion, before.project)).toBe('opened');
    const after = useStore.getState();
    expect(after.project).toBe(before.project);
    expect(after.past).toBe(before.past);
    expect(after.future).toBe(before.future);
    expect(after.activeTransaction).toBe(before.activeTransaction);
    expect(after.bottom).toBe('mixer');
    expect(after.selectedTrackId).toBe(before.project.tracks[0].id);
    expect(after.project.tracks[0].mute).toBe(true);
  });

  it('opens the actual current clip without changing notes or transport', () => {
    useStore.getState().commit((project) => { project.regions[0].notes[0].duration = 8; });
    const before = useStore.getState();
    const suggestion = reviewProject(before.project).find((item) => item.id === 'note-bounds')!;
    expect(inspectCoachSuggestion(suggestion, before.project)).toBe('opened');
    const after = useStore.getState();
    expect(after.project).toBe(before.project);
    expect(after.past).toBe(before.past);
    expect(after.isPlaying).toBe(before.isPlaying);
    expect(after.selectedRegionId).toBe('clip');
    expect(after.bottom).toBe('editor');
  });

  it('refuses stale suggestions after an edit, without changing the current selection', () => {
    const reviewed = useStore.getState().project;
    const [suggestion] = reviewProject(reviewed);
    useStore.getState().commit((project) => { project.tracks[0].mute = false; });
    const before = useStore.getState();
    expect(inspectCoachSuggestion(suggestion, reviewed)).toBe('changed');
    expect(useStore.getState()).toBe(before);
  });

  it('refuses suggestions from another project even if identifiers are reused', () => {
    const reviewed = useStore.getState().project;
    const [suggestion] = reviewProject(reviewed);
    const other = structuredClone(reviewed);
    other.meta!.projectId = 'other-project';
    useStore.setState({ project: other });
    const before = useStore.getState();
    expect(inspectCoachSuggestion(suggestion, reviewed)).toBe('changed');
    expect(inspectCoachSuggestion(suggestion, other)).toBe('changed');
    expect(useStore.getState()).toBe(before);
  });

  it('refuses a missing target rather than opening an unrelated editor', () => {
    const reviewed = useStore.getState().project;
    const [suggestion] = reviewProject(reviewed);
    const before = useStore.getState();
    expect(inspectCoachSuggestion({ ...suggestion, action: { kind: 'editor', regionId: 'missing' } }, reviewed)).toBe('missing');
    expect(useStore.getState()).toBe(before);
  });

  it('opens the library without adding or selecting an instrument', () => {
    const project = emptyProject('Blank');
    useStore.setState({ project });
    const before = useStore.getState();
    const [suggestion] = reviewProject(project);
    expect(suggestion.projectScope).toBe(coachProjectScope(project));
    expect(inspectCoachSuggestion(suggestion, project)).toBe('opened');
    const after = useStore.getState();
    expect(after.libraryOpen).toBe(true);
    expect(after.project).toBe(before.project);
    expect(after.past).toBe(before.past);
    expect(after.selectedTrackId).toBe(before.selectedTrackId);
  });
});
