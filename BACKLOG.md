# Backlog

In priority order. Delete an item once it's done. Written on 23 December 2026.

## Unfinished

1. **Labels in the atlas don't match what's switched on.** With nerves on, it names bones such as the tibia. Nerves should name nerves, blood vessels should name blood vessels, and a tap should choose them first. From the learner.
2. **Parts left behind when a joint moves.** Seen when the arm is raised to the side. Check every movement, in the atlas and the guides, for visual mistakes. From the owner.
3. **Branches of nerves and blood vessels need their own names.** They're drawn as one with the nerve or vessel they come from, and many aren't drawn at all. From the learner.
4. **Muscles and bones as choices in the atlas,** beside nerves and blood vessels. From the learner.
5. **Joints named in the atlas.** From the learner.
6. **The rest of real use on the learner's phone and laptop.** The first feedback came back on 23 December and is items 1 to 5. Still to check: installing, aeroplane mode, the status bar in dark mode, Safari, and how long a session really takes. Fix what comes back first.
7. **First save for offline is slow.** About 75 seconds on the live site for 408 files, fetched one at a time. Until it finishes, the app won't work offline.
8. **More cases:** 16 of 40. Clinical reasoning matters most, so this comes before any other content. Musculoskeletal has 6, neuro and cardio 5 each.
9. **Fill the gaps in core topics**, listed below. Each card needs a source and a second read first.
10. **Label it for the trunk.** It's the main region still missing. The model lacks some parts, so check that each target exists first.
11. **Two Label it pointers have no matching plate:** supinator (`h4`) and pelvic floor (`p5`). They were judged from where the muscles attach.
12. **More game sets:** Sort it has 14 of 25, In order has 10 of 15.
13. **Questions for a lecturer** in `content/QUESTIONS.md`. Change the cards and cases once they're answered.
14. **Final review:** a fresh subagent compares the app with "Done means" in `SPEC.md`, then gaps are fixed.

## Gaps in core topics

There's no target for the number of cards. 341 is enough before the course, and the 222 in `content/unchecked.json` stay there unless they fill one of these gaps. A gap is something basic to a core topic that no live card explains. This was judged by reading the cards, not against a course syllabus. 19 waiting cards would fill them, most useful first:

1. **Spinal cord and tracts:** no card on any tract. Corticospinal tract, dorsal columns, spinothalamic tract.
2. **Reflexes:** the knee jerk is the only one. Ankle jerk (a case already asks about it), biceps reflex, triceps reflex.
3. **Elbow, forearm and hand:** nothing says which muscles bend the fingers. Flexor digitorum superficialis, flexor digitorum profundus.
4. **Shoulder:** two of the joints that move the shoulder blade are missing, and so are the words for how it turns. Sternoclavicular joint, scapulothoracic joint, upward rotation, downward rotation.
5. **Wrist:** no names for its side-to-side movements, and the scaphoid is the only carpal bone. Radial deviation, ulnar deviation, lunate, pisiform, hamate, trapezium.
6. **Brain:** nothing on the basal ganglia.

More core cards mean more new ones each day before 9 January, and the cap is 20. Run `node tools/days.mjs` before making them `core`, and use `extra` if they don't fit.

Not counted as gaps: the waiting topics on types of bone, bone structure, blood, clinical signs and memory aids. None of them is a live topic, and the signs that matter most are already explained in live cards.

## Known problems

- **One session a day isn't enough for everything to stick.** In simulation it meets all 313 core cards by 9 January, but only about 105 are learnt by the 11th. "Another 10 minutes" most days gives about 233. The pace was kept on purpose.
- **A tired reader takes 17 to 19 minutes**, not 15. That's also from the simulation.
- **Safari changes screens with no movement.** The flowing change crashed Playwright's WebKit, so it's off for Apple browsers (`canChange` in `src/motion.ts`). Try it in Safari itself.
- **Safari can clear a website's saved data** after about a week without a visit. On a Mac, use Chrome or add the site to the Dock, and export progress now and then.
- **Not tested with a screen reader.** Only automated accessibility checks and keyboard use have been.
- **The last small wording edits to the 10 newest cases** weren't read a third time, and not every recording of those cases was watched.
- **Gaps in the 3D model:** no phrenic or inferior gluteal nerve, bursae, or anything inside the eye or ear. Those cards show words.
- **The model's joint capsule and the ligament at the front of the ankle (ATFL)** look rough close up. The rotator cuff picture from behind hides subscapularis.

## Parked ideas

- **Keeping the phone and laptop in step automatically.** The owner would like it one day. It needs a database and some kind of sign-in, so it's a decision for them.
- **Putting best times, finished cases and mix-ups in the progress file.** Left out because the file format wasn't to change.
- **Teaching fewer cards more thoroughly before the course.** Tried in simulation: more were learnt (145 to 170), but only 227 to 267 were met.
