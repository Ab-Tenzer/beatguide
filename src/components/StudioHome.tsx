import type { CSSProperties } from 'react';
import type { PremiumHomeProps } from './PremiumHome';
import { TEMPLATES } from '../templates';
import { useStore } from '../store';
import { useStudioPreferences } from '../studio/preferences';
import { ProgressPanel } from './ProgressPanel';
import { DesignSwitch, ProgressVisibility } from './StudioDesign';
import { FeedbackButton } from './FeedbackButton';
import { Playground } from './Playground';
import * as I from './Icons';
import './studio-home.css';

const descriptions: Record<string, string> = { trap: 'Heavy 808s. Space for your voice.', 'jersey-club': 'Bouncing kicks. A hook that moves.', lofi: 'Warm keys. A little room to breathe.', house: 'Four on the floor. Find your groove.' };
const hues = ['#d7fb79', '#bcb0ed', '#f0b99b', '#91cbd5'];

function SessionArtwork() {
  const project = useStore((s) => s.project);
  return <div className="bgs-session-art" aria-hidden="true">
    <div className="bgs-art-title"><span>YOUR SESSION</span><span>{project.bpm} BPM</span></div>
    <div className="bgs-art-ruler"><span>01</span><span>03</span><span>05</span><span>07</span></div>
    {project.tracks.slice(0, 4).map((track, i) => <div key={track.id} className="bgs-art-row" style={{ '--track': hues[i % 4] } as CSSProperties}><span>{track.name}</span><div>{Array.from({ length: i === 0 ? 8 : 4 }, (_, j) => <i key={j} className={(j + i) % 4 === 3 ? 'is-soft' : ''}>{Array.from({ length: 8 }, (_, k) => <b key={k} style={{ height: `${8 + ((i * 7 + j * 11 + k * 5) % 25)}px` }}/>)}</i>)}</div></div>)}
    {!project.tracks.length && <div className="bgs-art-empty"><I.Wave width={50} height={50}/><span>Room for your next idea.</span></div>}
    <div className="bgs-art-playhead"/>
    <div className="bgs-art-caption"><I.Wave width={16} height={16}/> <span>Turn an idea into your own sound.</span></div>
  </div>;
}

export function StudioHome(props: PremiumHomeProps) {
  const { projectName, hasSavedProject, busy, onContinue, onBlank, onHum, onMix, onImport, onTemplates, onTemplate, onOpenPattern } = props;
  const shown = useStudioPreferences((s) => s.showProgress);
  const locked = busy !== null;
  const featured = ['trap', 'jersey-club', 'lofi', 'house'].map((id) => TEMPLATES.find((template) => template.id === id)!);
  return <div className={`bgs-home${shown ? '' : ' bgs-home-no-progress'}`}>
    <aside className="bgs-sidebar" aria-label="BeatGuide navigation">
      <a className="bgs-brand" href="#studio-start"><span><I.Wave width={24} height={24}/></span><strong>BeatGuide<span>.</span></strong></a>
      <p className="bgs-nav-caption">YOUR WORKSPACE</p>
      <nav>
        <a href="#studio-start" className="is-active" aria-current="page"><I.Library /><span>Overview</span></a>
        <button aria-label="Open studio" disabled={locked} onClick={onContinue}><I.Sliders /><span>Studio</span></button>
        <button aria-label="Sound starters" disabled={locked} onClick={onTemplates}><I.KeysIcon /><span>Sound starters</span></button>
        {shown && <a href="#studio-progress"><I.Sparkles /><span>Your rhythm</span></a>}
      </nav>
      <div className="bgs-sidebar-note"><I.Wave width={35} height={35}/><strong>Made by you.</strong><p>Start anywhere.<br/>Finish your way.</p><span>BEATGUIDE STUDIO</span></div>
    </aside>
    <main className="bgs-main" id="studio-start">
      <header className="bgs-topbar"><div><p>YOUR SOUND STARTS HERE</p><h1>Make music, your way.</h1></div><DesignSwitch/><button className="bgs-open-project" aria-label="Open project" onClick={onImport} disabled={locked}><I.Library/><span>Open project</span></button></header>
      <div className="bgs-columns">
        <div className="bgs-content">
          <section className="bgs-hero"><div className="bgs-hero-copy"><span>AN IDEA IS ENOUGH</span><h2>Your sound.<br/><em>Your rules.</em></h2><p>Build a beat, record a melody, or make something that doesn’t have a name yet.</p><div className="bgs-hero-actions"><button className="bgs-primary" onClick={onContinue} disabled={locked}><I.Play/>{hasSavedProject ? 'Open your studio' : 'Enter the studio'}</button><button className="bgs-secondary" onClick={onBlank} disabled={locked}>Start fresh</button></div><small>Guidance when you want it. Creative freedom, always.</small></div><SessionArtwork/></section>
          <section className="bgs-current"><span className="bgs-current-icon"><I.Wave/></span><div><span>{hasSavedProject ? 'YOUR CURRENT PROJECT' : 'A STARTER TO EXPLORE'}</span><strong>{projectName || 'Untitled idea'}</strong></div><button onClick={onContinue} disabled={locked}>Continue making</button></section>
          <Playground onOpen={onOpenPattern} disabled={locked}/>
          <section className="bgs-sounds" aria-labelledby="studio-sounds-title"><div className="bgs-section-title"><div><span>START WITH A SPARK</span><h2 id="studio-sounds-title">Pick a sound. Make it yours.</h2></div><button onClick={onTemplates} disabled={locked}>All {TEMPLATES.length} starters</button></div>
            <div className="bgs-sound-grid">{featured.map((template, i) => <button key={template.id} className="bgs-sound-card" onClick={() => onTemplate(template.id)} disabled={locked} aria-label={`Start ${template.plan.name} template`} style={{ '--sound': hues[i] } as CSSProperties}><div className={`bgs-sound-art bgs-sound-art-${i}`} aria-hidden="true">{Array.from({ length: 12 }, (_, n) => <i key={n} style={{ height: `${18 + ((n * 11 + i * 13) % 38)}px` }}/>)}</div><span className="bgs-sound-tempo">{template.plan.bpm} BPM</span><strong>{template.plan.name}</strong><p>{descriptions[template.id]}</p><span className="bgs-sound-open"><I.Play width={14} height={14}/>Open starter</span></button>)}</div>
            <p className="bgs-save-note">Opening a starter replaces the current song. Save a project backup to keep it.</p>
          </section>
          <section className="bgs-create-strip" aria-label="Other ways to create"><button onClick={onHum} disabled={locked}><I.Mic/><span><strong>Record an idea</strong><small>Start with your voice.</small></span></button><button onClick={onBlank} disabled={locked}><I.Plus/><span><strong>A blank canvas</strong><small>No genre. No instructions.</small></span></button><button onClick={onMix ?? onContinue} disabled={locked}><I.Mixer/><span><strong>Mix your music</strong><small>Every detail is your choice.</small></span></button></section>
        </div>
        {shown && <aside className="bgs-progress" id="studio-progress"><ProgressPanel onOpenStudio={onContinue}/><ProgressVisibility/></aside>}
      </div>
      {!shown && <div className="bgs-progress-restore"><span>Just you and your music.</span><ProgressVisibility/></div>}
      <footer className="bgs-footer"><FeedbackButton/><a href="https://github.com/iltempe/openband" target="_blank" rel="noopener noreferrer">Built on OpenBand · MIT licence</a></footer>
    </main>
    {busy && <div className="bg-loading-status" role="status">Opening your studio…</div>}
  </div>;
}
