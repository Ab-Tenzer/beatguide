import type { Project, Region } from '../types';

export type CoachRule = 'note-bounds' | 'loop-selection' | 'solo-selection' | 'muted-parts' | 'first-idea';
export type CoachAction = { kind: 'editor'; regionId: string } | { kind: 'mixer'; trackId: string } | { kind: 'library' };

export interface CoachSuggestion {
  id: CoachRule;
  /** Project identity plus only the state that explains this suggestion. */
  key: string;
  projectScope: string;
  category: 'Playback' | 'Arrangement' | 'Your first idea';
  title: string;
  description: string;
  actionLabel: string;
  action: CoachAction;
}

/** Migrated projects have an ID; the fallback keeps older in-memory projects separate. */
export function coachProjectScope(project: Project): string {
  return project.meta?.projectId ?? JSON.stringify(['legacy', project.name, project.tracks.map((track) => track.id).sort(), project.regions.map((region) => region.id).sort()]);
}

const hasMaterial = (region: Region) => region.notes.length > 0 || !!region.audio?.sampleId;
const named = (name: string, fallback: string) => name.trim() || fallback;
const sortedIds = (items: { id: string }[]) => items.map((item) => item.id).sort();

/**
 * An on-demand metadata check. It never listens to audio, rates taste, edits the project,
 * requests a model, or schedules work. The caller decides when to run it.
 */
export function reviewProject(project: Project, keptChoices: ReadonlySet<string> = new Set()): CoachSuggestion[] {
  const scope = coachProjectScope(project);
  const suggestions: CoachSuggestion[] = [];
  const add = (suggestion: Omit<CoachSuggestion, 'key' | 'projectScope'>, relevantState: unknown) => {
    const key = JSON.stringify([scope, suggestion.id, relevantState]);
    if (!keptChoices.has(key)) suggestions.push({ ...suggestion, key, projectScope: scope });
  };
  const trackIds = new Set(project.tracks.map((track) => track.id));
  const populated = project.regions.filter((region) => trackIds.has(region.trackId) && hasMaterial(region));

  if (!populated.length) {
    add({
      id: 'first-idea', category: 'Your first idea', title: 'Start with one sound',
      description: 'There are no notes or audio clips to check yet. Choose an instrument, then add a phrase or a beat at your own pace.',
      actionLabel: 'Open sound library', action: { kind: 'library' },
    }, [sortedIds(project.tracks), sortedIds(project.regions)]);
    return suggestions;
  }

  // Playback ignores starts outside a clip and truncates notes that pass its end.
  // Inspect only: extending or trimming a phrase is the creator's choice.
  const outside = populated.filter((region) => !region.audio).map((region) => ({
    region,
    notes: region.notes.filter((note) => note.start < 0 || note.start >= region.length || note.start + note.duration > region.length + 1e-6),
  })).filter((entry) => entry.notes.length > 0);
  if (outside.length) {
    const first = outside[0];
    add({
      id: 'note-bounds', category: 'Playback', title: 'A phrase reaches past its clip',
      description: 'Some notes in “' + named(first.region.name, 'this clip') + '” sit outside its boundaries or continue beyond the end. Inspect the phrase if you expected those notes to play in full.',
      actionLabel: 'Inspect the clip', action: { kind: 'editor', regionId: first.region.id },
    }, outside.map(({ region, notes }) => [region.id, region.length, notes.map((note) => [note.id, note.start, note.duration]).sort((a, b) => String(a[0]).localeCompare(String(b[0])))]).sort((a, b) => String(a[0]).localeCompare(String(b[0]))));
  }

  const loop = project.loop;
  const outsideLoop = loop.enabled && loop.end > loop.start
    ? populated.filter((region) => region.length > 0 && (region.start >= loop.end || region.start + region.length <= loop.start))
    : [];
  if (outsideLoop.length) {
    const first = outsideLoop[0];
    add({
      id: 'loop-selection', category: 'Arrangement', title: 'Your loop leaves some clips out',
      description: '“' + named(first.name, 'This clip') + '” is outside the current loop. That can be useful for working on one section. Inspect its placement if you wanted it in this pass.',
      actionLabel: 'Inspect the clip', action: { kind: 'editor', regionId: first.id },
    }, [loop.start, loop.end, outsideLoop.map((region) => [region.id, region.start, region.length]).sort((a, b) => String(a[0]).localeCompare(String(b[0])))]);
  }

  const populatedTrackIds = new Set(populated.map((region) => region.trackId));
  const soloTracks = project.tracks.filter((track) => track.solo);
  const excluded = project.tracks.filter((track) => populatedTrackIds.has(track.id) && !track.solo);
  if (soloTracks.length && excluded.length) {
    add({
      id: 'solo-selection', category: 'Playback', title: 'Solo is selecting your playback',
      description: 'Solo is on, so other tracks with material are outside the current solo selection. Open the mixer when you want to compare the whole arrangement.',
      actionLabel: 'Open mixer', action: { kind: 'mixer', trackId: soloTracks[0].id },
    }, [sortedIds(soloTracks), sortedIds(excluded)]);
  }

  const muted = project.tracks.filter((track) => track.mute && populatedTrackIds.has(track.id));
  if (muted.length) {
    add({
      id: 'muted-parts', category: 'Playback', title: muted.length === 1 ? 'One part is muted' : 'Some parts are muted',
      description: '“' + named(muted[0].name, 'This track') + '” has material and its Mute switch is on. Check the mixer if you expected to hear it, or keep that space in your arrangement.',
      actionLabel: 'Open mixer', action: { kind: 'mixer', trackId: muted[0].id },
    }, sortedIds(muted));
  }

  return suggestions.slice(0, 3);
}

/** Remember a choice without altering any song state. Unrelated edits do not erase it. */
export function keepCoachChoice(keptChoices: ReadonlySet<string>, suggestion: CoachSuggestion): Set<string> {
  return new Set([...keptChoices, suggestion.key]);
}
