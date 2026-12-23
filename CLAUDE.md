# Anatomy revision app

An offline-first web app that gets one learner's anatomy back up to speed before a physiotherapy MSc starts on 11 January 2027. `SPEC.md` is the definition of done. Read it before planning or reviewing.

# Commands
Keep this list true.
- `npm run dev`: local server
- `npm run check`: typecheck, unit tests, content rules, production build. Must pass before you call anything done.
- `npm run e2e`: Playwright at 412×915 (phone) and 1280×800 (laptop), against a fresh build. Saves a picture of every screen, listed in `test-results/screens/index.html`. Needs `npx playwright install --only-shell chromium` once.
- `npm run e2e:webkit`: the main journeys in the engine Safari uses. Not run by GitHub, so run it before a release. Needs `npx playwright install webkit` once.
- `node scripts/check-content.mjs`: content rules only, including the guides.
- `node tools/days.mjs [--days]`: plays the real app through every evening to the start of the course, with seven made-up learners, and says how long sessions take, how much is learnt, and how soon games and cases repeat. Run it after changing `src/session.ts`, `src/schedule.ts`, `src/pace.ts` or `src/play.ts`.
- `node tools/atlas/plates.mjs [regex]`: retakes the still pictures from the 3D model. Needs `npm run dev` running and takes about a minute for all of them. Do this after changing `tools/atlas/scenes.ts` or anything in `src/atlas/` that changes how the body looks.

# Decisions you can't see in the code
- No AI, API key, account, backend or analytics. Everything is static and must work with the network off.
- The owner works on Windows in Git Bash. The learner uses a Pixel 10 Pro and a MacBook Air.
- The repo and site may be public. Keep names, the university and anything personal out of code, content and commit messages. `reference/`, `SPEC.md` and `PROMPTS.md` are gitignored for that reason, so never force-add them.
- British English everywhere, including anatomy spellings (haemoglobin, oesophagus, pneumatised).
- Card ids are permanent, because saved progress is keyed on them. Reword a card freely, but never change or reuse its id.
- The 3D body and every picture of it come from Z-Anatomy, under CC BY-SA 4.0. Anything made from it carries that licence, and About must credit it.
- The model isn't always right. Before trusting a pointer, a name or an origin, check it against a labelled plate. Corrections live in `POINTER` (`src/atlas/stage.ts`), `MOVED` (`src/atlas/structures.ts`) and `ENDS` (`tools/atlas/pack.mjs`).
- Picture files are named by a hash, so an address can't give an answer away. Label it pictures are numbered for the same reason.
- Playwright runs with motion off except in `e2e/motion.spec.ts`.
- Screens change at once in Safari (`canChange` in `src/motion.ts`), because the flowing change crashed Playwright's WebKit. Nobody has tried it in Safari itself.
- Games, cases and Mix-ups only change cards that have already been met. Best times and finished cases live under their own `played` key and aren't in the progress file.
- What has been mixed up is kept under `mixed`, which isn't in the progress file either. Undo is kept in memory only, so it's gone once the app is closed. Anything new that an answer changes must go in Undo as well (`note` and `takeBack` in `src/app.ts`).
- Things being dragged are marked with `data-held`, not a class, because drawing the screen again could write over a class.
- Textbooks other than the openly licensed sources in SPEC.md are copyrighted. Don't copy their wording or figures.

# Content rules
- Only checked cards go in `content/cards.json`. The rest wait in `content/unchecked.json`, which the app never loads. A topic needs 6 checked cards before it goes live.
- Never mark a card's `source` without opening that source and confirming the fact. An unchecked card stays `null`.
- Every sentence in `content/guides.json` names the live cards it rests on. A fact no card has needs a card first.
- Cases, game sets and spoken questions are in `content/cases.json`, `games.json` and `viva.json`. Each names the live cards it rests on (`from`, `card`). A fact no card has needs an open source in `src`, a second reader for the fact, and a clinical read of the whole case.
- In a `pairs` set, list any other right-hand side that's also fairly true in `also`. Blitz borrows them to make false statements, so a missing one marks a right answer wrong.
- `content/mixups.json` has pairs of live cards that are easily confused. Each side needs two clues that are true of it and not of the other, and that don't repeat its name. Leave `t` out when a guide's `mix` already gives the difference. A second reader checks every clue.
- If sources disagree or you aren't sure, leave the card out and add it to `content/QUESTIONS.md` for the owner.
- Don't weaken `scripts/check-content.mjs` to make it pass. Fix the card.

# Ask the owner first
- Creating a remote repo, pushing or deploying
- Adding a runtime dependency that isn't named in SPEC.md
