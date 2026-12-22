// Which pieces of the Z-Anatomy model the app uses, what each one is called, and which card it belongs to.
// Reads the model's own list of objects (made by list.py) and writes parts.json, which build.py and plates.py follow.
//   node tools/atlas/parts.mjs <list.json> <parts.json>
import { readFileSync, writeFileSync } from "node:fs";

const [listFile, outFile] = process.argv.slice(2);
const { o: objects } = JSON.parse(readFileSync(listFile, "utf8"));

/** Never used: the two pieces under a non-commercial licence, coverings that would hide everything, and parts the app doesn't teach. */
const SKIP =
  /[Kk]idney|[Rr]enal|Cochlea\b|Cochlear nerve|Vestibule|ampulla|Tympanic|Malleus|Incus|Stapes|[Ff]ascia\b|Fascia |[Ii]nvesting|septum of|intermuscular|sheath|bursa|Bursa|[Pp]enis|[Tt]estic|Testis|[Uu]ret|[Ss]eminal|Prostate|Ovarian|Platysma|Epicranial|cells of|Sinus of|tarsus|eyeball|\.g$|\.j$|\?|Reference|arch of levator|Iliopectineal arch|Common tendinous|Trochlea of superior|region|[Nn]ode|(Superior|Inferior|Lateral|Medial) (oblique|rectus) muscle|palpebrae|pharyn|glossus|cricothyroid|arytenoid muscle|epiglottic|thyro-|sphincter|Temporoparietalis|ntertransvers|Interspinales|septi nasi|Hyoglossus/;
/** The ligaments worth knowing by name. The model has over a hundred more in the hand and foot. */
const LIGAMENTS =
  /cruciate|collateral lig|talofibular|Calcaneofibular|tibiofibular lig|[Ss]acro|iliofemoral|Pubofemoral|Ischiofemoral|head of femur|Long plantar|Plantar calcaneonavicular|Coraco|Acromio|[Gg]lenohumeral|Annular|Interosseous membrane|longitudinal|Ligamenta flava|Interspinous|Supraspinous|Nuchal|Iliolumbar|Obturator membrane|Transverse humeral|Costoclavicular|Interclavicular|sternoclavicular|Transverse ligament of knee|capsule of (acromio|sterno|radio)/;

/** Card id or slug | name shown | model objects. Several objects can make one structure. Anything not listed keeps the model's own name. */
const GROUPS = `
msk:deltoid|Deltoid|Acromial part of deltoid muscle;Clavicular part of deltoid muscle;Scapular spinal part of deltoid muscle
msk:trapezius|Trapezius|Ascending part of trapezius muscle;Descending part of trapezius muscle;Transverse part of trapezius muscle
msk:infraspinatus|Infraspinatus|Infraspinatus muscle
msk:supraspinatus|Supraspinatus|Supraspinatus muscle
msk:teres-minor|Teres minor|Teres minor muscle
msk:teres-major|Teres major|Teres major muscle
msk:subscapularis|Subscapularis|Subscapularis muscle
msk:serratus-anterior|Serratus anterior|Serratus anterior muscle
msk:rhomboids|Rhomboids|Rhomboid major muscle;Rhomboid minor muscle
msk:latissimus-dorsi|Latissimus dorsi|Latissimus dorsi muscle
msk:pectoralis-major|Pectoralis major|(Abdominal part of pectoralis major muscle);Clavicular head of pectoralis major muscle;Sternocostal head of pectoralis major muscle
msk:levator-scapulae|Levator scapulae|Levator scapulae
msk:biceps-brachii|Biceps brachii|Long head of biceps brachii;Short head of biceps brachii
msk:brachialis|Brachialis|Brachialis muscle
msk:brachioradialis|Brachioradialis|Brachioradialis muscle
msk:triceps-brachii|Triceps brachii|Lateral head of triceps brachii;Long head of triceps brachii;Medial head of triceps brachii
msk:supinator|Supinator|Supinator
msk:pronator-teres|Pronator teres|Superficial head of pronator teres;Deep head of pronator teres
s:flexor-carpi-radialis|Flexor carpi radialis|Flexor carpi radialis
s:flexor-carpi-ulnaris|Flexor carpi ulnaris|Humeral head of flexor carpi ulnaris;Ulnar head of flexor carpi ulnaris
s:palmaris-longus|Palmaris longus|Palmaris longus muscle
s:extensor-carpi-ulnaris|Extensor carpi ulnaris|Humeral head of extensor carpi ulnaris;Ulnar head of extensor carpi ulnaris
s:flexor-digitorum-superficialis|Flexor digitorum superficialis|Humero-ulnar head of flexor digitorum superficialis;Radial head of flexor digitorum superficialis
s:flexor-pollicis-brevis|Flexor pollicis brevis|Superficial head of flexor pollicis brevis;Deep head of flexor pollicis brevis
s:adductor-pollicis|Adductor pollicis|Oblique head of adductor pollicis;Transverse head of adductor pollicis
s:iliacus|Iliacus|Iliacus muscle
s:psoas-major|Psoas major|Psoas major
msk:gluteus-maximus|Gluteus maximus|Gluteus maximus muscle
msk:gluteus-medius|Gluteus medius|Gluteus medius muscle
msk:gluteus-minimus|Gluteus minimus|Gluteus minimus muscle
msk:tensor-fasciae-latae|Tensor fasciae latae|Tensor fasciae latae
msk:iliotibial-band|Iliotibial band|Iliotibial tract
msk:piriformis|Piriformis|Piriformis muscle
s:adductor-magnus|Adductor magnus|Adductor magnus;(Adductor minimus)
msk:sartorius|Sartorius|Sartorius muscle
msk:rectus-femoris|Rectus femoris|Rectus femoris muscle
s:vastus-lateralis|Vastus lateralis|Vastus lateralis muscle
s:vastus-medialis|Vastus medialis|Vastus medialis muscle
s:vastus-intermedius|Vastus intermedius|Vastus intermedius muscle
msk:biceps-femoris|Biceps femoris|Long head of biceps femoris;Short head of biceps femoris
msk:semitendinosus|Semitendinosus|Semitendinosus muscle
msk:semimembranosus|Semimembranosus|Semimembranosus muscle
msk:gastrocnemius|Gastrocnemius|Lateral head of gastrocnemius;Medial head of gastrocnemius
msk:soleus|Soleus|Soleus muscle
msk:achilles-tendon|Achilles tendon|Calcaneal tendon
msk:tibialis-anterior|Tibialis anterior|Tibialis anterior muscle
msk:tibialis-posterior|Tibialis posterior|Tibialis posterior muscle
msk:fibularis-longus|Fibularis longus|Fibularis longus muscle
s:fibularis-brevis|Fibularis brevis|Fibularis brevis muscle
s:extensor-digitorum-longus|Extensor digitorum longus|Extensor digitorum longus;Tendon of extensor digitorum longus
s:flexor-hallucis-brevis|Flexor hallucis brevis|Lateral head of flexor hallucis brevis;Medial head of flexor hallucis brevis
s:adductor-hallucis|Adductor hallucis|Oblique head of adductor hallucis;Transverse head of adductor hallucis
msk:plantar-fascia|Plantar fascia|Plantar aponeurosis
msk:rectus-abdominis|Rectus abdominis|Rectus abdominis muscle
msk:external-oblique|External oblique|External abdominal oblique muscle
msk:internal-oblique|Internal oblique|Internal abdominal oblique muscle
msk:transversus-abdominis|Transversus abdominis|Transversus abdominis muscle
s:iliocostalis|Iliocostalis|Iliocostalis lumborum muscle;Iliocostalis thoracis muscle
s:longissimus|Longissimus|Longissimus thoracis muscle;Longissimus colli muscle;Longissimus capitis muscle
s:spinalis|Spinalis|Spinalis thoracis muscle;Spinalis colli muscle;Spinalis capitis muscle
msk:multifidus|Multifidus|Multifidus colli muscle;Multifidus lumborum muscle;Multifidus thoracis muscle
msk:quadratus-lumborum|Quadratus lumborum|Quadratus lumborum muscle
msk:pelvic-floor|Pelvic floor|Coccygeus muscle;Iliococcygeus muscle;Pubococcygeus muscle;Pubo-analis muscle
s:semispinalis|Semispinalis|Semispinalis colli muscle;Semispinalis thoracis muscle
s:splenius|Splenius|Splenius capitis muscle;Splenius colli muscle
s:masseter|Masseter|Deep part of masseter;Superficial part of masseter
s:orbicularis-oculi|Orbicularis oculi|Orbital part of orbicularis oculi;Palpebral part of orbicularis oculi
s:digastric|Digastric|Anterior belly of digastric muscle;Posterior belly of digastric muscle;Intermediate tendon of digastric muscle
s:pterygoids|Pterygoids|Inferior head of lateral pterygoid muscle;Superior head of lateral pterygoid muscle;Medial pterygoid muscle
s:sternocleidomastoid|Sternocleidomastoid|Sternocleidomastoid muscle
s:scalenes|Scalenes|Scalenus anterior muscle;Scalenus medius muscle;Scalenus posterior muscle
cardio:diaphragm|Diaphragm|Diaphragm
cardio:external-intercostals|External intercostals|External intercostal muscles
cardio:internal-intercostals|Internal intercostals|Internal intercostal muscles
s:levatores-costarum|Levatores costarum|Levatores breves costarum;Levatores longi costarum
msk:clavicle|Clavicle|Clavicle
msk:scapula|Scapula|Scapula
msk:humerus|Humerus|Humerus
msk:radius|Radius|Radius
msk:ulna|Ulna|Ulna
msk:scaphoid|Scaphoid|Scaphoid bone
msk:metacarpals|Metacarpals|First metacarpal bone;Second metacarpal bone;Third metacarpal bone;Fourth metacarpal bone;Fifth metacarpal bone
msk:hip-bone|Hip bone|Hip bone
msk:femur|Femur|Femur
msk:patella|Patella|Patella
msk:tibia|Tibia|Tibia
msk:fibula|Fibula|Fibula
msk:talus|Talus|Talus
msk:calcaneus|Calcaneus|Calcaneus
msk:metatarsals|Metatarsals|First metatarsal bone;Second metatarsal bone;Third metatarsal bone;Fourth metatarsal bone;Fifth metatarsal bone
s:phalanges-hand|Phalanges of the hand|~phalanx of .* finger of hand
s:phalanges-foot|Phalanges of the foot|~phalanx of .* finger of foot
s:cuneiforms|Cuneiform bones|Medial cuneiform bone;Intermediate cuneiform bone;Lateral cuneiform bone
msk:sacrum|Sacrum|Sacrum
msk:atlas|Atlas (C1)|Atlas (C1)
msk:axis|Axis (C2)|Axis (C2)
msk:cervical-vertebrae|Cervical vertebrae C3 to C7|~^Vertebra C
msk:thoracic-vertebrae|Thoracic vertebrae|~^Vertebra T
msk:lumbar-vertebrae|Lumbar vertebrae|~^Vertebra L
msk:intervertebral-disc|Intervertebral discs|~^(Intervertebral disc|Nucleus pulposus)
msk:sternum|Sternum|Manubrium of sternum;Body of sternum;Xiphoid process
msk:true-ribs|True ribs (1 to 7)|First rib;Second rib;Third rib;Fourth rib;Fifth rib;Sixth rib;Seventh rib
msk:false-ribs|False ribs (8 to 10)|Eighth rib;Ninth rib;Tenth rib
msk:floating-ribs|Floating ribs (11 and 12)|Eleventh rib;Twelfth rib
s:costal-cartilages|Costal cartilages|~^Costal cartilage
s:skull|Skull|Frontal bone;Parietal bone;Occipital bone;Temporal bone;Sphenoid bone;Ethmoid bone;Maxilla;Zygomatic bone;Nasal bone;Lacrimal bone;Palatine bone;Vomer;Inferior nasal concha bone;Nasal septal cartilage;Lateral process of nasal septal cartilage;Major alar cartilage;~^Upper .*(incisor|canine|premolar|molar)
s:mandible|Mandible|Mandible;~^Lower .*(incisor|canine|premolar|molar)
s:hyoid|Hyoid bone|Hyoid bone
cardio:larynx|Larynx|Thyroid cartilage;Cricoid cartilage
cardio:trachea|Trachea|Trachea
s:sesamoids-foot|Sesamoid bones of the foot|Sesamoid bones of foot
msk:acl|Anterior cruciate ligament (ACL)|Anterior cruciate ligament
msk:pcl|Posterior cruciate ligament (PCL)|Posterior cruciate ligament
msk:mcl|Medial collateral ligament (MCL)|Superficial part of tibial collateral ligament;Deep part of tibial collateral ligament
msk:lcl|Lateral collateral ligament (LCL)|Fibular collateral ligament
msk:medial-meniscus|Medial meniscus|Medial meniscus
msk:lateral-meniscus|Lateral meniscus|Lateral meniscus
msk:atfl|Anterior talofibular ligament (ATFL)|Anterior talofibular ligament
s:deltoid-ligament|Deltoid ligament of the ankle|Tibiocalcaneal ligament;Tibionavicular ligament;Posterior tibiotalar ligament
s:glenoid-labrum|Glenoid labrum|Glenoid labrum
s:acetabular-labrum|Acetabular labrum|Acetabular labrum;Transverse acetabular ligament
s:coracoclavicular-ligament|Coracoclavicular ligament|Conoid ligament;Trapezoid ligament
s:glenohumeral-ligaments|Glenohumeral ligaments|Superior glenohumeral ligament;Middle glenohumeral ligament;Inferior glenohumeral ligament
s:capsule-shoulder|Capsule of the shoulder joint|Articular capsule of glenohumeral joint
s:capsule-hip|Capsule of the hip joint|Articular capsule of hip joint
s:capsule-knee|Capsule of the knee joint|Articular capsule of knee joint
s:capsule-elbow|Capsule of the elbow joint|Articular capsule of elbow joint
s:iliofemoral-ligament|Iliofemoral ligament|Descending part of iliofemoral ligament;Transverse part of iliofemoral ligament
s:flexor-retinaculum-wrist|Flexor retinaculum of the wrist|Flexor retinaculum of wrist
s:extensor-retinaculum-wrist|Extensor retinaculum of the wrist|Extensor retinaculum of wrist
s:roots-brachial-plexus|Roots of the brachial plexus|Roots of brachial plexus
s:trunks-brachial-plexus|Trunks of the brachial plexus|Superior trunk of brachial plexus;Middle trunk of brachial plexus;Inferior trunk of brachial plexus
s:divisions-brachial-plexus|Divisions of the brachial plexus|~^(Anterior|Posterior) division of .* trunk of brachial plexus
s:cords-brachial-plexus|Cords of the brachial plexus|~cord of brachial plexus
neuro:musculocutaneous-nerve|Musculocutaneous nerve|Musculocutaneous nerve;Lateral antebrachial cutaneous nerve
neuro:axillary-nerve|Axillary nerve|Axillary nerve;Muscular branches of axillary nerve;Superior lateral brachial cutaneous nerve
neuro:radial-nerve|Radial nerve|Radial nerve;Deep branch of radial nerve;Superficial branch of radial nerve;Muscular branches of radial nerve;Posterior interosseous nerve of forearm;Posterior antebrachial cutaneous nerve;Inferior lateral brachial cutaneous nerve;Dorsal digital branches of radial nerve
neuro:median-nerve|Median nerve|Median nerve;Muscular branches of median nerve;Anterior interosseous nerve of forearm;Palmar branch of median nerve;Common palmar digital branches of median nerve;Proper palmar digital branches of median nerve
neuro:ulnar-nerve|Ulnar nerve|Ulnar nerve;Deep branch of ulnar nerve;Superficial branch of ulnar nerve;Muscular branches of ulnar nerve;Dorsal branch of ulnar nerve;Palmar branch of ulnar nerve;Common palmar digital branches of ulnar nerve;Proper palmar digital branches of ulnar nerve;Dorsal digital branches of ulnar nerve
s:subscapular-nerves|Upper and lower subscapular nerves|Superior subscapular nerve;Inferior subscapular nerve
s:pectoral-nerves|Medial and lateral pectoral nerves|Medial pectoral nerve;Lateral pectoral nerve
neuro:femoral-nerve|Femoral nerve|Femoral nerve;Anterior cutaneous branches of femoral nerve;Saphenous nerve;Infrapatellar branch of saphenous nerve;Medial crural cutaneous branches of saphenous nerve
neuro:obturator-nerve|Obturator nerve|Obturator nerve;Anterior branch of obturator nerve;Posterior branch of obturator nerve
neuro:sciatic-nerve|Sciatic nerve|Sciatic nerve
neuro:tibial-nerve|Tibial nerve|Tibial nerve;Medial plantar nerve;Lateral plantar nerve;~^(Common|Proper) plantar digital branches
neuro:common-fibular-nerve|Common fibular nerve|Common fibular nerve
neuro:deep-fibular-nerve|Deep fibular nerve|Deep fibular nerve;Muscular branches of deep fibular nerve;Dorsal digital branches of deep fibular nerve
s:superficial-fibular-nerve|Superficial fibular nerve|Superficial fibular nerve;Medial dorsal cutaneous nerve of foot;Intermediate dorsal cutaneous nerve of foot;Dorsal digital branches of superficial fibular nerve
s:intercostal-nerves|Intercostal nerves|Intercostal nerves
s:sympathetic-trunk|Sympathetic trunk|Sympathetic trunk;Ganglia of sympathetic trunk
s:spinal-roots-ventral|Ventral roots|Anterior root of spinal nerve
s:spinal-roots-dorsal|Dorsal roots|Posterior root of spinal nerve;Spinal ganglion
neuro:cauda-equina|Cauda equina|Cauda equina
cardio:aorta|Aorta|Ascending aorta;Aortic arch;Thoracic aorta;Abdominal aorta
s:brachiocephalic-trunk|Brachiocephalic trunk|Brachiocephalic trunk
cardio:superior-vena-cava|Superior vena cava|Superior vena cava
s:subclavian-artery|Subclavian artery|Left subclavian artery;Right subclavian artery
s:common-carotid-artery|Common carotid artery|Left common carotid artery;Right common carotid artery
s:brachial-artery|Brachial artery|Brachial artery
s:radial-artery|Radial artery|Radial artery
cardio:inferior-vena-cava|Inferior vena cava|Inferior vena cava (abdominal part);Inferior vena cava (thoracic part)
s:brachiocephalic-veins|Brachiocephalic veins|Left brachiocephalic vein;Right brachiocephalic vein
s:subclavian-vein|Subclavian vein|Left subclavian vein;Right subclavian vein
`;
/** Organs. Same form, but each belongs to a pack of its own. */
const ORGANS = {
  heart: `
cardio:right-atrium|Right atrium|Right atrium
cardio:left-atrium|Left atrium|Left atrium
cardio:right-ventricle|Right ventricle|Right ventricle
cardio:left-ventricle|Left ventricle|Left ventricle
cardio:tricuspid-valve|Tricuspid valve|Inferior leaflet of right atrioventricular valve;Septal leaflet of right atrioventricular valve;~leaflet of right atrioventricular valve
cardio:mitral-valve|Mitral valve|~leaflet of left atrioventricular valve
cardio:pulmonary-valve|Pulmonary valve|~leaflet of pulmonary valve
cardio:aortic-valve|Aortic valve|Left coronary leaflet;Right coronary leaflet;Non-coronary leaflet
s:papillary-muscles|Papillary muscles|~papillary muscle
cardio:coronary-arteries|Coronary arteries|Left coronary artery;Right coronary artery;Anterior interventricular artery;Circumflex artery of heart;Right inferolateral branch of right coronary artery;Septal branches of anterior interventricular artery
s:cardiac-veins|Cardiac veins|Great cardiac vein;Middle cardiac vein;Coronary sinus;~^Inferior vein of left ventricle
cardio:aorta|Aorta|Ascending aorta;Aortic arch;Thoracic aorta
s:arch-branches|Branches of the aortic arch|Brachiocephalic trunk;Left common carotid artery;Left subclavian artery
cardio:pulmonary-artery|Pulmonary arteries|Pulmonary trunk;Bifurcation of pulmonary trunk;Left pulmonary artery;Right pulmonary artery
cardio:pulmonary-vein|Pulmonary veins|Left inferior pulmonary vein;Left superior pulmonary vein;Right inferior pulmonary vein;Right superior pulmonary vein
cardio:superior-vena-cava|Superior vena cava|Superior vena cava
cardio:inferior-vena-cava|Inferior vena cava|Inferior vena cava (thoracic part)`,
  lungs: `
s:right-upper-lobe|Right lung, upper lobe|Superior lobe of right lung
s:right-middle-lobe|Right lung, middle lobe|Middle lobe of right lung
s:right-lower-lobe|Right lung, lower lobe|Inferior lobe of right lung
s:left-upper-lobe|Left lung, upper lobe|Superior lobe of left lung
s:left-lower-lobe|Left lung, lower lobe|Inferior lobe of left lung
cardio:trachea|Trachea|Trachea
cardio:bronchi|Bronchi|~bronchus
cardio:larynx|Larynx|Thyroid cartilage;Cricoid cartilage;Arytenoid cartilage;Corniculate cartilage;Median cricothyroid ligament;Median thyrohyoid ligament;Quadrangular membrane
cardio:epiglottis|Epiglottis|Epiglottis
cardio:pharynx|Pharynx|Nasopharynx;Oropharynx;Laryngopharynx`,
  brain: `
neuro:primary-motor-cortex|Primary motor cortex (precentral gyrus)|Precentral gyrus
neuro:primary-somatosensory-cortex|Primary somatosensory cortex (postcentral gyrus)|Postcentral gyrus
neuro:frontal-lobe|Frontal lobe|@Frontal lobe
neuro:parietal-lobe|Parietal lobe|@Parietal lobe
neuro:temporal-lobe|Temporal lobe|@Temporal lobe
neuro:occipital-lobe|Occipital lobe|@Occipital lobe
s:insula|Insula|@Insula;~insula
s:limbic-lobe|Cingulate gyrus|@Limbic lobe;~^Cingulate;Subparietal sulcus;Parieto-occipital sulcus;Central sulcus
neuro:cerebellum|Cerebellum|@Cerebellum
s:midbrain|Midbrain|Midbrain;Base of peduncle;Superior colliculus;Inferior colliculus
s:pons|Pons|Pons
neuro:medulla-oblongata|Medulla oblongata|Medulla oblongata;Pyramid of medulla oblongata;Olive
neuro:thalamus|Thalamus|Thalamus
s:hypothalamus|Hypothalamus|Hypothalamus;Mamillary body
s:basal-ganglia|Basal ganglia|Caudate nucleus;Putamen;Globus pallidus
s:hippocampus|Hippocampus|Hippocampus;Fornix
s:amygdala|Amygdala|Amygdaloid body
s:corpus-callosum|Corpus callosum|Corpus callosum
s:ventricles|Ventricles|Lateral ventricle;Third ventricle;Fourth ventricle;Aqueduct of midbrain
s:pituitary|Pituitary gland|Adenohypophysis;Neurohypophysis
neuro:optic-nerve|Optic nerve (II)|Optic nerve (II);Optic chiasm;Optic tract
s:olfactory-nerve|Olfactory nerve (I)|Olfactory nerve (I)
neuro:oculomotor-nerve|Oculomotor nerve (III)|Oculomotor nerve (III)
s:trochlear-nerve|Trochlear nerve (IV)|Trochlear nerve (IV)
neuro:trigeminal-nerve|Trigeminal nerve (V)|Trigeminal nerve (V);Motor root of trigeminal nerve;Sensory root of trigeminal nerve;Ophthalmic nerve;Maxillary nerve
s:abducens-nerve|Abducens nerve (VI)|Abducens nerve (VI)
neuro:facial-nerve|Facial nerve (VII)|Facial nerve (VII)
neuro:vestibulocochlear-nerve|Vestibulocochlear nerve (VIII)|Vestibulocochlear nerve (VIII)
s:glossopharyngeal-nerve|Glossopharyngeal nerve (IX)|Glossopharyngeal nerve (IX)
neuro:vagus-nerve|Vagus nerve (X)|Vagus nerve (X)
neuro:accessory-nerve|Accessory nerve (XI)|Accessory nerve (XI)
neuro:hypoglossal-nerve|Hypoglossal nerve (XII)|Hypoglossal nerve (XII)
neuro:spinal-cord|Spinal cord|White matter of spinal cord`,
};

const LAYER1 =
  /deltoid muscle|trapezius|Latissimus|pectoralis major|External abdominal|Sternocleido|biceps brachii|(Lateral|Long) head of triceps|Brachioradialis|Extensor carpi radialis longus|Extensor digitorum$|Extensor digiti minimi|extensor carpi ulnaris|Flexor carpi radialis|flexor carpi ulnaris|Palmaris longus|Palmar aponeurosis|Gluteus maximus|Tensor fasciae|Iliotibial|Sartorius|Rectus femoris|Vastus (lateralis|medialis)|Gracilis|Adductor longus|Long head of biceps femoris|Semitendinosus|gastrocnemius|Calcaneal tendon|Tibialis anterior|Fibularis longus|[Ee]xtensor digitorum longus|Plantar aponeurosis|Frontalis|Occipitalis|Orbicularis|orbicularis|Temporalis|Zygomaticus|Risorius|Procerus|Nasalis|Depressor|Levator (labii|anguli|naso)|Mentalis|Corrugator|masseter|Bucinator|Linea alba|Inguinal lig|retinac/;
const LAYER3 =
  /Subscapularis|Subclavius|Transversus|Quadratus (lumborum|femoris|plantae)|Multifidus|Gluteus minimus|Piriformis|gemellus|Obturator|Adductor magnus|minimus\)|Vastus intermedius|Psoas|Iliacus|digitorum profundus|Flexor (pollicis|digitorum|hallucis) longus|Pronator quadratus|Supinator|Abductor pollicis longus|Extensor (pollicis|indicis)|Tibialis posterior|Popliteus|Internal intercostal|Innermost|Diaphragm|Scalenus|Longus|Semispinalis|Rotatores|Interspinales|ntertransversarii|Levatores|[Cc]occygeus|Pubo|Coccygeus|capitis muscle|pharyn|glossus|ary|thyr|Genio|Mylo|stylo|Stylo|pterygoid|[Ii]nterossei|Lumbrical|Pyramidalis/;

const kindOf = (o) => {
  const c = o[3].join("|");
  const m = (o[5][0] ?? "") + "";
  if (/^Artery|^Pulmonary artery/.test(m) || /arteries|artery/i.test(o[0]) && o[1] === "CURVE") return "artery";
  if (/^(Pulmonary v|V)ein/.test(m) || (/vein|venous|vena/i.test(o[0]) && o[1] === "CURVE")) return "vein";
  if (/^(4: Musc)/.test(c) || /\|4: Musc/.test(c) || /4: Muscular/.test(c)) return "muscle";
  if (/1: Skeletal/.test(c)) return /cartilage/i.test(o[0]) ? "cartilage" : "bone";
  if (/3: Joints/.test(c)) return /disc|pulposus|meniscus|labrum|symphysis|cartilage/i.test(o[0]) ? "cartilage" : "ligament";
  if (/7: Nervous/.test(c)) return "nerve";
  if (/5: Cardio/.test(c)) return "artery";
  return "organ";
};
/** Filed with the muscles in the model, but made of tendon. */
const BAND = /retinac|Linea alba|Inguinal|aponeurosis|Calcaneal tendon|Iliotibial|transverse metac|transverse metat/;
const base = (n) => n.replace(/\.(l|r)$/, "");
const clean = (n) =>
  n
    .replace(/ muscles? of hand/, " (hand)").replace(/ muscles? of foot/, " (foot)").replace(/ of hand$/, " (hand)").replace(/ of foot$/, " (foot)")
    .replace(/ muscles?$/, "").replace(/ muscle\b/, "").replace(/[()*]/g, (c) => (c === "*" ? "" : c)).replace(/^\((.*)\)$/, "$1").trim();
const slug = (n) => `s:${n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;

const real = objects.filter((o) => (o[1] === "MESH" && o[4] > 0) || o[1] === "CURVE");
const pick = new Map(); // object base name -> [name on the right or in the midline]
for (const o of real) {
  if (/\.l$/.test(o[0]) && !/\.(ol|el)$/.test(o[0])) continue; // The left side is the right side mirrored.
  if (/\.[a-z]\d*[lr]?$/.test(o[0]) && !/\.r$/.test(o[0])) continue;
  pick.set(o[0], o);
}
/** Keyed by pack as well, because the windpipe and the aorta are drawn in more than one place. */
const structs = new Map();
const used = new Set();
const add = (id, name, kind, layer, pack, objs) => {
  const s = structs.get(`${pack}|${id}`) ?? { id, name, kind, layer, pack, objects: [] };
  for (const o of objs) {
    if (used.has(`${pack}|${o}`)) continue;
    used.add(`${pack}|${o}`);
    s.objects.push(o);
  }
  if (s.objects.length) structs.set(`${pack}|${id}`, s);
};
const find = (term) => {
  if (term.startsWith("~")) return [...pick.keys()].filter((n) => new RegExp(term.slice(1)).test(base(n)));
  if (term.startsWith("@")) return [...pick.values()].filter((o) => o[3].includes(term.slice(1)) && o[1] === "MESH").map((o) => o[0]);
  const hit = [term, `${term}.r`].filter((n) => pick.has(n));
  if (!hit.length) console.warn("not in the model:", term);
  return hit;
};
const read = (text) => text.trim().split("\n").map((l) => l.split("|")).map(([id, name, ...terms]) => [id, name, terms.join("|").split(";")]);
const layerOf = (n, kind) => (kind === "muscle" ? (LAYER1.test(n) ? 1 : LAYER3.test(n) ? 3 : 2) : 4);

for (const [id, name, terms] of read(GROUPS)) {
  const objs = terms.flatMap(find);
  if (!objs.length) continue;
  const kind = /larynx|trachea/.test(id) ? "cartilage" : kindOf(pick.get(objs[0]));
  const pack = kind === "nerve" ? "nerves" : kind === "artery" || kind === "vein" ? "vessels" : "body";
  add(id, name, BAND.test(objs[0]) ? "tendon" : kind, layerOf(base(objs[0]), kind), pack, objs);
}
const claimed = new Set([...structs.values()].flatMap((s) => s.objects));
const VESSELS = /^(Axillary|Brachial|Radial artery|Radial veins|Ulnar artery|Ulnar veins|Cephalic|Basilic|Median cubital|Femoral|Deep femoral|Popliteal|Anterior tibial|Posterior tibial|Fibular|Dorsalis pedis|Great saphenous|Small saphenous|External iliac|Internal iliac|Common iliac|External jugular|Internal jugular|External carotid|Internal carotid|Vertebral artery|Abdominal aorta|(Anterior|Posterior) circumflex humeral|Suprascapular|Subscapular|Thoracodorsal|Thoraco-acromial artery|Circumflex scapular|Deep brachial|(Lateral|Medial) circumflex femoral|Superior gluteal|Inferior gluteal|Superficial palmar arch|Deep palmar arch|Plantar arch|Medial plantar artery|Lateral plantar artery|Common interosseous|Facial (artery|vein)|Posterior intercostal|Internal thoracic|Azygos)/;
const NERVES = /^(Dorsal scapular|Long thoracic|Suprascapular|Thoracodorsal|Subclavian|Superior gluteal|Pudendal|Lateral femoral cut|Posterior femoral cut|Ilio|Genitofemoral|Sural|Medial sural|Medial antebrachial cut|Medial brachial cut|Nerve to)/;
for (const [n, o] of pick) {
  if (claimed.has(n) || SKIP.test(n)) continue;
  const kind = kindOf(o);
  const b = base(n);
  if (["muscle", "bone", "ligament", "cartilage"].includes(kind)) {
    if (/thyroid cart|Cricoid|Arytenoid|Corniculate|Epiglottis|cricothyroid lig|thyrohyoid lig|Quadrangular|Cricophar|Triradiate|fat pad|Frenula|Articular disc of temp|sacrococcygeal sym/i.test(b)) continue;
    if (kind === "ligament" && !LIGAMENTS.test(b)) continue;
    add(slug(clean(b)), clean(b), BAND.test(b) ? "tendon" : kind, layerOf(b, kind), "body", [n]);
  } else if (kind === "nerve" ? NERVES.test(b) : (kind === "artery" || kind === "vein") && VESSELS.test(b)) add(slug(clean(b)), clean(b), kind, 4, kind === "nerve" ? "nerves" : "vessels", [n]);
}
for (const [pack, text] of Object.entries(ORGANS))
  for (const [id, name, terms] of read(text)) {
    const objs = terms.flatMap(find);
    if (!objs.length) continue;
    const kind = pack === "brain" ? "nerve" : pack === "lungs" ? (/trachea|bronchi|larynx|epiglottis|pharynx/.test(id) ? "airway" : "lung") : /vena|cardiac-veins|right-(atrium|ventricle)|pulmonary-artery/.test(id) ? "vein" : /valve/.test(id) ? "valve" : /papillary/.test(id) ? "muscle" : "artery";
    add(id, name, kind, /ventricles|thalamus|basal|hippo|amyg|corpus|hypothal/.test(id) ? 3 : /valve|papillary/.test(id) ? 3 : 1, pack, objs);
  }
// Where each muscle starts and ends, as patches on the bone: .or, .o1r … are origins and .er, .e1r … insertions.
const patches = {};
const muscleOf = new Map();
for (const s of structs.values()) if (s.pack === "body") for (const n of s.objects) muscleOf.set(base(n), s.id);
const ALSO = { "Biceps brachii muscle": "msk:biceps-brachii", "Biceps femoris muscle": "msk:biceps-femoris", "Triceps brachii muscle": "msk:triceps-brachii", "Deltoid muscle": "msk:deltoid", "Pectoralis major muscle": "msk:pectoralis-major", "Trapezius muscle": "msk:trapezius", "Iliopsoas muscle": ["s:iliacus", "s:psoas-major"], "Quadriceps femoris muscle": ["msk:rectus-femoris", "s:vastus-lateralis", "s:vastus-medialis", "s:vastus-intermedius"], "Patellar ligament": ["msk:rectus-femoris", "s:vastus-lateralis", "s:vastus-medialis", "s:vastus-intermedius"], "Pronator teres": "msk:pronator-teres", "Flexor carpi ulnaris": "s:flexor-carpi-ulnaris", "Extensor carpi ulnaris": "s:extensor-carpi-ulnaris", "Triceps surae muscle": ["msk:gastrocnemius", "msk:soleus"], "Common extensor tendon": ["s:extensor-carpi-radialis-brevis", "s:extensor-digitorum", "s:extensor-digiti-minimi", "s:extensor-carpi-ulnaris"], "Common flexor tendon": ["s:flexor-carpi-radialis", "s:palmaris-longus", "s:flexor-carpi-ulnaris", "s:flexor-digitorum-superficialis", "msk:pronator-teres"], "Rhomboid muscles": "msk:rhomboids", "Erector spinae": ["s:iliocostalis", "s:longissimus", "s:spinalis"], "Flexor digitorum superficialis": "s:flexor-digitorum-superficialis", "Adductor pollicis": "s:adductor-pollicis", "Levator ani": "msk:pelvic-floor", "Masseter": "s:masseter", "Calcaneal tendon": ["msk:gastrocnemius", "msk:soleus"], "Hamstrings": "msk:biceps-femoris" };
const loose = [];
for (const o of real) {
  const m = /^(.*)\.([oe])\d*r$/.exec(o[0]);
  if (!m || !o[3].includes("2: Muscular insertions")) continue;
  const ids = [muscleOf.get(m[1]) ?? ALSO[m[1]] ?? []].flat();
  if (!ids.length || (m[1] === "Patellar ligament" && m[2] === "o")) loose.push(o[0]);
  else for (const id of ids) (patches[`${id}|${m[2]}`] ??= []).push(o[0]);
}
console.log("patches with no muscle in the app:", [...new Set(loose.map((n) => n.replace(/\.[oe]\d*r$/, "")))].join("; "));
/** Bony landmarks. The model gives each one a labelled pointer, and build.py reads where it touches the bone. */
const LANDMARKS = `
msk:acromion|Acromion|Acromion
msk:coracoid-process|Coracoid process|Coracoid process
msk:glenoid-fossa|Glenoid fossa|Glenoid fossa
msk:greater-tubercle|Greater tubercle|Greater tubercle
s:lesser-tubercle|Lesser tubercle|Lesser tubercle
s:spine-of-scapula|Spine of the scapula|Spine of scapula
s:inferior-angle|Inferior angle of the scapula|Inferior angle of scapula
s:superior-angle|Superior angle of the scapula|Superior angle of scapula
s:medial-border-scapula|Medial border of the scapula|Medial border of scapula
s:supraspinous-fossa|Supraspinous fossa|Supraspinous fossa
s:infraspinous-fossa|Infraspinous fossa|Infraspinous fossa
s:subscapular-fossa|Subscapular fossa|Subscapular fossa
s:head-of-humerus|Head of the humerus|Head of humerus
s:surgical-neck|Surgical neck of the humerus|Surgical neck of humerus
s:intertubercular-groove|Intertubercular groove|Intertubercular sulcus
s:deltoid-tuberosity|Deltoid tuberosity|Deltoid tuberosity
s:radial-groove|Radial groove|Radial groove
msk:olecranon|Olecranon|Olecranon
msk:medial-epicondyle|Medial epicondyle|Medial epicondyle of humerus
msk:lateral-epicondyle|Lateral epicondyle|Lateral epicondyle of humerus
s:head-of-radius|Head of the radius|Head of radius
s:radial-tuberosity|Radial tuberosity|Radial tuberosity
s:radial-styloid|Radial styloid process|Radial styloid process
msk:ilium|Ilium|Ilium
msk:ischium|Ischium|Ischium
msk:pubis|Pubis|Pubis
msk:acetabulum|Acetabulum|Acetabulum
msk:asis|Anterior superior iliac spine (ASIS)|Anterior superior iliac spine
s:aiis|Anterior inferior iliac spine|Anterior inferior iliac spine
s:iliac-crest|Iliac crest|Iliac crest
msk:ischial-tuberosity|Ischial tuberosity|Ischial tuberosity
msk:greater-trochanter|Greater trochanter|Greater trochanter
s:lesser-trochanter|Lesser trochanter|Lesser trochanter
s:head-of-femur|Head of the femur|Head of femur
s:neck-of-femur|Neck of the femur|Neck of femur
s:linea-aspera|Linea aspera|Linea aspera
s:medial-condyle-femur|Medial condyle of the femur|Medial condyle of femur
s:lateral-condyle-femur|Lateral condyle of the femur|Lateral condyle of femur
msk:tibial-tuberosity|Tibial tuberosity|Tibial tuberosity
s:head-of-fibula|Head of the fibula|Head of fibula
msk:medial-malleolus|Medial malleolus|Medial malleolus
msk:lateral-malleolus|Lateral malleolus|Lateral malleolus`;
const landmarks = read(LANDMARKS).map(([id, name, [n]]) => ({ id, name, label: `${n}.j` }));
const names = new Set(objects.map((o) => o[0]));
for (const l of landmarks) if (!names.has(l.label)) console.warn("no pointer in the model for", l.label);

writeFileSync(outFile, `${JSON.stringify({ structures: [...structs.values()], patches, landmarks }, null, 1)}\n`);
const count = {};
for (const s of structs.values()) count[`${s.pack}/${s.kind}/${s.layer}`] = (count[`${s.pack}/${s.kind}/${s.layer}`] ?? 0) + 1;
console.log(structs.size, "structures", count, Object.keys(patches).length, "patch groups", landmarks.length, "landmarks");
