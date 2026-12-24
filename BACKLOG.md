# Backlog

In priority order. Delete an item once it's done. Written on 23 December 2026.

## Unfinished

1. **The rest of real use on the learner's phone and laptop.** Three rounds of feedback came back on 23 December, and all have been dealt with. Still to check: the colour of Android's own strip below the tabs, in light and dark (see Known problems), that a pinch and a pull down do nothing, installing, aeroplane mode, the status bar in dark mode, Safari, how long a session really takes, and how smoothly Label it turns in 3D on the phone. Fix what comes back first.
2. **Progress that doesn't show on the body map.** 125 of the 313 core cards, and 14 of the first 20, are in topics with no place on the map, such as movement words, tissues and the nervous system. They count in Guides and Progress, but the map doesn't change. The owner was asked and chose only to show cards met. Raise it again if the learner still finds progress stuck.
3. **Pulse on real devices.** Sending a score from the phone's own share sheet, whether the link opens the installed app rather than the browser, and Safari were never tried. Its 181 pictures leave out ribs, fascia and tendons, which are too faint to name at speed or have two right names.
4. **How long the first save for offline takes on the learner's phone.** The files used to be fetched one at a time, which took about 75 seconds. They're now fetched six at a time (`fill` in `vite.config.ts`). Not yet timed on a phone.
5. **More conditions.** There are 8, all muscle and joint. Next could be plantar heel pain, frozen shoulder, neck pain with arm pain, and hip osteoarthritis, then stroke and COPD. Each needs a source for every sentence, a second read and a clinical read.
<<<<<<< HEAD
6. **More joints in full.** The knee is the first (`content/joints.json`), made to be judged before any other. Wait for the learner's verdict on it, then do the rest the same way: hip, shoulder, ankle, elbow, wrist and spine.
7. **Label it for the skull and the trunk.** They're the main regions still missing. The skull's 14 kinds of bone have checked cards now, so start there. The model lacks some parts of the trunk, so check that each target exists first.
8. **Two Label it pointers have no matching plate:** supinator (`h4`) and pelvic floor (`p5`). They were judged from where the muscles attach.
9. **More game sets:** Sort it has 15 of 25, In order has 10 of 15.
10. **Questions for a lecturer** in `content/QUESTIONS.md`. Change the cards and cases once they're answered.
11. **Final review:** a fresh subagent compares the app with "Done means" in `SPEC.md`, then gaps are fixed.
=======
6. **Label it for the skull and the trunk.** They're the main regions still missing. The skull's 14 kinds of bone have checked cards now, so start there. The model lacks some parts of the trunk, so check that each target exists first.
7. **Two Label it pointers have no matching plate:** supinator (`h4`) and pelvic floor (`p5`). They were judged from where the muscles attach.
8. **More game sets:** Sort it has 17 of 25, In order has 10 of 15.
9. **Questions for a lecturer** in `content/QUESTIONS.md`. Change the cards and cases once they're answered.
10. **Final review:** a fresh subagent compares the app with "Done means" in `SPEC.md`, then gaps are fixed.
>>>>>>> origin/main

## Gaps in core topics

None left that are known. The 19 found on 23 December were filled on the 24th. Sixteen more, on the hand, inner thigh, knee and foot, were added the same day to match topics in the course's own material, and then 19 on types of bone and bone structure. There's no target for the number of cards: 402 is enough before the course, and the 190 in `content/unchecked.json` stay there unless they fill a new gap, meaning something basic to a core topic that no live card explains.

The new cards are all `extra`. Making the tracts, reflexes, finger muscles and basal ganglia core was tried in simulation: everything was still met by 9 January, but about 10 fewer cards were learnt. More core cards mean more new ones each day before 9 January, and the cap is 20. Run `node tools/days.mjs` before making them `core`, and use `extra` if they don't fit.

Not counted as gaps: the waiting topics on blood, clinical signs and memory aids. None of them is a live topic, and the signs that matter most are already explained in live cards.

## Known problems

- **Three cards on the spinal cord's tracts have no picture**, because the 3D model has no tracts. They show words.
- **The 3D model has only one palmar interosseous muscle**, the little finger's. The card says so.
- **Popliteus, the lumbricals and the interossei** have no Origin or Insertion view in 3D. Popliteus would gain one the next time the body file is packed.
- **The two muscles that bend the fingers don't show where they attach** in the 3D view. Their cards say it in words.
- **Under the foot (`a7`), the pale strip near the toes** counts as a ligament there, so tapping it for the plantar fascia is marked wrong. The case that uses it says "near the heel".
- **The 19 cases added on 24 December** had a fact read and a clinical read. Their UK web pages were read through a tool that sometimes paraphrases, so exact wording there is less certain than in the papers.
- **Android's strip below the tabs can be a day behind.** Chrome colours it from the installed app's manifest and only checks that about once a day. There's a manifest for light and one for dark, so a phone that switches by itself may show the old colour until the next check. Removing the app and installing it again fixes it at once, but export progress first.
- **Fascia lata and the thoracolumbar fascia** aren't in the 3D model, so their cards show words. There are no mix-up clues or games on fascia yet.
- **One session a day isn't enough for everything to stick.** In simulation it meets all 313 core cards by 9 January, but only about 122 are learnt by the 11th. "Another 10 minutes" most days gives about 225. The pace was kept on purpose.
- **A tired reader takes 17 to 19 minutes**, not 15. That's also from the simulation.
- **Safari changes screens with no movement.** The flowing change crashed Playwright's WebKit, so it's off for Apple browsers (`canChange` in `src/motion.ts`). Try it in Safari itself.
- **Safari can clear a website's saved data** after about a week without a visit. On a Mac, use Chrome or add the site to the Dock, and export progress now and then.
- **Not tested with a screen reader.** Only automated accessibility checks and keyboard use have been.
- **The last small wording edits to the 10 cases added before 24 December** weren't read a third time, and not every recording of those cases was watched.
- **Gaps in the 3D model:** no phrenic or inferior gluteal nerve, lateral or medial cord of the brachial plexus, anterior interosseous artery, bursae, or anything inside the eye or ear. Those cards show words.
- **The 131 newly named nerve and vessel parts** had their relationships read twice, but where each one sits was only checked by its position in the model, not against a labelled plate one by one.
- **The 40 joints in the atlas** aren't in the model. Each point was measured halfway between the two bones and looked at, but not compared with a labelled plate one by one. Their names, types and bones were read twice.
- **The model's joint capsule and the ligament at the front of the ankle (ATFL)** look rough close up. The rotator cuff picture from behind hides subscapularis.

## Parked ideas

- **Keeping the phone and laptop in step automatically.** The owner would like it one day. It needs a database and some kind of sign-in, so it's a decision for them.
- **Putting best times, finished cases, mix-ups and read conditions in the progress file.** Left out because the file format wasn't to change. Until then, the whole-app figure on Progress can differ between the phone and the laptop.
- **Teaching fewer cards more thoroughly before the course.** Tried in simulation: more were learnt (145 to 170), but only 227 to 267 were met.
