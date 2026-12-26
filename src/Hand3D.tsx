import { useEffect, useRef, useState } from "preact/hooks";
import type { Pose } from "./atlas/moves";
import { facing, pointOf, type Spot, spotAt } from "./atlas/spot";
import type { View, Viewer } from "./atlas/viewer";
import { useKeys } from "./hooks";
import { Turn, Undo } from "./icons";
import { claim } from "./live";
import { hasAsked, keepAtlas } from "./offline";

type P3 = [number, number, number];
/** A finger, or the wrist, being bent to find the angle that hurts. 0 to 1. */
export interface Bend {
  digit: number;
  k: number;
}
interface Props {
  left: boolean;
  spot: Spot | null;
  /** Where on the skin it was tapped, always for the right hand. */
  point: P3 | null;
  /** What to look at when nothing has been tapped. */
  focus?: Spot | null;
  /** How close to look. */
  r?: number;
  /** Parts to light up under the skin. */
  show: readonly string[];
  tendon?: boolean;
  bend?: Bend | null;
  /** The skin turns to glass, so what's under it can be seen. */
  glass: boolean;
  /** In a page that scrolls, a swipe up the hand scrolls the page. */
  inPage: boolean;
  /** Nothing else on the page wants the 3D now, so the hand can have it back. */
  awake: boolean;
  onPick: (spot: Spot, point: P3) => void;
  /** The 3D couldn't be opened. */
  onFail: () => void;
}

const HOME: View = { at: [-0.273, 0.797, 0.035], r: 0.122, az: 0, el: 0, wide: 0.78 };
/** The model's fingers rest a little bent. */
const STRAIGHT = { mcp: -12, pip: -15, dip: -15 };
const bent = ({ digit, k }: Bend): Pose =>
  digit ? { ...STRAIGHT, [`mcp${digit}`]: 60 * k, [`pip${digit}`]: 100 * k, [`dip${digit}`]: 55 * k } : { wrist: 55 - 115 * k };
const other = (v: P3): P3 => [-v[0], v[1], v[2]];
const flipped = (v: View): View => ({ ...v, at: other(v.at), az: -v.az });
/** The closer it looks, the nearer to the middle the spot is. */
const lean = (r: number) => (r < 0.09 ? 0.85 : 0.55);
/** A spot on a finger is looked at from closer than one on the wrist. */
const near = (p: P3, back: boolean, r = 0.098): View => ({ at: [HOME.at[0] * (1 - lean(r)) + p[0] * lean(r), Math.max(0.77, HOME.at[1] * (1 - lean(r)) + p[1] * lean(r)), HOME.at[2]], r, az: back ? 180 : 0, el: 0, wide: 0.9 });

/** A hand to turn round and tap, with fingers pointing up the way you see your own. */
export function Hand3D({ left, spot, point, focus, r, show, tendon, bend, glass, inPage, awake, onPick, onFail }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLSpanElement>(null);
  const viewer = useRef<Viewer | null>(null);
  const [state, setState] = useState<"loading" | "live" | "still">("loading");
  const [still, setStill] = useState("");
  const [turned, setTurned] = useState(false);
  const now = useRef({ left, spot, point, focus, r, show, tendon, bend, glass, inPage, onPick, onFail });
  now.current = { left, spot, point, focus, r, show, tendon, bend, glass, inPage, onPick, onFail };

  const mark = () => {
    const [v, el, { point: p, left: l, bend: b, spot: s, focus: f }] = [viewer.current, ring.current, now.current];
    if (!el) return;
    // A cause somewhere else on the hand is being looked at.
    const off = !v || !p || !!b || (!!f && f.part !== s?.part);
    el.hidden = off;
    if (off) return;
    const [x, y] = v.project(l ? other(p) : p);
    el.style.transform = `translate(${x}px, ${y}px)`;
    const { az, el: up } = v.where;
    const [a, e] = [(az * Math.PI) / 180, (up * Math.PI) / 180];
    const [nx, ny, nz] = facing(p);
    el.classList.toggle("behind", (l ? -nx : nx) * Math.sin(a) * Math.cos(e) + ny * Math.sin(e) + nz * Math.cos(a) * Math.cos(e) < -0.15);
  };
  const goHome = (ms: number) => {
    const { focus: f, r, left: l, bend: b } = now.current;
    const s = f ?? now.current.spot;
    const p = f && f !== now.current.spot ? (pointOf(f) as P3) : now.current.point;
    const side = s && s.digit > 3 ? 98 : -98;
    const to: View = b ? { at: b.digit ? [HOME.at[0], 0.79, 0.04] : [HOME.at[0], 0.835, 0.02], r: b.digit ? 0.1 : 0.14, az: b.digit ? side : -80, el: 0, wide: 0.9 } : s && p ? near(p, s.face === "back", r) : HOME;
    viewer.current?.fly(l ? flipped(to) : to, ms);
    setTurned(false);
  };
  const draw = (at = 0) => {
    const v = viewer.current;
    if (!v) return;
    const { left: l, show: ids, glass: g, bend: b, tendon: t, spot: s, inPage: page } = now.current;
    const digit = s?.digit ?? 0;
    v.inPage = page;
    v.halve(true, !l);
    v.both(l);
    const lit = (id: string) => ids.some((x) => id === x || (x.startsWith("hand:") && id.startsWith(x)));
    const covered = !g && !b;
    v.setLook((x, role, pack) => {
      if (role) return { solid: 0 };
      if (pack === "hand") {
        if (/skin|nails/.test(x.id)) return b ? { solid: 0 } : covered ? { solid: 1 } : x.id === "hand:nails" && lit(x.id) ? { solid: 1, glow: 0.5 } : { solid: 0, ghost: 0.6 };
        if (b?.digit && x.id.startsWith("hand:a") && x.id.endsWith(`-${b.digit}`)) return { solid: 1, glow: 0.2 };
        return !covered && !b && lit(x.id) ? { solid: 1, tint: x.kind === "ligament", glow: 0.45 } : { solid: 0 };
      }
      if (covered) return { solid: 0 };
      if (pack !== "body") return !b && lit(x.id) ? { solid: 1, glow: 0.4 } : { solid: 0 };
      if (!x.at.body || x.at.body[0] > -0.18 || x.at.body[1] > 1.15 || x.at.body[1] < 0.6) return { solid: 0 };
      if (x.kind === "bone") return lit(x.id) && !b ? { solid: 1, tint: true } : { solid: 1, faint: b ? 0 : 0.62 };
      return !b && lit(x.id) ? { solid: 1, tint: x.kind === "ligament" || x.kind === "cartilage", glow: 0.3 } : { solid: 0 };
    }, !at);
    v.bend(b ? bent(b) : {}, !at);
    v.tendons((b?.digit || t) && digit > 1 ? [digit] : [], [], l);
    mark();
  };

  const stop = useRef(() => {
    const v = viewer.current;
    viewer.current = null;
    if (!v) return;
    v.onMove = v.onRest = v.onTap = () => {};
    if (host.current) {
      setStill(v.picture());
      setState("still");
    }
    v.play([], null);
    v.tendons([]);
    v.both(false);
    v.halve(false);
    v.over = false;
    v.canvas.remove();
  }).current;
  const size = () => host.current?.clientWidth && viewer.current?.resize(host.current.clientWidth, host.current.clientHeight, { top: 0, right: 0, bottom: 0, left: 0 });
  const here = useRef(true);
  const start = async () => {
    try {
      const { onLost, takeViewer } = await import("./atlas/stage");
      if (!here.current || !host.current || viewer.current) return;
      claim(stop);
      const v = takeViewer(host.current);
      if (!v) return now.current.onFail();
      viewer.current = v;
      onLost(stop);
      v.over = true;
      v.mark([]);
      v.onPlay = v.onRest = () => {};
      v.onMove = () => {
        mark();
        const { az } = v.where;
        const home = now.current.spot?.face === "back" ? 180 : 0;
        if (!now.current.bend && Math.abs(((((az - home) % 360) + 540) % 360) - 180) > 25) setTurned(true);
      };
      v.onTap = (x, y) => {
        const p = v.under3(new Set(["hand:skin", "hand:nails"]), x, y);
        if (!p) return;
        const at = now.current.left ? other(p) : p;
        now.current.onPick(spotAt(at), at);
      };
      size();
      // The skin comes first, because it's small. The bones under it follow.
      await v.load("hand");
      if (viewer.current !== v) return;
      goHome(0);
      draw();
      setState("live");
      await v.load("body");
      if (viewer.current !== v) return;
      draw();
      if (hasAsked()) void keepAtlas();
    } catch (e) {
      console.warn(e);
      if (!here.current) return;
      stop();
      setState("still");
      now.current.onFail();
    }
  };

  useEffect(() => {
    void start();
    // Drawn again before the page is, or the hand would blink.
    const watch = new ResizeObserver(() => size() && viewer.current?.drawNow());
    watch.observe(host.current!);
    return () => {
      here.current = false;
      watch.disconnect();
      stop();
    };
  }, []);
  useEffect(() => {
    if (awake && state === "still") void start();
  }, [awake]);
  const what = `${show.join()} ${!!tendon} ${glass} ${inPage} ${!!bend} ${left}`;
  useEffect(() => {
    if (state !== "live") return;
    draw(1);
    const packs = ([[/^neuro:/, "nerves"], [/^cardio:|arter(y|ies)$|-arch$/, "vessels"]] as const).filter(([k]) => show.some((id) => k.test(id))).map(([, p]) => p);
    for (const p of packs) void viewer.current?.load(p).then(() => draw(1), () => {});
  }, [what, spot, state]);
  useEffect(() => {
    // A new spot is brought nearer without turning the hand away from the side being looked at.
    if (state === "live") goHome(650);
  }, [point, !!bend, left, state, focus?.part, focus?.face, r]);
  useEffect(() => {
    if (state === "live" && bend) draw(1);
  }, [bend?.k]);

  const flip = () => {
    const v = viewer.current;
    if (v) v.fly({ ...v.where, az: v.where.az + 180 }, 800);
  };
  const turn = (az: number, el = 0) => () => viewer.current?.turn(az, el);
  useKeys(inPage || bend ? {} : { ArrowLeft: turn(-20), ArrowRight: turn(20), ArrowUp: turn(0, -12), ArrowDown: turn(0, 12), f: flip });
  return (
    <div class={`hand3d ${state}`} ref={host}>
      {state === "still" && still && (
        <button type="button" class="wake" onClick={() => void start()} aria-label="Turn the hand again">
          <img src={still} alt="" />
        </button>
      )}
      <span class="sore" ref={ring} hidden aria-hidden="true" />
      {state === "live" && !bend && (
        <div class="turns">
          {turned && spot && (
            <button type="button" class="round" onClick={() => goHome(600)} aria-label="Back to the sore spot" title="Back to the sore spot">
              <Undo />
            </button>
          )}
          <button type="button" class="round" onClick={flip} aria-label="Turn the hand over" title="Turn the hand over">
            <Turn />
          </button>
        </div>
      )}
    </div>
  );
}
