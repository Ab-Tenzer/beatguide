import { useId, type ReactNode } from 'react';
import { FeedbackButton } from './FeedbackButton';
import { ProgressPanel } from './ProgressPanel';
import { TEMPLATES } from '../templates';
import { DesignSwitch, ProgressVisibility } from './StudioDesign';
import { useStudioPreferences } from '../studio/preferences';
import { Playground } from './Playground';
import type { PlaygroundPattern } from '../studio/playground';
import './premium.css';

export interface PremiumHomeProps {
  projectName: string;
  hasSavedProject: boolean;
  busy: string | null;
  onContinue: () => void;
  onSurprise: () => void;
  onBlank: () => void;
  onHum: () => void;
  onMix?: () => void;
  onImport: () => void;
  onTemplates: () => void;
  onTemplate: (id: string) => void;
  onOpenPattern: (pattern: PlaygroundPattern) => Promise<void>;
}

function Icon({ name, size = 22 }: { name: 'home' | 'studio' | 'grid' | 'spark' | 'mic' | 'plus' | 'folder' | 'music' | 'award'; size?: number }) {
  const paths: Record<typeof name, ReactNode> = {
    home: <><path d="m3 10 9-7 9 7v10H3Z"/><path d="M9 20v-7h6v7"/></>,
    studio: <><path d="M4 5v14M12 3v18M20 5v14"/><rect x="1" y="8" width="6" height="4" rx="1"/><rect x="9" y="14" width="6" height="4" rx="1"/><rect x="17" y="7" width="6" height="4" rx="1"/></>,
    grid: <><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></>,
    spark: <><path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5Z"/></>,
    mic: <><rect x="8" y="2" width="8" height="13" rx="4"/><path d="M5 10v1a7 7 0 0 0 14 0v-1M12 18v4M8 22h8"/></>,
    plus: <path d="M12 4v16M4 12h16"/>,
    folder: <path d="M3 7V4h7l2 3h9v13H3ZM3 7h9"/>,
    music: <><path d="M9 18V5l11-2v13M9 9l11-2"/><ellipse cx="6" cy="18" rx="3" ry="3"/><ellipse cx="17" cy="16" rx="3" ry="3"/></>,
    award: <><circle cx="12" cy="8" r="5"/><path d="m8 12-1 10 5-3 5 3-1-10"/></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function BrandMark() {
  return <svg className="bg-mark" width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><rect width="34" height="34" rx="11" fill="currentColor"/><path d="M9 19v-4m5 10V9m6 14V11m5 8v-4" stroke="#101210" strokeWidth="3" strokeLinecap="round"/></svg>;
}

function RecordArtwork() {
  const id = useId().replace(/:/g, '');
  return <svg className="bg-record-art" viewBox="0 0 400 350" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id={`${id}disc`} x1="76" y1="54" x2="311" y2="294" gradientUnits="userSpaceOnUse"><stop stopColor="#343B35"/><stop offset=".48" stopColor="#141713"/><stop offset="1" stopColor="#424841"/></linearGradient>
      <linearGradient id={`${id}sleeve`} x1="57" y1="72" x2="285" y2="278" gradientUnits="userSpaceOnUse"><stop stopColor="#B9AEDF"/><stop offset="1" stopColor="#817295"/></linearGradient>
    </defs>
    <circle cx="219" cy="164" r="143" stroke="#E0F6B0" strokeOpacity=".08"/>
    <circle cx="219" cy="164" r="159" stroke="#E0F6B0" strokeOpacity=".05"/>
    <g transform="rotate(-11 175 180)">
      <rect x="54" y="70" width="235" height="235" rx="10" fill="#000" opacity=".22" transform="translate(8 10)"/>
      <rect x="54" y="70" width="235" height="235" rx="10" fill={`url(#${id}sleeve)`}/>
      <path d="M73 94h57M73 102h34" stroke="#262331" strokeWidth="3" strokeLinecap="round"/>
      <path d="M75 251c21-69 29-91 46-66s14 58 32 32 28-93 43-68 24 86 42 57 14-48 29-54" stroke="#E1DCED" strokeWidth="3" strokeLinecap="round"/>
      <path d="M74 280h74" stroke="#262331" strokeWidth="4" strokeLinecap="round"/>
      <circle cx="265" cy="283" r="5" fill="#D7FB79"/>
    </g>
    <g transform="translate(39 -13)">
      <circle cx="210" cy="162" r="111" fill="#000" opacity=".24" transform="translate(5 8)"/>
      <circle cx="210" cy="162" r="111" fill={`url(#${id}disc)`}/>
      {[101,94,87,80,73,66,59,52].map(r => <circle key={r} cx="210" cy="162" r={r} stroke="#9BA894" strokeOpacity=".14" strokeWidth=".8"/>)}
      <path d="M149 70a111 111 0 0 1 154 135L210 162Z" fill="#D6DEC9" opacity=".035"/>
      <circle cx="210" cy="162" r="38" fill="#D7FB79"/>
      <circle cx="210" cy="162" r="12" stroke="#101210" strokeOpacity=".15"/>
      <circle cx="210" cy="162" r="4" fill="#171B15"/>
      <path d="M192 144h36M195 149h30M196 181h28" stroke="#444E30" strokeWidth="2" strokeLinecap="round"/>
    </g>
    <rect x="216" y="275" width="150" height="43" rx="12" fill="#232923" stroke="#414A3B"/>
    {[9,17,12,24,15,20,10,27,18,12,23,15,8,17,11].map((h,i) => <rect key={i} x={231+i*8} y={297-h/2} width="3" height={h} rx="1.5" fill={i<10?'#D7FB79':'#657250'}/>)}
    <path d="m325 52 2 7 7 2-7 2-2 7-2-7-7-2 7-2Z" fill="#D7FB79"/>
  </svg>;
}

function RhythmArt({ type }: { type: 'beat' | 'voice' | 'blank' }) {
  if (type === 'beat') return <div className="bg-mini-art bg-beat-art" aria-hidden="true">{Array.from({length:24},(_,i)=><span className={[0,3,7,8,10,14,17,20,22].includes(i)?'lit':''} key={i}/>)}</div>;
  if (type === 'voice') return <div className="bg-mini-art bg-voice-art" aria-hidden="true">{[8,12,21,33,20,42,54,35,20,40,30,16,24,13,8].map((h,i)=><i key={i} style={{height:h}}/>)}</div>;
  return <div className="bg-mini-art bg-key-art" aria-hidden="true">{Array.from({length:8},(_,i)=><span key={i}>{![2,6].includes(i)&&<i/>}</span>)}</div>;
}

export function PremiumHome({projectName,hasSavedProject,busy,onContinue,onSurprise,onBlank,onHum,onImport,onTemplates,onTemplate,onOpenPattern}:PremiumHomeProps) {
  const locked = busy !== null;
  const showProgress = useStudioPreferences((s) => s.showProgress);
  const featured = TEMPLATES.filter((template) => template.id === 'trap' || template.id === 'jersey-club');
  return <div className={`bg-home${showProgress ? '' : ' bg-home-hide-progress'}`} id="bg-home">
    <aside className="bg-sidebar" aria-label="BeatGuide navigation">
      <a className="bg-brand" href="#bg-start" aria-label="BeatGuide home"><BrandMark/><span>BeatGuide<span className="bg-brand-dot">.</span></span></a>
      <span className="bg-sidebar-label">YOUR SPACE</span>
      <nav className="bg-nav">
        <a className="bg-nav-item is-active" href="#bg-start" aria-current="page"><Icon name="home"/>Home</a>
        <button className="bg-nav-item" disabled={locked} onClick={onContinue}><Icon name="studio"/>Music studio</button>
        <button className="bg-nav-item" disabled={locked} onClick={onTemplates}><Icon name="grid"/>Starter templates</button>
        {showProgress && <a className="bg-nav-item" href="#bg-progress"><Icon name="award"/>Your progress</a>}
      </nav>
      <div className="bg-sidebar-bottom"><div className="bg-tiny-wave" aria-hidden="true"><i/><i/><i/><i/><i/></div><p>A little music,<br/>your way.</p><span>Your sound starts here.</span></div>
    </aside>
    <main className="bg-main" id="bg-start">
      <header className="bg-topbar">
        <div><p className="bg-eyebrow">YOUR CREATIVE SPACE</p><h1>Let’s make something.</h1></div>
        <DesignSwitch/>
        <button className="bg-button bg-button-subtle" disabled={locked} onClick={onImport}><Icon name="folder" size={18}/><span>Open project</span></button>
      </header>
      <p className="bgd-home-design-note">Flow gives your ideas room to grow. Tips and feedback are always optional.</p>
      <div className="bg-workspace">
        <div className="bg-create-column">
          <section className="bg-hero" aria-labelledby="bg-hero-title">
            <div className="bg-hero-copy"><span className="bg-kicker">MADE FOR YOUR IDEAS</span><h2 id="bg-hero-title">Make a little.<br/><em>Find your sound.</em></h2><p>Turn that rhythm in your head into something you can press play on.</p><button className="bg-button bg-button-primary" disabled={locked} onClick={() => document.getElementById('bgp-title')?.scrollIntoView({ block: 'start' })}><Icon name="spark" size={19}/>Try the sound pads</button><span className="bg-hero-caption">Start small. Make it yours.</span></div>
            <RecordArtwork/>
          </section>
          <section className="bg-project" aria-label={hasSavedProject?'Continue your project':'Explore your studio'}>
            <div className="bg-project-icon"><Icon name="music" size={25}/></div><div className="bg-project-copy"><span>{hasSavedProject?'PICK UP WHERE YOU LEFT OFF':'YOUR STUDIO IS READY'}</span><h2 title={projectName}>{projectName || 'Your first track'}</h2><p>{hasSavedProject?'Your latest project, saved on this browser.':'Explore a starter track, then make it your own.'}</p></div><button className="bg-button bg-button-secondary" disabled={locked} onClick={onContinue}>{hasSavedProject?'Continue session':'Open studio'}</button>
          </section>
          <Playground onOpen={onOpenPattern} disabled={locked}/>
          <section className="bg-style-section" aria-labelledby="bg-style-title">
            <div className="bg-section-heading"><div><p className="bg-eyebrow">CHOOSE YOUR GROOVE</p><h2 id="bg-style-title">Start with your sound.</h2></div></div>
            <div className="bg-style-grid">
              {featured.map((template) => <button key={template.id} className={`bg-style-card bg-style-${template.id}`} disabled={locked} onClick={() => onTemplate(template.id)} aria-label={`Start ${template.plan.name} template`}>
                <span className="bg-style-heading"><strong>{template.plan.name}</strong><span>{template.plan.bpm} BPM</span></span>
                <span className="bg-style-description">{template.id === 'trap' ? 'Deep 808s, rolling hats and dark bells.' : 'Bouncing kicks, chopped keys and a bright hook.'}</span>
                <span className="bg-style-action"><Icon name="music" size={17}/>{busy === `template:${template.id}` ? 'Opening your starter…' : 'Open starter'}</span>
              </button>)}
            </div>
            <p className="bg-style-hint">Editable 8-bar songs. Save a project backup to keep your current song.</p>
          </section>
          <section className="bg-start-section" aria-labelledby="bg-start-title"><div className="bg-section-heading"><div><p className="bg-eyebrow">FOLLOW THE IDEA</p><h2 id="bg-start-title">What’s your starting point?</h2></div><button className="bg-text-button" disabled={locked} onClick={onTemplates}>Browse templates</button></div>
            <div className="bg-starter-grid">
              <button className="bg-starter bg-starter-beat" onClick={onSurprise} disabled={locked}><RhythmArt type="beat"/><span className="bg-starter-label"><Icon name="studio" size={19}/><strong>Build a beat</strong></span><span className="bg-starter-description">A groove to get you going.</span></button>
              <button className="bg-starter bg-starter-voice" onClick={onHum} disabled={locked}><RhythmArt type="voice"/><span className="bg-starter-label"><Icon name="mic" size={19}/><strong>Hum an idea</strong></span><span className="bg-starter-description">Let your voice lead the way.</span></button>
              <button className="bg-starter bg-starter-blank" onClick={onBlank} disabled={locked}><RhythmArt type="blank"/><span className="bg-starter-label"><Icon name="plus" size={19}/><strong>Start fresh</strong></span><span className="bg-starter-description">A blank canvas. Your sound.</span></button>
            </div>
          </section>
          <div className="bg-note"><Icon name="music" size={18}/><p>Make one thing your own today. A small creative win counts; everything else is optional.</p></div>
        </div>
        {showProgress && <aside className="bg-progress-column" id="bg-progress" aria-label="Your music progress"><ProgressPanel onOpenStudio={onContinue}/><ProgressVisibility/></aside>}
      </div>
      {!showProgress && <ProgressVisibility/>}
      <footer className="bg-footer"><FeedbackButton/><a className="bg-credit" href="https://github.com/iltempe/openband" target="_blank" rel="noopener noreferrer">Built on OpenBand · MIT licence</a></footer>
    </main>
    {busy && <span className="bg-loading-status" role="status">Getting your studio ready…</span>}
  </div>;
}
