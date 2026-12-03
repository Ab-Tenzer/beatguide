import type { SongPlan } from '../generate/plan';
import { encodeWavChannels } from '../audio/samples';

export type Voice = 'kick' | 'snare' | 'hat' | 'chord';
export type PlaygroundStyle = 'trap' | 'jersey' | 'lofi' | 'house';
export interface PlaygroundPattern {
  style: PlaygroundStyle;
  bpm: number;
  steps: Record<Voice, boolean[]>;
}
export const VOICES: Voice[] = ['kick', 'snare', 'hat', 'chord'];
export const PRESETS: readonly { style: PlaygroundStyle; label: string; bpm: number }[] = [
  { style: 'trap', label: 'Trap', bpm: 140 },
  { style: 'jersey', label: 'Jersey', bpm: 138 },
  { style: 'lofi', label: 'Lo-fi', bpm: 84 },
  { style: 'house', label: 'House', bpm: 124 },
];
const rhythms: Record<PlaygroundStyle, number[][]> = {
  trap: [[0, 7, 10], [8], [0, 2, 4, 6, 8, 10, 12, 13, 14], [0, 10]],
  jersey: [[0, 4, 8, 11, 14], [4, 12], [0, 2, 4, 6, 8, 10, 12, 14], [0, 6, 10, 14]],
  lofi: [[0, 6, 10], [4, 12], [0, 2, 4, 6, 8, 10, 12, 14], [0, 8]],
  house: [[0, 4, 8, 12], [4, 12], [2, 6, 10, 14], [0, 6, 8, 14]],
};

export function createPattern(style: PlaygroundStyle = 'trap'): PlaygroundPattern {
  const preset = PRESETS.find((p) => p.style === style);
  if (!preset) throw new Error('Choose a recognised starter.');
  return { style, bpm: preset.bpm, steps: Object.fromEntries(VOICES.map((v, row) => [v, Array.from({ length: 16 }, (_, i) => rhythms[style][row].includes(i))])) as Record<Voice, boolean[]> };
}

function validatePattern(value: unknown): PlaygroundPattern | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const p = value as Record<string, unknown>;
  if (!PRESETS.some((preset) => preset.style === p.style) || typeof p.bpm !== 'number' || !Number.isFinite(p.bpm) || p.bpm < 60 || p.bpm > 180) return null;
  if (!p.steps || typeof p.steps !== 'object' || Array.isArray(p.steps)) return null;
  const rows = p.steps as Record<string, unknown>;
  if (!VOICES.every((v) => Array.isArray(rows[v]) && (rows[v] as unknown[]).length === 16 && (rows[v] as unknown[]).every((n) => typeof n === 'boolean'))) return null;
  return { style: p.style as PlaygroundStyle, bpm: p.bpm, steps: Object.fromEntries(VOICES.map((v) => [v, [...rows[v] as boolean[]]])) as Record<Voice, boolean[]> };
}

export function parsePattern(raw: string | null): PlaygroundPattern | null {
  if (!raw || raw.length > 4096) return null;
  try { return validatePattern(JSON.parse(raw)); } catch { return null; }
}

export function toSongPlan(pattern: PlaygroundPattern): SongPlan {
  const p = validatePattern(pattern);
  if (!p) throw new Error('The rhythm could not be read. Choose a starter and try again.');
  if (!VOICES.some((v) => p.steps[v].some(Boolean))) throw new Error('Add at least one step before opening the studio.');
  const tracks: SongPlan['tracks'] = [];
  if (['kick', 'snare', 'hat'].some((v) => p.steps[v as Voice].some(Boolean))) {
    tracks.push({ name: 'Playground drums', instrument: p.style === 'lofi' ? 'kit-lofi' : 'kit-808', kind: 'drums', volume: 0.7,
      parts: [{ type: 'drums', start_bar: 1, bars: 4, pattern: { kick: p.steps.kick.map((on) => on ? 'x' : '-').join(''), snare: p.steps.snare.map((on) => on ? 'x' : '-').join(''), hihat: p.steps.hat.map((on) => on ? 'x' : '-').join('') } }] });
  }
  if (p.steps.chord.some(Boolean)) {
    tracks.push({ name: 'Playground chords', instrument: 'velvet-keys', volume: 0.45, reverb: 0.15,
      parts: [{ type: 'notes', start_bar: 1, length_bars: 4, notes: Array.from({ length: 4 }, (_, bar) => p.steps.chord.flatMap((on, step) => on ? [60, 63, 67].map((pitch) => ({ pitch, start: bar * 4 + step / 4, duration: Math.min(0.5, 16 - bar * 4 - step / 4), velocity: 0.55 })) : [])).flat() }] });
  }
  return { id: `playground-${p.style}`, name: `My ${PRESETS.find((s) => s.style === p.style)!.label} idea`, bpm: p.bpm, key: 'Cm', tracks,
    sections: [{ name: 'My idea', kind: 'verse', start_bar: 1, length_bars: 4 }], loop: [1, 5] };
}

type Source = OscillatorNode | AudioBufferSourceNode;
interface SoundGraph { output: GainNode; compressor: DynamicsCompressorNode; noise: AudioBuffer; active: Set<Source> }
function graph(context: BaseAudioContext): SoundGraph {
  const output = context.createGain();
  output.gain.value = 0.65;
  const compressor = context.createDynamicsCompressor();
  compressor.threshold.value = -15; compressor.knee.value = 15; compressor.ratio.value = 5;
  compressor.attack.value = 0.003; compressor.release.value = 0.12;
  output.connect(compressor); compressor.connect(context.destination);
  const noise = context.createBuffer(1, Math.ceil(context.sampleRate * 0.3), context.sampleRate);
  let seed = 1234567;
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; data[i] = (seed / 0xffffffff) * 2 - 1; }
  return { output, compressor, noise, active: new Set() };
}

function sound(context: BaseAudioContext, g: SoundGraph, voice: Voice, at: number, cap = true) {
  const count = voice === 'chord' ? 3 : 1;
  if (cap && g.active.size + count > 64) return;
  const tail = voice === 'kick' ? 0.42 : voice === 'chord' ? 0.4 : voice === 'snare' ? 0.2 : 0.07;
  for (let i = 0; i < count; i++) {
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(voice === 'kick' ? 0.65 : voice === 'snare' ? 0.3 : voice === 'hat' ? 0.12 : 0.12, at + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + tail);
    let source: Source;
    let filter: BiquadFilterNode | undefined;
    if (voice === 'snare' || voice === 'hat') {
      const noise = context.createBufferSource(); noise.buffer = g.noise;
      filter = context.createBiquadFilter(); filter.type = 'highpass'; filter.frequency.value = voice === 'hat' ? 7000 : 1200;
      noise.connect(filter); filter.connect(gain); source = noise;
    } else {
      const osc = context.createOscillator(); osc.type = voice === 'kick' ? 'sine' : 'triangle';
      if (voice === 'kick') { osc.frequency.setValueAtTime(135, at); osc.frequency.exponentialRampToValueAtTime(46, at + 0.12); }
      else osc.frequency.value = [261.6256, 311.127, 391.9954][i];
      osc.connect(gain); source = osc;
    }
    gain.connect(g.output); g.active.add(source);
    source.onended = () => { g.active.delete(source); source.disconnect(); filter?.disconnect(); gain.disconnect(); };
    source.start(at); source.stop(at + tail + 0.012);
  }
}

/** A gesture-started, short-lived homepage audio context; never changes the studio project. */
export class PlaygroundAudio {
  private context: AudioContext | null = null;
  private graph: SoundGraph | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private visualTimers = new Set<ReturnType<typeof setTimeout>>();
  private generation = 0;
  private closed = false;
  private nextTime = 0;
  private nextStep = 0;

  private async unlock() {
    if (this.closed) throw new Error('The sound session has ended. Reopen the playground to play.');
    if (!this.context) {
      const Constructor = globalThis.AudioContext ?? (globalThis as typeof globalThis & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Constructor) throw new Error('This browser does not support the sound pads.');
      this.context = new Constructor(); this.graph = graph(this.context);
    }
    const context = this.context;
    if (context.state !== 'running') await context.resume();
    if (context.state !== 'running') throw new Error('Tap Play again to enable sound.');
    return context;
  }

  async hit(voice: Voice): Promise<void> {
    const generation = this.generation;
    const context = await this.unlock();
    if (generation !== this.generation || this.closed) return;
    sound(context, this.graph!, voice, context.currentTime + 0.005);
  }

  async play(getPattern: () => PlaygroundPattern, onStep: (step: number) => void): Promise<void> {
    this.stop();
    const generation = this.generation;
    const context = await this.unlock();
    if (generation !== this.generation || this.closed) return;
    this.nextTime = context.currentTime + 0.025; this.nextStep = 0;
    const schedule = () => {
      if (generation !== this.generation) return;
      if (context.state !== 'running') { this.stop(); onStep(-1); return; }
      if (this.nextTime < context.currentTime - 0.1) this.nextTime = context.currentTime + 0.01;
      while (this.nextTime < context.currentTime + 0.075) {
        const pattern = getPattern();
        const step = this.nextStep;
        for (const voice of VOICES) if (pattern.steps[voice][step]) sound(context, this.graph!, voice, this.nextTime);
        const id = setTimeout(() => { this.visualTimers.delete(id); if (generation === this.generation) onStep(step); }, Math.max(0, (this.nextTime - context.currentTime) * 1000));
        this.visualTimers.add(id);
        const bpm = Number.isFinite(pattern.bpm) ? Math.max(60, Math.min(180, pattern.bpm)) : 120;
        this.nextTime += 60 / bpm / 4;
        this.nextStep = (step + 1) % 16;
      }
    };
    schedule();
    if (generation === this.generation) this.timer = setInterval(schedule, 25);
  }

  stop(): void {
    this.generation++;
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
    for (const id of this.visualTimers) clearTimeout(id);
    this.visualTimers.clear();
    // Disconnect immediately as well as stopping future-scheduled and sounding sources.
    for (const source of this.graph?.active ?? []) { try { source.stop(); } catch { /* Already ended. */ } source.disconnect(); }
    this.graph?.active.clear();
  }

  async close(): Promise<void> {
    this.closed = true; this.stop();
    const context = this.context;
    this.graph?.output.disconnect(); this.graph?.compressor.disconnect();
    this.context = null; this.graph = null;
    if (context && context.state !== 'closed') await context.close();
  }

  async exportWav(pattern: PlaygroundPattern): Promise<Blob> {
    const p = validatePattern(pattern);
    if (!p) throw new Error('The rhythm could not be exported.');
    const Constructor = globalThis.OfflineAudioContext ?? (globalThis as typeof globalThis & { webkitOfflineAudioContext?: typeof OfflineAudioContext }).webkitOfflineAudioContext;
    if (!Constructor) throw new Error('WAV export is unavailable in this browser.');
    const sampleRate = 44100;
    const frames = Math.round((240 / p.bpm) * sampleRate);
    const context = new Constructor(2, frames * 2, sampleRate);
    const g = graph(context);
    // Repeat twice so the retained second bar includes tails crossing the loop boundary.
    for (let bar = 0; bar < 2; bar++) for (let step = 0; step < 16; step++) {
      const at = (bar + step / 16) * frames / sampleRate;
      for (const voice of VOICES) if (p.steps[voice][step]) sound(context, g, voice, at, false);
    }
    const buffer = await context.startRendering();
    g.output.disconnect(); g.compressor.disconnect();
    return new Blob([encodeWavChannels([buffer.getChannelData(0).slice(frames), buffer.getChannelData(1).slice(frames)], sampleRate)], { type: 'audio/wav' });
  }
}
