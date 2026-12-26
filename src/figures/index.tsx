import type { ComponentChildren, ComponentType } from "preact";
import { useState } from "preact/hooks";
import { cardById } from "../content";
import { Mover } from "../Mover";
import { pictures, Plate, plateUrl } from "../Plate";

/** `at` is the step being explained. Without one, the drawing shows everything and can be explored by itself. */
type Drawing = ComponentType<{ at?: number }>;
const on = (yes: boolean) => (yes ? "on" : "off");
const Words = ({ x, y, children, end, mid, strong }: { x: number; y: number; children: ComponentChildren; end?: boolean; mid?: boolean; strong?: boolean }) => (
  <text x={x} y={y} text-anchor={end ? "end" : mid ? "middle" : undefined} class={strong ? "strong" : undefined}>
    {children}
  </text>
);
/** A line that a signal, or blood, runs along. */
const Flow = ({ d, kind, live, show = true }: { d: string; kind: string; live: boolean; show?: boolean }) => (
  <g class={`flow ${kind} ${on(show)}`}>
    <path d={d} />
    {live && <path class="pulse" pathLength={100} d={d} />}
  </g>
);
function Chips<T extends string>({ label, all, value, pick }: { label: string; all: readonly (readonly [T, string])[]; value: T; pick: (v: T) => void }) {
  return (
    <div class="picks-row" role="group" aria-label={label}>
      {all.map(([id, name]) => (
        <button type="button" key={id} aria-pressed={id === value} onClick={() => pick(id)}>
          {name}
        </button>
      ))}
    </div>
  );
}

/* ---------- foundations ---------- */

const PAIRS = [
  ["flexion", "Flexion, extension"],
  ["abduction", "Abduction, adduction"],
  ["rotation", "Rotation"],
  ["lateral-flexion", "Lateral flexion"],
  ["circumduction", "Circumduction"],
  ["pronation", "Pronation, supination"],
  ["opposition", "Opposition"],
  ["dorsiflexion", "Dorsiflexion, plantarflexion"],
  ["inversion", "Inversion, eversion"],
  ["elevation", "Elevation, depression"],
  ["protraction", "Protraction, retraction"],
] as const;
function Movements() {
  const [id, setId] = useState<(typeof PAIRS)[number][0]>("flexion");
  return (
    <>
      <h2>Every movement, moving</h2>
      <Mover key={id} id={id} label={PAIRS.find((p) => p[0] === id)![1]} />
      <Chips label="Movement" all={PAIRS} value={id} pick={setId} />
    </>
  );
}

const RANGES = {
  active: { card: "found:active-range-of-motion", to: 62, t: "They move it. This stiff joint stops early." },
  passive: { card: "found:passive-range-of-motion", to: 104, t: "You move the same joint, and it goes further. That points to a muscle or tendon problem, not the joint itself." },
  hyper: { card: "found:hypermobility", to: 142, t: "The joint goes past the normal range." },
  contracture: { card: "found:contracture", to: 40, t: "Tightened tissue stops it, whoever does the moving." },
} as const;
type Range = keyof typeof RANGES;
function RangeDial() {
  const [which, setWhich] = useState<Range>("active");
  const { to, t } = RANGES[which];
  const at = (deg: number, r: number) => [70 + r * Math.cos((deg * Math.PI) / 180), 214 - r * Math.sin((deg * Math.PI) / 180)].map((n) => n.toFixed(1)).join(" ");
  const wedge = (from: number, until: number, r: number) => `M70 214 L${at(from, r)} A${r} ${r} 0 0 0 ${at(until, r)} Z`;
  return (
    <>
      <h2>How far does it go?</h2>
      <svg viewBox="-60 -10 360 262" role="img" aria-label={`A joint bending. ${t}`}>
        <path class="band" d={wedge(0, 120, 190)} />
        <Words x={203} y={62} strong>
          Normal
        </Words>
        <Words x={203} y={80}>range</Words>
        <g class="swept" key={which}>
          <path d={wedge(0, to, 150)} />
        </g>
        <path class="bone" d="M-50 214 H70" />
        <g class="lever" style={{ transform: `rotate(${-to}deg)` }}>
          <path class="bone" d="M70 214 H214" />
        </g>
        <circle class="hub" cx="70" cy="214" r="13" />
      </svg>
      <p class="says" aria-live="polite">
        {t}
      </p>
      <Chips label="Kind of range" all={(Object.keys(RANGES) as Range[]).map((k) => [k, k === "active" ? "Active" : k === "passive" ? "Passive" : cardById.get(RANGES[k].card)!.term] as const)} value={which} pick={setWhich} />
    </>
  );
}

/* ---------- joints and muscle ---------- */

const TISSUES = ["msk:hyaline-cartilage", "msk:synovial-fluid", "msk:joint-capsule", "msk:ligament", "msk:tendon", "msk:bursa"] as const;
function JointSection() {
  const [id, setId] = useState<(typeof TISSUES)[number]>("msk:hyaline-cartilage");
  const c = (x: (typeof TISSUES)[number]) => on(x === id);
  const upper = "M142 -6 V84 C140 106 122 120 122 142 C122 160 150 168 180 168 C210 168 238 160 238 142 C238 120 220 106 218 84 V-6 Z";
  const lower = "M144 336 V256 C142 236 124 226 124 206 C124 191 150 186 180 187 C210 186 236 191 236 206 C236 226 220 236 218 256 V336 Z";
  return (
    <>
      <h2>Inside a synovial joint</h2>
      <svg viewBox="0 0 360 330" role="img" aria-label="A joint cut in half: two bone ends capped with cartilage, inside a capsule filled with fluid. A ligament runs outside it on one side, and a tendon with a bursa beneath it on the other.">
        <g class={`muscle ${c("msk:tendon")}`}>
          <path class="belly" d="M52 -6 C44 24 54 58 74 82 L88 80 C102 56 106 22 100 -6 Z" />
          <path class="tendon" d="M80 76 C62 130 60 196 84 230 C98 250 120 262 146 272" />
        </g>
        <path class={`fluid ${c("msk:synovial-fluid")}`} d="M126 112 C98 140 98 210 128 240 H232 C262 210 262 140 234 112 Z" />
        <path class="bony" d={upper} />
        <path class="bony" d={lower} />
        <g class={`gristle ${c("msk:hyaline-cartilage")}`}>
          <path d="M124 147 C128 162 152 168 180 168 C208 168 232 162 236 147" />
          <path d="M126 203 C130 191 152 186 180 187 C208 186 230 191 234 203" />
        </g>
        <g class={`capsule ${c("msk:joint-capsule")}`}>
          <path d="M136 102 C94 136 94 214 136 250" />
          <path d="M224 102 C266 136 266 214 224 250" />
        </g>
        <path class={`band-l ${c("msk:ligament")}`} d="M222 82 C290 122 290 230 222 270" />
        <ellipse class={`sac ${c("msk:bursa")}`} cx="84" cy="164" rx="8" ry="36" />
      </svg>
      <p class="says" aria-live="polite">
        <b>{cardById.get(id)!.term}.</b> {cardById.get(id)!.definition}.
      </p>
      <Chips label="Part of the joint" all={TISSUES.map((x) => [x, cardById.get(x)!.term] as const)} value={id} pick={setId} />
    </>
  );
}

function Fibres() {
  const [k, setK] = useState(0);
  const z = 150 - k * 36;
  const rows = [30, 62, 94, 126];
  return (
    <>
      <h2>What shortens inside a muscle</h2>
      <svg viewBox="0 0 360 214" role="img" aria-label="One sarcomere: thin actin filaments reaching in from each end, and thick myosin filaments in the middle, sliding past each other.">
        {rows.map((y) => (
          <g class="actin" key={y}>
            <path d={`M${180 - z} ${y} h110`} />
            <path d={`M${180 + z} ${y} h-110`} />
          </g>
        ))}
        {[46, 78, 110].map((y) => (
          <g class="myosin" key={y}>
            <path d={`M105 ${y} H255`} />
            {[-1, 1].map((s) => [28, 42, 56, 70].map((x) => <path class="head" key={s * x} d={`M${180 + s * x} ${y} l${s * 5} -8 m${s * -5} 8 l${s * 5} 8`} />))}
          </g>
        ))}
        <path class="disc" d={`M${180 - z} 16 V140`} />
        <path class="disc" d={`M${180 + z} 16 V140`} />
        <path class="rule" d={`M${180 - z} 158 v10 H${180 + z} v-10`} />
        <Words x={180} y={186} mid strong>
          One sarcomere
        </Words>
        <Words x={4} y={208}>
          <tspan class="actin-t">Thin: actin</tspan>
        </Words>
        <Words x={356} y={208} end>
          <tspan class="myosin-t">Thick: myosin</tspan>
        </Words>
      </svg>
      <label class="slide">
        <span>The filaments slide past each other, and the unit gets shorter.</span>
        <input type="range" min="0" max="100" value={k * 100} onInput={(e) => setK(Number(e.currentTarget.value) / 100)} aria-label="Shorten the sarcomere" />
        <span class="ends" aria-hidden="true">
          <span>Relaxed</span>
          <span>Shortened</span>
        </span>
      </label>
    </>
  );
}

/* ---------- nerves ---------- */

function Neuron({ at }: { at?: number }) {
  const axon = "M98 92 C150 112 196 52 252 66 C318 82 334 140 292 186";
  return (
    <svg viewBox="0 0 360 300" role="img" aria-label="A motor neuron: dendrites, a cell body, a long axon wrapped in myelin, and its end on a muscle fibre.">
      <g class={`cell ${on(at === undefined || at === 0)}`}>
        <path class="branches" d="M66 78 C52 58 44 44 26 38 M52 62 C54 44 58 32 52 14 M56 92 C36 94 24 88 8 94 M36 93 C28 104 20 110 12 124 M66 106 C58 126 46 134 40 152 M56 124 C62 138 66 146 64 162 M82 74 C90 54 98 44 112 34 M94 50 C92 38 92 28 98 16" />
        <path class="soma" d="M56 90 C56 72 72 66 84 70 C98 74 104 84 104 92 C102 108 90 118 76 114 C62 112 56 104 56 90 Z" />
        <circle class="nucleus" cx="79" cy="92" r="9" />
      </g>
      <g class={`axon ${on(at === undefined || at === 1 || at === 2)}`}>
        <path d={axon} />
      </g>
      <path class={`myelin ${on(at === undefined || at === 2)}`} d={axon} />
      {(at === 1 || at === 2) && <Flow d={axon} kind="fire" live />}
      {at === 0 && <Flow d="M26 38 C44 44 52 58 66 78 L79 92" kind="fire" live />}
      <g class={`fibre ${on(at === undefined || at === 3)}`}>
        <path d="M176 214 H372 V276 H176 C166 262 166 228 176 214 Z" />
        <path class="stripes" d="M194 214 v62 M212 214 v62 M230 214 v62 M248 214 v62 M266 214 v62 M284 214 v62 M302 214 v62 M320 214 v62 M338 214 v62" />
      </g>
      <path class={`ending ${on(at === undefined || at === 3)}`} d="M292 184 C286 192 276 194 270 200 M292 184 C292 192 292 194 292 200 M292 184 C300 192 308 194 314 200" />
      {at === 3 && (
        <g class="drops">
          {[264, 270, 276, 287, 293, 299, 308, 314, 320].map((x, i) => (
            <circle key={x} cx={x} cy={204} r="2.6" style={{ animationDelay: `${(i % 3) * -0.25}s` }} />
          ))}
        </g>
      )}
      <Words x={116} y={28} strong={at === 0}>
        Dendrites
      </Words>
      <Words x={104} y={128}>Cell body</Words>
      <Words x={190} y={44} strong={at === 1}>
        Axon
      </Words>
      {at !== 1 && (
        <Words x={262} y={54} strong={at === 2}>
          Myelin
        </Words>
      )}
      <Words x={356} y={295} end strong={at === 3}>
        {at === 3 ? "Acetylcholine reaches the muscle" : "Muscle fibre"}
      </Words>
    </svg>
  );
}

const Branch = ({ id, children }: { id: string; children?: ComponentChildren }) => {
  const c = cardById.get(id)!;
  return (
    <li>
      <span class="node">
        <b>{c.term}</b>
        <span>{c.definition}</span>
      </span>
      {children && <ul>{children}</ul>}
    </li>
  );
};
const SystemTree = () => (
  <>
    <h2>One system, divided</h2>
    <ul class="tree">
      <Branch id="neuro:central-nervous-system" />
      <Branch id="neuro:peripheral-nervous-system">
        <Branch id="neuro:somatic-nervous-system">
          <Branch id="neuro:afferent" />
          <Branch id="neuro:efferent" />
        </Branch>
        <Branch id="neuro:autonomic-nervous-system">
          <Branch id="neuro:sympathetic-nervous-system" />
          <Branch id="neuro:parasympathetic-nervous-system" />
        </Branch>
      </Branch>
    </ul>
    <p class="tree-note">The autonomic system carries signals both ways too. It's usually split by what it does instead.</p>
  </>
);

/** The cord cut across, back uppermost. Drawn at the origin so the reflex can use it too. */
const Section = () => (
  <g class="cord">
    <path class="white" d="M0 -58 C-8 -66 -30 -68 -52 -60 C-84 -48 -94 -20 -90 6 C-86 38 -58 62 -14 64 C-6 64 -3 58 -3 50 V22 H3 V50 C3 58 6 64 14 64 C58 62 86 38 90 6 C94 -20 84 -48 52 -60 C30 -68 8 -66 0 -58 Z" />
    <path class="grey" d="M0 -8 C-14 -8 -22 -20 -34 -44 C-40 -54 -52 -50 -50 -38 C-46 -20 -42 -8 -48 6 C-58 24 -52 42 -36 42 C-20 42 -16 22 -8 10 C-4 6 4 6 8 10 C16 22 20 42 36 42 C52 42 58 24 48 6 C42 -8 46 -20 50 -38 C52 -50 40 -54 34 -44 C22 -20 14 -8 0 -8 Z" />
    <path class="groove" d="M0 -58 V-10" />
  </g>
);

function Cord({ at }: { at?: number }) {
  const s = at ?? 9;
  const sensory = "M306 144 C300 140 297 132 290 124 C276 110 260 96 240 94 C222 92 206 92 184 104";
  const motor = "M176 172 C200 184 224 194 246 188 C268 181 284 164 306 155";
  const joined = ["M396 146 H306", "M306 153 H396"] as const;
  return (
    <svg viewBox="0 0 410 280" role="img" aria-label="The spinal cord cut across. The dorsal root enters at the back with a swelling on it, the ventral root leaves at the front, and they join into a spinal nerve.">
      <g transform="translate(142 140)">
        <Section />
      </g>
      <g class="sheath">
        <path class={on(s === 0 || s === 9)} d="M214 96 C232 88 250 92 262 98 C280 106 290 134 306 146" />
        <path class={on(s === 1 || s === 9)} d="M206 182 C232 198 256 188 270 176 C284 162 292 156 306 152" />
        <path class={on(s === 2 || s === 9)} d="M306 149.500 H398" />
      </g>
      <ellipse class={`ganglion ${on(s === 0 || s === 9)}`} cx="254" cy="97" rx="19" ry="13" transform="rotate(14 254 97)" />
      <Flow d={sensory} kind="sense" live={s === 0} show={s === 0 || s === 9} />
      <circle class={`body sense ${on(s === 0 || s === 9)}`} cx="254" cy="97" r="5" />
      <Flow d={motor} kind="motor" live={s === 1} show={s === 1 || s === 9} />
      <Flow d={joined[0]} kind="sense" live={s === 2} show={s === 2 || s === 9} />
      <Flow d={joined[1]} kind="motor" live={s === 2} show={s === 2 || s === 9} />
      <circle class={`body motor ${on(s === 1 || s === 9)}`} cx="176" cy="172" r="5" />
      <Words x={142} y={62} mid>
        Back
      </Words>
      <Words x={142} y={228} mid>
        Front
      </Words>
      <Words x={262} y={70} mid strong={at === 0}>
        Dorsal root
      </Words>
      <Words x={246} y={218} mid strong={at === 1}>
        Ventral root
      </Words>
      <Words x={352} y={186} mid strong={at === 2}>
        Spinal nerve
      </Words>
    </svg>
  );
}

function Reflex({ at }: { at?: number }) {
  const s = at ?? 9;
  const sensory = "M196 226 C214 190 232 160 236 128 C238 98 222 76 196 66 C174 58 148 62 130 74 C114 86 114 98 123 110";
  const motor = "M126 118 C148 140 180 146 206 130 C234 112 262 130 262 168 C262 196 240 208 226 226";
  return (
    <svg viewBox="0 0 360 380" role="img" aria-label="The knee jerk: a tap below the kneecap stretches the quadriceps, a sensory neuron runs to the spinal cord, a motor neuron runs back, and the leg kicks.">
      <g transform="translate(97 96)">
        <Section />
      </g>
      <ellipse class={`ganglion ${on(s >= 2)}`} cx="196" cy="66" rx="17" ry="12" transform="rotate(20 196 66)" />
      <path class="bone thigh" d="M96 262 H286" />
      <g class={`shin ${s === 4 ? "kick" : ""}`}>
        <path class="bone" d="M290 268 V368" />
        <path class="tendon" d="M288 238 C304 246 308 262 300 292" />
        <circle class="cap" cx="302" cy="252" r="11" />
      </g>
      <path class={`belly ${s === 4 ? "short" : ""} ${on(s < 2 || s >= 4)}`} d="M106 246 C140 214 230 212 290 240 C240 254 160 256 106 246 Z" />
      <path class={`spindle ${on(s === 1 || s === 2 || at === undefined)}`} d="M180 234 c4 -8 28 -8 32 0 c-4 8 -28 8 -32 0 Z" />
      <Flow d={sensory} kind="sense" live={s === 2} show={s >= 2} />
      <circle class={`body sense ${on(s >= 2)}`} cx="196" cy="66" r="5" />
      <Flow d={motor} kind="motor" live={s === 3} show={s >= 3} />
      <circle class={`body motor ${on(s >= 3)}`} cx="126" cy="118" r="5" />
      <g class={`hammer ${s === 0 ? "tap" : ""} ${on(s === 0 || at === undefined)}`}>
        <path d="M356 306 L322 280" />
        <path class="rubber" d="M312 284 L324 268" />
      </g>
      <Words x={97} y={22} mid>
        Spinal cord
      </Words>
      <Words x={222} y={56} strong={s === 2}>
        Sensory neuron
      </Words>
      <Words x={270} y={150} strong={s === 3}>
        Motor
      </Words>
      <Words x={270} y={167} strong={s === 3}>
        neuron
      </Words>
      <Words x={100} y={290} strong={s === 0 || s === 4}>
        Quadriceps
      </Words>
      <Words x={150} y={206} end strong={s === 1}>
        Muscle spindle
      </Words>
    </svg>
  );
}

/** The two nerve cells that carry a command to a muscle, and what happens when each one is cut. */
function Lesion({ at }: { at?: number }) {
  const upper = "M146 58 C150 92 158 110 172 128 C182 142 176 168 174 190";
  const lower = "M178 200 C206 214 226 226 242 246 C256 264 262 280 272 292";
  const [first, second] = [at === 1, at === 2];
  const cut = first ? [175, 166] : second ? [236, 238] : null;
  return (
    <svg viewBox="0 0 360 360" role="img" aria-label="An upper motor neuron runs from the brain, crosses over, and goes down the spinal cord. There it meets a lower motor neuron, which runs out to a muscle.">
      <path class="brain" d="M92 66 C78 38 104 14 134 18 C152 4 192 4 206 18 C238 14 260 40 246 66 C246 90 214 98 190 92 L186 118 H154 L150 92 C124 98 94 90 92 66 Z" />
      <path class="brain split" d="M170 14 V88" />
      <path class="column" d="M154 118 H186 V340 H154 Z" />
      <path class={`belly ${first ? "tight" : second ? "slack" : ""}`} d={second ? "M262 284 C286 282 306 304 326 336 C300 328 274 312 262 284 Z" : "M258 284 C292 268 328 300 332 342 C296 344 262 322 258 284 Z"} />
      <Flow d={upper} kind="sense" live={!first} show={!first} />
      <circle class={`body sense ${on(!first)}`} cx="146" cy="58" r="7" />
      <Flow d={lower} kind="motor" live={!first && !second} show={!second} />
      <circle class={`body motor ${on(!second)}`} cx="178" cy="200" r="7" />
      {cut && <path class="cut" d={`M${cut[0]! - 13} ${cut[1]! - 13} l26 26 m0 -26 l-26 26`} />}
      <Words x={262} y={44} strong={at === 0}>
        Brain
      </Words>
      <Words x={142} y={150} end strong={at === 0 || first}>
        Upper motor
      </Words>
      <Words x={142} y={167} end strong={at === 0 || first}>
        neuron
      </Words>
      <Words x={142} y={300} end>
        Spinal cord
      </Words>
      <Words x={246} y={206} strong={at === 0 || second}>
        Lower motor
      </Words>
      <Words x={246} y={223} strong={at === 0 || second}>
        neuron
      </Words>
      <Words x={252} y={336} end strong={first || second}>
        {first ? "Stiff" : second ? "Floppy" : "Muscle"}
      </Words>
    </svg>
  );
}

/* ---------- heart and blood ---------- */

function Beat({ at }: { at?: number }) {
  const s = at ?? 9;
  return (
    <svg viewBox="0 0 360 372" role="img" aria-label="The heart's signal starting in the right atrium, pausing between the chambers, and running down and out through the ventricles, above the matching part of an ECG trace.">
      <g class="chambers">
        <path class={`low ${on(s === 0)}`} d="M176 48 C150 22 84 26 68 78 C62 98 64 112 70 124 H172 Z" />
        <path class={`rich ${on(false)}`} d="M182 48 C214 24 276 34 292 82 C297 98 296 112 294 124 H178 Z" />
        <path class={`low ${on(s === 3)}`} d="M72 130 H172 L188 244 C130 226 84 184 72 130 Z" />
        <path class={`rich ${on(s === 3)}`} d="M178 130 H293 C288 184 250 232 200 250 L194 246 Z" />
      </g>
      <g class={`wires ${on(true)}`}>
        <path class={on(s === 0 || s === 9)} d="M98 62 C112 84 130 104 164 118 M98 62 C110 60 124 76 164 118 M98 62 C92 88 112 118 164 118 M98 62 C140 42 200 44 240 66" />
        <path class={on(s === 2 || s === 9)} d="M168 122 L180 164" />
        <path class={on(s === 3 || s === 9)} d="M180 164 C180 190 184 214 190 234 C160 226 122 200 104 164 M150 216 C150 200 146 190 138 182 M124 194 C126 180 122 168 118 158 M180 164 C192 190 200 214 202 238 C238 220 266 190 274 158 M230 218 C230 204 236 192 242 184 M256 194 C252 180 256 168 260 158" />
      </g>
      {s === 0 && <Flow d="M98 62 C112 84 130 104 164 118" kind="fire" live />}
      {s === 2 && <Flow d="M168 122 L180 164" kind="fire" live />}
      {s === 3 && (
        <>
          <Flow d="M180 164 C180 190 184 214 190 234 C160 226 122 200 104 164" kind="fire" live />
          <Flow d="M180 164 C192 190 200 214 202 238 C238 220 266 190 274 158" kind="fire" live />
        </>
      )}
      <ellipse class={`nodes ${on(s === 0 || s === 9)} ${s === 0 ? "beating" : ""}`} cx="98" cy="62" rx="9" ry="13" />
      <circle class={`nodes ${on(s === 1 || s === 9)} ${s === 1 ? "beating" : ""}`} cx="166" cy="119" r="9" />
      <Words x={62} y={40} end strong={s === 0}>
        SA node
      </Words>
      <Words x={60} y={122} end strong={s === 1}>
        AV node
      </Words>
      <path class="lead" d="M66 118 H154" />
      <Words x={302} y={150} strong={s === 2}>
        Bundle
      </Words>
      <Words x={302} y={167} strong={s === 2}>
        of His
      </Words>
      <path class="lead" d="M298 148 H180" />
      <Words x={357} y={244} end strong={s === 3}>
        Bundle branches,
      </Words>
      <Words x={357} y={262} end strong={s === 3}>
        Purkinje fibres
      </Words>
      <g class="trace">
        <path class={on(false)} d="M16 336 H70" />
        <path class={on(s === 0 || s === 9)} d="M70 336 C80 336 82 320 94 320 C106 320 108 336 118 336" />
        <path class={on(s === 1 || s === 2 || s === 9)} d="M118 336 H152" />
        <path class={on(s === 3 || s === 9)} d="M152 336 L158 344 L170 282 L182 354 L190 336" />
        <path class={on(false)} d="M190 336 H232 C250 336 254 314 270 314 C286 314 288 336 304 336 H344" />
      </g>
      <Words x={16} y={368}>On the ECG</Words>
    </svg>
  );
}

function Output() {
  const [rate, setRate] = useState(70);
  const [stroke, setStroke] = useState(70);
  const litres = (rate * stroke) / 1000;
  return (
    <>
      <h2>How much blood in a minute?</h2>
      <div class="sum">
        <Plate id="topic-heart" alt="" />
        <output>
          <b>{litres.toFixed(1)}</b> litres a minute
          <small>Cardiac output</small>
        </output>
        <style>{`.sum .pic { animation-duration: ${(60 / rate).toFixed(2)}s }`}</style>
        <div class="litres" aria-hidden="true">
          {Array.from({ length: 20 }, (_, i) => (
            <i key={i} style={{ "--full": Math.max(0, Math.min(1, litres - i)) }} />
          ))}
        </div>
      </div>
      <label class="slide">
        <span>
          <b>Heart rate</b> {rate} beats a minute
        </span>
        <input type="range" min="40" max="180" value={rate} onInput={(e) => setRate(Number(e.currentTarget.value))} />
      </label>
      <label class="slide">
        <span>
          <b>Stroke volume</b> {stroke} mL a beat
        </span>
        <input type="range" min="40" max="110" value={stroke} onInput={(e) => setStroke(Number(e.currentTarget.value))} />
      </label>
    </>
  );
}

function Pressure({ at }: { at?: number }) {
  const s = at ?? 2;
  const beat = (x: number) => [`M${x} 190 C${x + 9} 190 ${x + 11} 78 ${x + 26} 66 C${x + 38} 58 ${x + 46} 96 ${x + 51} 108`, `M${x + 51} 108 C${x + 57} 100 ${x + 63} 104 ${x + 70} 112 C${x + 92} 140 ${x + 118} 178 ${x + 148} 190`];
  return (
    <svg viewBox="0 0 360 260" role="img" aria-label="Pressure in an artery over two beats, climbing to 120 as the ventricles squeeze and falling to 80 as they rest.">
      <path class="grid" d="M44 64 H352 M44 190 H352" />
      <Words x={38} y={69} end strong={s === 0}>
        120
      </Words>
      <Words x={38} y={195} end strong={s === 1}>
        80
      </Words>
      {[48, 196].map((x) => (
        <g class="wave" key={x}>
          <path class={on(s !== 1)} d={beat(x)[0]!} />
          <path class={on(s !== 0)} d={beat(x)[1]!} />
        </g>
      ))}
      {[48, 196].map((x) => (
        <g class="spans" key={x}>
          <path class={on(s !== 1)} d={`M${x + 2} 214 H${x + 48}`} />
          <path class={on(s !== 0)} d={`M${x + 54} 214 H${x + 146}`} />
        </g>
      ))}
      <Words x={72} y={236} mid strong={s === 0}>
        Systole
      </Words>
      <Words x={150} y={236} mid strong={s === 1}>
        Diastole
      </Words>
      <Words x={220} y={236} mid strong={s === 0}>
        Systole
      </Words>
      <Words x={298} y={236} mid strong={s === 1}>
        Diastole
      </Words>
      {s === 2 && (
        <text x="198" y="42" text-anchor="middle" class="huge">
          120/80
        </text>
      )}
    </svg>
  );
}

const Shot = ({ id, x, y, w, h }: { id: string; x: number; y: number; w: number; h: number }) => (pictures[id] ? <image href={plateUrl(pictures[id]!.f)} x={x} y={y} width={w} height={h} /> : null);
function Circuit({ at }: { at?: number }) {
  const s = at ?? 9;
  const all = s === 9;
  return (
    <svg viewBox="0 0 360 420" role="img" aria-label="Two loops. From the left side of the heart round the body and back to the right side, then from the right side through the lungs and back to the left side.">
      <Flow d="M208 206 C262 196 316 220 316 276 C316 330 276 352 232 354" kind="rich" live={s === 0} show={all || s === 0} />
      <Flow d="M128 354 C84 352 44 330 44 276 C44 224 98 214 152 214" kind="low" live={s === 2} show={all || s === 2} />
      <Flow d="M150 196 C84 196 44 172 44 124 C44 84 76 66 122 62" kind="low" live={s === 3} show={all || s === 3} />
      <Flow d="M238 62 C284 66 316 84 316 124 C316 168 262 184 208 188" kind="rich" live={s === 3} show={all || s === 3} />
      <g class={`mesh ${on(all || s === 1)}`}>
        <path class="rich" d="M232 354 C216 330 200 334 180 340 M232 354 C214 350 200 352 180 354 M232 354 C216 378 200 376 180 370" />
        <path class="low" d="M128 354 C144 330 160 334 180 340 M128 354 C146 350 160 352 180 354 M128 354 C144 378 160 376 180 370" />
      </g>
      <Shot id="topic-lung" x={116} y={4} w={128} h={120} />
      <Shot id="topic-heart" x={132} y={146} w={96} h={96} />
      <Words x={180} y={140} mid strong={s === 3}>
        Lungs
      </Words>
      <Words x={180} y={404} mid strong={s === 1}>
        Capillaries in the body
      </Words>
      <Words x={300} y={278} end strong={s === 0}>
        Arteries out
      </Words>
      <Words x={60} y={278} strong={s === 2}>
        Veins back
      </Words>
    </svg>
  );
}

/* ---------- breathing ---------- */

const PIECES = [
  ["cardio:tidal-volume", 154.5, 177, ["Tidal"]],
  ["cardio:inspiratory-reserve-volume", 15, 154.5, ["Inspiratory", "reserve"]],
  ["cardio:expiratory-reserve-volume", 177, 231, ["Expiratory", "reserve"]],
  ["cardio:residual-volume", 231, 285, ["Residual"]],
] as const;
const SUMS = [
  ["cardio:vital-capacity", 15, 231, "Vital capacity", 276],
  ["cardio:total-lung-capacity", 15, 285, "Total lung capacity", 318],
] as const;
const Trace = ({ lit }: { lit: (id: string) => boolean }) => (
  <svg viewBox="0 0 360 300" role="img" aria-label="Air in the lungs over time: three normal breaths, a full breath in, a full breath out, then normal breathing. Beside it, each volume as a block.">
    {PIECES.map(([id, top, bottom, name], i) => (
      <g class={`block b${i} ${on(lit(id))}`} key={id}>
        <rect x="6" y={top} width="180" height={bottom - top} />
        <rect x="190" y={top + 1} width="80" height={bottom - top - 2} rx="5" />
        {name.map((w, k) => (
          <Words key={w} x={230} y={(top + bottom) / 2 + 5 + (k - (name.length - 1) / 2) * 16} mid>
            {w}
          </Words>
        ))}
      </g>
    ))}
    {SUMS.map(([id, top, bottom, name, x]) => (
      <g class={`block sum-of ${on(lit(id))}`} key={id}>
        <rect x={x} y={top + 1} width="36" height={bottom - top - 2} rx="5" />
        <text transform={`translate(${x + 23} ${(top + bottom) / 2}) rotate(-90)`} text-anchor="middle">
          {name}
        </text>
      </g>
    ))}
    <path class="breath" d="M6 177 C12 177 14 154 20 154 S28 177 34 177 S42 154 48 154 S56 177 62 177 S70 154 76 154 S84 177 90 177 C102 177 100 15 112 15 C126 15 124 231 140 231 C150 231 148 177 154 177 C160 177 162 154 168 154 S180 177 186 177" />
  </svg>
);
function Volumes({ at }: { at?: number }) {
  const [id, setId] = useState<string>("cardio:tidal-volume");
  if (at !== undefined) return <Trace lit={(x) => PIECES.findIndex((p) => p[0] === x) === at} />;
  const c = cardById.get(id)!;
  const adds: Record<string, number> = { "cardio:vital-capacity": 3, "cardio:total-lung-capacity": 4 };
  return (
    <>
      <h2>All the air in your chest</h2>
      <Trace lit={(x) => x === id || (id in adds && PIECES.slice(0, adds[id]).some((p) => p[0] === x))} />
      <p class="says" aria-live="polite">
        <b>{c.term}.</b> {c.definition}.
      </p>
      <Chips label="Volume" all={[...PIECES, ...SUMS].map((p) => [p[0] as string, cardById.get(p[0])!.term.replace(" volume", "")] as const)} value={id} pick={setId} />
    </>
  );
}

const DOTS = (list: string, kind: string) => list.split(" ").map((p) => <circle key={p} class={kind} cx={p.split(",")[0]} cy={p.split(",")[1]} r="5" />);
function Gas({ at }: { at?: number }) {
  const s = at ?? 2;
  return (
    <svg viewBox="0 0 360 310" role="img" aria-label="An air sac with a capillary wrapped round it. Oxygen crosses into the blood, and carbon dioxide crosses out into the air.">
      <defs>
        <linearGradient id="gas-blood">
          <stop offset="0.25" class="low-stop" />
          <stop offset="0.75" class="rich-stop" />
        </linearGradient>
      </defs>
      <path class="capillary" stroke="url(#gas-blood)" d="M-10 112 C44 112 44 252 180 252 C316 252 316 112 370 112.1" />
      <path class="alveolus" d="M158 -8 V22 C106 32 74 72 74 118 C74 176 120 214 180 214 C240 214 286 176 286 118 C286 72 254 32 202 22 V-8" />
      <g class={on(s !== 1)}>
        {DOTS("132,84 160,66 196,72 226,92 112,120 148,116 184,104 214,130 246,122 134,152 170,146 204,166", "o2")}
        {DOTS("246,240 276,222 296,196 312,164", "o2")}
        <path class="cross rich" d="M206 188 V238 m-9 -10 l9 11 l9 -11" />
      </g>
      <g class={on(s !== 0)}>
        {DOTS("40,146 54,182 76,214 104,236 24,122", "co2")}
        {DOTS("158,176 180,178", "co2")}
        <path class="cross low" d="M144 244 V194 m-9 10 l9 -11 l9 11" />
      </g>
      <Words x={180} y={50} mid>
        Air
      </Words>
      <Words x={8} y={90}>Blood in</Words>
      <Words x={352} y={90} end>
        Blood out
      </Words>
      <g class="key">
        <circle class={`o2 ${on(s !== 1)}`} cx="82" cy="298" r="5" />
        <Words x={93} y={303} strong={s === 0}>
          Oxygen
        </Words>
        <circle class={`co2 ${on(s !== 0)}`} cx="176" cy="298" r="5" />
        <Words x={187} y={303} strong={s === 1}>
          Carbon dioxide
        </Words>
      </g>
    </svg>
  );
}

/* ---------- fascia ---------- */

const WRAPS = [
  ["msk:superficial-fascia", "skin"],
  ["msk:deep-fascia", "sleeve"],
  ["msk:fascial-compartment", "rooms"],
  ["msk:epimysium", "sheath"],
  ["msk:compartment-syndrome", "swell"],
] as const;
const ROOMS = {
  front: "M150 52 L168 130 L230 160 L250 154 L330 33 V20 H140 Z",
  outer: "M250 160 L330 39 H350 V270 L259 182 Z",
  deep: "M82 106 C110 140 140 142 166 138 L229 167 L234 182 C176 204 104 180 82 106 Z",
  back: "M76 104 C98 184 172 212 236 187 L254 184 L350 278 V340 H0 V60 Z",
};
const BELLIES = [
  "M168 62 C196 52 214 74 210 104 C208 130 186 132 176 120 C168 104 160 74 168 62 Z",
  "M222 64 C250 66 272 88 266 104 C258 126 246 148 230 148 C212 142 220 120 220 104 C222 88 214 72 222 64 Z",
  "M290 122 C304 136 306 172 298 202 C290 204 270 184 268 170 C268 150 280 126 290 122 Z",
  "M106 132 C126 148 150 150 154 158 C156 174 146 178 134 174 C118 168 102 146 106 132 Z",
  "M166 148 C184 146 220 164 224 172 C222 184 190 190 176 188 C162 184 156 154 166 148 Z",
  "M84 148 C104 184 150 210 206 206 C240 204 262 192 280 224 C262 246 180 248 136 234 C100 222 74 176 84 148 Z",
  "M74 208 C94 232 128 242 168 248 C176 262 172 282 158 284 C120 280 82 246 74 208 Z",
  "M182 250 C214 252 250 246 280 232 C274 256 226 286 186 284 C174 278 174 256 182 250 Z",
];
/** The lower leg cut across, so each wrapping can be seen round what it wraps. */
function Wrappings({ at }: { at?: number }) {
  const [id, setId] = useState<(typeof WRAPS)[number][0]>("msk:superficial-fascia");
  const what = at === undefined ? WRAPS.find((w) => w[0] === id)![1] : WRAPS[at]![1];
  const c = (...x: string[]) => on(x.includes(what));
  return (
    <>
      {at === undefined && <h2>The lower leg, cut across</h2>}
      <svg viewBox="0 0 360 332" role="img" aria-label="The lower leg cut across, showing skin, a layer of fat, and a tough sleeve. Walls run in from the sleeve to the two bones and make four spaces with muscles in them.">
        <ellipse class="hide" cx="180" cy="168" rx="164" ry="152" />
        <ellipse class={`fat ${c("skin")}`} cx="180" cy="168" rx="159" ry="147" />
        <ellipse class="inside" cx="180" cy="168" rx="134" ry="124" />
        <clipPath id={`leg-${at ?? "all"}`}>
          <ellipse cx="180" cy="168" rx="134" ry="124" />
        </clipPath>
        <g clip-path={`url(#leg-${at ?? "all"})`}>
        {Object.entries(ROOMS).map(([k, d]) => (
          <path key={k} class={`room ${k} ${c("rooms", ...(k === "front" ? ["swell"] : []))} ${what === "swell" && k === "front" ? "tight" : ""}`} d={d} />
        ))}
        </g>
        {BELLIES.map((d, i) => (
          <path key={i} class={`meat ${what === "swell" ? (i < 2 ? "sore" : "off") : ""} ${what === "sheath" ? "wrapped" : ""}`} d={d} />
        ))}
        <path class={`wall ${c("sleeve", "rooms")}`} d="M168 134 L229 164 M254 154 L289 98 M258 184 L299 225 M80 104 C100 182 174 208 234 185" />
        <ellipse class={`sleeve ${c("sleeve", "rooms")}`} cx="180" cy="168" rx="134" ry="124" />
        <path class="bony" d="M150 50 C158 84 160 112 170 134 C146 144 104 136 78 96 C96 74 124 56 150 50 Z" />
        <circle class="bony" cx="245" cy="170" r="17" />
        <Words x={8} y={16}>
          Front
        </Words>
        <Words x={352} y={16} end>
          Outer side
        </Words>
        <Words x={8} y={328}>
          Back
        </Words>
      </svg>
      {at === undefined && (
        <>
          <p class="says" aria-live="polite">
            <b>{cardById.get(id)!.term}.</b> {cardById.get(id)!.definition}.
          </p>
          <Chips label="Wrapping" all={WRAPS.slice(0, 4).map((x) => [x[0], cardById.get(x[0])!.term] as const)} value={id} pick={setId} />
        </>
      )}
    </>
  );
}

/* ---------- bone ---------- */

const BONY = ["msk:diaphysis", "msk:metaphysis", "msk:epiphysis", "msk:growth-plate", "msk:periosteum", "msk:compact-bone", "msk:osteon", "msk:spongy-bone", "msk:red-bone-marrow", "msk:yellow-bone-marrow"] as const;
/** A child's long bone, because an adult's has no growth plate. */
function LongBone() {
  const [id, setId] = useState<(typeof BONY)[number]>("msk:diaphysis");
  const c = (x: (typeof BONY)[number]) => on(x === id);
  const cap = "M42 92 C26 40 66 14 116 14 C166 14 206 40 190 92 Z";
  const neck = "M42 104 H190 C186 150 160 168 158 214 V392 H74 V214 C72 168 46 150 42 104 Z";
  // Each strut is a short line. Together they run down from the joint towards the walls of the shaft.
  const struts = "M62 60 L84 84 M84 40 L104 86 M116 32 V88 M148 40 L128 86 M170 60 L148 84 M60 74 H172 M76 50 H156 M62 112 L78 158 M84 112 L94 184 M116 112 V176 M148 112 L138 184 M170 112 L154 158 M58 124 H174 M68 142 H164 M80 160 H152 M88 176 H144";
  const zones = { "msk:epiphysis": [14, 92], "msk:metaphysis": [104, 206], "msk:diaphysis": [212, 386] } as const;
  const zone = zones[id as keyof typeof zones];
  return (
    <>
      <h2>A child's long bone, cut open</h2>
      <svg viewBox="0 0 360 392" role="img" aria-label="The upper half of a child's long bone cut lengthways. A rounded end sits on a layer of cartilage. Below it the bone narrows to a hollow shaft. One tiny cylinder from the shaft's wall is enlarged beside it.">
        <path class={`skin ${c("msk:periosteum")}`} d="M34 88 C32 150 64 166 66 214 V392 M198 88 C200 150 168 166 166 214 V392" />
        <g class={`compact ${c("msk:compact-bone")}`}>
          <path d={cap} />
          <path d={neck} />
        </g>
        <path class={`red ${c("msk:red-bone-marrow")}`} d="M51 110 H181 C174 152 150 168 142 200 H90 C82 168 58 152 51 110 Z" />
        {/* The rounded end is the first part of a limb bone to turn yellow. */}
        <path class={`yellow ${c("msk:yellow-bone-marrow")}`} d="M50 86 C36 44 74 22 116 22 C158 22 196 44 182 86 Z M90 200 H142 C139 206 138 212 138 220 V392 H94 V220 C94 212 93 206 90 200 Z" />
        <path class={`struts ${c("msk:spongy-bone")}`} d={struts} />
        <path class={`gristle ${c("msk:growth-plate")}`} d="M42 98 H190" />
        {zone && <path class="bracket" d={`M22 ${zone[0]} h-10 V${zone[1]} h10`} />}
        <g class={`osteon ${c("msk:osteon")}`}>
          <path class="lead" d="M150 300 L236 246 M150 308 L236 362" />
          <circle class="spot" cx="149" cy="304" r="5" />
          <circle class="ring" cx="282" cy="304" r="66" />
          {[50, 36, 23].map((r) => (
            <circle class="ring" key={r} cx="282" cy="304" r={r} />
          ))}
          {[58, 43, 29.5].flatMap((r, i) => [0, 1, 2, 3, 4, 5].map((k) => {
            const a = (k * 60 + i * 27) * (Math.PI / 180);
            return <circle class="gap" key={`${r}${k}`} cx={282 + r * Math.cos(a)} cy={304 + r * Math.sin(a)} r="2.6" />;
          }))}
          <circle class="canal" cx="282" cy="304" r="13" />
          <circle class="artery" cx="277" cy="301" r="4.4" />
          <circle class="vein" cx="287" cy="306" r="4.8" />
        </g>
      </svg>
      <p class="says" aria-live="polite">
        <b>{cardById.get(id)!.term}.</b> {cardById.get(id)!.definition}.
      </p>
      <Chips label="Part of the bone" all={BONY.map((x) => [x, cardById.get(x)!.term] as const)} value={id} pick={setId} />
    </>
  );
}

/** A patch of bone being cleared and filled again. */
function Renew({ at }: { at?: number }) {
  const s = at ?? 3;
  const pit = "M96 96 C104 150 134 168 180 168 C226 168 256 150 264 96";
  const says = ["Three bone cells sit in small gaps in solid bone, joined by fine channels, as a load presses down.", "A large cell with many nuclei sits in a pit it has made in the bone.", "A row of small cells lines the pit and lays down new bone.", "The pit is full of new bone, and one of the small cells is walled in by it."][s]!;
  const Cyte = ({ x, y, fresh }: { x: number; y: number; fresh?: boolean }) => (
    <g class={`cyte ${on(s === 0 || !!fresh)}`}>
      <path d={`M${x - 34} ${y - 12} L${x} ${y} L${x + 34} ${y - 10} M${x - 30} ${y + 14} L${x} ${y} L${x + 32} ${y + 13} M${x} ${y - 20} V${y + 20}`} />
      <ellipse cx={x} cy={y} rx="13" ry="7" />
    </g>
  );
  return (
    <svg viewBox="0 0 360 250" role="img" aria-label={says}>
      <path class="slab" d="M-10 96 H370 V260 H-10 Z" />
      {s > 0 && <path class="pit" d={`${pit} Z`} />}
      {s === 2 && <path class="fresh" d="M106 126 C118 156 142 168 180 168 C218 168 242 156 254 126 C236 140 214 146 180 146 C146 146 124 140 106 126 Z" />}
      {s === 3 && <path class="fresh" d={`${pit} Z`} />}
      <path class="top" d={s === 1 || s === 2 ? `M-10 96 H96 ${pit.replace("M96 96 ", "")} H370` : "M-10 96 H370"} />
      <Cyte x={48} y={150} />
      <Cyte x={312} y={150} />
      {s === 0 ? <Cyte x={180} y={140} /> : <Cyte x={180} y={212} />}
      {s === 3 && <Cyte x={180} y={134} fresh />}
      {s === 0 && [110, 180, 250].map((x) => <path class="load" key={x} d={`M${x} 26 V82 m-9 -11 l9 11 l9 -11`} />)}
      {s === 1 && (
        <g class="clast">
          <path d="M108 104 C108 66 146 52 182 54 C224 54 254 72 252 106 C250 142 222 158 180 158 C138 158 110 142 108 104 Z" />
          {[[146, 88], [178, 78], [212, 90], [160, 114], [196, 116]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="10" />)}
        </g>
      )}
      {s === 2 && [[126, 128], [152, 138], [180, 141], [208, 138], [234, 128]].map(([x, y]) => (
        <g class="blast" key={x}>
          <rect x={x! - 12} y={y! - 21} width="24" height="20" rx="7" />
          <circle cx={x} cy={y! - 11} r="4.6" />
        </g>
      ))}
      <Words x={180} y={s === 1 ? 38 : s === 2 ? 82 : s === 3 ? 82 : 18} mid strong>
        {["Load", "Osteoclast", "Osteoblasts", "New bone"][s]}
      </Words>
      <Words x={180} y={244} mid>
        {s === 0 ? "Osteocytes" : ""}
      </Words>
    </svg>
  );
}

/** Half the brain, cut from ear to ear, with the body mapped along its edge and the two arteries that feed the map. */
const MAP_PARTS = [
  { name: "Leg", d: "M66 118 V52", x: 80, y: 100, end: false, t: "Near the midline, on the inner side of the brain. The anterior cerebral artery feeds it." },
  { name: "Trunk", from: 86, to: 72, t: "A small area at the top." },
  { name: "Arm", from: 71, to: 56, t: "Over the top and out to the side." },
  { name: "Hand", from: 55, to: 28, t: "A big area, because hands need such fine control. The middle cerebral artery feeds it." },
  { name: "Face", from: 27, to: -8, t: "Another big area, low on the outer side. The middle cerebral artery feeds it too." },
] as const;
function BodyMap() {
  const [k, setK] = useState(0);
  const at = (deg: number, r: number) => [66 + 216 * r * Math.cos((deg * Math.PI) / 180), 196 - 150 * r * Math.sin((deg * Math.PI) / 180)] as const;
  const arc = (from: number, to: number, r: number) => `M${at(from, r).map((v) => v.toFixed(1)).join(" ")} A${(216 * r).toFixed(1)} ${(150 * r).toFixed(1)} 0 0 1 ${at(to, r).map((v) => v.toFixed(1)).join(" ")}`;
  return (
    <>
      <h2>The body on the brain</h2>
      <svg viewBox="0 0 360 290" role="img" aria-label={`One half of the brain, seen from the front, with parts of the body mapped along its edge. ${MAP_PARTS[k]!.name}. ${MAP_PARTS[k]!.t}`}>
        <path class="half" d={`M66 46 ${arc(88, -24, 1).replace(/^M/, "L")} C240 276 150 270 118 240 C96 226 66 214 66 190 Z`} />
        <path class="feeds inner" d="M98 118 V84 Q98 74 110 74" />
        <path class="feeds outer" d={arc(66, -8, 0.82)} />
        {MAP_PARTS.map((p, i) => (
          <path key={p.name} class={`zone ${on(i === k)}`} d={"d" in p ? p.d : arc(p.from, p.to, 1)} />
        ))}
        {MAP_PARTS.map((p, i) => {
          if ("d" in p) return <Words key={p.name} x={48} y={92} end strong={i === k}>{p.name}</Words>;
          const [x, y] = at((p.from + p.to) / 2, 1.12);
          return <Words key={p.name} x={x} y={y + 4} strong={i === k}>{p.name}</Words>;
        })}
        <Words x={84} y={138}>Anterior</Words>
        <Words x={160} y={138}>Middle</Words>
        <Words x={84} y={158}>cerebral arteries</Words>
      </svg>
      <p class="says" aria-live="polite">
        <b>{MAP_PARTS[k]!.name}.</b> {MAP_PARTS[k]!.t}
      </p>
      <Chips label="Part of the body" all={MAP_PARTS.map((p, i) => [String(i), p.name] as const)} value={String(k)} pick={(v) => setK(Number(v))} />
    </>
  );
}

/** What lies between the skull and the brain. */
function Layers({ at }: { at?: number }) {
  const folds = "M0 196 C10 172 60 164 74 188 C80 200 76 236 86 244 C96 236 92 200 100 186 C118 162 170 162 184 188 C190 202 186 246 196 254 C206 246 202 202 210 188 C224 164 262 168 270 196";
  const line = (i: number) => on(at === undefined || at === i);
  return (
    <svg viewBox="0 0 360 330" role="img" aria-label="The layers from the skull to the brain: bone, dura mater, arachnoid mater, a space filled with fluid, then pia mater following the folds of the brain.">
      <path class="skull" d="M0 24 H270 V84 H0 Z" />
      <path class={`dura ${line(0)}`} d="M0 84 H270 V117 H0 Z" />
      <path class="seam" d="M0 100 H270" />
      <path class={`fluid ${line(2)}`} d={`${folds} V124 H0 Z`} />
      <path class="strands" d="M22 124 L30 172 M58 124 L48 170 M118 124 L126 170 M160 124 L152 168 M222 124 L230 174 M256 124 L248 172" />
      <path class={`arachnoid ${line(1)}`} d="M0 121 H270" />
      <path class="tissue" d={`${folds} V330 H0 Z`} />
      <circle class="vessel" cx="196" cy="156" r="9" />
      <circle class="vessel" cx="86" cy="152" r="7" />
      <path class={`pia ${line(3)}`} d={folds} />
      <Words x={280} y={58}>Skull</Words>
      <Words x={280} y={102} strong={at === 0}>Dura</Words>
      <Words x={280} y={126} strong={at === 1}>Arachnoid</Words>
      <Words x={280} y={158} strong={at === 2}>Fluid</Words>
      <Words x={280} y={200} strong={at === 3}>Pia</Words>
      <Words x={280} y={290}>Brain</Words>
    </svg>
  );
}

/** One action potential, as a trace of the voltage above the two gates in the membrane that cause it. */
const STAGES = [
  { card: "neuro:resting-membrane-potential", name: "Rest", d: "M58 146 H116", t: "Both gates are shut. The inside is negative." },
  { card: "neuro:depolarisation", name: "Depolarisation", d: "M116 146 C132 145 138 137 143 126 L168 34 Q171 25 174 34", t: "Sodium gates open and sodium rushes in. The inside turns positive." },
  { card: "neuro:repolarisation", name: "Repolarisation", d: "M174 34 L207 146", t: "Sodium stops coming in. Potassium gates open and potassium flows out." },
  { card: "neuro:hyperpolarisation", name: "Hyperpolarisation", d: "M207 146 C213 170 232 169 250 158 C266 148 280 146 352 146", t: "Potassium gates are slow to shut, so the voltage dips below resting level." },
] as const;
function Impulse() {
  const [k, setK] = useState(0);
  const gates = [
    { x: 118, name: "Sodium", kind: "sodium", open: k === 1 },
    { x: 248, name: "Potassium", kind: "potassium", open: k >= 2 },
  ];
  return (
    <>
      <h2>One action potential</h2>
      <svg viewBox="0 0 360 322" role="img" aria-label={`The voltage inside a nerve cell over time, above the gates in its membrane. ${STAGES[k]!.name}. ${STAGES[k]!.t}`}>
        <path class="rule" d="M58 14 V180" />
        <path class="lead" d="M58 65 H352" stroke-dasharray="2 5" />
        <path class="lead" d="M58 126 H352" stroke-dasharray="2 5" />
        <Words x={50} y={70} end>0</Words>
        <Words x={50} y={151} end>−70</Words>
        <Words x={50} y={24} end>mV</Words>
        <Words x={352} y={119} end>Threshold</Words>
        <g class="volts">
          {STAGES.map((s, i) => (
            <path key={s.card} class={on(i === k)} d={s.d} />
          ))}
        </g>
        <path class="wall" d="M10 232 H350 V262 H10 Z" />
        <Words x={12} y={222}>Outside</Words>
        <Words x={12} y={282}>Inside</Words>
        {gates.map((g) => (
          <g key={g.name} class={`gate ${g.kind} ${g.open ? "open" : ""}`}>
            <path class="mouth" d={`M${g.x - 9} 230 h18 v34 h-18 Z`} />
            <path class="door left" d={`M${g.x - 20} 226 h20 v42 h-20 Z`} />
            <path class="door right" d={`M${g.x} 226 h20 v42 h-20 Z`} />
            {[0, 1, 2].map((i) => (
              <circle key={i} cx={g.x + (g.open ? 0 : i * 15 - 15)} cy={g.kind === "sodium" ? 214 : 280} r="5" style={{ animationDelay: `${i * -0.4}s` }} />
            ))}
            <Words x={g.x} y={312} mid strong={g.open}>{g.name}</Words>
          </g>
        ))}
      </svg>
      <p class="says" aria-live="polite">
        <b>{STAGES[k]!.name}.</b> {STAGES[k]!.t}
      </p>
      <Chips label="Stage" all={STAGES.map((s, i) => [String(i), s.name] as const)} value={String(k)} pick={(v) => setK(Number(v))} />
    </>
  );
}

const FIGURES: Record<string, Drawing> = { fascia: Wrappings, movements: Movements, range: RangeDial, joint: JointSection, fibres: Fibres, longbone: LongBone, renew: Renew, system: SystemTree, neuron: Neuron, impulse: Impulse, bodymap: BodyMap, layers: Layers, cord: Cord, reflex: Reflex, lesion: Lesion, beat: Beat, output: Output, pressure: Pressure, circuit: Circuit, volumes: Volumes, gas: Gas };
/** The drawings that explain an idea rather than a part of the body. "reflex:2" is the reflex at its third step. */
export function Figure({ name }: { name: string }) {
  const [id, at] = name.split(":");
  const Drawing = FIGURES[id!];
  return Drawing ? (
    <div class={`drawing ${id}`}>
      <Drawing {...(at === undefined ? {} : { at: Number(at) })} />
    </div>
  ) : null;
}
