# BeatGuide

Make music in your browser: create drum beats, write melodies, layer instruments, record ideas, and export your track. BeatGuide is a customised browser-only starter based on [OpenBand](https://github.com/iltempe/openband), using its MIT-licensed music engine and studio. BeatGuide is a working project name.

## First version

- Start with a generated eight-bar beat, a blank song, a recorded melody, or an example.
- Edit notes and drums, arrange instrument and audio tracks, set tempo/key, and mix.
- Save projects in the current browser and download project files as backups.
- Export WAV audio or MIDI.
- Use built-in sounds and local audio files. No paid AI keys or cloud music API is required.

Browser-only mode is on by default and in `public/config.json`. AI connections, external plugins, remote project storage, cloud collaboration, publishing integrations, and optional device/server tools are hidden or disabled. Vercel's content security policy restricts service connections to this site.

## Run locally

Use Node.js 22 or later.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run dev
```

## Build and publish the personal prototype

```sh
npm run build
```

On Vercel, import this GitHub repository and use the included `vercel.json` settings:

| Setting | Value |
| --- | --- |
| Framework | Vite |
| Install command | `npm ci --ignore-scripts --no-audit --no-fund` |
| Build command | `npm run build` |
| Output directory | `dist` |
| Environment variables | None required |

The deployed website is static; it runs the music tools on the visitor's device. Vercel Hobby is for personal, non-commercial use and has usage limits. Review hosting eligibility before using this as a business or commercial service.

## Save your music

Browser storage belongs to that browser and device. It is not an account or cloud backup, and clearing website data can remove it. Use **Save project** from the project menu to download a backup you can reopen. WAV export saves the audio, while a project backup preserves editable tracks.

Use your own recordings or audio you have permission to use. The software licence does not grant rights to third-party samples you import.

## Music goals, XP and streaks

The BeatGuide home screen includes daily music goals, a weekly activity strip, levels and milestone badges. The studio keeps a compact progress bar so you can return home or check goals without losing the project.

| Daily goal | Completion | XP |
| --- | --- | --- |
| Shape your sound | Create or edit notes, arrange music, change an instrument or change tempo in a nonempty project | 50 |
| Find your groove | Listen to a nonempty, unmuted project for 30 seconds while the studio tab is visible | 25 |
| Finish a track | Successfully render and start downloading a nonempty WAV | 75 |
| Daily bonus | Complete all three goals | 25 |

Each goal rewards once per local calendar day. Every 250 XP earns a level. Completing any goal starts or extends a daily streak. Missing a day resets the current streak, while lifetime XP and the best streak remain. There are no purchases, cash rewards or paid model calls.

Progress is saved in this browser on this device, separately from project backups. It is not synced to an account. Clearing website data removes it. If browser storage is unavailable, the interface reports that progress is only kept for the current session. The date comes from the device clock; this personal progress system is not designed as a competitive leaderboard or an anti-cheat service.

Focused reward checks: `npm test -- src/progress/`.

## Scope and testing

This is a first prototype for feedback, not a production service or a guarantee of full iPad compatibility. Desktop browser checks do not replace testing Safari on an actual iPad. Test touch editing, microphone permissions and downloads on your device. Audio starts after a user gesture.

Inherited optional desktop, CLI, MCP and server code is retained for upstream compatibility but is not part of the deployed static website. Do not expose those services without a separate dependency and security review; upstream development/server dependencies have unresolved audit findings.

## Credits and licence

Based on OpenBand v0.7.23, source commit `fce5951766371bd61d8f91104ef3ffd700682af8`. Copyright (c) 2026 OpenBand contributors. The original MIT licence remains in [LICENSE](LICENSE) and is also distributed at `public/licenses/openband.txt`. The original project documentation is preserved in [README.openband.md](README.openband.md).

This fork adds BeatGuide branding, a browser-only configuration, a simpler starting interface, Vercel settings and focused dependency maintenance. Other bundled components retain their respective licences.
