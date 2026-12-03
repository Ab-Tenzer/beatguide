import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { create } from 'zustand';
import { createPattern, parsePattern, PlaygroundAudio, PRESETS, VOICES, type PlaygroundPattern, type Voice } from '../studio/playground';
import { download } from '../audio/render';
import { saveProject } from '../importers';
import './playground.css';

const STORAGE_KEY = 'beatguide.playground.v1';
const voices: Record<Voice, { label: string; key: string; color: string; hint: string }> = {
  kick: { label: 'Kick', key: 'A', color: '#d7fb79', hint: 'The heartbeat' },
  snare: { label: 'Snare', key: 'S', color: '#bdb0ef', hint: 'A little snap' },
  hat: { label: 'Hi-hat', key: 'D', color: '#eab99c', hint: 'Find your bounce' },
  chord: { label: 'Chord', key: 'F', color: '#93d2ce', hint: 'Set the mood' },
};
function storedPattern() {
  try { return parsePattern(localStorage.getItem(STORAGE_KEY)); } catch { return null; }
}
// The draft survives a switch between the two home designs. Saving is explicit.
const useDraft = create<{ pattern: PlaygroundPattern; dirty: boolean }>(() => ({ pattern: storedPattern() ?? createPattern('trap'), dirty: false }));

export function Playground({ onOpen, disabled = false }: { onOpen: (pattern: PlaygroundPattern) => Promise<void>; disabled?: boolean }) {
  const pattern = useDraft((s) => s.pattern);
  const dirty = useDraft((s) => s.dirty);
  const patternRef = useRef(pattern);
  patternRef.current = pattern;
  const audio = useRef<PlaygroundAudio | null>(null);
  const alive = useRef(false);
  const intent = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [starting, setStarting] = useState(false);
  const [step, setStep] = useState(-1);
  const [job, setJob] = useState<string | null>(null);
  const [status, setStatus] = useState('Tap a pad. Make something only you would make.');
  const [showTip, setShowTip] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const locked = disabled || job !== null;
  const setPattern = (next: PlaygroundPattern) => useDraft.setState({ pattern: next, dirty: true });

  const stop = () => {
    intent.current++;
    audio.current?.stop();
    setPlaying(false); setStarting(false); setStep(-1);
  };
  useEffect(() => {
    alive.current = true;
    const player = new PlaygroundAudio();
    audio.current = player;
    const pause = () => {
      if (!document.hidden) return;
      intent.current++;
      player.stop();
      setPlaying(false); setStarting(false); setStep(-1);
    };
    document.addEventListener('visibilitychange', pause);
    return () => {
      alive.current = false; intent.current++;
      document.removeEventListener('visibilitychange', pause);
      void player.close();
      audio.current = null;
    };
  }, []);
  useEffect(() => { if (disabled) stop(); }, [disabled]);

  const hit = async (voice: Voice) => {
    if (locked) return;
    try { await audio.current?.hit(voice); }
    catch { if (alive.current) setStatus('Sound could not start. Tap again, or check your browser sound settings.'); }
  };
  const togglePlay = async () => {
    if (playing || starting) { stop(); return; }
    const token = ++intent.current;
    setStarting(true);
    try {
      await audio.current?.play(() => patternRef.current, (next) => { if (alive.current && token === intent.current) { setStep(next); if (next < 0) { intent.current++; setPlaying(false); setStarting(false); setStatus('Playback paused. Press Play when you are ready.'); } } });
      if (alive.current && token === intent.current) { setPlaying(true); setStatus('Your loop is playing. Tap the steps to change it.'); }
    } catch {
      if (alive.current && token === intent.current) setStatus('Sound could not start. Try pressing Play again.');
    } finally { if (alive.current && token === intent.current) setStarting(false); }
  };

  const save = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(patternRef.current));
      useDraft.setState({ dirty: false });
      setStatus('Pattern saved on this browser. Download a pattern file for a backup.');
    } catch { setStatus('This browser could not save your pattern. Use Download pattern to keep it.'); }
  };
  const run = async (label: string, action: () => Promise<void>) => {
    if (locked) return;
    setJob(label);
    try { await action(); }
    catch (error) { if (alive.current) setStatus(error instanceof Error ? error.message : 'That did not finish. Your pattern is still here.'); }
    finally { if (alive.current) setJob(null); }
  };
  const activeCount = VOICES.reduce((sum, voice) => sum + pattern.steps[voice].filter(Boolean).length, 0);

  return <section className={`bgp-playground${playing ? ' is-playing' : ''}`} aria-labelledby="bgp-title" onKeyDown={(event) => {
    const tag = (event.target as HTMLElement).tagName;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag) || (event.target as HTMLElement).isContentEditable || event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
    const voice = VOICES.find((v) => voices[v].key.toLowerCase() === event.key.toLowerCase());
    if (voice) { event.preventDefault(); void hit(voice); }
  }}>
    <div className="bgp-heading"><div><span className="bgp-eyebrow">YOUR SOUND PLAYGROUND</span><h2 id="bgp-title">A little rhythm. A lot of you.</h2><p>Try a groove, change a few steps, then take it into your studio.</p></div><div className="bgp-disc" aria-hidden="true"><i/><b/></div></div>
    <div className="bgp-presets" aria-label="Choose a starting groove">{PRESETS.map((preset) => <button key={preset.style} type="button" aria-pressed={pattern.style === preset.style} disabled={locked} onClick={() => { stop(); setPattern(createPattern(preset.style)); setStatus(`${preset.label} loaded. Make it your own.`); }}>{preset.label}</button>)}</div>
    <div className="bgp-pads">{VOICES.map((voice) => <button className="bgp-pad" key={voice} type="button" style={{ '--pad': voices[voice].color } as CSSProperties} disabled={locked} onClick={() => void hit(voice)} aria-label={`Play ${voices[voice].label}`}><span className={`bgp-pad-art bgp-pad-art-${voice}`} aria-hidden="true"><i/><i/><i/><i/><i/></span><span className="bgp-pad-name">{voices[voice].label}<kbd>{voices[voice].key}</kbd></span><span className="bgp-pad-hint">{voices[voice].hint}</span></button>)}</div>
    <div className="bgp-transport"><button className="bgp-primary" type="button" onClick={() => void togglePlay()} disabled={locked} aria-pressed={playing}>{playing || starting ? 'Pause loop' : 'Play loop'}</button><label className="bgp-tempo"><span>Tempo <strong>{pattern.bpm} BPM</strong></span><input aria-label="Loop tempo" type="range" min="60" max="180" step="1" value={pattern.bpm} disabled={locked} onChange={(event) => setPattern({ ...pattern, bpm: Number(event.target.value) })}/></label><button type="button" className="bgp-text" disabled={locked} onClick={() => { stop(); setStatus('A little music is enough. Your idea is here when you come back.'); }}>Done for now</button></div>
    <div className="bgp-grid-scroll" tabIndex={0} aria-label="Rhythm steps; scroll sideways to see all 16 steps">
      <div className="bgp-grid"><div className="bgp-grid-label">ONE BAR</div>{Array.from({ length: 16 }, (_, n) => <div key={`beat-${n}`} className={`bgp-number${step === n ? ' is-current' : ''}`} aria-hidden="true">{n % 4 === 0 ? n / 4 + 1 : '·'}</div>)}
        {VOICES.map((voice) => <div className="bgp-grid-row" key={voice} style={{ '--pad': voices[voice].color } as CSSProperties}><span className="bgp-grid-label">{voices[voice].label}</span>{pattern.steps[voice].map((on, n) => <button key={n} type="button" className={`bgp-step${on ? ' is-on' : ''}${step === n ? ' is-current' : ''}${n % 4 === 0 ? ' is-beat' : ''}`} aria-label={`${voices[voice].label} step ${n + 1}`} aria-pressed={on} disabled={locked} onClick={() => { const steps = [...pattern.steps[voice]]; steps[n] = !on; setPattern({ ...pattern, steps: { ...pattern.steps, [voice]: steps } }); }}><span aria-hidden="true">{on ? '●' : ''}</span></button>)}</div>)}
      </div>
    </div>
    <p className="bgp-grid-help">Each group of four steps is one beat. Lit steps make a sound.</p>
    <div className="bgp-actions"><button type="button" disabled={locked} onClick={save}>Save pattern{dirty ? ' *' : ''}</button><button type="button" disabled={locked} onClick={() => { const saved = storedPattern(); if (!saved) { setStatus('No valid saved pattern was found on this browser.'); return; } stop(); useDraft.setState({ pattern: saved, dirty: false }); setStatus('Your saved pattern is back.'); }}>Load saved</button><button type="button" disabled={locked} onClick={() => { download(new Blob([JSON.stringify(patternRef.current, null, 2)], { type: 'application/json' }), 'BeatGuide-pattern.json'); setStatus('Pattern download started. Keep this file as your backup.'); }}>Download pattern</button><label className="bgp-upload">Import pattern<input type="file" accept=".json,application/json" disabled={locked} onChange={async (event) => { const input = event.currentTarget; const file = input.files?.[0]; input.value = ''; if (!file) return; if (file.size > 8192) { setStatus('Choose a BeatGuide pattern file smaller than 8 KB.'); return; } try { const next = parsePattern(await file.text()); if (!alive.current) return; if (!next) { setStatus('This is not a valid BeatGuide playground pattern.'); return; } stop(); setPattern(next); setStatus('Pattern imported. Press Play when you are ready.'); } catch { if (alive.current) setStatus('The pattern file could not be read.'); } }}/></label><button type="button" disabled={locked || activeCount === 0} onClick={() => void run('export', async () => { const player = audio.current; if (!player) return; const blob = await player.exportWav(patternRef.current); if (!alive.current) return; download(blob, `BeatGuide-${patternRef.current.style}-loop.wav`); setStatus('WAV download started. Your loop is ready to use.'); })}>{job === 'export' ? 'Making WAV…' : 'Download WAV'}</button></div>
    <div className="bgp-bottom"><button className="bgp-primary" type="button" disabled={locked || activeCount === 0} onClick={() => { stop(); setConfirmOpen(!confirmOpen); }}>Open in full studio</button><button className="bgp-text" type="button" disabled={locked} onClick={() => setShowTip(!showTip)} aria-expanded={showTip}>A small rhythm tip</button></div>
    {showTip && <div className="bgp-tip"><p>Try leaving a little space between the kick and chord. Listen to both versions and keep the one you like.</p><button type="button" onClick={() => { setShowTip(false); setStatus('Your sound, your choice. Your pattern has not changed.'); }}>Keep my sound</button></div>}
    {confirmOpen && <div className="bgp-confirm" aria-label="Open your pattern in the studio"><h3>Give this idea room to grow.</h3><p>This opens your rhythm as a new four-bar song using the studio’s drum kit and keys. Save your current studio project first if you want a separate copy. Undo in the studio can bring it back during this session.</p><div><button type="button" disabled={locked} onClick={() => void run('backup', async () => { await saveProject(); if (alive.current) setStatus('Project backup download started.'); })}>Save current project</button><button type="button" className="bgp-primary" disabled={locked} onClick={() => void run('studio', async () => { stop(); await onOpen(patternRef.current); })}>Open my pattern</button><button type="button" disabled={locked} onClick={() => setConfirmOpen(false)}>Stay here</button></div></div>}
    <p className="bgp-status" role="status" aria-live="polite">{status}</p>
  </section>;
}
