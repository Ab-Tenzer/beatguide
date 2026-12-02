import { describe, expect, it } from 'vitest';
import { emptyProjectFixture, note, region, track } from '../__fixtures__/projects';
import { changedMusic, hasMusic, ListeningSession } from './activity';

const song = () => ({
  ...emptyProjectFixture(),
  tracks: [track('keys')],
  regions: [region('melody', 'keys', 0, 4, [note(60, 0)])],
});

describe('music quest eligibility', () => {
  it('does not award creation for opening, renaming, or changing selection metadata', () => {
    const before = song();
    expect(changedMusic(before, structuredClone(before))).toBe(false);
    expect(changedMusic(before, { ...before, name: 'New title' })).toBe(false);
    const renamed = structuredClone(before);
    renamed.regions[0].name = 'New label';
    renamed.tracks[0].name = 'My keys';
    expect(changedMusic(before, renamed)).toBe(false);
  });

  it('awards a meaningful note edit or first beat but not an empty project', () => {
    const before = song();
    const edited = structuredClone(before);
    edited.regions[0].notes[0].pitch = 64;
    expect(changedMusic(before, edited)).toBe(true);
    expect(changedMusic(emptyProjectFixture(), before)).toBe(true);
    expect(changedMusic(before, emptyProjectFixture())).toBe(false);
  });

  it('ignores empty, muted and silent output for listening/export', () => {
    expect(hasMusic(emptyProjectFixture(), true)).toBe(false);
    const project = song();
    expect(hasMusic(project, true)).toBe(true);
    project.tracks[0].mute = true;
    expect(hasMusic(project)).toBe(true);
    expect(hasMusic(project, true)).toBe(false);
    project.tracks[0].mute = false;
    project.masterVolume = 0;
    expect(hasMusic(project, true)).toBe(false);
  });

  it('respects solo tracks and accepts an audible imported recording', () => {
    const project = song();
    project.tracks.push(track('empty-solo', { solo: true }));
    expect(hasMusic(project, true)).toBe(false);
    project.tracks[1].solo = false;
    project.regions[0].notes = [];
    project.regions[0].audio = { sampleId: 'recording', offset: 0, gain: 1 };
    expect(hasMusic(project, true)).toBe(true);
  });

  it('does not count playback beyond the song or in gaps between regions', () => {
    const project = song();
    project.regions[0].start = 4;
    expect(hasMusic(project, true, 0)).toBe(false);
    expect(hasMusic(project, true, 4)).toBe(true);
    expect(hasMusic(project, true, 7.9)).toBe(true);
    expect(hasMusic(project, true, 8)).toBe(false);
    expect(hasMusic(project, true, 200)).toBe(false);
  });
});

describe('foreground listening quest', () => {
  it('requires thirty elapsed seconds, not thirty play-button clicks', () => {
    const session = new ListeningSession();
    expect(session.tick('2026-12-02', 0, true)).toBe(false);
    for (let second = 1; second < 30; second++) expect(session.tick('2026-12-02', second * 1000, true)).toBe(false);
    expect(session.tick('2026-12-02', 30_000, true)).toBe(true);
  });

  it('does not count hidden time, paused time, or a delayed timer catch-up', () => {
    const session = new ListeningSession();
    session.tick('today', 0, true);
    session.tick('today', 1000, true);
    session.tick('today', 2000, false);
    expect(session.tick('today', 80_000, true)).toBe(false);
    expect(session.tick('today', 120_000, true)).toBe(false);
    for (let second = 121; second < 149; second++) expect(session.tick('today', second * 1000, true)).toBe(false);
    expect(session.tick('today', 149_000, true)).toBe(true);
  });

  it('starts a fresh listening goal on the next local date', () => {
    const session = new ListeningSession();
    for (let second = 0; second <= 30; second++) session.tick('2026-12-02', second * 1000, true);
    expect(session.tick('2026-12-03', 31_000, true)).toBe(false);
    for (let second = 32; second < 61; second++) expect(session.tick('2026-12-03', second * 1000, true)).toBe(false);
    expect(session.tick('2026-12-03', 61_000, true)).toBe(true);
  });
});
