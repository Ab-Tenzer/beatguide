import { useId } from 'react';
import { useStudioPreferences } from '../studio/preferences';
import './feedback.css';

export function FeedbackButton({ variant = 'welcome' }: { variant?: 'welcome' | 'studio' }) {
  const hintId = useId();
  const look = useStudioPreferences((s) => s.look);
  const design = look === 'studio' ? 'A — Studio' : 'B — Flow';
  const feedbackUrl = 'https://github.com/Ab-Tenzer/beatguide/issues/new?' + new URLSearchParams({
    title: 'BeatGuide design feedback: ' + design,
    body: [
      'Design tried: ' + design,
      'Which design would you choose, A or B? Why?',
      'What worked well?',
      'What was confusing or difficult?',
      'Did the optional tips and streak feel encouraging?',
      'Device and browser (optional):',
      'Please do not include personal information or private music.',
    ].join('\n\n'),
  }).toString();
  return (
    <div className={`beatguide-feedback beatguide-feedback--${variant}`}>
      <a
        className="beatguide-feedback-link"
        href={feedbackUrl}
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
