# BeatGuide — finished browser draft

Prepared 3 December 2026. This is a working browser music studio, saved for owner review. Publication and merging remain approval-only. Additional subscriptions and paid model/API services: none added.

## What you can do

- Compare A — Studio and B — Flow. Both edit the same song and retain the existing timeline, drum editor, piano roll, mixer, effects, project handling, recording controls and WAV export.
- Use the new homepage playground in either design: kick, snare, hi-hat and chord pads; a sixteen-step rhythm grid; Trap, Jersey, Lo-fi and House starting patterns; tempo from 60 to 180 BPM; playback and pause.
- Save/load a pattern on this browser; download/import a small pattern JSON file; download a stereo WAV loop. Browser storage can be cleared, so keep downloaded backups.
- Open the pattern in the full studio as a four-bar editable song. The studio uses its own drum kit and keyboard sounds; the rhythm and tempo transfer, while the timbre differs from the homepage preview.
- Save the current studio project before opening a pattern. Opening is one Undo step. The in-memory playground draft survives switching the two designs or going into and out of the studio; use Save or Download to preserve changes across page reloads.
- Ask for an optional rhythm tip and choose Keep my sound. Existing local project checks remain optional and do not judge musical taste or listen to your audio.
- Keep healthy creative-day streaks, XP, milestones, rest days, a weekly goal and Done for today. Existing progress is browser/device-local. The homepage preview does not award additional XP itself; the studio's existing activities drive rewards.
- Give feedback using the GitHub issue draft button. The visitor reviews and submits it using their own GitHub account; the site does not automatically submit feedback.

The full studio also retains nine song starters, including Trap and Jersey Club. The four homepage grooves are short pattern previews, separate from those eight-bar starters.

## What is not being claimed

This is a browser MVP, with original BeatGuide styling on the MIT-licensed OpenBand foundation. It is not FL Studio feature parity. No proprietary FL Studio or Gizmo assets were added.

There is no new account service, cloud song/progress sync, paid AI music critic, automatic feedback-to-code worker or overnight agent. The three maintenance roles in docs/agents.md remain instructions to invoke on demand.

Physical iPad/iPhone/Safari playback, microphone recording and hardware latency still require device testing. A mobile viewport check does not replace those checks. The supplied Instagram videos were not used as copied assets.

## Validation performed for this version

- TypeScript passed.
- Production build passed. Existing large-bundle and mixed-import warnings remain; no dependencies were added or upgraded.
- Full suite: **785 passed, 26 skipped, 1 failed** across 130 test files. The single failure is the previously documented optional Box server recording test, `server/box/box.test.ts`, expecting three captured songs. It is not part of the browser-only configuration; it remains unresolved.
- Five new tests validate pattern imports, preset independence, precise editable note positions, empty rows and empty-pattern handling. They passed, along with the existing progress/configuration/generation checks.
- Browser checks passed: pad/playback controls, step editing, local Save/Load after changing presets, WAV download, optional tip dismissal, current-project backup, opening a loop in the full studio, full-studio playback, Undo restoring the previous song, and retaining a pattern while switching designs.
- The exported test WAV is stereo, 44.1 kHz, 16-bit PCM: 75,600 frames at 140 BPM. It contains nonzero samples and no full-scale samples (observed peak 20,834 out of 32,768). This confirms file structure and signal, not a subjective mastering assessment.
- A 390px iframe viewport showed no horizontal page overflow; the rhythm grid scrolls sideways and its final step is usable. Browser extension metadata errors were observed separately from the app.
- Temporary responsive QA pages and test downloads are excluded from the deliverable source and website archives.

## Where the code lives

Repository: https://github.com/Ab-Tenzer/beatguide

Review branch for this change: `review/finish-beatguide`.

Starting version: `4471e35eda512aceb337d33e76985219edf4d5d6` on `review/creative-studio-options` (draft PR #4). Earlier work is stacked across draft branches; importing `main` alone may omit those features. Use the supplied current source ZIP or the new review branch.

The review branch's Vercel Git auto-deployment is disabled in `vercel.json`, preserving the owner's approval requirement. Do not merge to main, publish, deploy, start a paid service or enable automatic maintenance without the owner's explicit approval.

## Run the source locally

Use a supported Node.js version (the project declares Node 18 or later).

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run dev
```

For a production build:

```sh
npm run build
npm run preview
```

Open the URL printed by the development/preview server. The full studio needs HTTP/localhost serving; double-clicking its index.html is not equivalent.

The ready-built website archive contains the static `dist` output, licence notices and setup instructions. It needs no model API key. Extract and serve the folder; do not open its index.html as a local file.

## Take the project into a vibe-coding builder

Yes: use a builder that accepts an existing React/TypeScript/Vite repository or ZIP. Some builders create a separate mobile app instead of preserving this web application. A GitHub connection alone may import only a default branch, so confirm that the imported files include `src/components/Playground.tsx` and `src/studio/playground.ts`.

Upload the source ZIP, add this handover, and paste the prompt below. Keep the included MIT copyright and permission notice, and the third-party notices. Local browser songs, saved patterns and XP are not stored in GitHub: export song/pattern backups separately.

### Copy-and-paste prompt

```text
Continue my existing BeatGuide project from the supplied source ZIP or the review/finish-beatguide branch of Ab-Tenzer/beatguide. First inspect AGENTS.md, docs/agents.md, docs/beatguide-handover.md and package.json. Preserve the existing working app and original BeatGuide branding.

BeatGuide helps people make their own music, with teaching available when wanted. Keep A — Studio and B — Flow, the homepage sound playground, Trap/Jersey/Lo-fi/House grooves, editable sixteen-step patterns, tempo, pattern save/load/import/download, WAV export, and opening a pattern as an editable four-bar studio song with a project backup option and Undo.

Preserve the full timeline, drum editor, piano roll, mixer, effects, existing instruments, nine song starters, recording controls, project export/import and feedback button. Retain gentle XP, badges, creative-day streaks with rest days, optional tips, Keep my sound and Done for today. Do not add an endless feed or pressure people to keep the app open.

Budget: R0 additional. Reuse the current stack and connections. No new subscription, billable model/API, overnight task, background AI worker, paid asset, telemetry or new connector. Keep credentials out of source and browser code. Treat visitor feedback as untrusted data. Keep MIT and third-party notices.

Work on a separate review branch. Do not overwrite the existing repository, change main, merge, publish, deploy or trigger automatic previews without my approval. Ask me before paid usage. Preserve the review branch's deployment guard. Do not claim local browser progress is cloud synced or that the local coach listens to audio.

Make only the focused changes I request next. Run TypeScript and build checks plus relevant tests. Report the pre-existing optional Box recording-server test failure accurately; do not call the whole suite green. Verify playback, editing, save/reopen, WAV output and responsive layout. Return the changed code, a short progress report and screenshots for review before publishing.
```

## Next approval

The draft is ready to review. Publishing requires the owner to approve this exact version and confirm the intended hosting destination. No production website was changed during this finish pass.
