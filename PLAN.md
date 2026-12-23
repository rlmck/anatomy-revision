# Build plan

`SPEC.md` is the definition of done. This says in what order to get there, and what I'd change.

## Decisions made on 22 December 2026

1. **Design: A (Plate).** Build from `design/a/`. Take the numbered tap targets for "tap the structure" questions from `design/b/label.html`. B is otherwise dropped.
2. **Sources:** StatPearls, the NHS website and other recognised open sources, not OpenStax. This overrides the main source named in `SPEC.md`. Don't open the OpenStax site. Test access on one topic first.
3. **Go live after stage 1**, on GitHub Pages, as an installable app, with fact-checked cards only. Still ask the owner before creating the repo and before the first push.
4. **Every change below is approved**, and overrides `SPEC.md` where they differ.

**Before the first commit:** ask the owner whether to use their GitHub noreply address as this repo's commit email, because a public repo shows the author address on every commit. Ask for a repo name with nothing personal in it.

**Order of work:** stage 1, then check the first 180 or so core cards, then publish, then stages 2 to 7. After that, publish again at the end of each stage.

**Status:** stages 1 to 5 built, and all 313 core cards checked. Published at https://rlmck.github.io/anatomy-revision/. Stage 6 is part done: 16 cases, 37 game sets, 48 spoken questions, 110 mix-ups, and Label it for every limb and the pelvis. Next: Label it for the trunk, then more cases, then stage 7.

**Changed after stage 2:** the owner found the app worked but felt basic, and asked for a revision guide to explore as well as be tested on. That replaced the old stage 3. See "Stage 3 as built" below, which wins over `SPEC.md` where they differ.

**Changed after the learner tried stage 1:** more colour, with a colour for each subject; the phone's status bar follows the theme; a choice of mixed, flashcards or quiz for the daily session; and no question or set of answers may give itself away (`tests/quiz.test.ts` checks every card).

## Stages

Each stage ends with a commit, passing tests, and something to open with `npm run dev`.

| Stage | What gets built | What you can try at the end |
|---|---|---|
| **1. Daily session** | Project setup, chosen design in light and dark, Home, one-tap session (reviews, new core cards, a quiz round), FSRS scheduling, daily caps, resume after an interruption, "Another 10 minutes", saving on the device, import from the old app, offline and install | Tap once, do a full session, close it halfway and carry on, then repeat with the network off |
| **2. Progress** | Body map with brain, heart and lungs, strength by topic, missed most, weak-spots practice, flagged list, export and import, Practise screen with deck and topic filters | Do a session and watch the map fill in. Move progress from one browser to another |
| **3. Guide and atlas** | A 3D atlas with search, a guide page for all 33 topics, Label it for the shoulder and thigh, motion across the app | Tap from the whole body to the deltoid and watch it move. Read the shoulder guide, then practise from it |
| **4. Games** | Match, Blitz, Sort it, In order, each with a small starter set. One joins the daily session | Play all four at phone and laptop size |
| **5. Case and Quiz me** | Step-by-step cases with feedback, the two-person viva screen, three starter cases. A case joins the daily session | Finish a case, then have someone quiz you |
| **6. Content** | Every card checked and tiered, new cards, 40 cases, 20 diagrams, 15 sequences, 25 sort sets, `CHANGES.md`, `QUESTIONS.md` | Read the corrections, and 20 random cards beside their sources |
| **7. Review and release** | Fresh review against `SPEC.md`, every "Done means" item shown passing, install on the phone and laptop | Use the installed app in aeroplane mode |

Stages 1 to 5 should take me one to three hours of working time in all, including test runs. I have no good basis for timing stage 6 until one topic has been checked.

**How stage 1 is tested:** one tap to the first question, 200 overdue cards with no overdue message, interrupt and resume, offline reload, old-app import surviving an update, and the pace sum on several dates, including after 11 January.

## Stage 3 as built

- **Real 3D, not layered 2D.** The model is Z-Anatomy, whose parts are already named. It passed all four tests: its licence (CC BY-SA 4.0) allows it, it looks right, it runs at phone size, and it loads only when first opened and is then kept for use offline. three.js was added with the owner's permission.
- **One body everywhere.** Every still picture is photographed from the same model by `tools/atlas/plates.mjs`. Only ideas with no body part, such as reflexes or blood pressure, are drawn, in `src/figures/`.
- **What the model lacks:** the phrenic and inferior gluteal nerves, bursae, some bony processes, and anything inside the eye or ear. Two parts under a non-commercial licence were left out. Those cards show words instead.
- **Where the model was wrong** the app overrides it, after checking against labelled plates and the cards: which end of a muscle is its origin (`ENDS` in `pack.mjs`), where three bony landmarks are (`MOVED` in `structures.ts`), and where pointers go (`POINTER` in `stage.ts`).
- **Guides are built from checked cards.** Every sentence in `content/guides.json` names the cards it rests on, and `check-content.mjs` enforces it. A second reader checked all 558 pieces of text.
- **Label it** covers the shoulder, arm and hand, hip and pelvis, thigh, knee, and ankle and foot. Other regions need numbered pictures in `scenes.ts` and a check of every pointer against a labelled plate.

## Stages 4 and 5 as built

- **The daily session** now ends with one game and one case. To stay at about 15 minutes, the quiz round went from 8 questions to 4 and Label it from 4 to 3.
- **Which game and case:** the ones played longest ago, and about cards already met. Both are chosen when they're reached.
- **What counts:** games, cases and Quiz me never start a new card, and never make one "learnt" on their own. A slip in a game brings a met card back a little sooner. A wrong step in a case counts like a wrong quiz answer. Quiz me counts in full, because the answer was said out loud and checked point by point.
- **Best times and which cases are done** are saved on the device, but aren't in the progress file, because the export format hasn't changed.
- **Dragging was added** to every game. Tapping and number keys do the same things.
- **Cases** rest on checked cards, plus open sources named at the end of the case. Each was read twice for facts and twice for clinical sense.

## Added before the course

- **Undo** takes back the last answer, by tap or Z, and puts the card back exactly as it was. It works in the daily session, rounds, cases, Quiz me and Mix-ups, but not inside a game.
- **Mix-ups** shows two things that are easily confused side by side, asks about each pair straight away, then asks again after the others. It starts with pairs really mixed up in a quiz, Label it or Match. Only the later question can count in a card's favour.
- **Quiz me on your own** is now the default. The answer is covered, and so is the answer to the "why". It counts like a flashcard. Nothing is recorded.
- **Another 10 minutes** ends with a few mix-ups instead of a case, when the next case was done less than six days ago.

## How long a session takes

`tools/days.mjs` plays every evening from 23 December to 10 January with seven made-up learners and the real app code. Time is worked out from the words on each screen at 240, 200 or 160 words a minute (adults read non-fiction at about 238: Brysbaert, 2019), plus time to think, tap and look at pictures. It's an estimate, not a measurement of a person.

| Learner | Usual session | Longest | Core cards met | Learnt by 11 January |
|---|---|---|---|---|
| Steady | 13.6 min | 15.0 | 313 | 105 |
| Strong and brisk | 11.2 min | 12.8 | 313 | 170 |
| Tired, bad days | 17.3 min | 19.1 | 313 | 58 |
| Misses one evening in three | 14.0 min | 15.8 | 256 | 66 |
| Away for Christmas | 14.1 min | 15.2 | 278 | 89 |
| Another 10 minutes most days | 13.6 + 9.4 min | 15.3 | 313 | 233 |
| An hour a day | 13.3 + 8.3 min each | 15.1 | 313 | 277 |

- One session a day meets every core card by 9 January, but only about a third stick. "Another 10 minutes" most days about doubles that. The pace is unchanged, because meeting everything once was the approved aim.
- "Another 10 minutes" used to take 5 to 9 minutes. It's now filled with the cards nearest to being forgotten.
- A game set comes back after 4 to 8 sessions and a case after 16.

## Approved changes to the spec

### 1. OpenStax can no longer be the main source as written

The current web edition of *Anatomy and Physiology 2e* states two things that affect this project:

- It is licensed **CC BY-NC-SA** (non-commercial, share-alike). The spec rules out non-commercial images.
- It "may not be used in the training of large language models or otherwise be ingested into large language models or generative AI offerings without OpenStax's prior written permission". Checking cards with AI subagents could fall under that.

I'd do this instead:

- **Facts:** check against StatPearls, the NHS website and other recognised open sources. Use OpenStax only if they give permission, or if you check those cards yourself. StatPearls blocked my one scripted request, so I'd test access on one topic before relying on it.
- **Images:** use the OpenStax figures already on Wikimedia Commons, where the pages I checked say CC BY 4.0. Don't take figures from the current site.

I had opened two OpenStax pages before I saw this notice. I took no wording or figures from them, and have stopped using the site.

### 2. Go live after stage 1, with checked cards only

The phone can't install the app or use it offline until it's on an HTTPS address, so releasing last would use up most of the time before 11 January.

- Move unchecked cards to `content/unchecked.json`, and move each one to `cards.json` once it has a source. `check-content.mjs` stays as strict as it is now, and nothing unchecked goes live.
- After stage 1, check the most important 180 or so core cards first, then publish.
- This brings part of the content step forward, ahead of stages 2 to 5.

### 3. Split the core cards into two waves

With 300 core cards, the pace depends on the first day of use:

| First session | New cards a day to start all 300 by 10 January |
|---|---|
| 23 December | 16 |
| 27 December | 20, which is the cap |
| 1 January | 30, so the cap would leave about 100 not started |

- Rank core cards, so the 180 that matter most come first whatever the start date.
- Aim to introduce the last new card by 9 January, because "learnt" needs correct answers on two different days.
- I estimate 16 to 20 new cards plus reviews, a game and a case at nearer 20 minutes than 15. I'd hold the session at 15 and put the rest in "Another 10 minutes".

### 4. Smaller changes

- **Import should merge, not replace.** Two devices will each have new answers. Keep the most recent record for each card.
- **Quiz answers:** a right multiple-choice answer moves the card's next date only a little, and never counts towards "learnt". A wrong one counts fully. A new card first met in a quiz counts as met and comes back the next day.
- **Tap first, drag later.** "Tap the item, then tap the group" works by touch and keyboard. I'd add dragging only if it's missed.
- **Gray's plates** often have names printed on the muscles, which gives away the answer. Use them only where the lettering can be removed cleanly, and use vector artwork first.
- **The body map covers muscles and regions only.** Planes, reflexes and blood have no place on it, so Progress lists them as topics.
- **Use Chrome on the MacBook**, or add the site to the Dock. Safari can clear a website's saved data after a week without a visit.

I'd keep the technical choices as they are: Vite, strict TypeScript, Preact, `vite-plugin-pwa`, `ts-fsrs` and `idb`. For testing only, I'd add `axe-core` for accessibility checks.

## Design

Both directions use the same cards, artwork and made-up progress figures.

| | A: Plate | B: Plinth |
|---|---|---|
| Idea | An atlas page. A line runs from each word to the part it names | The body lies on a treatment table, on theatre green |
| Body map | Single muscles fill in as each is learnt | Whole regions deepen in colour |
| Label it | A line points to a muscle: choose its name | A muscle is named: tap it, or press its number |
| Type | STIX Two Text with Atkinson Hyperlegible Next | Archivo |
| Weak point | Quieter, and thin lines need care on a phone | Needs artwork on every card to look right |

**A was chosen.** Well over half the current cards, such as blood pressure or reflexes, have no muscle to show. A still looks finished without a picture, while B would leave half the screen empty. Filling in one muscle at a time also shows progress sooner. I'd take B's numbered tap targets into A for the "tap the structure" questions.

The flat figure was replaced by the 3D model in stage 3. The model is CC BY-SA, so the adapted artwork carries the same licence. The code doesn't have to. See `public/atlas/LICENCE.md`.

## Risks

- **Time.** Stage 1 and the first 180 checked cards matter most. If anything slips, let it be the later games and extra diagrams.
- **Pointer accuracy.** Every pointer gets checked against a labelled reference and looked at on both screen sizes.
- **Lost progress.** Saved data is versioned from stage 1, and an update is tested against real old-app data.
