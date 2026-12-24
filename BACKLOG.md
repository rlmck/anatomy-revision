# Backlog

In priority order. Delete an item once it's done. Written on 23 December 2026.

## Unfinished

1. **The rest of real use on the learner's phone and laptop.** Three rounds of feedback came back on 23 December, and all have been dealt with. Still to check: the colour of Android's own strip below the tabs, in light and dark (see Known problems), that a pinch and a pull down do nothing, installing, aeroplane mode, the status bar in dark mode, Safari, how long a session really takes, and how smoothly Label it turns in 3D on the phone. Fix what comes back first.
2. **Progress that doesn't show on the body map.** 125 of the 313 core cards, and 14 of the first 20, are in topics with no place on the map, such as movement words, tissues and the nervous system. They count in Guides and Progress, but the map doesn't change. The owner was asked and chose only to show cards met. Raise it again if the learner still finds progress stuck.
3. **How long the first save for offline takes on the learner's phone.** The files used to be fetched one at a time, which took about 75 seconds. They're now fetched six at a time (`fill` in `vite.config.ts`). Not yet timed on a phone.
4. **More conditions.** There are 8, all muscle and joint. Next could be plantar heel pain, frozen shoulder, neck pain with arm pain, and hip osteoarthritis, then stroke and COPD. Each needs a source for every sentence, a second read and a clinical read.
5. **More cases:** 21 of 40. Clinical reasoning matters most, so this comes before any other content. Musculoskeletal has 11, neuro and cardio 5 each, so do those two next. The learner loves the cases, and climbing.
6. **Fill the gaps in core topics**, listed below. Each card needs a source and a second read first.
7. **Label it for the skull and the trunk.** They're the main regions still missing. The skull's 14 kinds of bone are in the atlas now, each on its own, but have no cards. The model lacks some parts, so check that each target exists first.
8. **Two Label it pointers have no matching plate:** supinator (`h4`) and pelvic floor (`p5`). They were judged from where the muscles attach.
9. **More game sets:** Sort it has 14 of 25, In order has 10 of 15.
10. **Questions for a lecturer** in `content/QUESTIONS.md`. Change the cards and cases once they're answered.
11. **Final review:** a fresh subagent compares the app with "Done means" in `SPEC.md`, then gaps are fixed.

## Gaps in core topics

There's no target for the number of cards. 353 is enough before the course, and the 221 in `content/unchecked.json` stay there unless they fill one of these gaps. A gap is something basic to a core topic that no live card explains. This was judged by reading the cards, not against a course syllabus. 19 waiting cards would fill them, most useful first:

1. **Spinal cord and tracts:** no card on any tract. Corticospinal tract, dorsal columns, spinothalamic tract.
2. **Reflexes:** the knee jerk is the only one. Ankle jerk (a case already asks about it), biceps reflex, triceps reflex.
3. **Elbow, forearm and hand:** nothing says which muscles bend the fingers, or what a finger pulley is, though a case is about one. Flexor digitorum superficialis, flexor digitorum profundus.
4. **Shoulder:** two of the joints that move the shoulder blade are missing, and so are the words for how it turns. Sternoclavicular joint (named in the atlas, but with no card), scapulothoracic joint, upward rotation, downward rotation.
5. **Wrist:** no names for its side-to-side movements, and the scaphoid is the only carpal bone. Radial deviation, ulnar deviation, lunate, pisiform, hamate, trapezium.
6. **Brain:** nothing on the basal ganglia.

More core cards mean more new ones each day before 9 January, and the cap is 20. Run `node tools/days.mjs` before making them `core`, and use `extra` if they don't fit.

Not counted as gaps: the waiting topics on types of bone, bone structure, blood, clinical signs and memory aids. None of them is a live topic, and the signs that matter most are already explained in live cards.

## Known problems

- **Android's strip below the tabs can be a day behind.** Chrome colours it from the installed app's manifest and only checks that about once a day. There's a manifest for light and one for dark, so a phone that switches by itself may show the old colour until the next check. Removing the app and installing it again fixes it at once, but export progress first.
- **Fascia lata and the thoracolumbar fascia** aren't in the 3D model, so their cards show words. There are no mix-up clues or games on fascia yet.
- **One session a day isn't enough for everything to stick.** In simulation it meets all 313 core cards by 9 January, but only about 109 are learnt by the 11th. "Another 10 minutes" most days gives about 179. The pace was kept on purpose.
- **A tired reader takes 17 to 19 minutes**, not 15. That's also from the simulation.
- **Safari changes screens with no movement.** The flowing change crashed Playwright's WebKit, so it's off for Apple browsers (`canChange` in `src/motion.ts`). Try it in Safari itself.
- **Safari can clear a website's saved data** after about a week without a visit. On a Mac, use Chrome or add the site to the Dock, and export progress now and then.
- **Not tested with a screen reader.** Only automated accessibility checks and keyboard use have been.
- **The last small wording edits to the 10 newest cases** weren't read a third time, and not every recording of those cases was watched.
- **Gaps in the 3D model:** no phrenic or inferior gluteal nerve, lateral or medial cord of the brachial plexus, anterior interosseous artery, bursae, or anything inside the eye or ear. Those cards show words.
- **The 131 newly named nerve and vessel parts** had their relationships read twice, but where each one sits was only checked by its position in the model, not against a labelled plate one by one.
- **The 40 joints in the atlas** aren't in the model. Each point was measured halfway between the two bones and looked at, but not compared with a labelled plate one by one. Their names, types and bones were read twice.
- **The model's joint capsule and the ligament at the front of the ankle (ATFL)** look rough close up. The rotator cuff picture from behind hides subscapularis.

## Parked ideas

- **Keeping the phone and laptop in step automatically.** The owner would like it one day. It needs a database and some kind of sign-in, so it's a decision for them.
- **Putting best times, finished cases, mix-ups and read conditions in the progress file.** Left out because the file format wasn't to change. Until then, the whole-app figure on Progress can differ between the phone and the laptop.
- **Teaching fewer cards more thoroughly before the course.** Tried in simulation: more were learnt (145 to 170), but only 227 to 267 were met.
