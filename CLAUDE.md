# Anatomy revision app

An offline-first web app that gets one learner's anatomy back up to speed before a physiotherapy MSc starts on 11 January 2027. `SPEC.md` is the definition of done. Read it before planning or reviewing.

# Commands
Keep this list true.
- `npm run dev`: local server
- `npm run check`: typecheck, unit tests, content rules, production build. Must pass before you call anything done.
- `npm run e2e`: Playwright at 412×915 (phone) and 1280×800 (laptop), against a fresh build. Saves a picture of every screen, listed in `test-results/screens/index.html`. Needs `npx playwright install --only-shell chromium` once.
- `node scripts/check-content.mjs`: content rules only.

# Decisions you can't see in the code
- No AI, API key, account, backend or analytics. Everything is static and must work with the network off.
- The owner works on Windows in Git Bash. The learner uses a Pixel 10 Pro and a MacBook Air.
- The repo and site may be public. Keep names, the university and anything personal out of code, content and commit messages. `reference/`, `SPEC.md` and `PROMPTS.md` are gitignored for that reason, so never force-add them.
- British English everywhere, including anatomy spellings (haemoglobin, oesophagus, pneumatised).
- Card ids are permanent, because saved progress is keyed on them. Reword a card freely, but never change or reuse its id.
- Textbooks other than the openly licensed sources in SPEC.md are copyrighted. Don't copy their wording or figures.

# Content rules
- Only checked cards go in `content/cards.json`. The rest wait in `content/unchecked.json`, which the app never loads. A topic needs 6 checked cards before it goes live.
- Never mark a card's `source` without opening that source and confirming the fact. An unchecked card stays `null`.
- If sources disagree or you aren't sure, leave the card out and add it to `content/QUESTIONS.md` for the owner.
- Don't weaken `scripts/check-content.mjs` to make it pass. Fix the card.

# Ask the owner first
- Creating a remote repo, pushing or deploying
- Adding a runtime dependency that isn't named in SPEC.md
