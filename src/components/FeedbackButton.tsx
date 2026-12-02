import { useId } from 'react';
import './feedback.css';

const FEEDBACK_URL = 'https://github.com/Ab-Tenzer/beatguide/issues/new?title=BeatGuide%20feedback&body=What%20worked%3F%0A%0AWhat%20should%20improve%3F%0A%0ADevice%20and%20browser%20(optional)%3A%0A%0APlease%20do%20not%20include%20personal%20information%20or%20private%20music.';

export function FeedbackButton({ variant = 'welcome' }: { variant?: 'welcome' | 'studio' }) {
  const hintId = useId();
  return (
    <div className={`beatguide-feedback beatguide-feedback--${variant}`}>
      <a
        className="beatguide-feedback-link"
        href={FEEDBACK_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Give feedback on GitHub (opens in a new tab)"
        aria-describedby={hintId}
      >
        Give feedback
      </a>
      <span id={hintId}>Public GitHub issue · GitHub account required.</span>
    </div>
  );
}
