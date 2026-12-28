# Anatomy revision app

An offline-first web app that gets one learner's anatomy back up to speed before a physiotherapy course starts on 11 January 2027. Live at https://rlmck.github.io/anatomy-revision/.

- `SPEC.md`: what the app is and what "done" means. Read it before planning or reviewing.
- `BACKLOG.md`: what's left, in order. Keep it true as you finish things.
- `content/QUESTIONS.md`: where sources disagree. `content/CHANGES.md`: every correction to a card.

# Commands
Keep this list true.
- `npm run dev`: local server on port 5173
- `npm run check`: typecheck, unit tests, content rules, production build.
- `npm run e2e`: Playwright at 412×915 (phone) and 1280×800 (laptop), against a fresh build. About 3 minutes. Saves a picture of every screen, listed in `test-results/screens/index.html`. Needs `npx playwright install --only-shell chromium` once.
- `npm run e2e:webkit`: the main journeys in the engine Safari uses. About 2 minutes. Not run by GitHub, and not needed for every push. Run it after changing anything Safari may treat differently. Needs `npx playwright install webkit` once.
- `node scripts/check-content.mjs`: content rules only, including the guides. After adding live cards, run it once with `--ids` to add them to `content/ids.json`, which is how it knows if an id is ever changed or lost.
- `node scripts/cards.mjs`: the index of cards. Says at once how many have a picture, a fact, a memory aid, a second source, and a place in games, cases, mix-ups and Pulse. `--no picture` or `--has memory` lists them, `--core`, `--topic` and `--deck` narrow it, and a word finds a card. It reads the content afresh each time, so it's never out of date. Use it before answering a question about all the cards.
- `node tools/days.mjs [--days]`: plays the real app code through every evening from 23 December to the course, with seven made-up learners. Says how long sessions take, how much is learnt, and how soon games and cases repeat. Run it after changing `src/session.ts`, `src/schedule.ts`, `src/pace.ts` or `src/play.ts`.
- `node tools/draw/draw.mjs [regex]`: redraws the pictures of what the 3D model lacks, such as nerve cells, heart traces and tests. `CHROMIUM` can name the browser to use.
- `node tools/atlas/plates.mjs [regex]`: retakes the still pictures from the 3D model. Needs `npm run dev` running and takes about a minute for all of them. Do this after changing `tools/atlas/scenes.ts` or anything in `src/atlas/` that changes how the body looks.

# How the owner likes to work
- Any change to app code or content must pass both `npm run check` and `npm run e2e` before it's called done. Changes to documentation only need `npm run check`.
- When a change is finished and its checks pass, commit it, push it and make it live without asking. The owner tests on their phone straight away.
- Never push if a check fails. Say what failed instead.
- After each push, wait for the GitHub Action to finish and confirm the live site is serving the new version. Then give the link and one line on what to test. The version in About is the Action's run number and the commit.
- Use the app before planning. Look at screenshots and recordings at both sizes, light and dark, and criticise them hard against "Look and feel" in `SPEC.md`, which names the template habits to avoid. If a screen falls back on a stock look that isn't listed there, add it. The owner has said it felt basic, and wants it beautiful and engaging.
- **No question may give away its answer**, through its wording, options, labels, pictures or file names. The learner complained about this, and it has been repeated in every brief since.
- Finish with the link and what to test, what you couldn't test, decisions you made for them, and the next prompt to paste.
- Ask first: deleting anything that can't be restored, changing the hosting, adding a new dependency, or creating a repo or service.

# Decisions
- No AI, API key, account, backend or analytics. Everything is static and must work with the network off.
- The learner uses an Android phone and a Mac laptop. Exact models are in `SPEC.md`.
- The repo and site are public. Keep names, the university and anything personal out of code, content and commit messages. `reference/` and `SPEC.md` are gitignored for that reason, so never force-add them. Commits use the noreply address in this repo's git config.
- No climbing examples, unless climbing is the point: the cases about climbing injuries and the shoulder's extra chapters.
- A card mustn't go "What's the x? It's x." The biggest words on the back are always the answer: the meaning when the name was asked, the name when the meaning was. What was on the front comes back only as a small reminder. The owner raised this twice, so check both ways round. The definition doesn't lean on the card's own name, and the explanation opens with something new.
- A flashcard turns both ways: a tap anywhere on it that isn't on a button or link, Space, or the small button in the corner of the answer. The learner asked for a way back and the owner wants it subtle, so don't add words to that button. Turning back saves nothing. A quick double tap turns it once (`src/motion.ts`).
- What a flashcard asks under its name is in `content/asks.json`, one question to a group of cards. A new card needs a place there, under a question that all of its definition answers and that doesn't give it away. A quiz uses the plain `ask` in `src/quiz.ts` instead, because a question made for one card could point to the right option. `scripts/repeats.mjs` looks for repeats both ways round: the content check fails on one, and `node scripts/cards.mjs --has repeat` lists them.
- A card whose term is an abbreviation has its whole name in `full`, shown under it once it's answered, never in a question.
- A memory aid is in `aid` (`t` the saying, `m` what it stands for, `src` a page that gives it), never in the explanation. It waits behind "Show memory aid", and a card without one has no button. The owner wants only widely known ones, nothing forced, so leave a card without rather than invent one.
- British English everywhere, including anatomy spellings (haemoglobin, oesophagus, pneumatised). The owner wants only "Practice" on screen, so reword a sentence that needs the verb "practise".
- Card ids are permanent, because saved progress is keyed on them. Reword a card freely, but never change or reuse its id.
- A right quiz answer never makes a card "learnt", because it could be luck. Games, cases, Mix-ups and Quiz me only change cards already met.
- The 313 core cards are enough before the course. Cards added since, to match the course's own material, are all `extra`. Don't add more for the sake of a number: bring an unchecked card back only to fill a gap in a core topic. New cases matter more, because clinical reasoning matters most.
- The pace is on purpose: meet every core card once by 9 January, even though fewer stick. Sessions stay at about 15 minutes.
- The subject and topics chosen on Practice (`app.filter`) also apply to Games, Quiz me, Mix-ups and Patient cases. "New to me, Weak spots, Flagged" is only for rounds of cards, and opening another subject clears it and the topics. Cases are narrowed by subject and never by topic, because a topic could give away the answer.
- Practice opens on a board: Pulse, four subjects as pictures edge to edge, and "A bit of everything" where they meet. Each opens a page (`#/practice/msk`, `#/practice/all`) with Quiz, Flashcards and a short list. The owner found everything on one screen crowded and confusing, so don't add to the board, and keep it unlike the tiles in Guides. Leaving a round leads back to its subject's page (`toPractice` in `src/app.ts`).
- A new game needs an entry in `GAMES` (`src/play.ts`) and a small drawing in `DRAWN` (`src/screens/Choose.tsx`). It's then on the Games page and named on each subject's page by itself.
- The figure for the whole app on Progress (`src/whole.ts`) counts every card, case, game set, mix-up and condition as worth the same. A card is half done when met and done when learnt, a mix-up once it's been shown side by side, and a condition once all its parts have been opened. Totals come from the content. Guides and Quiz me aren't counted, because they're about the same cards.
- Best times, finished cases (`played`), mix-up history (`mixed`) and opened conditions (`read`) are saved on the device but aren't in the progress file, whose format hasn't changed.
- Windows open at the same time keep in step. Each one reads the saved progress in again when another saves (`catchUp` in `src/app.ts`), so anything new that's saved must be read back in `take`.
- A quick second tap in the same place is ignored if a different button is now there, so that a double tap never answers a question unread (`src/motion.ts`). Mark a place where fast taps are wanted `data-quick`. In browser tests, use `tap` from `e2e/helpers.ts`.
- Anything new that an answer changes must go in Undo as well (`note` and `takeBack` in `src/app.ts`). Undo is only offered during a session or round, never on the screen that ends one.
- The page itself never scrolls. `#app` is the only thing that does, so use `box` and `scrollTop` from `src/shell.ts`, not `window`. Nothing should scroll by a few pixels: mark a picture `data-give="N"` and it gives up to N pixels of height if that makes the screen fit.
- The tabs are the colour of the page (`--paper`), subject and all. Android's strip below them takes its colour from the manifest and can't change with the subject, so there are two manifests (light and dark), picked in `src/theme.ts`. Their `theme_color` must match `--strip` in `src/style.css`. In light it's white, because pink fading to pale blue went grey. Installed, every screen fades into `--strip` at the bottom, over 10px so that it never touches a button. Don't try `display: fullscreen` to lose the strip: it hides the clock and leaves a black band at the camera. Chrome 155 and older are said to paint it with `background_color` instead.
- A condition mustn't name or link to the case it's the answer to until that case is in `played`.
- A new version waits for a tap on "Update ready, tap to refresh", or switches itself on when the app is opened or returned to on a main screen. The app asks `version.json`, which is never stored, for the newest version on opening, on return, every hour and in About. The message never shows during a session, and one window can't refresh another that's in the middle of one (`src/update.ts`).
- The 3D body and every picture of it come from Z-Anatomy, under CC BY-SA 4.0. Anything made from it carries that licence, and About must credit it.

- Pulse, the daily game (`src/pulse.ts`), has no server. Each device works out the day's questions from the date and `content/pulse.json` alone, so two scores can be compared. A list there that has started must never change, not even its order, and nor may the dealing in `deal`. To add pictures, add a whole new list dated at least two weeks ahead, so every device has updated by then. `tests/pulse.test.ts` holds each list's fingerprint.
- A Pulse score is sent as a link that holds only when each answer came and whether it was right. Goes and scores are saved on the device (`pulse`), aren't in the progress file, and don't count in the whole-app figure. The clock runs even if the app is closed, or the answers could be looked up.

# Gotchas
- `check`, `e2e` and `e2e:webkit` all write to `dist/`, and both e2e runs use port 4179. Run them one after another.
- If `npm run dev` answers "Outdated Optimize Dep" and pages don't load, restart it. Running `tools/days.mjs` alongside may be the cause, as both use Vite's cache.
- Retaking every picture renames about 30 that haven't really changed, mostly nerves and planes. Pass a regex, or put back the ones you didn't mean to change, so phones don't download them again.
- Development is on Windows with Git Bash, and Python isn't installed. Write scripts in Node, and name throwaway ones `*.local.mjs`, which git ignores.
- The 3D model isn't always right. Check a pointer, name or origin against a labelled plate before trusting it. Corrections live in `POINTER` (`src/atlas/stage.ts`), `MOVED` (`src/atlas/structures.ts`), `ENDS` (`tools/atlas/pack.mjs`), and `GRIPS` (`src/atlas/anatomy.ts`), which says what bone a muscle holds when the model doesn't. Ends of muscles the model lacks are cut from the bone in `tools/atlas/heads.mjs`. `SPLIT` in `anatomy.ts` names each place a muscle starts or ends, and `UNMARKED` says what isn't coloured, so nobody takes what is for all of it.
- `tools/atlas/branches.mjs` lists every nerve and vessel, its British name and what it comes from. The atlas shows this as fact, so a new line needs an open source and a second reader, or a dash. How to rebuild after changing it is in `reference/atlas/README.md`.
- The hand has a 3D file of its own (`public/atlas/hand-*.bin`, `src/atlas/hand.json`): the skin, the finger pulleys, the tendon sheaths and the small ligaments. `tools/atlas/hand.py` (Blender) meshes them and `tools/atlas/hand.mjs` packs them. It isn't in the main body file, so only the hand's pages fetch it.
- The model has no volar plates at the knuckles, and its flexor retinaculum sits too far up the forearm, so neither is shown.
- To mesh a few parts of the 3D model again without touching the rest, give `tools/atlas/build.py` a regex of their names in the model. `DETAIL` in it gives small bones, the skull and the nose more triangles than their size would.
- The front of the nose is cartilage (`s:nasal-cartilages`), not part of any bone. It's taken off when Bones is on, to show the opening behind it.
- Joints aren't in the 3D model. They're points in `src/atlas/joints.ts`, and the 3D view colours the bone around each one. Their names, types and bones are shown as fact, so a new one needs an open source and a second reader.
- `src/atlas/labels.ts` says how each Label it picture is taken. The still and the live 3D both use it, so after changing it retake the pictures (`plates.mjs '^[lkahpt]\d$'`).
- Movements start and stop as they scroll in and out of view, so nothing about them may change the height of the page. When the slider did, the 3D flashed on and off at the bottom of the knee page.
- A motion marked `over` is shown with the fingers up, the way you see your own hand, and `alone` leaves out the rest of the body. The hand's pictures and movements all have the fingers up.
- The hand's poses in `src/atlas/motions.ts` are written as real joint angles (`fingers`, `thumb`, `wrist`), and the helpers take off the bend the model already has. The base of the thumb turns about three axes: across the palm, off the palm, and rolling to face the fingers. The two rows of wrist bones move by different amounts (`ROW` in `src/atlas/moves.ts`).
- The start and end of a movement can look right while the middle goes through a bone, or the thumb behind the hand. Look at five moments from at least two sides before calling one done.
- The grips follow angles measured in climbers (PMC11048272), who had only the middle and ring fingers measured. `hold` keeps the fingertips on the drawn hold, and `tests/atlas.test.ts` checks they stay there.
- The label and `note` of a movement stay on screen when a chapter is covered, so they mustn't name anything the chapter asks for.
- `src/atlas/beats.ts` says when everything in a movement happens: how long each part takes (a joint with further to go takes longer), the pauses and the way back. `through` poses are stopped at, unless `overlap` runs them together, as in the fist. A last pose that comes from the first, as in the tendon glides, goes round and isn't played backwards. `poseAt` mustn't ease as well, or it lurches from pose to pose.
- A movement starts from the pose of its still picture, so nothing jumps when the 3D takes over. Anything that resizes the canvas wipes it, so draw straight after (`drawNow`).
- Only one movement on a page runs at a time (`src/live.ts`). It keeps going until it's mostly out of view, then one that's waiting takes over, and the first keeps a picture of where it had got to and carries on from there later.
- When a joint moves, only bones and the working muscles are shown. A ligament belongs to two bones, so one end would be left behind.
- `reference/atlas/README.md` has the model, its working files, 100 labelled Gray's plates and a script that draws pointers with their names.
- `reference/fact-check/README.md` has the StatPearls text, the briefs for checkers and the tools. After changing a live card, edit its `.final` batch file too, or the next rebuild will undo it.
- NCBI and StatPearls pages block scripts. Use the local text, and Europe PMC's API for papers. Don't work around a CAPTCHA. Wikimedia refuses quick downloads, so fetch one at a time.
- The live site takes a while to save itself for offline on a first visit. Wait for "Ready to use with no signal" in About before testing offline.

# Content rules
- In `content/pulse.json` each line is what to ask, the card, then at least three names that are wrong for its picture. Look at the picture first: a name mustn't be partly right, such as a part of what's lit up or the whole it belongs to.
- Every live card needs a picture, and the content check fails without one. Take it from the 3D body where that shows the idea (`ideas` in `tools/atlas/scenes.ts`), or else draw it in `tools/draw/`, with a sentence that says what it shows. A picture has no words that name its card, because quizzes show it. Look at it in light and dark.
- Only checked cards go in `content/cards.json`. The rest wait in `content/unchecked.json`, which the app never loads. A topic needs 6 checked cards before it goes live.
- Never mark a card's `source` without opening that source and confirming the fact. An unchecked card stays `null`. A different subagent then does a second read.
- Never open OpenStax or sites that republish it: its terms bar use with AI. Other textbooks are copyrighted, so don't copy their wording or figures.
- Every sentence in `content/guides.json` names the live cards it rests on. A fact no card has needs a card first.
- Cases, game sets and spoken questions are in `content/cases.json`, `games.json` and `viva.json`. Each names the live cards it rests on (`from`, `card`). A fact no card has needs an open source in `src` and a second reader. Every case also needs a clinical read by another subagent, and a re-read after corrections.
- Conditions are in `content/conditions.json`. Every sentence and dose names its pages by key in `src`, and every key is in `sources`. A new one needs a second read, a clinical read and a re-read. Leave a dose out if no open source gives one. The papers are in `reference/fact-check/papers/`.
- Joints explained in full are in `content/joints.json`, shown by `src/screens/Joint.tsx`. Every fact names its pages by key in `src`, and needs a second read by another subagent. The numbered pictures are the `joint-` scenes in `tools/atlas/scenes.ts`, and `pin` is where each number sits, placed by eye: look again after retaking one.
- A joint's chapters marked `extra` go beyond the course (climbing, injuries and strength). They come last, and the page says above them that they're extra and not advice for one person. They need a clinical read as well as a second read.
- A topic can have more than one joint in full: the arm guide has the wrist, and the hand and fingers. Each then needs an `about`, the line under its link. `title` is for a page where "… joint" would read wrong.
- Finishing a joint is saved in `read` as `joint:…/end`, only to mark its link on the guide. It isn't counted on Progress.
- "Cover the answers" on a joint's page must leave no answer anywhere in the page's code, including labels and descriptions for screen readers. The exception is advice: a list marked `hide: "none"` (When to get help) and what's said before an extra chapter always stay on show.
- Items on a joint's page are uncovered one at a time, and everything else stays up. So one item mustn't name another in its list, and a table or list below a picture mustn't have the picture's answers as its headings. The content check catches a whole name, but not part of one (menisci for meniscus) or a meaning.
- A drawing for a joint's page, such as the hip's two angles, is in `tools/draw/joints.mjs`. `jointScene` in `tools/atlas/scenes.ts` can colour parts that would otherwise be pale (`tint`), and draw nerves and vessels that way.
- In a `pairs` set, list any other right-hand side that's also fairly true in `also`. Blitz borrows them to make false statements, so a missing one marks a right answer wrong.
- Diagnose (`#/diagnose`, `src/screens/Diagnose.tsx`) asks where a hand hurts, then a few questions, and lists what it might be. Its causes, exercises and urgent advice are in `content/pain.json`, and every sentence names its pages in `src`. `at` is where a cause hurts and how typical that is, `needs` what it's unlikely without, `seen` when to see someone, and `go` what to say if an answer points to getting it seen. It isn't in the course, so it stays apart from it.
- Most people opening Diagnose have a small niggle, and the owner found it too pushy about seeing a physio and dialling 111. So `seen` always says "if" or "when", and only an answer that points to something shows `go` or the red banner. The list carries one such line at most. `level` in `seen` only decides the order. `tests/pain.test.ts` holds both sides: a niggle is never told to go, and the dangerous stories always are.
- Diagnose is a guide and must fail safe. `flagsOf` in `src/pain.ts` holds the answers that can't wait, whatever the cause. When one is given, nothing on screen may sound as if it can wait. After changing a cause, a question or `rank`, add the story to `tests/pain.test.ts`, and get a second read and a clinical read.
- Diagnose starts on the right hand with no question about which, just a switch. It says so when nothing fits.
- The glossary (`#/glossary`, `content/glossary.json`, `src/glossary.ts`) has general words such as fossa and valgus force. A word that has a card is only that card's id, so the two can't disagree. Any other names its pages by key in `src` and needs a second read. Ids are addresses, so keep them. `at` is where the dot goes on the picture.
- `Words` in `src/Look.tsx` lets a glossary word in a sentence be tapped for its meaning. Use it only once a question is answered, never in the question, its options, or anything that can be covered. `in` in `glossary.json` says what to look for, because words such as head, process and spine have everyday meanings too: an empty list means never.
- `content/mixups.json` has pairs of live cards that are easily confused. Each side needs two clues that are true of it and not of the other, and that don't repeat its name. Leave `t` out when a guide's `mix` already gives the difference. A second reader checks every clue.
- If sources disagree or you aren't sure, leave the fact out and add it to `content/QUESTIONS.md`.
- Don't weaken `scripts/check-content.mjs` to make it pass. Fix the card.
