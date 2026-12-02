import { setStudioPreferences, useStudioPreferences } from '../studio/preferences';
import { useStore } from '../store';
import { useOverlays } from './Welcome';
import { openWavExport } from './WavExport';
import * as I from './Icons';
import './studio-design.css';

export function DesignSwitch({ compact = false }: { compact?: boolean }) {
  const look = useStudioPreferences((s) => s.look);
  return <div className={`bgd-design-switch${compact ? ' is-compact' : ''}`} role="group" aria-label="Compare the two studio designs" data-beatguide-controls>
    <button aria-label="A Studio" aria-pressed={look === 'studio'} onClick={() => setStudioPreferences({ look: 'studio' })}><span>A</span>Studio</button>
    <button aria-label="B Flow" aria-pressed={look === 'flow'} onClick={() => setStudioPreferences({ look: 'flow' })}><span>B</span>Flow</button>
  </div>;
}

export function ProgressVisibility() {
  const shown = useStudioPreferences((s) => s.showProgress);
  return <button className="bgd-quiet-button" aria-pressed={shown} onClick={() => setStudioPreferences({ showProgress: !shown })} data-beatguide-controls>{shown ? 'Hide progress' : 'Show progress'}</button>;
}

export function StudioNavigator({ coachOpen, onCoach }: { coachOpen: boolean; onCoach: () => void }) {
  const bottom = useStore((s) => s.bottom);
  const libraryOpen = useStore((s) => s.libraryOpen);
  const look = useStudioPreferences((s) => s.look);
  const showHints = useStudioPreferences((s) => s.showHints);
  const openEditor = () => {
    const s = useStore.getState();
    const selected = s.project.regions.find((r) => r.id === s.selectedRegionId);
    const region = selected ?? s.project.regions.find((r) => r.trackId === s.selectedTrackId) ?? s.project.regions[0];
    s.set({ bottom: 'editor', ...(region ? { selectedRegionId: region.id, selectedTrackId: region.trackId, selectedNoteIds: [] } : {}) });
  };
  const hint = bottom === 'editor'
    ? ['Shape your melody', 'Tap the grid to add notes. Move them to change the rhythm or pitch. Your ears get the final say.']
    : bottom === 'mixer'
      ? ['Give every sound its place', 'Use a track’s volume and pan to balance the mix. Try small moves, then listen again.']
      : bottom === 'fx'
        ? ['Find a texture you love', 'Try a little reverb or delay. You can keep a raw sound too—effects are a choice.']
        : ['Build something that sounds like you', 'Arrange your sounds on the timeline. Choose a clip to edit it, or start with any template and make it your own.'];
  return <>
    <nav className="bgd-workspace-nav" aria-label="Music workspace" data-beatguide-controls>
      <div className="bgd-workspace-tabs">
        <button className={!bottom ? 'is-selected' : ''} aria-pressed={!bottom} onClick={() => useStore.getState().set({ bottom: null })}><I.Library />Arrange</button>
        <button className={bottom === 'editor' ? 'is-selected' : ''} aria-pressed={bottom === 'editor'} onClick={openEditor}><I.PianoRoll />Piano roll</button>
        <button className={bottom === 'mixer' ? 'is-selected' : ''} aria-pressed={bottom === 'mixer'} onClick={() => useStore.getState().set({ bottom: 'mixer' })}><I.Mixer />Mixer</button>
        <button className={bottom === 'fx' ? 'is-selected' : ''} aria-pressed={bottom === 'fx'} onClick={() => useStore.getState().set({ bottom: 'fx' })}><I.Fx />Effects</button>
        <button aria-pressed={libraryOpen} onClick={() => useStore.getState().set({ libraryOpen: !libraryOpen })}><I.KeysIcon />Sounds</button>
      </div>
      <div className="bgd-workspace-actions">
        {look === 'flow' && <button aria-pressed={showHints} onClick={() => setStudioPreferences({ showHints: !showHints })}>{showHints ? 'Hide tips' : 'Show tips'}</button>}
        <button className={`bgd-coach-toggle${coachOpen ? ' is-selected' : ''}`} aria-expanded={coachOpen} aria-controls="beatguide-coach-container" onClick={onCoach}><I.Sparkles />Track feedback</button>
      </div>
    </nav>
    {look === 'flow' && showHints && <section className="bgd-flow-hint" aria-label="Optional studio tip" data-beatguide-controls>
      <div className="bgd-flow-hint-icon"><I.Wave width={25} height={25}/></div>
      <div><span>OPTIONAL STUDIO TIP</span><h2>{hint[0]}</h2><p>{hint[1]}</p></div>
      <button onClick={() => useOverlays.setState({ templates: true })}>Starter templates</button>
      <button className="bgd-finish-button" onClick={openWavExport}>Save your sound</button>
    </section>}
  </>;
}
