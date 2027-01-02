# Backlog

In priority order. Delete an item once it's done. Written on 23 December 2026.

## Unfinished

1. **The rest of real use on the learner's phone and laptop.** Three rounds of feedback came back on 23 December, and all have been dealt with. Still to check: the colour of Android's own strip below the tabs, in light and dark (see Known problems), that a pinch and a pull down do nothing, installing, aeroplane mode, the status bar in dark mode, Safari, how long a session really takes, and how smoothly Label it turns in 3D on the phone. Fix what comes back first.
2. **Progress that doesn't show on the body map.** Many core cards, and 14 of the first 20, are in topics with no place on the map, such as movement words, tissues and the nervous system. They count in Guides and Progress, but the map doesn't change. The owner was asked and chose only to show cards met. Raise it again if the learner still finds progress stuck.
3. **Pulse on real devices.** Sending a score from the phone's own share sheet, whether the link opens the installed app rather than the browser, and Safari were never tried. Its 181 pictures leave out ribs, fascia and tendons, which are too faint to name at speed or have two right names.
4. **The nervous system journey on real devices.** It has only been played on a computer without a graphics chip, so nobody knows yet how smooth it is on the phone since it was polished on 1 January 2027, whether there's now time to read each line, or how the sound effects are. A few longer explanations reach a line or two higher than the rest.
5. **How long the first save for offline takes on the learner's phone.** The files used to be fetched one at a time, which took about 75 seconds. They're now fetched six at a time (`fill` in `vite.config.ts`). Not yet timed on a phone.
6. **More conditions.** There are 8, all muscle and joint. Next could be plantar heel pain, frozen shoulder, neck pain with arm pain, and hip osteoarthritis, then stroke and COPD. Each needs a source for every sentence, a second read and a clinical read.
7. **More joints in full.** The knee, shoulder, wrist, hand and fingers, and hip are done (`content/joints.json`). All but the knee also have two extra chapters, on injuries or climbing, and strengthening. Do the rest the same way: ankle, elbow and spine. When the course's own material on the hand arrives, check these pages against it and correct them.
8. **Glossary words on the joints' pages.** They can be tapped on the backs of cards and in guides, but not on a joint's page, in cases or in conditions. On a joint's page they mustn't work while its answers are covered.
9. **Label it for the skull and the trunk.** They're the main regions still missing. The skull's 14 kinds of bone have checked cards now, so start there. The model lacks some parts of the trunk, so check that each target exists first.
10. **Two Label it pointers have no matching plate:** supinator (`h4`) and pelvic floor (`p5`). They were judged from where the muscles attach.
11. **More game sets:** Sort it has 18 of 25, In order has 11 of 15.
12. **Games, cases and mix-ups for the topics added on 30 December.** Their guides have confusable pairs, but no game set or case uses the new cards yet.
13. **Questions for a lecturer** in `content/QUESTIONS.md`. Change the cards and cases once they're answered.
14. **Final review:** a fresh subagent compares the app with "Done means" in `SPEC.md`, then gaps are fixed.

## Gaps in core topics

None left that are known. The 19 found on 23 December were filled on the 24th. Sixteen more, on the hand, inner thigh, knee and foot, were added the same day to match topics in the course's own material, then 19 on types of bone and bone structure, 28 on the heart, lungs and circulation, and 62 on the brain and nerves. On 30 December, 138 more filled what fuller summaries of the course's material showed was missing. There's no target for the number of cards, and the drafts in `content/unchecked.json` stay there unless they fill a new gap, meaning something basic to a core topic that no live card explains.

Nearly all of these are `core` (24 neuro details were made extra on 2 January 2027), because the owner wants everything the course teaches in the daily sessions. The plan is 16 new core cards a day, in order of `rank`, however many there are, so more core cards only means more days to meet them all.

Not counted as gaps: the waiting topics on blood and memory aids. Neither is a live topic. From the course's list on the brain and nerves, these were left out on purpose: working out voltages by equation, how each neurotransmitter is broken down, the layers of the cortex, memory, the smaller motor tracts and bladder control.

## Known problems

- **The front of the midbrain is filed under the cerebellum in the 3D brain** (the model's "Base of peduncle"). `tools/atlas/parts.mjs` has it right, so packing the brain again and retaking the midbrain and cerebellum pictures fixes it. The journey has it right.
- **The 3D model has only one palmar interosseous muscle**, the little finger's. The card says so.
- **In the hand, the model lacks** the volar plates of the knuckles, all but one palmar interosseous, and the small nerve to the thumb's muscles. The hand's page says what isn't shown.
- **Diagnose's order is a judgement, not a measured chance.** It was tuned to how the sources describe each cause and to about 150 made-up stories, and has never been tried on real sore hands. Its UK web pages were read through a tool that sometimes paraphrases. A clinician should try it.
- **Diagnose has no cause for** a stress injury in a child's thumb, complex regional pain, tumours, or a lump under the nail. When nothing fits, it says so, and says when to see someone.
- **Popliteus, the lumbricals and the interossei** have no Origin or Insertion view in 3D. Popliteus would gain one the next time the body file is packed.
- **The two muscles that bend the fingers don't show where they attach** in the 3D view. Their cards say it in words.
- **Under the foot (`a7`), the pale strip near the toes** counts as a ligament there, so tapping it for the plantar fascia is marked wrong. The case that uses it says "near the heel".
- **The 19 cases added on 24 December** had a fact read and a clinical read. Their UK web pages were read through a tool that sometimes paraphrases, so exact wording there is less certain than in the papers.
- **Android's strip below the tabs can't follow the subject, and can be days behind.** Chrome colours it from the installed app's manifest, so it's one colour for light and one for dark, and every screen fades into it. A phone that goes dark by itself in the evening can keep the daytime strip. Chrome only checks for a change about once a day, then waits for a good moment. One phone still had the old colour two days later. There's a manifest for light and one for dark, so a phone that switches by itself may show the old colour until the next check. Removing the app and installing it again fixes it at once, but export progress first.
- **Fascia lata and the thoracolumbar fascia** aren't in the 3D model, so their cards have a drawing. There are no mix-up clues or games on fascia yet.
- **Learning lags behind meeting.** In simulation, with one session a day and 570 core cards, all of them are met in about 36 days, and about 406 are learnt by day 60. While there are 16 new cards a day, reviews wait (155 are still due at day 60), and nothing on screen says so. The owner chose this pace on 30 December.
- **A tired reader takes 17 to 19 minutes**, not 15. That's also from the simulation.
- **Safari changes screens with no movement.** The flowing change crashed Playwright's WebKit, so it's off for Apple browsers (`canChange` in `src/motion.ts`). Try it in Safari itself.
- **Safari can clear a website's saved data** after about a week without a visit. On a Mac, use Chrome or add the site to the Dock, and export progress now and then.
- **Not tested with a screen reader.** Only automated accessibility checks and keyboard use have been.
- **The last small wording edits to the 10 cases added before 24 December** weren't read a third time, and not every recording of those cases was watched.
- **Gaps in the 3D model:** no phrenic or inferior gluteal nerve, lateral or medial cord of the brachial plexus, anterior interosseous artery, bursae, or anything inside the eye or ear. Those cards have a drawing.
- **The 131 newly named nerve and vessel parts** had their relationships read twice, but where each one sits was only checked by its position in the model, not against a labelled plate one by one.
- **The 40 joints in the atlas** aren't in the model. Each point was measured halfway between the two bones and looked at, but not compared with a labelled plate one by one. Their names, types and bones were read twice.
- **The coloured parts in the atlas** are the model's own pieces where it has them. Where a bone is one piece, such as the scapula, the edges were painted by eye, and a second reader checked every name and place against open sources, but not against a labelled plate one by one. A part nobody could place for certain has no name, and is in `content/QUESTIONS.md`.
- **Most cards have no memory aid, on purpose.** Only widely known ones are used, each with a page that gives it. `node scripts/cards.mjs --has memory` lists them.
- **On the hip's page,** the model's pubofemoral and ischiofemoral ligaments are narrower than the real sheets, and its capsule stops a little short of the femur. There's no inferior gluteal nerve or bursae. The page says so for the ligament and the nerve. Several of its web pages (NHS, Gray's) were read through a tool that sometimes paraphrases.
- **The model's joint capsule and the ligament at the front of the ankle (ATFL)** look rough close up. The rotator cuff picture from behind hides subscapularis.

## Parked ideas

- **Keeping the phone and laptop in step automatically.** The owner would like it one day. It needs a database and some kind of sign-in, so it's a decision for them.
- **Putting best times, finished cases, mix-ups and read conditions in the progress file.** Left out because the file format wasn't to change. Until then, the whole-app figure on Progress can differ between the phone and the laptop.
- **Fewer new cards a day, so more of them stick.** Tried in simulation: more were learnt in the same time, but fewer were met. The owner chose to keep 16.
