import { describe, expect, it } from 'vitest';
import type { Project, Track } from '../types';
import { keepCoachChoice, reviewProject } from './model';

const track = (id: string): Track => ({ id, name: id, kind: 'instrument', instrument: 'felt-piano', color: '#fff', volume: 0.8, pan: 0, mute: false, solo: false, reverb: 0.2, delay: 0, cutoff: 0.8 });
function song(): Project {
  return {
    version: 3, name: 'My sound', bpm: 135, key: 'Fm', tracks: [track('keys'), track('bass')],
    regions: [
      { id: 'phrase', name: 'Phrase', trackId: 'keys', start: 0, length: 16, notes: [{ id: 'n1', pitch: 60, start: 0, duration: 1, velocity: 0.8 }] },
      { id: 'bass-line', name: 'Bass', trackId: 'bass', start: 0, length: 16, notes: [{ id: 'n2', pitch: 36, start: 0, duration: 1, velocity: 0.8 }] },
    ],
    loop: { enabled: true, start: 0, end: 16 }, masterVolume: 0.8, metronome: false,
    meta: { projectId: 'song-a', createdAt: 1, updatedAt: 1 },
  };
}
function freeze(value: unknown): void {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value)) freeze(child);
  }
}

describe('on-demand project coach', () => {
  it('reviews frozen metadata without changing music or producing more than three suggestions', () => {
    const project = song();
    project.tracks[0].solo = true;
    project.tracks[1].mute = true;
    project.regions[0].notes[0].duration = 20;
    project.loop = { enabled: true, start: 20, end: 24 };
    const before = JSON.stringify(project);
    freeze(project);
    const suggestions = reviewProject(project);
    expect(suggestions).toHaveLength(3);
    expect(new Set(suggestions.map((item) => item.id)).size).toBe(3);
    expect(JSON.stringify(project)).toBe(before);
    const kept = keepCoachChoice(new Set(), suggestions[0]);
    expect(reviewProject(project, kept)).toHaveLength(3);
    expect(reviewProject(project, kept).some((item) => item.id === 'muted-parts')).toBe(true);
    expect(JSON.stringify(project)).toBe(before);
  });

  it('keeps a choice through unrelated edits but only for the same project and relevant state', () => {
    const project = song();
    project.regions[0].notes[0].duration = 20;
    const suggestion = reviewProject(project)[0];
    const kept = keepCoachChoice(new Set(), suggestion);
    const unrelated = structuredClone(project);
    unrelated.name = 'Renamed idea';
    unrelated.bpm = 108;
    unrelated.tracks[0].pan = 0.3;
    unrelated.regions[0].notes[0].pitch = 64;
    expect(reviewProject(unrelated, kept)).toEqual([]);
    const changedPhrase = structuredClone(unrelated);
    changedPhrase.regions[0].notes[0].duration = 24;
    expect(reviewProject(changedPhrase, kept).map((item) => item.id)).toContain('note-bounds');
    const otherProject = structuredClone(project);
    otherProject.meta!.projectId = 'song-b';
    expect(reviewProject(otherProject, kept).map((item) => item.id)).toContain('note-bounds');
    expect(reviewProject(project, kept)).toEqual([]);
  });

  it('does not treat a zero static fader as silence when automation may control it', () => {
    const project = song();
    project.tracks[0].volume = 0;
    expect(reviewProject(project)).toEqual([]);
  });

  it('ignores ordinary in-bounds phrases and small floating-point tails', () => {
    const project = song();
    project.regions[0].notes[0].duration = 16 + 1e-8;
    expect(reviewProject(project)).toEqual([]);
    project.regions[0].notes[0].start = 16;
    expect(reviewProject(project).map((item) => item.id)).toContain('note-bounds');
  });

  it('only flags clips fully outside an enabled loop', () => {
    const project = song();
    project.regions[0].start = 15;
    expect(reviewProject(project)).toEqual([]);
    project.regions[0].start = 16;
    expect(reviewProject(project).map((item) => item.id)).toContain('loop-selection');
    project.loop.enabled = false;
    expect(reviewProject(project)).toEqual([]);
  });

  it('recognizes audio as material without inspecting or decoding the recording', () => {
    const project = song();
    project.regions = [{ id: 'audio', name: 'My recording', trackId: 'keys', start: 0, length: 16, notes: [], audio: { sampleId: 'local-sample', gain: 1, offset: 0 } }];
    project.tracks[0].kind = 'audio';
    expect(reviewProject(project)).toEqual([]);
    project.tracks[0].mute = true;
    expect(reviewProject(project).map((item) => item.id)).toEqual(['muted-parts']);
  });

  it('offers a navigable starting point for a genuinely empty project', () => {
    const project = song();
    project.tracks = [];
    project.regions = [];
    const [suggestion] = reviewProject(project);
    expect(suggestion.action).toEqual({ kind: 'library' });
    expect(reviewProject(project, keepCoachChoice(new Set(), suggestion))).toEqual([]);
  });
});
