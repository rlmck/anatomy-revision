/**
 * What each thing on a joint's page covers in its picture, so that the whole of it can be coloured. Something with
 * nothing here is the structure under its `pin` in content/joints.json, which is right for most muscles, ligaments and
 * small bones. What's here is a group of structures, or a place on a bone or a muscle that the model doesn't draw as a
 * part of its own. Those are outlined by eye on the finished picture, in hundredths of its width and height, so look
 * again after changing a view.
 */
type Points = readonly (readonly [x: number, y: number])[];
export interface Region {
  /** Structures it covers, by id. */
  ids?: RegExp;
  /** Smooth outlines, kept to the structure under the pin or to those in `on`. */
  blobs?: readonly Points[];
  /** The same with straight sides, for cutting a structure into parts. */
  cuts?: readonly Points[];
  /** Round spots, with how far each reaches in hundredths of the width. */
  dabs?: readonly (readonly [x: number, y: number, r: number])[];
  on?: RegExp;
  /** It's a gap, so it's coloured where there's nothing. */
  gap?: boolean;
}
const ids = (re: RegExp): Region => ({ ids: re });
const blob = (...p: Points): Region => ({ blobs: [p] });
const cut = (...p: Points): Region => ({ cuts: [p] });

export const REGIONS: Record<string, Record<string, Region>> = {
  /* ---------- shoulder ---------- */
  "joint-shoulder-bones": {
    "Acromion": blob([20, 9], [27, 8.5], [33, 9.5], [33, 15], [31, 17.8], [20.5, 17.8]),
    "Coracoid process": blob([36.5, 20], [38.5, 16.5], [44, 14.5], [49, 16.5], [50.5, 21], [49, 26], [45.5, 27.5], [42.5, 26], [40, 25], [37.5, 23.5]),
    "Greater tubercle": blob([9.5, 27], [11, 20], [14.5, 16], [20, 16], [18.8, 20], [17.6, 24], [16.5, 27.6], [13, 28]),
    "Lesser tubercle": blob([18.7, 24], [20.5, 21.6], [25, 21.8], [27.8, 25], [27.3, 30], [24.5, 31.8], [21.5, 31.3], [19.2, 28.5]),
    "Intertubercular groove": blob([18.9, 20.5], [18.3, 24.5], [19, 29], [20.4, 33], [20.6, 39.5], [17.8, 39.5], [16.6, 33], [16.6, 28], [17.7, 24]),
    "Surgical neck": cut([5, 42], [32, 39.5], [32, 47], [5, 50]),
    "Subscapular fossa": blob([46, 31], [51, 26.5], [58, 21.5], [61.5, 23.5], [64.3, 33], [64.5, 47], [61, 61], [57.5, 74], [53, 83], [50, 79], [47, 67], [43.5, 54], [42.5, 42], [43.5, 35]),
  },
  "joint-shoulder-behind": {
    "Spine of the scapula": blob([16, 28.3], [22, 26.8], [30, 23.8], [38, 19.7], [46, 15.3], [53, 12], [59, 10], [60, 18.6], [55, 21], [50, 23.2], [44, 25], [36, 28.3], [28, 29.6], [20, 30]),
    "Supraspinous fossa": blob([17, 25.8], [18.5, 20], [21.5, 15.5], [24.5, 12.5], [29, 13], [33, 16], [38, 19.3], [33, 22.4], [28, 24.2], [22, 26.3]),
    "Infraspinous fossa": blob([18.2, 33], [25, 31], [36, 30], [44, 27], [50, 25.5], [49.5, 33], [46, 44], [42, 56], [37, 68], [32.5, 78], [28, 83], [24, 79], [20.5, 70], [17.8, 57], [17, 43]),
    "Superior angle": blob([22, 13], [24, 8.5], [27, 7.5], [29.5, 9.5], [31, 13], [27, 14.5]),
    "Medial border": blob([13.5, 25], [16.8, 25.5], [16.6, 34], [16.6, 45], [17.8, 57], [21, 70], [25.8, 82], [21.5, 83], [16, 73], [13, 57], [13, 40]),
    "Inferior angle": blob([24.5, 87], [29, 84.5], [36, 84.5], [40.5, 86.5], [36, 97], [31, 98.5], [26, 95]),
    "Lateral border": { ...blob([57.5, 37.5], [61.5, 36], [58, 42], [53, 50], [50, 59], [46, 69], [42.5, 78], [40.5, 84.4], [37.3, 83.5], [40, 73], [44.5, 61], [48, 51], [52, 43]), on: /scapula/ },
    "Deltoid tuberosity": blob([79.3, 63], [81.5, 60], [84.5, 66], [86.5, 78], [84.5, 83], [81.5, 77]),
  },
  "joint-shoulder-socket": {
    "Glenoid fossa": blob([34.3, 50], [35, 42], [39, 36.3], [44, 34.8], [50, 34.4], [51.5, 41], [52.6, 50], [50.5, 57], [46.5, 60.6], [41.5, 60.6], [36, 58]),
    "Supraglenoid tubercle": blob([40, 33.5], [43.5, 30.5], [48, 28.8], [50.5, 30.5], [50, 34], [45, 34.3], [41, 35.5]),
    "Infraglenoid tubercle": blob([35.3, 60], [39, 61], [43.5, 61.3], [42.5, 64.5], [39.5, 69], [36, 67], [34.8, 63]),
  },
  "joint-shoulder-head": {
    "Head of the humerus": cut([57, 15], [66, 15], [74.5, 19], [80, 29], [80, 41], [76, 49.5], [74.5, 48], [71.5, 41], [68, 34], [64.5, 24.5], [60, 19.5]),
    "Anatomical neck": blob([54.5, 16.5], [57, 16], [60.3, 19.5], [64.8, 24.5], [68.2, 34], [71.7, 41], [75, 48.5], [73, 51], [70.4, 49.5], [68, 43], [64.6, 35.5], [61.4, 26], [57.5, 20.5]),
  },
  "joint-shoulder-sc-ends": { "Sternal end of the clavicle": blob([48, 40], [49, 28], [60, 27], [66, 36], [68, 45], [62, 53], [57, 57.5], [50, 53]) },
  "joint-shoulder-ac-ends": {
    "Acromial end of the clavicle": blob([42, 42], [45, 33], [51, 26], [58, 25], [60, 36], [59, 48], [50, 51.5], [44, 47]),
    "Acromion": blob([26.5, 36], [30, 30], [37, 25.5], [42, 33], [41, 41], [48, 54], [41, 61], [33, 57], [28.5, 48]),
  },
  "joint-shoulder-cuff-front": { "Long head of biceps": cut([21, 14], [42, 14], [42.5, 25], [38, 21], [33, 20.6], [29.3, 24], [27.4, 35], [27, 62], [25.8, 64], [24, 76], [20, 101], [-1, 101], [17, 66], [21, 40]) },
  "joint-shoulder-cuff-back": { "Long head of triceps": cut([58, 47], [69.5, 47], [71, 56], [76, 69], [80.5, 84], [84.5, 101], [63, 101], [62, 75], [58, 58]) },
  "joint-shoulder-inside": {
    "Anchor of the long head of biceps": cut([35.4, 40.6], [42, 40.6], [41.5, 44.5], [36.2, 44.5]),
    "Superior glenohumeral ligament": cut([36, 26], [52, 26], [54, 32], [53, 36.3], [48, 36.4], [43, 37.8], [38, 38.5]),
    "Middle glenohumeral ligament": cut([43, 37.8], [48, 36.4], [53, 36.3], [54, 32], [62, 40], [60, 55], [55, 51], [50, 47.4], [43, 47.4]),
    "Inferior glenohumeral ligament": cut([43, 47.4], [50, 47.4], [55, 51], [58, 60], [56, 71], [43, 71]),
  },
  "joint-shoulder-pull": { "Triceps, long head": cut([53, 20], [58.5, 24], [63, 30], [66.5, 37], [68.6, 45], [69, 53], [68.5, 61], [69, 72], [62, 68], [57, 42], [54, 26]) },
  "joint-shoulder-blade": {
    "Trapezius, upper part": cut([20, 5], [45, 5], [54, 40], [50, 39.6], [38, 37.6], [26, 35.2]),
    "Trapezius, middle part": cut([26, 35.2], [38, 37.6], [50, 39.6], [54, 39.5], [74, 40], [74, 46], [57, 45.6], [44, 46.2], [35, 47.3], [26, 51.8]),
    "Trapezius, lower part": cut([26, 51.8], [35, 47.3], [44, 46.2], [57, 45.6], [62, 46], [60, 62], [34, 101], [24, 101]),
  },
  "joint-shoulder-blade-deep": {
    "Rhomboid minor": cut([13, 10], [20, 10], [43, 36], [42, 52], [38.5, 49.5], [32.5, 42.5], [22.5, 29], [17.5, 21.5], [13, 20]),
    "Rhomboid major": cut([13, 20], [17.5, 21.5], [22.5, 29], [32.5, 42.5], [38.5, 49.5], [42, 52], [54, 94], [40, 94], [13, 60]),
  },
  "joint-shoulder-side": { "Subclavius": ids(/^s:subclavius$/) },
  "joint-shoulder-front": {
    "Trapezoid ligament": cut([50, 22], [65.9, 22], [65.6, 30], [64.2, 41], [63, 46], [57, 46]),
    "Conoid ligament": cut([65.7, 26], [76, 26], [76, 36], [62, 51], [63.1, 46], [64.3, 41]),
  },
  /* ---------- knee ---------- */
  "joint-knee-bones": {
    "Medial epicondyle": blob([66.3, 31], [69, 28.3], [72.5, 29], [73, 36], [70, 39.6], [67, 38]),
    "Adductor tubercle": blob([66.3, 24.5], [68.5, 21.5], [71, 23.5], [72, 27.4], [69, 28], [67, 27]),
    "Lateral epicondyle": blob([27.5, 31], [30, 28], [34, 30.5], [34.5, 35.5], [31, 38.8], [28, 37]),
    "Medial condyle of the femur": blob([62.6, 40.5], [67, 40.5], [73, 40], [70, 47], [68, 52], [61, 52], [56.5, 50.5], [61, 46]),
    "Lateral condyle of the femur": blob([29, 41], [33, 40], [37.3, 39], [38, 43], [41, 48], [36, 49], [30, 48.5]),
    "Front of the patella": cut([36, 27], [64, 27], [64, 49.5], [36, 49.5]),
    "Apex of the patella": cut([36, 49.5], [64, 49.5], [64, 57], [36, 57]),
    "Medial condyle of the tibia": blob([51.5, 56], [57, 51.5], [66, 51], [70, 56], [67.5, 64.5], [61, 68], [54.5, 64]),
    "Lateral condyle of the tibia": blob([28, 58], [30.5, 50.5], [36, 49.5], [43, 51], [46, 56], [43.5, 63], [38, 66.5], [32.5, 64]),
    "Tibial tuberosity": blob([42.8, 74], [44.5, 69], [48, 67.5], [51.3, 70.5], [52, 76.5], [49.5, 82.5], [46, 82.5], [43.5, 79]),
    "Head of the fibula": blob([22, 66], [26, 57], [33, 57], [37, 71], [33, 75], [26.5, 76], [23, 72]),
    "Joint line": { cuts: [[[30.5, 47.8], [40.5, 48], [43.6, 51.4], [31, 51.2]], [[56, 50.6], [68.6, 49.6], [68.6, 52.8], [57, 52.2]]], on: /femur|tibia/, gap: true },
  },
  "joint-knee-femur": {
    "Lateral condyle": blob([27, 68], [33, 66.5], [40, 69], [48.7, 69.3], [48.5, 76], [42, 81.5], [35, 82.5], [27.5, 79]),
    "Medial condyle": blob([59.5, 74], [63, 68], [69, 64.5], [76, 65.5], [82.5, 66], [79.8, 79], [75, 85.5], [66, 86], [60.5, 80]),
    "Patellar groove": blob([32.5, 45], [36, 35.5], [45, 31], [55, 33], [63, 41], [67.5, 52], [66.5, 61], [60, 68.5], [53, 67.5], [47, 68.5], [39, 66.5], [33, 62]),
  },
  "joint-knee-tibia": {
    "Medial surface": blob([60.8, 24.5], [56, 19.5], [60.5, 16], [68, 17.5], [76, 24.5], [80, 34], [78.5, 40.5], [72, 41], [66, 37.5], [63, 31]),
    "Lateral surface": blob([27.5, 27], [36, 23.5], [45, 22.6], [47.6, 31], [46, 41], [40, 46.5], [31.5, 45], [26.8, 37]),
    "Intercondylar eminence": blob([45.8, 22.5], [48, 20], [53, 21.8], [60, 23.8], [61.8, 29], [57, 31.5], [51, 31], [48, 28.5]),
  },
  "joint-knee-front": {
    "Quadriceps tendon": cut([38, 8.5], [55, 10.5], [58, 42], [50, 47], [38, 43]),
    "Patellar ligament": cut([38, 52], [60, 52], [58, 91], [38, 91]),
    "LCL": ids(/^msk:lcl$/),
  },
  "joint-knee-back": {
    "Medial head of gastrocnemius": cut([15, 20], [49, 20], [48.8, 60], [49.6, 80], [49.8, 101], [15, 101]),
    "Lateral head of gastrocnemius": cut([49, 20], [85, 20], [85, 101], [49.8, 101], [49.6, 80], [48.8, 60]),
  },
  /* ---------- hip ---------- */
  "joint-hip-bones": {
    "Iliac crest": blob([33, 17], [34, 11], [38, 6], [44, 4.5], [51, 8], [56, 14.5], [58.5, 21.5], [55.6, 20], [52, 12.8], [47, 9.6], [42, 9], [39.3, 12], [37.4, 19]),
    "ASIS": blob([38, 26], [41, 23.5], [43.6, 26], [43.3, 30.5], [41.5, 33.5], [39, 30.5]),
    "AIIS": blob([43.5, 48], [45.5, 45.5], [48.5, 48.5], [50, 51.5], [47, 52.6], [44, 51]),
    "Head of the femur": blob([44.6, 54], [48, 50.5], [54, 52], [59.5, 61], [56, 67], [51.5, 69], [47.8, 64], [45, 58.5]),
    "Neck of the femur": blob([44.4, 54.5], [45.5, 59], [48, 64.5], [51.5, 69], [48.5, 74.5], [43, 70], [38.3, 63.5], [39.5, 61]),
    "Greater trochanter": blob([26.8, 69], [28.5, 62], [32.5, 58], [38, 59], [37.8, 62.3], [35, 65], [34, 70.5], [32.5, 76], [29, 73.5]),
    "Intertrochanteric line": blob([35.6, 65], [37.8, 63.8], [42.5, 70], [48.6, 75.5], [47.6, 79.5], [41.5, 74.6], [36.6, 69.5]),
    "Lesser trochanter": { ...blob([44.4, 80], [47, 78], [50, 82], [48.5, 87], [44.6, 86.5]), on: /femur/ },
    "Superior pubic ramus": blob([57.8, 57.5], [62, 53], [67, 56.5], [72, 60], [77, 61], [76, 66], [70.5, 65.2], [65, 62.9], [60, 62.4]),
    "Obturator foramen": { cuts: [[[59, 61], [72, 64], [72, 73.5], [59, 73.5]]], gap: true, on: /^$/ },
  },
  "joint-hip-behind": {
    "Greater sciatic notch": { blobs: [[[34, 38], [41, 38], [43, 45], [39, 53], [35, 56], [33, 50], [32, 44]]], gap: true, on: /^$/ },
    "Ischial spine": blob([33, 57], [35, 52.5], [38, 52], [40, 55], [38.5, 58.8], [35, 60]),
    "Ischial tuberosity": blob([30.5, 78], [34.5, 72], [38, 68], [43.5, 67.5], [46.5, 72], [44, 79.5], [37, 84.5], [32, 82.5]),
    "Intertrochanteric crest": blob([60.4, 63], [62, 60.5], [63.2, 65], [62.4, 71], [59.5, 78], [56.4, 84.5], [53.2, 83.5], [56, 77], [59.4, 70]),
  },
  "joint-hip-socket": {
    "Lunate surface": blob([28, 50], [28.6, 40], [31, 33], [36, 27.5], [42, 25], [50, 26], [57, 32], [61, 38], [64, 46], [63.5, 55], [60.5, 60], [56.5, 57], [58, 49], [54, 41.5], [48, 39.3], [41, 42.5], [37.8, 48], [38, 55], [39.3, 62], [38.5, 68], [33, 66], [29.5, 59]),
    "Acetabular fossa": blob([41, 42.5], [48, 39.3], [54, 41.5], [58, 49], [56.5, 57], [51.5, 60.5], [47, 64.5], [41, 67.8], [39.3, 62], [38, 55], [37.8, 48]),
    "Acetabular notch": blob([41, 68], [46, 64], [51, 60], [57, 58.5], [57, 61.5], [51, 65.5], [45.5, 71.5], [42, 72]),
  },
  "joint-hip-ball": {
    "Head": blob([42, 30], [45, 23], [51, 17.5], [58, 15.5], [66, 18], [72, 27], [74.5, 39], [70.5, 49.5], [64, 54.8], [57.5, 52.5], [50, 47], [45, 42], [41.5, 36]),
    "Neck": blob([38.5, 40.5], [41.5, 36], [45, 42], [50, 47], [57.5, 52.5], [63, 55.5], [59, 61], [51, 61], [43, 56.5], [36.8, 49], [36.5, 43.6]),
  },
  "joint-hip-capsule": {
    "Rim of the socket": blob([40.5, 28], [43, 24.5], [48, 26.5], [54, 29.5], [60, 32], [65, 40], [67.5, 50], [64.7, 51], [62.8, 43], [59.5, 38], [54, 34.8], [48, 32], [42, 30.5]),
    "Base of the neck": blob([30, 52], [33.5, 48.5], [37, 51], [37.5, 54.5], [34, 56]),
    "Intertrochanteric line": { blobs: [[[34.5, 55.8], [38, 55], [43, 59], [48, 65], [50.4, 73], [48, 74.5], [45.4, 68], [40.5, 62.5], [35, 59]]], on: /capsule|femur/ },
    "Near the lesser trochanter": blob([47, 76], [50, 73.4], [55, 74.5], [57, 77.5], [52, 81], [47.4, 81.5]),
  },
  "joint-hip-inside": { "Transverse acetabular ligament": cut([32, 71.2], [38, 68.4], [45, 68.8], [47, 62], [57, 60], [63, 60.5], [62, 68], [54, 75], [32, 74]) },
  "joint-hip-ligs-front": {
    "Iliofemoral ligament, lateral arm": cut([28, 24], [49, 24], [47.2, 42], [38, 66], [28, 60]),
    "Iliofemoral ligament, medial arm": cut([49, 24], [55, 24], [55, 60], [49, 84], [43, 84], [44, 70], [47.2, 42]),
  },
  "joint-hip-blood": {
    "External iliac artery": { ids: /^s:external-iliac-artery$/, cuts: [[[55, -1], [80, -1], [80, 24], [55, 22]]], on: /femoral-artery/ },
    "Femoral artery": ids(/^s:femoral-artery$/),
  },
  "joint-hip-blood-back": { "Medial circumflex femoral artery": ids(/medial-circumflex/) },
  "joint-hip-nerves": { "Obturator nerve": ids(/obturator/) },
  "joint-hip-nerves-back": { "Nerve to quadratus femoris": ids(/nerve-to-quadratus/) },
  /* ---------- wrist ---------- */
  "joint-wrist-ends": {
    "Scaphoid fossa": blob([71.3, 58], [72, 46.5], [76, 43], [84, 49], [94, 57.5], [96, 62], [90, 68.5], [79, 73], [71.2, 76]),
    "Lunate fossa": blob([54.5, 46.5], [62, 45.5], [71.8, 46], [71.2, 58], [71, 76], [62, 80], [56, 75], [53.8, 66]),
    "Head of the ulna": blob([33.3, 56], [37, 52], [43, 50], [49, 50.5], [52, 57], [51, 68], [46, 75], [40, 75], [36, 67]),
    "Ulnar styloid": blob([29.5, 50], [32, 43], [36, 38.5], [40, 42], [43, 48], [39, 51.4], [33.5, 54]),
  },
  "joint-wrist-disc": { "Head of the ulna": blob([34, 57], [38, 51], [46, 58], [54.5, 67], [52, 77], [46, 81], [39.5, 79], [35, 68]) },
  "joint-wrist-tunnel": {
    "Finger flexor tendons": ids(/flexor-digitorum/),
    "Median nerve": ids(/median/),
    "Ulnar nerve": ids(/ulnar-nerve|branch-ulnar|branches-ulnar/),
  },
  "joint-wrist-tunnels-back": {
    "Abductor pollicis longus and extensor pollicis brevis": ids(/abductor-pollicis-longus|extensor-pollicis-brevis/),
    "Extensor carpi radialis longus and brevis": ids(/extensor-carpi-radialis/),
    "Extensor digitorum and extensor indicis": ids(/extensor-(digitorum|indicis)/),
  },
  /* ---------- hand ---------- */
  "joint-hand-joints": {
    "Distal interphalangeal joint": { dabs: [[27.5, 20, 2.7], [44, 15.8, 2.9], [58, 19.6, 2.7], [72.6, 27.8, 2.6]], on: /./ },
    "Proximal interphalangeal joint": { dabs: [[30, 26.8, 3.5], [45.5, 25.8, 3.7], [59, 29.3, 3.5], [72, 35.8, 3.3]], on: /./ },
    "Metacarpophalangeal joint": { dabs: [[37, 45.2, 5], [49, 45.8, 5], [60, 48, 4.6], [70, 51.6, 4.4]], on: /./ },
    "Interphalangeal joint of the thumb": { dabs: [[22.5, 53, 3.4]], on: /./ },
    "Metacarpophalangeal joint of the thumb": { dabs: [[27.2, 67.5, 4.4]], on: /./ },
    "Carpometacarpal joint of the thumb": { dabs: [[41, 86.6, 4.2]], on: /metacarpals|trapezium/ },
    "Carpometacarpal joints of the fingers": { cuts: [[[43.5, 77.5], [70, 77.5], [70, 83.5], [57, 84], [50, 85], [43.5, 85]]], on: /metacarpals|trapezoid|capitate|hamate/ },
  },
  "joint-hand-bones": {
    "Distal phalanx": { cuts: [[[19, 14], [29, 14], [29, 22.8], [19, 23.6]], [[36, 6], [45, 6], [45, 13.4], [40, 14], [36, 13]], [[53, -1], [63, -1], [63, 9], [57, 9.8], [53, 8.5]], [[72, 5], [83, 5], [80, 16.5], [77, 15.6], [72, 13.8]]] },
    "Middle phalanx": { cuts: [[[19, 23.6], [29, 22.8], [31, 31.6], [29, 33.8], [22, 34.2]], [[36, 13], [40, 14], [45, 13.4], [45, 25.6], [36, 26.2]], [[50, 8.5], [57, 9.8], [63, 9], [60, 22.7], [50, 22.4]], [[72, 13.8], [77, 15.6], [80, 16.5], [76, 25.6], [70, 25], [66, 22.6]]] },
    "Proximal phalanx": { cuts: [[[22, 34.4], [29, 33.8], [32, 32], [35, 48], [32, 49.5], [24, 50]], [[35, 26.2], [46, 26], [46, 45], [40, 46.1], [35, 45.5]], [[46, 22.6], [60, 22.8], [57, 43.6], [51, 43.9], [46, 43]], [[66, 23.4], [70, 25.1], [76, 25.8], [69, 42.8], [62, 42.4], [58, 40.5]], [[76, 49.2], [80, 53], [85, 53], [78, 66.8], [73, 65], [69, 61]]] },
    "Head of a metacarpal": { cuts: [[[26, 49.5], [36, 48.5], [36, 53.5], [26, 54]], [[35, 45.5], [45, 45.5], [45, 50.6], [35, 50.6]], [[46, 43], [57, 43], [56, 49.8], [46, 49.5]], [[57, 40.5], [69, 42.5], [67, 49], [56, 47.8]]] },
    "Base of a metacarpal": { cuts: [[[31, 70.5], [40, 69.5], [40.5, 77], [31, 77]], [[39.2, 70], [44, 70], [44, 76], [39.5, 76]], [[43, 69.5], [51, 69.5], [49.5, 76], [43, 76]], [[49, 69.8], [59, 69.8], [58, 74.8], [54, 76], [48, 76]]] },
    "First metacarpal": cut([67, 61], [73, 65], [79, 66.5], [77, 71], [64, 82], [53, 80], [55, 74.8], [60, 73]),
    "Distal phalanx of the thumb": cut([76, 39], [89, 39], [86, 53], [81, 53.2], [76, 49.2]),
  },
  "joint-hand-knuckle": { "Collateral ligaments": ids(/^hand:mcp-side/) },
  "joint-hand-pulleys": Object.fromEntries([1, 2, 3, 4, 5].map((n) => [`A${n}`, ids(new RegExp(`^hand:a${n}-`))])),
  "joint-hand-sleeves": { "Sheath of flexor pollicis longus": ids(/sheath-fpl/) },
  "joint-hand-long-back": { "Extensors and long abductor of the thumb": ids(/pollicis/) },
  "joint-hand-small-palm": {
    "Abductor pollicis brevis and flexor pollicis brevis": ids(/pollicis-brevis/),
    "Abductor digiti minimi and flexor digiti minimi": ids(/digiti-minimi-hand/),
  },
  "joint-hand-nerves": { "Ulnar nerve": ids(/ulnar-nerve|superficial-branch-ulnar/), "Deep branch of the ulnar nerve": ids(/deep-branch-ulnar/), "Digital nerves": ids(/digital-branches/) },
};
