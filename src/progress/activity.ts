import type { Project, Region } from '../types';

function containsSound(region: Region): boolean {
  return region.length > 0 && (
    region.notes.some((note) => note.duration > 0 && note.velocity > 0) ||
    !!(region.audio?.sampleId && region.audio.gain > 0)
  );
}

/** Empty projects and silent tracks cannot complete a listening/export quest. */
export function hasMusic(project: Project, audible = false, position?: number): boolean {
  if (audible && project.masterVolume <= 0) return false;
  const solo = project.tracks.some((track) => track.solo);
  return project.regions.some((region) => {
    const track = project.tracks.find((item) => item.id === region.trackId);
    const withinRegion = position === undefined || (position >= region.start && position < region.start + region.length);
    return withinRegion && !!track && containsSound(region) && (!audible || (
      !track.mute && track.volume > 0 && (!solo || track.solo)
    ));
  });
}

/** Ignore title, selection, annotations, and other edits that do not make music. */
export function changedMusic(before: Project, after: Project): boolean {
  if (!hasMusic(after)) return false;
  const content = (project: Project) => JSON.stringify({
    bpm: project.bpm,
    tracks: project.tracks.map(({ id, kind, instrument }) => ({ id, kind, instrument })),
    regions: project.regions.map(({ trackId, start, length, notes, audio }) => ({
      trackId, start, length, audio,
      notes: notes.map(({ pitch, start: noteStart, duration, velocity }) => ({ pitch, start: noteStart, duration, velocity })),
    })),
  });
  return content(before) !== content(after);
}

/** Count foreground playback only; a throttled/background timer never catches up. */
export class ListeningSession {
  private day = '';
  private elapsed = 0;
  private previous = 0;
  private wasPlaying = false;

  tick(day: string, now: number, eligible: boolean): boolean {
    if (day !== this.day) {
      this.day = day;
      this.elapsed = 0;
      this.wasPlaying = false;
    }
    const delta = now - this.previous;
    if (eligible && this.wasPlaying && delta >= 0 && delta <= 1500) this.elapsed += delta;
    this.previous = now;
    this.wasPlaying = eligible;
    return this.elapsed >= 30_000;
  }
}
