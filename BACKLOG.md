# Backlog

In priority order. Delete an item once it's done. Written on 23 December 2026.

## Unfinished

1. **Real use on the Pixel and the MacBook.** The owner hasn't tried anything newer than stage 2 yet (the atlas, guides, Label it, games, cases, Quiz me, Undo and Mix-ups). Check installing, aeroplane mode, the status bar in dark mode, Safari, and how long a session really takes. Fix what comes back first.
2. **First save for offline is slow.** About 75 seconds on the live site for 408 files, fetched one at a time. Until it finishes, the app won't work offline.
3. **Label it for the trunk.** It's the main region still missing. The model lacks some parts, so check that each target exists first.
4. **Two Label it pointers have no matching plate:** supinator (`h4`) and pelvic floor (`p5`). They were judged from where the muscles attach.
5. **More cases:** 16 of 40, starting with the subjects that have fewest (neuro and cardio have 5 each).
6. **More game sets:** Sort it has 14 of 25, In order has 10 of 15.
7. **More cards:** 341 of 750. The 222 in `content/unchecked.json` need checking first, and about 190 would have to be written. Ask the owner whether 750 is still wanted.
8. **Questions for a lecturer** in `content/QUESTIONS.md`. Change the cards and cases once they're answered.
9. **Final review:** a fresh subagent compares the app with "Done means" in `SPEC.md`, then gaps are fixed.

## Known problems

- **One session a day isn't enough for everything to stick.** In simulation it meets all 313 core cards by 9 January, but only about 105 are learnt by the 11th. "Another 10 minutes" most days gives about 233. The pace was kept on purpose.
- **A tired reader takes 17 to 19 minutes**, not 15. That's also from the simulation.
- **Safari changes screens with no movement.** The flowing change crashed Playwright's WebKit, so it's off for Apple browsers (`canChange` in `src/motion.ts`). Try it in Safari itself.
- **Safari can clear a website's saved data** after about a week without a visit. On the MacBook, use Chrome or add the site to the Dock, and export progress now and then.
- **Not tested with a screen reader.** Only automated accessibility checks and keyboard use have been.
- **The last small wording edits to the 10 newest cases** weren't read a third time, and not every recording of those cases was watched.
- **Gaps in the 3D model:** no phrenic or inferior gluteal nerve, bursae, or anything inside the eye or ear. Those cards show words.
- **The model's joint capsule and the ligament at the front of the ankle (ATFL)** look rough close up. The rotator cuff picture from behind hides subscapularis.

## Parked ideas

- **Keeping the phone and laptop in step automatically.** The owner would like it one day. It needs a database and some kind of sign-in, so it's a decision for them.
- **Putting best times, finished cases and mix-ups in the progress file.** Left out because the file format wasn't to change.
- **Teaching fewer cards more thoroughly before the course.** Tried in simulation: more were learnt (145 to 170), but only 227 to 267 were met.
