# Anatomy revision app

An offline-first web app that gets one learner's anatomy back up to speed before a physiotherapy course starts on 11 January 2027. Live at https://rlmck.github.io/anatomy-revision/.

- `SPEC.md`: what the app is and what "done" means. Read it before planning or reviewing.
- `BACKLOG.md`: what's left, in order. Keep it true as you finish things.
- `content/QUESTIONS.md`: where sources disagree. `content/CHANGES.md`: every correction to a card.

# Commands
Keep this list true.
- `npm run dev`: local server on port 5173
- `npm run check`: typecheck, unit tests, content rules, production build. Must pass before you call anything done.
- `npm run e2e`: Playwright at 412×915 (phone) and 1280×800 (laptop), against a fresh build. About 2.5 minutes. Saves a picture of every screen, listed in `test-results/screens/index.html`. Needs `npx playwright install --only-shell chromium` once.
- `npm run e2e:webkit`: the main journeys in the engine Safari uses. About 2 minutes. Not run by GitHub, so run it before a release. Needs `npx playwright install webkit` once.
- `node scripts/check-content.mjs`: content rules only, including the guides.
- `node tools/days.mjs [--days]`: plays the real app code through every evening from 23 December to the course, with seven made-up learners. Says how long sessions take, how much is learnt, and how soon games and cases repeat. Run it after changing `src/session.ts`, `src/schedule.ts`, `src/pace.ts` or `src/play.ts`.
- `node tools/atlas/plates.mjs [regex]`: retakes the still pictures from the 3D model. Needs `npm run dev` running and takes about a minute for all of them. Do this after changing `tools/atlas/scenes.ts` or anything in `src/atlas/` that changes how the body looks.

# How the owner likes to work
- Commit after each working piece. Push only when the current request says to. When it does, push once the checks pass without asking again, watch the GitHub Action, then check the live site at both sizes, online and offline.
- Use the app before planning. Look at screenshots and recordings at both sizes, light and dark, and criticise them hard: the owner has said it felt basic, and wants it beautiful and engaging, never like a template.
- **No question may give away its answer**, through its wording, options, labels, pictures or file names. The learner complained about this, and it has been repeated in every brief since.
- Finish with what to try first, what you couldn't test, decisions you made for them, and the next prompt to paste.
- Ask first: adding a runtime dependency that isn't in SPEC.md, or creating a repo or service.

# Decisions
- No AI, API key, account, backend or analytics. Everything is static and must work with the network off.
- The learner uses an Android phone and a Mac laptop. Exact models are in `SPEC.md`.
- The repo and site are public. Keep names, the university and anything personal out of code, content and commit messages. `reference/` and `SPEC.md` are gitignored for that reason, so never force-add them. Commits use the noreply address in this repo's git config.
- British English everywhere, including anatomy spellings (haemoglobin, oesophagus, pneumatised).
- Card ids are permanent, because saved progress is keyed on them. Reword a card freely, but never change or reuse its id.
- A right quiz answer never makes a card "learnt", because it could be luck. Games, cases, Mix-ups and Quiz me only change cards already met.
- The 341 checked cards are enough before the course. Don't add more for the sake of a number: bring an unchecked card back only to fill a gap in a core topic (listed in `BACKLOG.md`). New cases matter more, because clinical reasoning matters most.
- The pace is on purpose: meet every core card once by 9 January, even though fewer stick. Sessions stay at about 15 minutes.
- Best times, finished cases (`played`) and mix-up history (`mixed`) are saved on the device but aren't in the progress file, whose format hasn't changed.
- Anything new that an answer changes must go in Undo as well (`note` and `takeBack` in `src/app.ts`).
- The 3D body and every picture of it come from Z-Anatomy, under CC BY-SA 4.0. Anything made from it carries that licence, and About must credit it.

# Gotchas
- `check`, `e2e` and `e2e:webkit` all write to `dist/`, and both e2e runs use port 4179. Run them one after another.
- Don't start `tools/days.mjs` and `npm run dev` at the same time. It happened once that the server then answered "Outdated Optimize Dep" and pages never loaded, probably because they share Vite's cache. Restarting the server fixed it.
- Retaking every picture renames about 30 that haven't really changed, mostly nerves and planes. Pass a regex, or put back the ones you didn't mean to change, so phones don't download them again.
- Development is on Windows with Git Bash, and Python isn't installed. Write scripts in Node, and name throwaway ones `*.local.mjs`, which git ignores.
- The 3D model isn't always right. Check a pointer, name or origin against a labelled plate before trusting it. Corrections live in `POINTER` (`src/atlas/stage.ts`), `MOVED` (`src/atlas/structures.ts`) and `ENDS` (`tools/atlas/pack.mjs`).
- `reference/atlas/README.md` has the model, its working files, 100 labelled Gray's plates and a script that draws pointers with their names.
- `reference/fact-check/README.md` has the StatPearls text, the briefs for checkers and the tools. After changing a live card, edit its `.final` batch file too, or the next rebuild will undo it.
- NCBI and StatPearls pages block scripts. Use the local text, and Europe PMC's API for papers. Don't work around a CAPTCHA. Wikimedia refuses quick downloads, so fetch one at a time.
- The live site takes over a minute to save itself for offline on a first visit. Wait for "Ready to use with no signal" in About before testing offline.

# Content rules
- Only checked cards go in `content/cards.json`. The rest wait in `content/unchecked.json`, which the app never loads. A topic needs 6 checked cards before it goes live.
- Never mark a card's `source` without opening that source and confirming the fact. An unchecked card stays `null`. A different subagent then does a second read.
- Never open OpenStax or sites that republish it: its terms bar use with AI. Other textbooks are copyrighted, so don't copy their wording or figures.
- Every sentence in `content/guides.json` names the live cards it rests on. A fact no card has needs a card first.
- Cases, game sets and spoken questions are in `content/cases.json`, `games.json` and `viva.json`. Each names the live cards it rests on (`from`, `card`). A fact no card has needs an open source in `src` and a second reader. Every case also needs a clinical read by another subagent, and a re-read after corrections.
- In a `pairs` set, list any other right-hand side that's also fairly true in `also`. Blitz borrows them to make false statements, so a missing one marks a right answer wrong.
- `content/mixups.json` has pairs of live cards that are easily confused. Each side needs two clues that are true of it and not of the other, and that don't repeat its name. Leave `t` out when a guide's `mix` already gives the difference. A second reader checks every clue.
- If sources disagree or you aren't sure, leave the fact out and add it to `content/QUESTIONS.md`.
- Don't weaken `scripts/check-content.mjs` to make it pass. Fix the card.
