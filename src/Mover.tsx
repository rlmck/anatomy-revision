import { useEffect, useRef, useState } from "preact/hooks";
import { MOTIONS } from "./atlas/motions";
import type { Viewer } from "./atlas/viewer";
import { Pause, Play } from "./icons";
import { arrive, claim, leave, runs, stops } from "./live";
import { reduced } from "./motion";
import { hasAsked, keepAtlas } from "./offline";
import { pictures, Plate } from "./Plate";

/** How much of it must be in view before it starts by itself, and how little before it stops. Far apart, so that a page resting near one of them doesn't set it going and stop it again. */
const START = 0.6;
const STOP = 0.2;

/**
 * A movement: a still picture until it's played, then the 3D skeleton doing it. It can be dragged through with the
 * slider and turned round with a finger. The 3D is only fetched when it's first asked for.
 */
export function Mover({ id, label, at = 1, onMoved }: { id: string; label: string; at?: 0 | 1; onMoved?: (k: number) => void }) {
  const m = MOTIONS[id]!;
  const host = useRef<HTMLDivElement>(null);
  const slider = useRef<HTMLInputElement>(null);
  const viewer = useRef<Viewer | null>(null);
  const [state, setState] = useState<"still" | "loading" | "playing" | "held" | "failed">("still");
  /** Counts up when it's started or stopped, so a start still waiting for the 3D code knows it's no longer wanted. */
  const turn = useRef(0);
  /**
   * Whether there's room for the slider. If it came and went with the movement, the page would change height each time,
   * and at the bottom of a page that moves the picture out of view, which stops it, and back in, which starts it again.
   */
  const [roomy, setRoomy] = useState(() => !reduced() && hasAsked());
  const still = m.cards?.[at] ?? m.cards?.[1] ?? `move-${id}`;

  /** Where on the slider the still picture is. The one for a circle is taken a quarter of the way round. */
  const shown = m.loop ? 0.25 : at;

  /** Where it had got to when another movement on the page took the 3D: a picture of that moment, to carry on from. */
  const [left, setLeft] = useState<{ picture: string; time: number } | null>(null);
  const carryOn = useRef<number | null>(null);
  const now = useRef(state);
  now.current = state;

  const latest = useRef<() => Promise<void>>(async () => {});
  const begin = useRef(() => void latest.current()).current;
  const stop = useRef((keep = false) => {
    turn.current++;
    stops(begin);
    const v = viewer.current;
    viewer.current = null;
    const kept = keep && v && (now.current === "playing" || now.current === "held") ? { picture: v.picture(), time: v.reached } : null;
    carryOn.current = kept?.time ?? null;
    if (host.current) setLeft(kept);
    if (v) {
      v.onRest = v.onMove = v.onPlay = () => {};
      v.play([], null);
      v.both(false);
      v.halve(false);
      v.over = false;
      v.tendons([]);
      v.ledge(null);
      v.canvas.remove();
    }
    if (host.current) setState("still");
  }).current;
  const giveWay = useRef(() => {
    // One that was stopped by hand stays stopped.
    if (now.current === "held") leave(begin, false);
    stop(true);
  }).current;
  const start = async (hold = reduced()) => {
    const mine = ++turn.current;
    runs(begin);
    setState("loading");
    try {
      const [{ onLost, takeViewer }, { skeleton }, { poseAt, PRESS }] = await Promise.all([import("./atlas/stage"), import("./atlas/looks"), import("./atlas/motions")]);
      if (!host.current || mine !== turn.current) return;
      claim(giveWay);
      const v = takeViewer(host.current);
      if (!v) {
        stops(begin);
        return setState("failed");
      }
      viewer.current = v;
      onLost(() => stop());
      v.inPage = true;
      v.onTap = v.onRest = v.onMove = () => {};
      v.resize(host.current.clientWidth, host.current.clientHeight, { top: 0, right: 0, bottom: 0, left: 0 });
      await Promise.all([v.load("body"), m.hand && v.load("hand")]);
      if (mine !== turn.current) return;
      v.over = !!m.over;
      v.halve(!!m.alone, true);
      v.mark([]);
      v.both(!!m.both);
      v.setLook(skeleton(m), true);
      v.fly({ ...m.view }, 0);
      v.tendons(m.tendons ?? [], m.without);
      v.ledge(m.hold ? PRESS : null);
      // It takes over from the still picture in the same pose, so nothing jumps.
      v.play(m.pull ?? [], { pose: (k) => poseAt(m, k), course: m, at: shown, time: carryOn.current ?? undefined, asked: true });
      v.onPlay = (k) => {
        if (slider.current) slider.current.value = String(k * 100);
        onMoved?.(k);
      };
      if (hold) v.hold = shown;
      v.drawNow();
      setRoomy(true);
      setState(hold ? "held" : "playing");
      void keepAtlas();
    } catch (e) {
      console.warn(e);
      if (mine !== turn.current) return;
      stop();
      setState("failed");
    }
  };
  latest.current = start;
  const drag = (k: number) => {
    const v = viewer.current;
    if (!v) return;
    v.hold = k;
    v.wake();
    setState("held");
  };
  const pauseOrPlay = () => {
    const v = viewer.current;
    if (!v) return;
    if (state === "playing") v.paused = true;
    else v.resume();
    setState(state === "playing" ? "held" : "playing");
  };

  useEffect(() => {
    // Once the 3D body is on the device, movements run by themselves when they come into view.
    if (reduced() || !hasAsked()) return () => stop();
    const watch = new IntersectionObserver(
      (all) => {
        const seen = all.at(-1)!.intersectionRatio;
        if (seen < STOP) stop();
        if (seen >= START) arrive(begin);
        else leave(begin);
      },
      { threshold: [STOP, START] },
    );
    watch.observe(host.current!);
    return () => {
      watch.disconnect();
      leave(begin, false);
      stop();
    };
  }, [id]);
  useEffect(() => {
    const watch = new ResizeObserver(() => {
      if (!host.current || !viewer.current) return;
      viewer.current.resize(host.current.clientWidth, host.current.clientHeight, { top: 0, right: 0, bottom: 0, left: 0 });
      viewer.current.drawNow();
    });
    watch.observe(host.current!);
    return () => watch.disconnect();
  }, []);

  const live = state === "playing" || state === "held";
  return (
    <div class={`mover ${live ? "live" : ""}`}>
      <div class="seen" ref={host}>
        {left ? <img class="left-at" src={left.picture} alt={label} /> : pictures[still] && <Plate id={still} alt={label} eager />}
        {!live && (
          <button type="button" class="play" onClick={() => void start(false)} disabled={state === "loading"}>
            <Play />
            {state === "loading" ? "Getting it ready" : state === "failed" ? "Try again" : "See it move"}
          </button>
        )}
      </div>
      {state === "failed" && <p role="alert">The 3D body couldn't be opened. It needs a connection the first time.</p>}
      <div class={`scrub ${live ? "" : "idle"}`} hidden={!live && !roomy}>
        <button type="button" class="round" onClick={pauseOrPlay} aria-label={state === "playing" ? "Pause" : "Play"}>
          {state === "playing" ? <Pause /> : <Play />}
        </button>
        <label>
          <span class="sr">
            {label}: from {m.ends[0]} to {m.ends[1]}
          </span>
          <input ref={slider} type="range" min="0" max="100" step="any" defaultValue={String(shown * 100)} onInput={(e) => drag(Number(e.currentTarget.value) / 100)} />
          <span class="ends" aria-hidden="true">
            <span>{m.ends[0]}</span>
            {m.middle && <span>{m.middle}</span>}
            <span>{m.ends[1]}</span>
          </span>
        </label>
      </div>
      {m.note && <p class="note">{m.note}</p>}
    </div>
  );
}
