import { useId, useState } from 'react';
import { useStore } from '../store';
import type { Project } from '../types';
import { inspectCoachSuggestion } from '../coach/actions';
import { coachProjectScope, keepCoachChoice, reviewProject, type CoachSuggestion } from '../coach/model';
import './creative-coach.css';

// Session-only choices survive closing this panel. No storage, subscriptions or scheduled work.
let keptChoices: ReadonlySet<string> = new Set();

function CoachIcon({ kind }: { kind: 'sliders' | 'close' | 'check' }) {
  return <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {kind === 'sliders' && <><path d="M5 3v7m0 4v7m7-18v12m0 4v2m7-18v3m0 4v11" /><path d="M2 10h6m1 5h6m1-9h6" /></>}
    {kind === 'close' && <path d="m6 6 12 12M18 6 6 18" />}
    {kind === 'check' && <path d="m5 12 4 4L19 6" />}
  </svg>;
}

interface Review {
  project: Project;
  scope: string;
  suggestions: CoachSuggestion[];
  kept: number;
}

export function CreativeCoach({ onClose }: { onClose: () => void }) {
  const project = useStore((state) => state.project);
  const headingId = useId();
  const [review, setReview] = useState<Review | null>(null);
  const [message, setMessage] = useState('');
  const sameProject = review?.scope === coachProjectScope(project);
  const stale = !!review && (!sameProject || review.project !== project);
  const visible = sameProject ? review?.suggestions ?? [] : [];

  const runReview = () => {
    const current = useStore.getState().project;
    const suggestions = reviewProject(current, keptChoices);
    setReview({ project: current, scope: coachProjectScope(current), suggestions, kept: 0 });
    setMessage(suggestions.length ? String(suggestions.length) + ' optional suggestion' + (suggestions.length === 1 ? '' : 's') + ' ready. Your project is unchanged.' : 'Project check complete. Nothing further to show. Your project is unchanged.');
  };
  const keep = (suggestion: CoachSuggestion) => {
    if (!review || useStore.getState().project !== review.project) {
      setMessage('Your project changed. Review it again when you are ready.');
      return;
    }
    keptChoices = keepCoachChoice(keptChoices, suggestion);
    setReview({ ...review, suggestions: review.suggestions.filter((item) => item.key !== suggestion.key), kept: review.kept + 1 });
    setMessage('Your choice is kept for this project and setup during this session. No music was changed.');
  };
  const inspect = (suggestion: CoachSuggestion) => {
    if (!review) return;
    const result = inspectCoachSuggestion(suggestion, review.project);
    setMessage(result === 'opened' ? suggestion.actionLabel + ' opened. Your music is unchanged.' : 'Your project changed. Review it again before opening this suggestion.');
  };

  return <aside className="bgcoach" aria-labelledby={headingId} data-beatguide-coach>
    <header className="bgcoach-header">
      <div className="bgcoach-heading"><span className="bgcoach-mark"><CoachIcon kind="sliders" /></span><div><span className="bgcoach-eyebrow">OPTIONAL COACH</span><h2 id={headingId}>A second look.</h2></div></div>
      <button type="button" className="bgcoach-close" onClick={onClose} aria-label="Close creative coach"><CoachIcon kind="close" /></button>
    </header>
    <div className="bgcoach-intro"><span className="bgcoach-pill">Your sound. Your call.</span><p>Get a few pointers when you want them. You choose what to explore and what to keep.</p></div>
    <div className="bgcoach-explanation"><strong>A local project check</strong><p>Checks notes, track settings and loop bounds. Audio listening and taste ratings are not included.</p></div>
    <button type="button" className="bgcoach-review" onClick={runReview}><span>Review my track</span></button>
    <p className="bgcoach-on-demand">Only runs when you press this button. No credits or background reviews.</p>

    {stale && <div className="bgcoach-update" role="status"><strong>Your idea has moved on.</strong><p>These notes belong to an earlier version. Review your track again when you want a fresh check.</p></div>}

    {!review && <div className="bgcoach-welcome"><div className="bgcoach-wave" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /></div><h3>You lead the session.</h3><p>Up to three suggestions. No scores, rules about taste or changes made for you.</p></div>}

    {!!review && !!visible.length && <section className="bgcoach-results" aria-label="Optional suggestions"><div className="bgcoach-results-heading"><h3>Things to explore</h3><span>{visible.length} optional</span></div><ol className="bgcoach-list">{visible.map((suggestion) => <li className="bgcoach-tip" key={suggestion.key}>
      <span className="bgcoach-category">{suggestion.category}</span><h4>{suggestion.title}</h4><p>{suggestion.description}</p>
      <div className="bgcoach-actions"><button type="button" className="bgcoach-inspect" disabled={stale} onClick={() => inspect(suggestion)}>{suggestion.actionLabel}</button><button type="button" className="bgcoach-keep" disabled={stale} onClick={() => keep(suggestion)}>Keep my sound</button></div>
    </li>)}</ol></section>}

    {!!review && !stale && !visible.length && <div className="bgcoach-done"><span className="bgcoach-done-icon"><CoachIcon kind="check" /></span><h3>{review.kept ? 'Your choices are yours.' : 'Room to keep creating.'}</h3><p>{review.kept ? 'Those suggestions are set aside for this setup. Keep building your track your way.' : 'Nothing further came up in these checks. This is not a verdict on your music. Your ears make the creative decisions.'}</p></div>}
    <footer className="bgcoach-footer"><p><strong>Keep my sound</strong> sets a suggestion aside for this project and relevant setup, for this session. It can return if that setup changes.</p><button type="button" onClick={onClose}>Back to creating</button></footer>
    <div className="bgcoach-sr-only" role="status" aria-live="polite" aria-atomic="true">{message}</div>
  </aside>;
}
