import { placeById } from "./anatomy";
import { look, NONE } from "./looks";
import type { Pack, Structure } from "./structures";
import type { Look, Role, View } from "./viewer";

/** How each Label it picture is taken. The still pictures and the live 3D both use these, so one can turn into the other. src/label.ts says what each one shows. */
export interface LabelView {
  view: View;
  look: (s: Structure, role: Role, pack: Pack) => Look;
  /** Draws a single leg or arm. */
  halve: boolean;
}
export const LABELS: Record<string, LabelView> = {};
/** `one` draws a single leg, and `under` leaves out whatever is centred above that height, for looking up at the sole. `arm` draws one arm and nothing else. */
const label = (id: string, view: Partial<View> & Pick<View, "at" | "r">, layer: number, off: RegExp = /capsule/, { one = false, under = 9, arm = false } = {}) => {
  const plain = look({ place: placeById.get("shoulder")!, layer, on: NONE, parts: [], mode: "place", nerveIds: [] });
  LABELS[id] = { view: { az: 0, el: 0, ...view }, halve: one, look: (s, role, pack) => (pack !== "body" || off.test(s.id) || (s.at.body && s.at.body[1] > under) || /interosseous-membrane-of-forearm/.test(s.id) || (s.at.body && (arm ? Math.abs(s.at.body[0]) < 0.15 : view.at[1] < 1 && Math.abs(s.at.body[0]) > 0.19)) ? { solid: 0 } : plain(s, role, pack)) };
};
/** These straps hide most of the sacrum from behind, so a tap on it came out as a ligament. */
const SI = /sacro-iliac-ligament/;
const off = (...all: RegExp[]) => new RegExp([/capsule/, ...all].map((r) => r.source).join("|"));
const SHOULDER: [number, number, number] = [-0.115, 1.335, -0.02];
label("l1", { at: SHOULDER, r: 0.17, az: 180 }, 1);
label("l2", { at: [-0.105, 1.355, -0.02], r: 0.15, az: 180 }, 2);
label("l3", { at: SHOULDER, r: 0.17, az: 0 }, 1);
label("l4", { at: [-0.13, 1.35, -0.02], r: 0.12, az: -8 }, 3, /ribs|sternum|costal|intercostal|transversus|thoracic-vert|supraspinous|ligamenta|disc|intervertebral|levatores|rotatores|multifidus|semispinalis|diaphragm|longus-col|scalenes|splenius/);
label("l5", { at: [-0.15, 1.34, -0.02], r: 0.2, az: -90 }, 1);
label("l6", { at: [-0.12, 1.36, -0.02], r: 0.13, az: 180 }, 4);
label("l7", { at: [-0.11, 1.36, -0.02], r: 0.13, az: 0 }, 4);
label("t1", { at: [-0.09, 0.7, 0], r: 0.25, az: 0 }, 1);
label("t2", { at: [-0.09, 0.73, 0], r: 0.26, az: 180 }, 1);
label("t3", { at: [-0.095, 0.86, 0], r: 0.13, az: 180 }, 2, off(SI));
label("t4", { at: [-0.095, 0.86, 0], r: 0.13, az: 180 }, 3, off(SI));
label("t5", { at: [-0.1, 0.75, 0], r: 0.27, az: -90 }, 1);
label("t6", { at: [-0.08, 0.8, 0], r: 0.21, az: 0 }, 4, off(SI));
label("t7", { at: [-0.08, 0.84, 0], r: 0.17, az: 180 }, 4, off(SI));
const ONE = { one: true };
const STRAPS = /capsule|retinaculum/;
label("k1", { at: [-0.085, 0.475, 0], r: 0.16, az: 0 }, 1, STRAPS, ONE);
label("k2", { at: [-0.085, 0.475, 0], r: 0.16, az: 180 }, 1, STRAPS, ONE);
label("k3", { at: [-0.085, 0.435, 0], r: 0.075, az: 0 }, 4, STRAPS, ONE);
label("k4", { at: [-0.085, 0.435, 0], r: 0.07, az: 180 }, 4, STRAPS, ONE);
label("k5", { at: [-0.085, 0.475, 0], r: 0.16, az: -90 }, 1, STRAPS, ONE);
label("k6", { at: [-0.085, 0.475, 0], r: 0.16, az: 90 }, 1, STRAPS, ONE);
label("a1", { at: [-0.09, 0.22, 0.02], r: 0.23, az: -14 }, 1, STRAPS, ONE);
label("a2", { at: [-0.085, 0.22, 0], r: 0.23, az: -142 }, 1, STRAPS, ONE);
label("a3", { at: [-0.085, 0.22, 0.03], r: 0.23, az: -90 }, 1, STRAPS, ONE);
label("a4", { at: [-0.085, 0.24, 0], r: 0.22, az: 180 }, 3, STRAPS, ONE);
label("a5", { at: [-0.085, 0.06, 0.02], r: 0.108, az: -90 }, 4, STRAPS, ONE);
label("a6", { at: [-0.085, 0.06, 0.02], r: 0.112, az: 90 }, 4, STRAPS, ONE);
label("a7", { at: [-0.095, 0.02, 0.03], r: 0.13, az: 180, el: -80 }, 1, STRAPS, { one: true, under: 0.13 });
const ARM = { one: true, arm: true };
const PALM = /capsule|retinaculum|palmar-aponeurosis|superficial-transverse|fibrous-sheath/;
label("h1", { at: [-0.2, 1.12, 0], r: 0.17, az: 0 }, 1, STRAPS, ARM);
label("h2", { at: [-0.2, 1.12, 0], r: 0.17, az: 180 }, 1, STRAPS, ARM);
label("h3", { at: [-0.245, 0.925, 0], r: 0.155, az: 0 }, 1, PALM, ARM);
label("h4", { at: [-0.225, 1.04, 0], r: 0.11, az: -110 }, 3, STRAPS, ARM);
label("h5", { at: [-0.272, 0.8, 0.02], r: 0.115, az: 0 }, 4, STRAPS, ARM);
label("h6", { at: [-0.215, 1.07, 0], r: 0.09, az: 180 }, 4, STRAPS, ARM);
label("h7", { at: [-0.215, 1.07, 0], r: 0.09, az: 35 }, 4, STRAPS, ARM);
label("p1", { at: [0, 0.91, 0], r: 0.17, az: 0 }, 4, off(SI));
label("p2", { at: [0, 0.91, 0], r: 0.17, az: 180 }, 4, off(SI));
label("p3", { at: [-0.03, 0.96, 0], r: 0.19, az: 0 }, 3, /capsule|abdominis|oblique|pyramidalis|costal|diaphragm|intercostal|transversus|inguinal/);
label("p4", { at: [-0.08, 0.9, 0], r: 0.135, az: -90 }, 4, off(SI, /capsule|femur|femoral-lig|sacrotuberous|sacrospinous/));
label("p5", { at: [0, 0.88, 0], r: 0.14, az: 180, el: -70 }, 3, off(SI, /capsule/), { under: 1 });
label("p6", { at: [-0.09, 0.88, 0], r: 0.16, az: -90 }, 2, /capsule|abdominis|oblique|pyramidalis/);
label("p7", { at: [-0.09, 0.88, 0], r: 0.16, az: -90 }, 3, off(SI, /capsule|abdominis|oblique|pyramidalis/));
