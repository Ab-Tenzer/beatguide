import { describe, expect, it } from 'vitest';
import { createPattern, parsePattern, PRESETS, toSongPlan, VOICES } from './playground';

describe('playground project data', () => {
  it('restores a saved custom pattern without retaining untrusted metadata', () => {
    const p = createPattern('jersey'); p.steps.kick[3] = true; p.bpm = 137;
    expect(parsePattern(JSON.stringify({ ...p, instructions: 'untrusted text' }))).toEqual(p);
  });

  it('rejects malformed, oversized and out-of-range saved data', () => {
    for (const raw of [null, '', '{', 'null', '[]', ' '.repeat(4097)]) expect(parsePattern(raw)).toBeNull();
    for (const bpm of [0, 59, 181, '140', null]) expect(parsePattern(JSON.stringify({ ...createPattern(), bpm }))).toBeNull();
    expect(parsePattern(JSON.stringify({ ...createPattern(), style: 'unknown' }))).toBeNull();
    for (const row of [Array(15).fill(false), Array(17).fill(false), Array(16).fill(1), 'xxxxxxxxxxxxxxxx']) {
      expect(parsePattern(JSON.stringify({ ...createPattern(), steps: { ...createPattern().steps, kick: row } }))).toBeNull();
    }
    expect(parsePattern(JSON.stringify({ ...createPattern(), steps: {} }))).toBeNull();
  });

  it('gives each preset its own editable rows', () => {
    for (const preset of PRESETS) {
      const a = createPattern(preset.style); const b = createPattern(preset.style);
      a.steps.kick[0] = !a.steps.kick[0];
      expect(a.steps.kick).not.toEqual(b.steps.kick);
      expect(b).toEqual(createPattern(preset.style));
      expect(VOICES.every((voice) => a.steps[voice].length === 16)).toBe(true);
    }
  });

  it('preserves edited drum steps and chord placement over four editable bars', () => {
    const p = createPattern('trap');
    for (const voice of VOICES) p.steps[voice].fill(false);
    p.steps.kick[3] = true; p.steps.hat[15] = true; p.steps.chord[5] = true;
    p.bpm = 117;
    const plan = toSongPlan(p);
    expect(plan.bpm).toBe(117); expect(plan.loop).toEqual([1, 5]);
    const drum = plan.tracks[0].parts[0];
    expect(drum).toMatchObject({ type: 'drums', bars: 4, pattern: { kick: '---x------------', snare: '----------------', hihat: '---------------x' } });
    const notes = plan.tracks[1].parts[0];
    expect(notes.type).toBe('notes');
    if (notes.type !== 'notes') throw new Error('Missing notes');
    expect(notes.notes).toHaveLength(12);
    expect(notes.notes.filter((n) => n.pitch === 60).map((n) => n.start)).toEqual([1.25, 5.25, 9.25, 13.25]);
    expect(notes.notes.map((n) => n.pitch).slice(0, 3)).toEqual([60, 63, 67]);
  });

  it('does not invent music for empty rows or an empty pattern', () => {
    const p = createPattern();
    for (const voice of VOICES) p.steps[voice].fill(false);
    expect(() => toSongPlan(p)).toThrow('Add at least one step');
    p.steps.chord[15] = true;
    const plan = toSongPlan(p);
    expect(plan.tracks).toHaveLength(1);
    const part = plan.tracks[0].parts[0];
    if (part.type !== 'notes') throw new Error('Missing notes');
    expect(part.notes.every((n) => n.start + (n.duration ?? 0) <= 16)).toBe(true);
  });
});
