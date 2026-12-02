import { useEffect, useId, useRef, useState } from 'react';
import { useProgress } from '../progress/store';
import './progress.css';
import { DesignSwitch, ProgressVisibility } from './StudioDesign';
import { useStudioPreferences } from '../studio/preferences';

function ProgressIcon({ kind, size = 20 }: { kind: 'flame' | 'check' | 'create' | 'practice' | 'export' | 'lock' | 'star' | 'home'; size?: number }) {
  const paths = {
    flame: <path d="M13 3c1 5-4 5-2 9 1-2 3-2 3-4 3 3 5 5 4 8a6 6 0 0 1-12 0c-1-4 2-6 4-8-1 3 0 4 1 4-1-4 3-5 2-9Z" />,
    check: <path d="m5 12 4 4L19 6" />,
    create: <><path d="M5 10v4m4-8v12m4-15v18m4-15v12m4-8v4" /></>,
    practice: <><path d="M4 14v-3a8 8 0 0 1 16 0v3" /><rect x="3" y="12" width="4" height="8" rx="2" /><rect x="17" y="12" width="4" height="8" rx="2" /></>,
    export: <><path d="M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4" /></>,
    lock: <><rect x="6" y="10" width="12" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3" /></>,
    star: <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2-5.5-3-5.5 3 1-6.2L3 9.6l6.2-.9L12 3Z" />,
    home: <><path d="m3 10 9-7 9 7M5 9v12h14V9M9 21v-8h6v8" /></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[kind]}</svg>;
}

export function ProgressPanel({ onOpenStudio, onDone }: { onOpenStudio?: () => void; onDone?: () => void }) {
  const view = useProgress((s) => s.view);
  const headingId = useId();
  const completed = view.quests.filter((quest) => quest.complete).length;
  const earned = view.badges.filter((badge) => badge.earned).length;
  const percent = Math.min(100, Math.max(0, (view.levelXp / Math.max(1, view.nextLevelXp)) * 100));
  const previousXp = useRef(view.xp);
  const [announcement, setAnnouncement] = useState('');

  useEffect(() => {
    if (view.xp > previousXp.current) setAnnouncement(`Nice work. You earned ${view.xp - previousXp.current} XP.`);
    previousXp.current = view.xp;
  }, [view.xp]);

  return (
    <section className="bgp-panel" aria-labelledby={headingId} data-beatguide-rewards>
      <div className="bgp-panel-heading">
        <h2 id={headingId}>Your creative rhythm</h2>
        <span className="bgp-small-dot" aria-hidden="true" />
      </div>
      <div className="bgp-level">
        <div className="bgp-level-number" aria-label={`Level ${view.level}`}>{view.level}</div>
        <div className="bgp-level-copy">
          <span className="bgp-eyebrow">LEVEL {view.level}</span>
          <strong>{view.level < 3 ? 'Sound explorer' : view.level < 6 ? 'Beat builder' : view.level < 10 ? 'Track maker' : 'Studio regular'}</strong>
        </div>
        <span className="bgp-xp-total">{view.xp.toLocaleString()}<small>total XP</small></span>
      </div>
      <div className="bgp-xp-label"><span>Next level</span><span>{view.levelXp} / {view.nextLevelXp} XP</span></div>
      <div className="bgp-xp-track" role="progressbar" aria-label={`Progress to level ${view.level + 1}`} aria-valuemin={0} aria-valuemax={view.nextLevelXp} aria-valuenow={view.levelXp}><span style={{ width: `${percent}%` }} /></div>

      <div className="bgp-streak">
        <div className="bgp-streak-title">
          <span className={`bgp-flame ${view.activeToday ? 'bgp-flame-active' : ''}`}><ProgressIcon kind="flame" size={27} /></span>
          <div><span className="bgp-streak-label">CREATIVE STREAK</span><strong>{view.streak} music day{view.streak === 1 ? '' : 's'}</strong><span>{view.activeToday ? 'You made something of your own today.' : view.streak ? 'Your rhythm has room for rest.' : 'Start whenever you feel ready.'}</span></div>
        </div>
        <div className="bgp-week" aria-label="Your music activity this week">
          {view.week.map((day) => <div className={`bgp-day ${day.complete ? 'bgp-day-complete' : ''} ${day.today ? 'bgp-day-today' : ''}`} key={day.date}>
            <time dateTime={day.date} title={`${day.date}${day.today ? ' · Today' : ''} · ${day.complete ? 'Music goal completed' : 'Rest or open day'}`}>
              <span className="bgp-day-mark" aria-hidden="true">{day.complete ? <ProgressIcon kind="check" size={15} /> : day.today ? <span /> : '·'}</span>
              <span>{day.label}</span>
              <span className="bgp-sr-only">{day.today ? ', today' : ''}, {day.complete ? 'goal completed' : 'rest or open day'}</span>
            </time>
          </div>)}
        </div>
        <div className="bgp-streak-foot"><span>Two rest days included.</span><span>Best: {view.bestStreak} day{view.bestStreak === 1 ? '' : 's'}</span></div>
      </div>

      <div className="bgp-weekly-goal"><div><strong>This week’s rhythm</strong><span>{Math.min(view.weeklyDays, 3)} / 3 music days</span></div><div className="bgp-weekly-track" role="progressbar" aria-label="Optional weekly goal: three music days" aria-valuemin={0} aria-valuemax={3} aria-valuenow={Math.min(view.weeklyDays, 3)}><span style={{ width: `${Math.min(view.weeklyDays / 3, 1) * 100}%` }}/></div><p>{view.weeklyDays >= 3 ? 'Weekly goal complete. Enjoy what you made.' : 'A little music, with plenty of room for life.'}</p></div>
      {view.activeToday && <div className="bgp-daily-win"><ProgressIcon kind="check" size={22}/><div><strong>Today’s creative win is complete.</strong><p>You can call it a day. Your progress is safe.</p></div></div>}
      <div className="bgp-quests-heading"><h3>{view.activeToday ? 'More ideas, if you feel like it' : 'Choose one small win'}</h3><span>{view.activeToday ? 'Optional' : 'One is enough'}</span></div>
      <ul className="bgp-quests">
        {view.quests.map((quest) => <li className={`bgp-quest ${quest.complete ? 'bgp-quest-done' : ''}`} key={quest.id}>
          <span className="bgp-quest-icon"><ProgressIcon kind={quest.complete ? 'check' : quest.id} /></span>
          <div><strong>{quest.title}</strong><p>{quest.description}</p></div>
          <span className="bgp-quest-xp">{quest.complete ? 'Done' : `+${quest.xp}`}<small>{quest.complete ? <span className="bgp-sr-only">, {quest.xp} XP earned</span> : 'XP'}</small></span>
        </li>)}
      </ul>
      <div className={`bgp-bonus ${completed === view.quests.length ? 'bgp-bonus-done' : ''}`}><ProgressIcon kind="star" size={17} /><span>{completed === view.quests.length ? 'Bonus earned. Your day is complete.' : 'An optional bonus for all three.'}</span><strong>+25 XP</strong></div>
      {view.activeToday && onDone ? <button className="bgp-studio-cta" onClick={onDone}>Done for today</button> : onOpenStudio && <button className="bgp-studio-cta" onClick={onOpenStudio}>{view.activeToday ? 'Open studio when you’re ready' : 'Make a little music'}</button>}

      <details className="bgp-rest-policy"><summary>How your streak works</summary><p>One music goal completes a creative day. You get up to two rest days between music days automatically—no check-in needed. Rest days do not earn XP or increase your count. A longer break starts a fresh streak; your earned XP, badges and best streak stay with you.</p><p>Each goal earns XP once per day. More time online does not earn more XP.</p></details>
      <details className="bgp-badges">
        <summary><span>Your milestones</span><span>{earned} / {view.badges.length}<span className="bgp-chevron" aria-hidden="true">⌄</span></span></summary>
        <div className="bgp-badge-list">
          {view.badges.map((badge) => <div key={badge.id} className={`bgp-badge ${badge.earned ? 'bgp-badge-earned' : ''}`}>
            <span className="bgp-badge-medal"><ProgressIcon kind={badge.earned ? 'star' : 'lock'} size={22} /></span>
            <div><strong>{badge.title}</strong><p>{badge.description}</p><span className="bgp-badge-status">{badge.earned ? 'Earned' : 'Keep creating to unlock'}</span></div>
          </div>)}
        </div>
      </details>
      <p className={`bgp-storage ${view.storageAvailable ? '' : 'bgp-storage-warning'}`}>{view.storageAvailable ? 'Progress saved on this device. Goals refresh daily.' : 'Progress is available for this session. Browser storage is unavailable.'}</p>
      <div className="bgp-sr-only" role="status" aria-live="polite">{announcement}</div>
    </section>
  );
}

export function StudioProgressBar({ onHome }: { onHome: () => void }) {
  const showProgress = useStudioPreferences((s) => s.showProgress);
  const view = useProgress((s) => s.view);
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const dialogId = useId();
  const titleId = useId();

  useEffect(() => {
    if (!open || !dialog.current) return;
    const modal = dialog.current;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    modal.showModal();
    return () => {
      modal.close();
      previous?.focus();
    };
  }, [open]);

  return (
    <>
      <div className="bgp-studio-bar" data-beatguide-rewards>
        <button className="bgp-home-button" aria-label="Home" onClick={onHome}><ProgressIcon kind="home" size={17} /><span>Home</span></button>
        <span className="bgp-studio-name">BEATGUIDE <span>/</span> STUDIO</span>
        <DesignSwitch compact/>
        {showProgress ? <button className="bgp-progress-button" aria-haspopup="dialog" aria-expanded={open} aria-controls={dialogId} onClick={() => setOpen(true)}>
          <span className="bgp-bar-streak"><ProgressIcon kind="flame" size={18} /><span>{view.streak}<span className="bgp-bar-day-label"> day{view.streak === 1 ? '' : 's'}</span></span></span>
          <span className="bgp-bar-divider" aria-hidden="true" />
          <span>Level {view.level}</span><strong>{view.xp} XP</strong>
          <span className="bgp-sr-only">. Open your music progress</span>
        </button> : <ProgressVisibility/>}
      </div>
      {open && <dialog ref={dialog} id={dialogId} className="bgp-dialog" aria-labelledby={titleId} data-beatguide-rewards onCancel={() => setOpen(false)} onClose={() => setOpen(false)}>
        <div className="bgp-dialog-head"><h2 id={titleId}>Your progress</h2><button onClick={() => setOpen(false)} aria-label="Close your progress" autoFocus><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg></button></div>
        <ProgressPanel onOpenStudio={() => setOpen(false)} onDone={() => { setOpen(false); onHome(); }} />
        <div className="bgp-dialog-settings"><button className="bgd-quiet-button" onClick={() => { setOpen(false); useStudioPreferences.setState({ showProgress: false }); }}>Hide progress for this session</button></div>
      </dialog>}
    </>
  );
}
