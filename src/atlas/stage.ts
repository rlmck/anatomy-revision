import type { Place } from "./anatomy";
import { jointById, viewOfJoint } from "./joints";
import { ANGLES } from "./looks";
import { landmarkById, type Pack, type Structure } from "./structures";
import { type View, Viewer } from "./viewer";

/** There's one viewer, moved to wherever it's needed: phones allow few, and what it has loaded is worth keeping. */
let viewer: Viewer | null = null;
export const WHOLE: View = { at: [0, 0.862, 0], r: 0.9, az: 0, el: 0, wide: 0.62 };

export function takeViewer(host: HTMLElement): Viewer | null {
  if (!viewer) {
    const canvas = document.createElement("canvas");
    canvas.className = "gl";
    try {
      viewer = new Viewer(canvas, WHOLE, matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (e) {
      console.warn("3D isn't available", e);
      return null;
    }
    // Phones take the graphics memory back from an app left in the background.
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      viewer?.dispose();
      viewer = null;
      canvas.remove();
      lost?.();
    });
  }
  host.prepend(viewer.canvas);
  viewer.theme();
  return viewer;
}
// The figure's colours are read from the page, so they're read again when the phone goes dark or light.
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => viewer?.theme());

let lost: (() => void) | null = null;
export const onLost = (fn: (() => void) | null) => {
  lost = fn;
};

/** What to frame for some structures, looked at from their best side. */
export function viewOf(id: string, parts: readonly Structure[], place: Place | null): View {
  if (CLOSE[id]) return CLOSE[id];
  const joint = jointById.get(id);
  if (joint) return viewOfJoint(joint);
  const [head, ...rest] = parts;
  const boxes = head!.all && rest.every((p) => p.whole) ? [head!.all] : parts.map((p) => p.at[(["heart", "lungs", "brain"] as Pack[]).find((k) => place?.packs.includes(k) && p.at[k]) ?? (Object.keys(p.at) as Pack[])[0]!]!);
  const lo = [0, 1, 2].map((k) => Math.min(...boxes.map((b) => b[k]! - b[3] * 0.8)));
  const hi = [0, 1, 2].map((k) => Math.max(...boxes.map((b) => b[k]! + b[3] * 0.8)));
  const r = boxes.length === 1 ? boxes[0]![3] : Math.hypot(hi[0]! - lo[0]!, hi[1]! - lo[1]!, hi[2]! - lo[2]!) / 2;
  const az = ANGLES[parts[0]!.id]?.az ?? place?.az ?? 0;
  const organ = place && !place.packs.includes("body") && place.r < 0.5;
  // An organ stays put and the part lights up in it. A muscle fills the picture.
  return { at: [0, 1, 2].map((k) => (lo[k]! + hi[k]!) / 2) as View["at"], r: Math.min(0.92, Math.max(organ ? place.r * 0.85 : 0.055, r * 1.18)), az, el: ANGLES[parts[0]!.id]?.el ?? (organ ? (place.el ?? 0) : 0) };
}

/** Bumps that another bone would hide from straight in front, looked at from where the books show them. */
const MARK_AZ: Record<string, number> = { "msk:medial-epicondyle": 0, "msk:lateral-epicondyle": 0, "msk:pubis": 0, "msk:ischium": 180, "msk:ischial-tuberosity": 180, "msk:ilium": -30, "msk:medial-malleolus": 0, "msk:glenoid-fossa": -75, "msk:acetabulum": -65, "msk:coracoid-process": -10, "msk:asis": -15, "msk:greater-tubercle": -35, "msk:acromion": -150 };
/** Bones that sit in front of a socket. */
export const MARK_CLEAR: Record<string, readonly string[]> = { "msk:glenoid-fossa": ["msk:humerus"], "msk:acetabulum": ["msk:femur"], "s:head-of-femur": ["msk:hip-bone"], "s:subscapular-fossa": ["msk:true-ribs", "msk:false-ribs", "s:costal-cartilages"] };
/** Cards about where bones meet are shown close up, not at the size of the bones. */
export const CLOSE: Record<string, View> = {
  "msk:glenohumeral-joint": { at: [-0.155, 1.375, -0.025], r: 0.075, az: 0, el: 0 },
  "msk:acromioclavicular-joint": { at: [-0.155, 1.41, -0.03], r: 0.06, az: -20, el: 25 },
  "msk:hip-joint": { at: [-0.085, 0.86, 0], r: 0.1, az: -10, el: 0 },
  "msk:knee-joint": { at: [-0.075, 0.44, -0.02], r: 0.09, az: -20, el: 0 },
  "msk:patellofemoral-joint": { at: [-0.08, 0.45, 0], r: 0.07, az: -60, el: 0 },
  "msk:talocrural-joint": { at: [-0.077, 0.09, -0.03], r: 0.07, az: -12, el: 0 },
  "msk:subtalar-joint": { at: [-0.078, 0.055, -0.035], r: 0.06, az: -90, el: 0 },
  "msk:carpal-tunnel": { at: [-0.262, 0.84, 0.03], r: 0.075, az: 0, el: 0 },
  "msk:atfl": { at: [-0.096, 0.066, -0.037], r: 0.042, az: -62, el: 0 },
  "msk:plantar-fascia": { at: [-0.085, 0.02, 0.005], r: 0.13, az: 180, el: -78 },
  "msk:pes-anserinus": { at: [-0.068, 0.41, -0.01], r: 0.1, az: 40, el: 0 },
  "msk:medial-longitudinal-arch": { at: [-0.08, 0.055, 0.02], r: 0.12, az: 35, el: 8 },
  "msk:spring-ligament": { at: [-0.0667, 0.0512, -0.0197], r: 0.045, az: 40, el: -35 },
  "cardio:pulmonary-vein": { at: [0.01, 1.3, 0], r: 0.085, az: 180, el: 0 },
  "msk:multifidus": { at: [0, 1.03, -0.05], r: 0.15, az: 180, el: 0 },
  "msk:intervertebral-disc": { at: [0, 1.04, -0.03], r: 0.09, az: -60, el: 0 },
  "neuro:spinal-cord": { at: [0, 1.34, -0.05], r: 0.2, az: 180, el: 0 },
  "cardio:epiglottis": { at: [0, 1.49, 0.02], r: 0.045, az: -60, el: 0 },
  "neuro:cauda-equina": { at: [0, 1.02, -0.05], r: 0.13, az: 180, el: 0 },
  "neuro:dorsal-root": { at: [0, 1.2, -0.05], r: 0.055, az: 160, el: 0 },
  "neuro:ventral-root": { at: [0, 1.2, -0.05], r: 0.055, az: -25, el: 0 },
  "neuro:central-nervous-system": { at: [0, 1.4, -0.03], r: 0.32, az: -90, el: 0 },
  "neuro:peripheral-nervous-system": { at: [0, 1.0, 0], r: 0.62, az: 180, el: 0 },
  "neuro:accessory-nerve": { at: [-0.04, 1.47, -0.03], r: 0.14, az: -100, el: 0 },
  "neuro:vagus-nerve": { at: [0, 1.38, 0], r: 0.24, az: -35, el: 0 },
  "neuro:vestibulocochlear-nerve": { at: [-0.0143, 1.5793, -0.0104], r: 0.028, az: -70, el: -5 },
  ...Object.fromEntries(["neuro:midbrain", "neuro:pons", "neuro:hypothalamus"].map((id) => [id, { at: [0, 1.6, -0.01] as View["at"], r: 0.075, az: -90, el: 0 }])),
  ...Object.fromEntries(["neuro:trochlear-nerve", "neuro:abducens-nerve"].map((id) => [id, { at: [-0.012, 1.597, 0.014] as View["at"], r: 0.06, az: -60, el: 0 }])),
  "neuro:lumbar-plexus": { at: [-0.04, 0.93, 0], r: 0.22, az: 0, el: 0 },
  "neuro:sacral-plexus": { at: [-0.04, 0.86, 0], r: 0.2, az: 180, el: 0 },
  ...Object.fromEntries(["neuro:optic-nerve", "neuro:oculomotor-nerve"].map((id) => [id, { at: [-0.01, 1.602, 0.012] as View["at"], r: 0.07, az: -60, el: -12 }])),
  ...Object.fromEntries(["neuro:trigeminal-nerve", "neuro:facial-nerve", "neuro:hypoglossal-nerve"].map((id) => [id, { at: [-0.01, 1.575, 0.03] as View["at"], r: 0.09, az: -60, el: 0 }])),
};

/** Where the pointer goes when the middle of the biggest part would be the wrong place, such as a joint. Each was checked against a labelled plate. */
export const POINTER: Record<string, [number, number, number]> = {
  "msk:sternoclavicular-joint": [-0.0183, 1.3944, 0.045],
  "msk:acromioclavicular-joint": [-0.1503, 1.4148, -0.0377],
  "msk:hip-joint": [-0.079, 0.869, 0.012],
  "msk:knee-joint": [-0.063, 0.432, -0.01],
  "msk:patellofemoral-joint": [-0.085, 0.447, -0.002],
  "msk:glenohumeral-joint": [-0.1445, 1.378, -0.02],
  "msk:talocrural-joint": [-0.076, 0.0825, -0.025],
  "msk:subtalar-joint": [-0.085, 0.053, -0.045],
  "msk:wrist-flexors": [-0.222, 1.02, 0],
  "msk:carpal-tunnel": [-0.2567, 0.852, 0.035],
  "msk:pes-anserinus": [-0.0605, 0.376, -0.012],
  "msk:medial-longitudinal-arch": [-0.066, 0.05, 0.0],
  "msk:trapezius": [-0.07, 1.37, -0.1],
  "msk:external-oblique": [-0.105, 1.06, 0.05],
  "msk:internal-oblique": [-0.095, 1.03, 0.06],
  "msk:transversus-abdominis": [-0.1, 1.05, 0.05],
  "cardio:radial-pulse": [-0.279, 0.872, 0.022],
  "neuro:lumbar-plexus": [-0.045, 1.0, -0.02],
  "neuro:optic-nerve": [-0.012, 1.596, 0.047],
  "neuro:facial-nerve": [-0.031, 1.565, -0.0066],
  "neuro:radial-nerve": [-0.21, 1.25, -0.045],
};

export function viewOfMark(id: string): View | null {
  const m = landmarkById.get(id);
  if (!m) return null;
  // From straight in front of the bump, but never from above or below.
  const az = MARK_AZ[id] ?? Math.round((Math.atan2(m.n[0], m.n[2]) * 180) / Math.PI / 15) * 15;
  return { at: m.at, r: 0.09, az, el: id in MARK_AZ ? 0 : Math.max(-10, Math.min(25, Math.round(m.n[1] * 40))) };
}
