# Build plan

`SPEC.md` is the definition of done. This says in what order to get there, and what I'd change.

## Decisions made on 22 December 2026

1. **Design: A (Plate).** Build from `design/a/`. Take the numbered tap targets for "tap the structure" questions from `design/b/label.html`. B is otherwise dropped.
2. **Sources:** StatPearls, the NHS website and other recognised open sources, not OpenStax. This overrides the main source named in `SPEC.md`. Don't open the OpenStax site. Test access on one topic first.
3. **Go live after stage 1**, on GitHub Pages, as an installable app, with fact-checked cards only. Still ask the owner before creating the repo and before the first push.
4. **Every change below is approved**, and overrides `SPEC.md` where they differ.

**Before the first commit:** ask the owner whether to use their GitHub noreply address as this repo's commit email, because a public repo shows the author address on every commit. Ask for a repo name with nothing personal in it.

**Order of work:** stage 1, then check the first 180 or so core cards, then publish, then stages 2 to 7. After that, publish again at the end of each stage.

**Status:** stages 1 and 2 built, and all 313 core cards checked. Published at https://rlmck.github.io/anatomy-revision/. Next: stage 3.

**Changed after the learner tried stage 1:** more colour, with a colour for each subject; the phone's status bar follows the theme; a choice of mixed, flashcards or quiz for the daily session; and no question or set of answers may give itself away (`tests/quiz.test.ts` checks every card).

## Stages

Each stage ends with a commit, passing tests, and something to open with `npm run dev`.

| Stage | What gets built | What you can try at the end |
|---|---|---|
| **1. Daily session** | Project setup, chosen design in light and dark, Home, one-tap session (reviews, new core cards, a quiz round), FSRS scheduling, daily caps, resume after an interruption, "Another 10 minutes", saving on the device, import from the old app, offline and install | Tap once, do a full session, close it halfway and carry on, then repeat with the network off |
| **2. Progress** | Body map with brain, heart and lungs, strength by topic, missed most, weak-spots practice, flagged list, export and import, Practise screen with deck and topic filters | Do a session and watch the map fill in. Move progress from one browser to another |
| **3. Label it** | Diagram format, pointer and tap questions, shoulder and thigh diagrams, About screen with credits | Label the shoulder by touch and by keyboard |
| **4. Games** | Match, Blitz, Sort it, In order, each with a small starter set. One joins the daily session | Play all four at phone and laptop size |
| **5. Case and Quiz me** | Step-by-step cases with feedback, the two-person viva screen, three starter cases. A case joins the daily session | Finish a case, then have someone quiz you |
| **6. Content** | Every card checked and tiered, new cards, 40 cases, 20 diagrams, 15 sequences, 25 sort sets, `CHANGES.md`, `QUESTIONS.md` | Read the corrections, and 20 random cards beside their sources |
| **7. Review and release** | Fresh review against `SPEC.md`, every "Done means" item shown passing, install on the phone and laptop | Use the installed app in aeroplane mode |

Stages 1 to 5 should take me one to three hours of working time in all, including test runs. I have no good basis for timing stage 6 until one topic has been checked.

**How stage 1 is tested:** one tap to the first question, 200 overdue cards with no overdue message, interrupt and resume, offline reload, old-app import surviving an update, and the pace sum on several dates, including after 11 January.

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

Artwork still to do:

- In the body figure, some neighbouring muscles share one shape: front deltoid with upper pectoralis major, the vastus muscles, and the inner thigh group. They need splitting before they can light up separately.
- That figure is CC BY-SA, so the adapted artwork must carry the same licence. The code doesn't have to.

## Risks

- **Time.** Stage 1 and the first 180 checked cards matter most. If anything slips, let it be the later games and extra diagrams.
- **Pointer accuracy.** Every pointer gets checked against a labelled reference and looked at on both screen sizes.
- **Lost progress.** Saved data is versioned from stage 1, and an update is tested against real old-app data.
