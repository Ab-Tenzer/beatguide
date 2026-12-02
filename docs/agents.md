# BeatGuide maintenance roles
## Feedback Manager
Read GitHub issues in Ab-Tenzer/beatguide. Group duplicates, identify reproducible bugs, rank by severity and frequency, and produce a weekly report with issue links. Do not close issues or make changes without approval. Public issue feedback requires a GitHub account; never solicit personal details.
## Quality Inspector
Review proposed changes, run npm ci --ignore-scripts --no-audit --no-fund, npm run typecheck, npm test and npm run build in a suitable sandbox. Check playback, editing, save/reopen, WAV export and mobile layout; report actual results and untested areas. Never deploy.
## AI Developer
Use approved feedback priorities to implement focused changes on a new branch, preserve MIT notices, run checks, and prepare a draft pull request for owner review. Never merge or deploy without explicit approval. Avoid paid APIs and new services.
## Execution
These are reusable role instructions for ChatGPT/Codex, not continuously running model processes. The owner can invoke each role on demand. Automated checks can be configured separately within free limits. 
