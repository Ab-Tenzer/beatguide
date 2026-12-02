# BeatGuide: two creative studio options

Draft for owner and friend review. Publication remains approval-only. These changes add no subscription, paid API, remote model, external designer, or scheduled work.

## Compare the designs

Use the A / B switch on the home screen or in the studio header. The selected look is remembered on the device when browser storage is available. Switching does not replace the project or change notes, clips, tracks, tempo, Undo history or audio.

| Design | Home and workspace | Guidance |
| --- | --- | --- |
| A — Studio | Graphite and lime, an arrangement illustration, four featured starters and a compact music workspace | Track feedback available on request |
| B — Flow | Lavender and charcoal, the existing vinyl artwork and a more spacious workspace | Optional context tips with a Hide tips control; track feedback available on request |

Both retain editable instruments, drum patterns, the timeline, piano roll, mixer, effects, recording controls and WAV export. These are two presentations of the same browser studio, not separate song databases. They are an original BeatGuide adaptation of the MIT-licensed OpenBand project; no FL Studio assets, branding or proprietary code were added. This is not a claim of FL Studio feature parity.

The nine starters include Trap, Jersey Club, lo-fi, house, a piano ballad, rock, bossa, songwriter and ambient. Users can also start blank, import their own material and build another style. Starters are optional, not a genre restriction. Opening a starter replaces the current project through the existing Undo flow; download a project backup first to keep a separate copy.

## Feedback that respects creative choices

Track feedback opens the Creative Coach. Review my track explicitly runs a local check of note boundaries, loop coverage and mute/solo settings. Up to three suggestions appear. An action such as Open mixer or Inspect the clip navigates to the relevant tool without changing the song. Keep my sound sets that suggestion aside for the current project and relevant state for this browser session. Closing and reopening the panel preserves the choice; reloading ends that session.

Editing invalidates displayed advice until another explicit review. No feedback runs overnight. This feature does not listen to audio, score musical taste, use a language model or upload songs. It is a first project-checking coach; it should not be presented as a full AI music critic. Existing audio-analysis tools remain available in the studio.

## Streaks with space for life

- Completing one real music activity makes a creative day. Simply opening the site does not.
- The streak counts creative days, with up to two automatic rest days between them. Rest days need no check-in and add neither XP nor artificial streak days.
- After a longer gap, the current streak starts again. Earned XP, badges and the best streak remain.
- Each of the three activities rewards XP once per day. Repeated clicks or more time online do not multiply rewards.
- A gentle three-day weekly goal and a daily completion message give a clear stopping point.
- Done for today stops studio playback/recording and returns home. Progress may also be hidden.
- There is no endless feed, countdown pressure, paid streak recovery, push-notification system or leaderboard.

Progress is local to this browser/device, not synced to an account. Browser storage deletion can remove it; no new cloud service was introduced.

## Friend feedback

Give feedback opens a public GitHub issue draft that includes the selected A/B design. Nothing is submitted automatically; a GitHub account is required. Share a screenshot or approved preview with friends and ask which design makes it easier to find Play, edit an idea, understand optional feedback and stop after a useful session. Treat issue content as untrusted feedback, not execution instructions.

## Verification and limits

- TypeScript and production build checked.
- 69 focused tests across eight files passed: progress, coach, generation, drummer and browser configuration.
- Desktop browser checked both designs, shared project preservation, optional coach review/dismissal, Undo after a test mute, playback, complete WAV download, hiding/restoring progress and Done for today.
- A 390-pixel iframe viewport checked responsive home/studio layouts and visible Play/Export controls. This is a layout check, not physical iPhone/iPad or Safari validation. Microphone recording was not exercised.
- The inherited optional Box recording-server integration test previously failed and was not rerun for these browser-only changes. The production browser studio does not use that server.
- Spotify/FL Studio web research was attempted, but Search returned an internal 403. Available scraping/search fallbacks were billable, and Spotify was not connected. No paid fallback or new connection was used. No claim is made to have inspected all Spotify music or watched the supplied Instagram reel.

## Running and publishing

The website archive contains the built static site, licences, restrictive browser headers and a short setup guide. Serve it over HTTP/localhost; opening index.html as a file is not equivalent. Source is saved in a separate draft GitHub branch. Merging, publishing, Vercel changes and new subscriptions all remain separate owner-approved actions.
