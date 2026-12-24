/**
 * Nerves and vessels by the name each stretch of them goes by, and where each one comes from.
 *
 *   how | from | id | name | model objects
 *
 * how:  B is a branch of, C carries straight on from under a new name, D drains into. A dash means its origin is too mixed for one line.
 *       A plus sign means the card about the one it comes from covers it too, so they're picked out together.
 * from: the id it comes from, or a dash.
 * The objects can be left out when parts.mjs has already found the structure. The model has no lateral or medial cord of
 * the brachial plexus, so their branches have a dash.
 *
 * Every B, C and D was read against StatPearls and Gray's Anatomy (1918) by a second reader. Where they disagree, or gave
 * nothing clear, the line has a dash and content/QUESTIONS.md says why. The model files a few things in the wrong place,
 * so don't copy its tree. Its "Medial crural cutaneous branches of saphenous nerve" is in the groin, so it's left out.
 */
export const BRANCHES = `
-|-|s:upper-trunk|Upper trunk|Superior trunk of brachial plexus
-|-|s:middle-trunk|Middle trunk|Middle trunk of brachial plexus
-|-|s:lower-trunk|Lower trunk|Inferior trunk of brachial plexus
-|-|s:posterior-cord|Posterior cord|Posterior cord of brachial plexus
B|s:upper-trunk|s:suprascapular-nerve
B|s:upper-trunk|s:subclavian-nerve
B|s:posterior-cord|s:upper-subscapular-nerve|Upper subscapular nerve|Superior subscapular nerve
B|s:posterior-cord|s:lower-subscapular-nerve|Lower subscapular nerve|Inferior subscapular nerve
B|s:posterior-cord|s:thoracodorsal-nerve
B|s:posterior-cord|neuro:axillary-nerve
B|s:posterior-cord|neuro:radial-nerve
-|-|s:lateral-pectoral-nerve|Lateral pectoral nerve|Lateral pectoral nerve
-|-|s:medial-pectoral-nerve|Medial pectoral nerve|Medial pectoral nerve
+B|s:medial-antebrachial-cutaneous-nerve|s:anterior-branch-medial-antebrachial|Anterior branch of the medial cutaneous nerve of the forearm|Anterior branch of medial antebrachial cutaneous nerve
+B|s:medial-antebrachial-cutaneous-nerve|s:posterior-branch-medial-antebrachial|Posterior branch of the medial cutaneous nerve of the forearm|Posterior branch of medial antebrachial cutaneous nerve
+C|neuro:musculocutaneous-nerve|s:lateral-antebrachial-cutaneous-nerve|Lateral cutaneous nerve of the forearm|Lateral antebrachial cutaneous nerve
+B|neuro:axillary-nerve|s:muscular-branches-axillary|Muscular branches of the axillary nerve|Muscular branches of axillary nerve
+B|neuro:axillary-nerve|s:superior-lateral-brachial-cutaneous-nerve|Upper lateral cutaneous nerve of the arm|Superior lateral brachial cutaneous nerve
+B|neuro:radial-nerve|s:muscular-branches-radial|Muscular branches of the radial nerve|Muscular branches of radial nerve
+B|neuro:radial-nerve|s:inferior-lateral-brachial-cutaneous-nerve|Lower lateral cutaneous nerve of the arm|Inferior lateral brachial cutaneous nerve
+B|neuro:radial-nerve|s:posterior-antebrachial-cutaneous-nerve|Posterior cutaneous nerve of the forearm|Posterior antebrachial cutaneous nerve
+B|neuro:radial-nerve|s:superficial-branch-radial|Superficial branch of the radial nerve|Superficial branch of radial nerve
+B|s:superficial-branch-radial|s:dorsal-digital-radial|Dorsal digital branches of the radial nerve|Dorsal digital branches of radial nerve
+B|neuro:radial-nerve|s:deep-branch-radial|Deep branch of the radial nerve|Deep branch of radial nerve
+C|s:deep-branch-radial|s:posterior-interosseous-nerve|Posterior interosseous nerve|Posterior interosseous nerve of forearm
+B|neuro:median-nerve|s:muscular-branches-median|Muscular branches of the median nerve|Muscular branches of median nerve
+B|neuro:median-nerve|s:anterior-interosseous-nerve|Anterior interosseous nerve|Anterior interosseous nerve of forearm
+B|neuro:median-nerve|s:palmar-branch-median|Palmar branch of the median nerve|Palmar branch of median nerve
+B|neuro:median-nerve|s:digital-branches-median|Palmar digital branches of the median nerve|Common palmar digital branches of median nerve;Proper palmar digital branches of median nerve
+B|neuro:ulnar-nerve|s:muscular-branches-ulnar|Muscular branches of the ulnar nerve|Muscular branches of ulnar nerve
+B|neuro:ulnar-nerve|s:palmar-branch-ulnar|Palmar branch of the ulnar nerve|Palmar branch of ulnar nerve
+B|neuro:ulnar-nerve|s:dorsal-branch-ulnar|Dorsal branch of the ulnar nerve|Dorsal branch of ulnar nerve
+B|s:dorsal-branch-ulnar|s:dorsal-digital-ulnar|Dorsal digital branches of the ulnar nerve|Dorsal digital branches of ulnar nerve
+B|neuro:ulnar-nerve|s:deep-branch-ulnar|Deep branch of the ulnar nerve|Deep branch of ulnar nerve
+B|neuro:ulnar-nerve|s:superficial-branch-ulnar|Superficial branch of the ulnar nerve|Superficial branch of ulnar nerve
+B|s:superficial-branch-ulnar|s:digital-branches-ulnar|Palmar digital branches of the ulnar nerve|Common palmar digital branches of ulnar nerve;Proper palmar digital branches of ulnar nerve
+B|s:genitofemoral-nerve|s:genital-branch-genitofemoral|Genital branch of the genitofemoral nerve|Genital branch of genitofemoral nerve
+B|s:genitofemoral-nerve|s:femoral-branch-genitofemoral|Femoral branch of the genitofemoral nerve|Femoral branch of genitofemoral nerve
+B|neuro:femoral-nerve|s:anterior-cutaneous-branches-femoral|Anterior cutaneous branches of the femoral nerve|Anterior cutaneous branches of femoral nerve
+B|neuro:femoral-nerve|s:saphenous-nerve|Saphenous nerve|Saphenous nerve
+B|s:saphenous-nerve|s:infrapatellar-branch|Infrapatellar branch of the saphenous nerve|Infrapatellar branch of saphenous nerve
+B|neuro:obturator-nerve|s:anterior-branch-obturator|Anterior branch of the obturator nerve|Anterior branch of obturator nerve
+B|neuro:obturator-nerve|s:posterior-branch-obturator|Posterior branch of the obturator nerve|Posterior branch of obturator nerve
B|neuro:sciatic-nerve|neuro:tibial-nerve
B|neuro:sciatic-nerve|neuro:common-fibular-nerve
B|neuro:tibial-nerve|s:medial-sural-cutaneous-nerve
+B|neuro:tibial-nerve|s:medial-plantar-nerve|Medial plantar nerve|Medial plantar nerve
+B|s:medial-plantar-nerve|s:digital-branches-medial-plantar|Digital branches of the medial plantar nerve|Common plantar digital branches of medial plantar nerve;Proper plantar digital branches of medial plantar nerve
+B|neuro:tibial-nerve|s:lateral-plantar-nerve|Lateral plantar nerve|Lateral plantar nerve
+B|s:lateral-plantar-nerve|s:digital-branches-lateral-plantar|Digital branches of the lateral plantar nerve|Common plantar digital branches of lateral plantar nerve;Proper plantar digital branches of lateral plantar nerve
B|neuro:common-fibular-nerve|s:sural-communicating-branch-of-common-fibular-nerve
B|neuro:common-fibular-nerve|neuro:deep-fibular-nerve
B|neuro:common-fibular-nerve|neuro:superficial-fibular-nerve
+B|neuro:deep-fibular-nerve|s:muscular-branches-deep-fibular|Muscular branches of the deep fibular nerve|Muscular branches of deep fibular nerve
+B|neuro:deep-fibular-nerve|s:dorsal-digital-deep-fibular|Dorsal digital branches of the deep fibular nerve|Dorsal digital branches of deep fibular nerve
+B|neuro:superficial-fibular-nerve|s:medial-dorsal-cutaneous-nerve|Medial dorsal cutaneous nerve of the foot|Medial dorsal cutaneous nerve of foot
+B|neuro:superficial-fibular-nerve|s:intermediate-dorsal-cutaneous-nerve|Intermediate dorsal cutaneous nerve of the foot|Intermediate dorsal cutaneous nerve of foot
+B|neuro:superficial-fibular-nerve|s:dorsal-digital-superficial-fibular|Dorsal digital branches of the superficial fibular nerve|Dorsal digital branches of superficial fibular nerve
+B|neuro:trigeminal-nerve|s:ophthalmic-nerve|Ophthalmic nerve (V1)|Ophthalmic nerve
+B|neuro:trigeminal-nerve|s:maxillary-nerve|Maxillary nerve (V2)|Maxillary nerve
+B|neuro:trigeminal-nerve|s:mandibular-nerve|Mandibular nerve (V3)|Anterior division of mandibular nerve;Posterior division of mandibular nerve
+B|s:mandibular-nerve|s:buccal-nerve|Buccal nerve|Buccal nerve
+B|s:mandibular-nerve|s:lingual-nerve|Lingual nerve|Lingual nerve
+B|s:mandibular-nerve|s:inferior-alveolar-nerve|Inferior alveolar nerve|Inferior alveolar nerve
+B|s:inferior-alveolar-nerve|s:mental-nerve|Mental nerve|Mental nerve
B|s:inferior-alveolar-nerve|s:nerve-to-mylohyoid
B|cardio:aorta|s:brachiocephalic-trunk
-|-|s:posterior-intercostal-arteries
B|cardio:aorta|s:subcostal-artery|Subcostal artery|Subcostal artery
B|cardio:aorta|s:lumbar-arteries|Lumbar arteries|Lumbar arteries
B|cardio:aorta|s:coeliac-trunk|Coeliac trunk|Coeliac trunk
B|cardio:aorta|s:superior-mesenteric-artery|Superior mesenteric artery|Superior mesenteric artery
B|cardio:aorta|s:inferior-mesenteric-artery|Inferior mesenteric artery|Inferior mesenteric artery
B|cardio:aorta|s:common-iliac-artery
B|s:common-carotid-artery|s:external-carotid-artery
B|s:common-carotid-artery|s:internal-carotid-artery
B|s:external-carotid-artery|s:facial-artery
B|s:external-carotid-artery|s:occipital-artery|Occipital artery|Occipital artery
B|s:external-carotid-artery|s:maxillary-artery|Maxillary artery|Maxillary artery
B|s:external-carotid-artery|s:superficial-temporal-artery|Superficial temporal artery|Superficial temporal artery;Frontal branch of superficial temporal artery
B|s:superficial-temporal-artery|s:transverse-facial-artery|Transverse facial artery|Transverse facial artery
B|s:facial-artery|s:submental-artery|Submental artery|Submental artery
B|s:facial-artery|s:labial-arteries|Superior and inferior labial arteries|Superior labial artery;Inferior labial artery
C|s:facial-artery|s:angular-artery|Angular artery|Angular artery
B|s:subclavian-artery|s:vertebral-artery
B|s:subclavian-artery|s:internal-thoracic-artery
B|s:subclavian-artery|s:thyrocervical-trunk|Thyrocervical trunk|Thyrocervical trunk
B|s:thyrocervical-trunk|s:inferior-thyroid-artery|Inferior thyroid artery|Inferior thyroid artery
B|s:thyrocervical-trunk|s:transverse-cervical-artery|Transverse cervical artery|Transverse cervical artery;(Superficial branch of transverse cervical artery);(Deep branch of transverse cervical artery)
B|s:thyrocervical-trunk|s:suprascapular-artery
B|s:subclavian-artery|s:costocervical-trunk|Costocervical trunk|Costocervical trunk
B|s:costocervical-trunk|s:deep-cervical-artery|Deep cervical artery|Deep cervical artery
B|s:internal-thoracic-artery|s:musculophrenic-artery|Musculophrenic artery|Musculophrenic artery
B|s:internal-thoracic-artery|s:superior-epigastric-artery|Superior epigastric artery|Superior epigastric artery
C|s:subclavian-artery|s:axillary-artery
B|s:axillary-artery|s:thoraco-acromial-artery
B|s:axillary-artery|s:lateral-thoracic-artery|Lateral thoracic artery|Lateral thoracic artery
B|s:axillary-artery|s:subscapular-artery
B|s:subscapular-artery|s:circumflex-scapular-artery
B|s:subscapular-artery|s:thoracodorsal-artery
B|s:axillary-artery|s:anterior-circumflex-humeral-artery
B|s:axillary-artery|s:posterior-circumflex-humeral-artery
C|s:axillary-artery|s:brachial-artery
B|s:brachial-artery|s:deep-brachial-artery
B|s:deep-brachial-artery|s:radial-collateral-artery|Radial collateral artery|Radial collateral artery
B|s:deep-brachial-artery|s:middle-collateral-artery|Middle collateral artery|Middle collateral artery
B|s:brachial-artery|s:superior-ulnar-collateral-artery|Superior ulnar collateral artery|Superior ulnar collateral artery
B|s:brachial-artery|s:inferior-ulnar-collateral-artery|Inferior ulnar collateral artery|Inferior ulnar collateral artery
B|s:brachial-artery|s:radial-artery
B|s:brachial-artery|s:ulnar-artery
B|s:ulnar-artery|s:ulnar-recurrent-artery|Ulnar recurrent artery|(Ulnar recurrent artery)
B|s:ulnar-artery|s:common-interosseous-artery
B|s:common-interosseous-artery|s:posterior-interosseous-artery|Posterior interosseous artery|Posterior interosseous artery
C|s:ulnar-artery|s:superficial-palmar-arch
C|s:radial-artery|s:deep-palmar-arch
B|s:superficial-palmar-arch|s:palmar-digital-arteries|Palmar digital arteries|Common palmar digital arteries;Proper palmar digital arteries
B|s:deep-palmar-arch|s:palmar-metacarpal-arteries|Palmar metacarpal arteries|Palmar metacarpal arteries
-|-|s:dorsal-carpal-arch|Dorsal carpal arch|Dorsal carpal anastomosis;Dorsal carpal branch of ulnar artery
-|-|s:dorsal-metacarpal-arteries|Dorsal metacarpal arteries|Dorsal metacarpal arteries
B|s:dorsal-metacarpal-arteries|s:dorsal-digital-arteries-hand|Dorsal digital arteries of the hand|Dorsal digital arteries of hand
B|s:common-iliac-artery|s:external-iliac-artery
B|s:common-iliac-artery|s:internal-iliac-artery
B|s:internal-iliac-artery|s:iliolumbar-artery|Iliolumbar artery|Iliolumbar artery;Iliacus branch of iliolumbar artery;Lumbar branch of iliolumbar artery
B|s:internal-iliac-artery|s:obturator-artery|Obturator artery|Obturator artery
B|s:internal-iliac-artery|s:internal-pudendal-artery|Internal pudendal artery|Internal pudendal artery
B|s:internal-iliac-artery|s:superior-gluteal-artery
B|s:internal-iliac-artery|s:inferior-gluteal-artery
B|s:external-iliac-artery|s:inferior-epigastric-artery|Inferior epigastric artery|Inferior epigastric artery
C|s:external-iliac-artery|s:femoral-artery
B|s:femoral-artery|s:superficial-epigastric-artery|Superficial epigastric artery|Superficial epigastric artery
B|s:femoral-artery|s:deep-femoral-artery
B|s:deep-femoral-artery|s:medial-circumflex-femoral-artery
B|s:deep-femoral-artery|s:lateral-circumflex-femoral-artery
B|s:lateral-circumflex-femoral-artery|s:descending-branch-lateral-circumflex|Descending branch of the lateral circumflex femoral artery|Descending branch of lateral circumflex femoral artery
B|s:deep-femoral-artery|s:perforating-femoral-arteries|Perforating arteries of the thigh|Perforating femoral arteries
C|s:femoral-artery|s:popliteal-artery
B|s:popliteal-artery|s:superior-lateral-genicular-artery|Superior lateral genicular artery|Superior lateral genicular artery
B|s:popliteal-artery|s:superior-medial-genicular-artery|Superior medial genicular artery|Superior medial genicular artery
B|s:popliteal-artery|s:inferior-lateral-genicular-artery|Inferior lateral genicular artery|Inferior lateral genicular artery
B|s:popliteal-artery|s:inferior-medial-genicular-artery|Inferior medial genicular artery|Inferior medial genicular artery
B|s:popliteal-artery|s:middle-genicular-artery|Middle genicular artery|Middle genicular artery
-|-|s:patellar-anastomosis|Arteries around the kneecap|Patellar anastomosis
B|s:popliteal-artery|s:anterior-tibial-artery
B|s:popliteal-artery|s:posterior-tibial-artery
B|s:posterior-tibial-artery|s:fibular-artery
B|s:posterior-tibial-artery|s:medial-plantar-artery
B|s:posterior-tibial-artery|s:lateral-plantar-artery
C|s:lateral-plantar-artery|s:plantar-arch
B|s:plantar-arch|s:plantar-metatarsal-arteries|Plantar metatarsal arteries|Plantar metatarsal arteries
B|s:plantar-metatarsal-arteries|s:plantar-digital-arteries|Plantar digital arteries|Common plantar digital arteries;Proper plantar digital arteries
C|s:anterior-tibial-artery|s:dorsalis-pedis-artery
B|s:dorsalis-pedis-artery|s:lateral-tarsal-artery|Lateral tarsal artery|Lateral tarsal artery
B|s:dorsalis-pedis-artery|s:arcuate-artery|Arcuate artery of the foot|Arcuate artery
B|s:dorsalis-pedis-artery|s:deep-plantar-artery|Deep plantar artery|Deep plantar artery
-|-|s:dorsal-metatarsal-arteries|Dorsal metatarsal arteries|Dorsal metatarsal arteries
B|s:dorsal-metatarsal-arteries|s:dorsal-digital-arteries-foot|Dorsal digital arteries of the foot|Dorsal digital arteries of foot
D|cardio:superior-vena-cava|s:brachiocephalic-veins
D|cardio:superior-vena-cava|s:azygos-vein
D|s:azygos-vein|s:hemi-azygos-vein|Hemi-azygos vein|Hemi-azygos vein
-|-|s:accessory-hemi-azygos-vein|Accessory hemi-azygos vein|Accessory hemi-azygos vein
D|s:brachiocephalic-veins|s:internal-jugular-vein
D|s:brachiocephalic-veins|s:subclavian-vein
-|-|s:vertebral-vein|Vertebral vein|Vertebral vein
D|s:brachiocephalic-veins|s:internal-thoracic-veins
D|s:subclavian-vein|s:external-jugular-vein
-|-|s:anterior-jugular-vein|Anterior jugular vein|Anterior jugular vein
-|-|s:retromandibular-vein|Retromandibular vein|Retromandibular vein;Anterior division of retromandibular vein;Posterior division of retromandibular vein
D|s:retromandibular-vein|s:superficial-temporal-veins|Superficial temporal veins|Superficial temporal veins
D|s:internal-jugular-vein|s:common-facial-vein|Common facial vein|Common facial vein
D|s:common-facial-vein|s:facial-vein
D|s:internal-jugular-vein|s:superior-thyroid-vein|Superior thyroid vein|Superior thyroid vein
D|s:axillary-vein|s:cephalic-vein
D|s:axillary-vein|s:subscapular-vein
D|s:axillary-vein|s:lateral-thoracic-vein|Lateral thoracic vein|Lateral thoracic vein
D|s:axillary-vein|s:anterior-circumflex-humeral-vein
D|s:axillary-vein|s:posterior-circumflex-humeral-vein
-|-|s:circumflex-scapular-vein
-|-|s:thoracodorsal-vein
D|s:external-jugular-vein|s:suprascapular-vein
D|s:brachial-veins|s:radial-veins
D|s:brachial-veins|s:ulnar-veins
-|-|s:median-cubital-vein
-|-|s:median-antebrachial-vein|Median vein of the forearm|Median antebrachial vein
-|-|s:dorsal-venous-network-hand|Dorsal venous network of the hand|Dorsal venous network of hand
D|s:dorsal-venous-network-hand|s:dorsal-digital-veins-hand|Dorsal digital veins of the hand|Dorsal digital veins of hand
-|-|s:palmar-venous-arches|Palmar venous arches|Superficial venous palmar arch;Deep venous palmar arch
D|s:palmar-venous-arches|s:palmar-digital-veins|Palmar digital veins|Palmar digital veins
D|cardio:inferior-vena-cava|s:common-iliac-vein
D|cardio:inferior-vena-cava|s:lumbar-veins|Lumbar veins|Lumbar veins
D|s:common-iliac-vein|s:external-iliac-vein
D|s:common-iliac-vein|s:internal-iliac-vein
D|s:internal-iliac-vein|s:superior-gluteal-veins
D|s:internal-iliac-vein|s:inferior-gluteal-veins
D|s:internal-iliac-vein|s:internal-pudendal-vein|Internal pudendal vein|Internal pudendal vein
D|s:external-iliac-vein|s:inferior-epigastric-vein|Inferior epigastric vein|Inferior epigastric vein
D|s:femoral-vein|s:deep-femoral-vein
D|s:femoral-vein|s:great-saphenous-vein
D|s:great-saphenous-vein|s:superficial-epigastric-vein|Superficial epigastric vein|Superficial epigastric vein
D|s:deep-femoral-vein|s:perforating-veins-thigh|Veins beside the perforating arteries of the thigh|Perforating veins
D|s:popliteal-vein|s:small-saphenous-vein
D|s:popliteal-vein|s:genicular-veins|Genicular veins|Genicular veins
D|s:popliteal-vein|s:anterior-tibial-veins
D|s:popliteal-vein|s:posterior-tibial-veins
-|-|s:fibular-veins
D|s:posterior-tibial-veins|s:medial-plantar-veins|Medial plantar veins|Medial plantar veins
D|s:posterior-tibial-veins|s:lateral-plantar-veins|Lateral plantar veins|Lateral plantar veins
-|-|s:plantar-venous-arch|Plantar venous arch|Plantar venous arch
D|s:plantar-venous-arch|s:plantar-metatarsal-veins|Plantar metatarsal veins|Plantar metatarsal veins;Plantar digital veins
-|-|s:dorsal-venous-arch-foot|Dorsal venous arch of the foot|Dorsal venous arch of foot
D|s:dorsal-venous-arch-foot|s:dorsal-metatarsal-veins|Dorsal metatarsal veins|Dorsal metatarsal veins;Dorsal digital veins of foot
`.trim().split("\n").map((line) => {
  const [how, from, id, name, objects] = line.split("|");
  return { how: how.replace("+", ""), whole: how.startsWith("+"), from: from === "-" ? null : from, id, name, objects: objects?.split(";") ?? null };
});

/** The usual British names for what the model calls something else. */
export const NAMES = {
  "s:subclavian-nerve": "Nerve to subclavius",
  "s:medial-brachial-cutaneous-nerve": "Medial cutaneous nerve of the arm",
  "s:medial-antebrachial-cutaneous-nerve": "Medial cutaneous nerve of the forearm",
  "s:lateral-femoral-cutaneous-nerve": "Lateral cutaneous nerve of the thigh",
  "s:posterior-femoral-cutaneous-nerve": "Posterior cutaneous nerve of the thigh",
  "s:deep-brachial-artery": "Profunda brachii artery",
  "s:deep-femoral-artery": "Profunda femoris artery",
  "s:deep-femoral-vein": "Profunda femoris vein",
  "s:bucinator": "Buccinator",
  "s:rectus-posterior-major-capitis": "Rectus capitis posterior major",
  "s:rectus-posterior-minor-capitis": "Rectus capitis posterior minor",
  "s:rectus-anterior-capitis": "Rectus capitis anterior",
  "s:rectus-lateralis-capitis": "Rectus capitis lateralis",
  "s:obliquus-inferior-capitis": "Obliquus capitis inferior",
  "s:obliquus-superior-capitis": "Obliquus capitis superior",
};
