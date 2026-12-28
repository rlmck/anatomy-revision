import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "preact/hooks";
import type { App } from "../app";
import { ACTIONS, boneOf, branchesOf, filesFor, isNerve, isVessel, NERVES, onBody, partsOf, PLACES, placeById, placeOf, shownBy, skullBone, SPLIT, type Sort, type Sorts, UNMARKED, withBranches } from "../atlas/anatomy";
import { type Joint, jointById, JOINTS, pointsOf } from "../atlas/joints";
import { ENDS_AZ, look, type Mode, NONE } from "../atlas/looks";
import { type Move, MOVES, type MoveName } from "../atlas/moves";
import { closeTo, colourOf, drawnIn, headed, OPENED, paintFor, partNamed, partsIn } from "../atlas/parts";
import { CLOSE, POINTER, MARK_CLEAR, onLost, takeViewer, viewOf, viewOfMark, WHOLE } from "../atlas/stage";
import { landmarkById, landmarks, type Pack, type Structure, structureById } from "../atlas/structures";
import type { View, Viewer } from "../atlas/viewer";
import { cardById, topicById } from "../content";
import { useFocus, useKeys } from "../hooks";
import { Alone, Back, Bone, Book, Drop, Glass, JointIcon, Muscle, Nerve, Turn } from "../icons";
import { Plate } from "../Plate";
import { Page } from "./Root";
import { MemoryAid } from "./Session";

const KIND: Record<string, string> = { bone: "Bone", muscle: "Muscle", tendon: "Tendon or fascia", cartilage: "Cartilage", ligament: "Ligament", nerve: "Nervous system", artery: "Artery", vein: "Vein", lung: "Lung", airway: "Airway", valve: "Heart valve" };
const KIND_OF: Record<string, string> = { "cardio:right-atrium": "Heart chamber", "cardio:left-atrium": "Heart chamber", "cardio:right-ventricle": "Heart chamber", "cardio:left-ventricle": "Heart chamber" };

/** The switches, in the order they're read. */
const SORTS: readonly [sort: Sort, name: string, says: string, icon: () => preact.JSX.Element][] = [
  ["muscles", "Muscles", "Muscles", Muscle],
  ["bones", "Bones", "Bones", Bone],
  ["joints", "Joints", "Joints", JointIcon],
  ["nerves", "Nerves", "Nerves", Nerve],
  ["vessels", "Vessels", "Blood vessels", Drop],
];
const inView = (on: Sorts) => {
  const names = SORTS.filter(([s]) => on.has(s)).map(([, name]) => name.toLowerCase());
  const all = names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : (names[0] ?? "");
  return all ? `${all[0]!.toUpperCase()}${all.slice(1)} in view` : "In view";
};

interface Tag {
  id: string;
  name: string;
  x: number;
  y: number;
  /** Where the word sits. */
  tx: number;
  ty: number;
  side: "left" | "right";
  /** The colour of the part it names. */
  colour?: string | null;
}

const SHORT: Record<string, string> = { "neuro:primary-somatosensory-cortex": "Sensory cortex", "neuro:primary-motor-cortex": "Motor cortex" };
const short = (s: string, id = "") => SHORT[id] ?? s.replace(/ \(.*\)$/, "").replace(/^(Upper|Lower) and .*? (?=\w+$)/, "");
/** Where a word too long for a label can be split. */
const split = (s: string) => s.replace(/(Sternocleido|Semi)(mastoid|membranosus)/, "$1\u00ad$2").replace(/(carpo|tarso|Temporo)(phalangeal|mandibular)/, "$1\u00ad$2");

interface Label { id: string; name: string; x: number; y: number; side?: "left" | "right"; colour?: string | null }

/**
 * Shares the labels out down both sides of the picture, as level with what they point at as they can be without covering
 * any dot. In a crowd, a label whose dot can't be seen is left out: the part can still be tapped, and found by searching.
 */
function arrange(list: Label[], width: number, top: number, bottom: number, wide: boolean): Tag[] {
  const inset = wide ? 28 : 12;
  const most = wide ? 210 : 142;
  const long = (l: Label) => l.name.length * (wide ? 8.8 : 8) + (l.colour ? 42 : 24);
  const across = (l: Label) => Math.min(most, long(l));
  const tall = (l: Label) => Math.max(34, 6 + Math.ceil((l.name.length * (wide ? 8.8 : 8)) / (most - (l.colour ? 42 : 24))) * (wide ? 20 : 18));
  const apart = (a: Label, b: Label) => (tall(a) + tall(b)) / 2 + (wide ? 4 : 8);
  const fixed = (l: Label) => /^(place|pin)-/.test(l.id) || list.length <= 4;
  const over = (l: Label, side: string, at: number, q: Label) => !l.id.startsWith("place-") && Math.abs(q.y - at) < tall(l) / 2 + 6 && (side === "left" ? q.x < inset + across(l) + 5 : q.x > width - inset - across(l) - 5);

  const lay = (shown: Label[]) => {
    const out: Tag[] = [];
    for (const side of ["left", "right"] as const) {
      const mine = shown.filter((l) => (l.side ?? (l.x < width / 2 ? "left" : "right")) === side).slice(0, Math.floor((bottom - top) / (wide ? 38 : 42)));
      mine.sort((a, b) => a.y - b.y);
      const ys: number[] = [];
      mine.forEach((l, i) => {
        const least = i ? ys[i - 1]! + apart(mine[i - 1]!, l) : top;
        const from = Math.max(least, l.y);
        const clear = (at: number) => at >= least && !shown.some((q) => over(l, side, at, q));
        let at = from;
        for (let d = 0; d <= 72; d += 4) {
          const found = [from - d, from + d].find(clear);
          if (found !== undefined) {
            at = found;
            break;
          }
        }
        ys.push(at);
      });
      // Anything pushed off the bottom moves everything above it up just enough.
      for (let i = ys.length - 1, limit = bottom - 20; i >= 0; i--) {
        ys[i] = Math.min(ys[i]!, limit);
        if (i) limit = ys[i]! - apart(mine[i - 1]!, mine[i]!);
      }
      mine.forEach((l, i) => out.push({ ...l, side, tx: side === "left" ? inset : width - inset, ty: ys[i]! }));
    }
    return out;
  };

  let shown = list;
  for (;;) {
    const out = lay(shown);
    // Where a word covers a dot, the less important of the two goes, starting from the end of the list. Then everything is laid out again.
    const goes = shown.flatMap((q, i) => (fixed(q) ? [] : out.filter((l) => over(l, l.side, l.ty, q) && Math.abs(q.y - l.ty) < tall(l) / 2 + 3).map((l) => Math.max(i, shown.findIndex((s) => s.id === l.id)))));
    if (!goes.length) return out;
    const last = Math.max(...goes);
    shown = shown.filter((_, i) => i !== last);
  }
}

/** What's missing when some files won't load. The nerves of the head are with the brain. */
const missing = (files: readonly Pack[]) => (files.every((p) => p === "nerves" || p === "brain") ? "The nerves" : files.every((p) => p === "vessels") ? "The blood vessels" : "Some parts");

/** The name of a part or a joint. */
const called = (id: string) => structureById.get(id)?.name ?? jointById.get(id)?.name ?? "";

/** Nerves and vessels are picked and named among each other. The body turns to show each one, but stays where it is. */
const isLine = (s: Structure | undefined) => !!s && (isNerve(s) || isVessel(s));
/** "Branch of the" and so on, for one or several. */
const COMES: Record<string, [one: string, many: string]> = { B: ["Branch of the", "Branches of the"], C: ["Continues from the", "Continue from the"], D: ["Drains into the", "Drain into the"] };
const comes = (s: Structure) => COMES[s.how!]![/(arteries|veins|branches)$/i.test(s.name.split(/ of | beside /)[0]!) ? 1 : 0];
const small = (name: string) => name[0]!.toLowerCase() + name.slice(1);

/** Cards about where several structures meet, which keep a word of their own beside the names of the parts. */
const JOINED = new Set(["msk:pes-anserinus", "msk:medial-longitudinal-arch"]);
const away = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);

export function Atlas({ app }: { app: App }) {
  const [placeId, partId] = app.args;
  const place = placeById.get(placeId ?? "") ?? null;
  const picked = partId && onBody(partId) ? partId : null;
  const parts = picked ? partsOf(picked) : [];
  const mark = picked ? landmarkById.get(picked) : undefined;
  /** What it's made of, each with a name and a colour. A bump on a bone is one part of its bone. */
  const [into, setInto] = useState<number | null>(null);
  const whole = picked ? partsIn(picked) : [];
  const makeup = picked && into !== null ? partsIn(picked, into) : whole;

  const stage = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const tagsRef = useRef<HTMLDivElement>(null);
  const [viewer, setViewer] = useState<Viewer | null>(null);
  const [state, setState] = useState<"opening" | "ready" | "none" | "failed">("opening");
  const [tags, setTags] = useState<Tag[]>([]);
  const [layer, setLayer] = useState(1);
  const [on, setOn] = useState<Sorts>(NONE);
  const [deep, setDeep] = useState(false);
  const [mode, setMode] = useState<Mode>("place");
  const [move, setMove] = useState<MoveName | null>(null);
  const [turned, setTurned] = useState(false);
  /** The number of the part that's picked out from the rest. */
  const [only, setOnly] = useState<number | null>(null);
  /** Where it was looked at from before that, to go back to. */
  const zoomed = useRef<View | null>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [seen, setSeen] = useState<string[]>([]);
  const [again, setAgain] = useState(0);
  /** Files that wouldn't load, though there's a body to look at without them. */
  const [lacking, setLacking] = useState<Pack[]>([]);
  const [tries, setTries] = useState(0);
  const [, setLoads] = useState(0);
  const heading = useFocus<HTMLHeadingElement>(`${placeId}/${partId}`);

  const actions = (picked && ACTIONS[picked]) || [];
  const nerveIds = (picked && NERVES[picked]) || [];
  const region = !!place?.packs.includes("body");
  const joint: Joint | undefined = picked ? jointById.get(picked) : undefined;
  const line = !mark && parts.length > 0 && parts.every(isLine);
  // Picked in a region, a nerve or vessel stays among the others there. One opened by its address switches its own kind on.
  const stays = region && line;
  const shown: Sorts = new Set([...on, ...(stays && parts.some(isNerve) ? (["nerves"] as const) : []), ...(stays && parts.some(isVessel) ? (["vessels"] as const) : [])]);
  /** What gets named and picked first: only what's switched on, if anything is. */
  const asks: Sorts = region ? shown : placeId === "nerves" || placeId === "vessels" ? new Set([placeId]) : NONE;
  const asked = asks.size > 0;
  /** Its parts are coloured and named while it's looked at, but not while it moves or shows its ends or nerve. */
  const naming = makeup.length > 0 && (mode === "place" || mode === "alone");
  const kinds = [...shown].sort().join();
  /** The joints to point out: the main ones, and the small ones too if asked for. */
  const joints = region && !picked && on.has("joints") ? JOINTS.filter((j) => deep || !j.small) : [];

  // A new place starts whole, and a new part starts among its neighbours.
  const last = useRef("");
  if (last.current !== `${placeId}`) {
    last.current = `${placeId}`;
    if (layer !== 1) setLayer(1);
    if (on.size) setOn(NONE);
    if (deep) setDeep(false);
  }
  const lastPart = useRef<string | null>(null);
  if (lastPart.current !== picked) {
    const stayed = region && (stays || (!picked && isLine(structureById.get(lastPart.current ?? ""))));
    lastPart.current = picked;
    if (mode !== "place") setMode("place");
    if (move) setMove(null);
    if (only !== null) setOnly(null);
    if (into !== null) setInto(null);
    zoomed.current = null;
    if (turned && !stayed) setTurned(false);
  }

  useLayoutEffect(() => {
    const v = takeViewer(stage.current!);
    if (!v) return setState("none");
    v.inPage = false;
    setViewer(v);
    // A new view starts from nothing: the files are read again, and then everything is drawn and named again.
    onLost(() => {
      first.current = true;
      setViewer(null);
      setState("opening");
      setTags([]);
      setAgain((n) => n + 1);
    });
    const measure = () => setBox({ w: stage.current?.clientWidth ?? 0, h: stage.current?.clientHeight ?? 0 });
    const watch = new ResizeObserver(measure);
    watch.observe(stage.current!);
    if (panel.current) watch.observe(panel.current);
    measure();
    return () => {
      watch.disconnect();
      v.onRest = v.onMove = v.onPlay = () => {};
      v.onTap = () => {};
      v.play([], null);
      onLost(null);
    };
  }, [again]);

  // The figure sits in the space the panel leaves.
  useLayoutEffect(() => {
    if (!viewer || !box.w) return;
    const wide = innerWidth >= 900;
    const p = panel.current?.getBoundingClientRect();
    const s = stage.current!.getBoundingClientRect();
    const wiped = viewer.resize(box.w, box.h, wide ? { top: 24, bottom: 24, left: 24, right: p ? s.right - p.left + 12 : 24 } : { top: 60, bottom: p ? Math.max(12, s.bottom - p.top + 8) : 12, left: 8, right: 8 });
    if (wiped) viewer.drawNow();
  }, [viewer, box, placeId, picked]);

  // What to load. The first thing opened is the body, and everything else follows once that's on screen.
  const need = filesFor(place, parts, [...(shown.has("nerves") || mode === "nerve" ? (["nerves", "brain"] as const) : []), ...(shown.has("vessels") ? (["vessels"] as const) : [])]);
  useEffect(() => {
    if (!viewer) return;
    let here = true;
    setLacking([]);
    void Promise.allSettled(need.map((p) => viewer.load(p))).then((got) => {
      if (!here) return;
      const lost = need.filter((_, i) => got[i]!.status === "rejected");
      if (lost.length) console.warn("Couldn't load", lost.join());
      else app.keepAtlas();
      // Without the place's own files there's nothing to see. Without the rest, there is.
      setState((place?.packs ?? ["body"]).some((p) => lost.includes(p)) ? "failed" : "ready");
      setLacking(lost);
      setLoads((n) => n + 1);
    });
    return () => void (here = false);
  }, [viewer, need.join(), tries]);
  const retry = () => {
    if (state === "failed") setState("opening");
    setTries((n) => n + 1);
  };

  useEffect(() => {
    if (!viewer) return;
    viewer.halve(place?.id === "brain" && layer === 2 && !parts.length);
    viewer.setLook(look({ place, layer, on: shown, parts: mark ? [boneOf(picked!)!] : parts, mode, nerveIds, focus: naming && (only !== null || into !== null), whole: mode === "move" ? parts.filter((p) => !viewer.pulls(p.id)).map((p) => p.id) : [], ...(mark ? { clear: MARK_CLEAR[picked!] ?? [] } : joint && { clear: joint.clear ?? [] }) }), mode === "move");
    const bone = mark && boneOf(picked!)!.id;
    const own = bone ? partNamed(bone, picked!) : -1;
    viewer.paint(naming ? paintFor(picked!, only, into) : bone && own >= 0 ? paintFor(bone, own) : null);
    viewer.mark(mode === "move" ? [] : joint ? joint.at : pointsOf(joints, place?.at));
  }, [viewer, placeId, picked, layer, kinds, deep, mode, state, only, into]);

  // Where to look from. Turning it round goes to the opposite side.
  const first = useRef(true);
  const was = useRef({ placeId, stays, turned, found: "" });
  /** A nerve or vessel that's ready to be turned to. What covers it depends on everything else in view, so its best side is looked for when it's picked. */
  const found = viewer && line && !CLOSE[picked!] && (region || placeId === "nerves" || placeId === "vessels") && state === "ready" && parts.every((p) => (Object.keys(p.at) as Pack[]).some((k) => viewer.has(k))) ? picked! : "";
  useEffect(() => {
    if (!viewer || !box.w) return;
    const before = was.current;
    was.current = { placeId, stays, turned, found };
    const seek = !!found && before.found !== found;
    if (!first.current && before.turned !== turned && (only !== null || into !== null)) return viewer.fly({ ...viewer.where, az: viewer.where.az + 180 }, 950);
    const ids = new Set(parts.map((p) => p.id));
    if (!first.current && before.placeId === placeId && (stays || (before.stays && !picked))) {
      if (seek) viewer.fly(viewer.best(ids, viewer.where), 950);
      else if (before.turned !== turned) viewer.fly({ ...viewer.where, az: viewer.where.az + 180 }, 950);
      return;
    }
    if (seek && !stays) {
      viewer.fly(viewer.best(ids, viewOf(picked!, parts, place)), first.current ? 0 : 950);
      first.current = false;
      return;
    }
    const view = (picked && !stays && (mode === "place" || mode === "alone" ? OPENED[picked]?.view : null)) || (picked && !stays && (mark ? viewOfMark(picked) : viewOf(picked, parts, place))) || (place ? { at: place.at, r: place.r * (innerWidth < 900 && !place.packs.includes("body") && place.r < 0.5 ? 1.22 : 1), ...(place.r > 0.5 && { wide: 0.62 }), az: place.az, el: place.el ?? 0 } : WHOLE);
    const m: Move | null = move ? MOVES[move] : null;
    const to = m ? { ...view, r: Math.max(view.r * 1.5, 0.26), az: m.az ?? 0, el: m.el ?? 0 } : mode === "nerve" ? { ...view, r: Math.max(view.r * 1.25, 0.16) } : mode === "attach" ? { ...view, az: ENDS_AZ[picked ?? ""] ?? view.az } : view;
    viewer.fly({ ...to, az: to.az + (turned ? 180 : 0) }, first.current ? 0 : 950);
    first.current = false;
  }, [viewer, placeId, picked, turned, move, mode === "nerve", mode === "attach" && picked && ENDS_AZ[picked], !!box.w, found]);

  // A part on the far side is turned to, and a small one is looked at more closely.
  useEffect(() => {
    if (!viewer || state !== "ready" || !naming) return;
    const back = into !== null ? whole[into]!.inside!.view : zoomed.current;
    const was = viewer.where;
    if (only === null) {
      // Letting go of it goes back to where it was looked at from.
      if (back) viewer.fly(back, 950);
      if (into === null) zoomed.current = null;
      else zoomed.current ??= was;
      return;
    }
    zoomed.current ??= viewer.where;
    const m = makeup[only]!.mark;
    const from = { ...viewer.where, r: (back ?? viewer.where).r };
    viewer.fly(m ? { ...from, az: (Math.atan2(m.n[0], m.n[2]) * 180) / Math.PI, el: Math.max(-60, Math.min(60, Math.asin(m.n[1]) * (180 / Math.PI))) } : viewer.best(new Set(parts.map((p) => p.id)), closeTo(makeup[only]!, from) ?? from, only), 950);
  }, [viewer, only, into]);
  useEffect(() => {
    if (!viewer || state !== "ready") return;
    viewer.play(parts.map((p) => p.id), mode === "move" ? move : null, true);
  }, [viewer, state, mode, move, picked]);

  // Each line starts where its word ends, which is only known once the word is on the page.
  useLayoutEffect(() => {
    for (const el of tagsRef.current?.querySelectorAll<HTMLElement>("[data-tag]") ?? []) {
      const t = tags[Number(el.dataset.tag)];
      const line = tagsRef.current!.querySelectorAll("polyline")[Number(el.dataset.tag)];
      if (!t || !line) continue;
      // A word lying right on top of the part it names needs no line.
      const edge = t.side === "left" ? t.tx + el.offsetWidth : t.tx - el.offsetWidth;
      const over = (t.side === "left" ? t.x < edge + 5 : t.x > edge - 5) && Math.abs(t.y - t.ty) < el.offsetHeight / 2 + 4;
      (line.parentNode as SVGElement).style.display = over ? "none" : "";
      line.setAttribute("points", `${t.side === "left" ? t.tx + el.offsetWidth : t.tx - el.offsetWidth},${t.ty} ${t.x},${t.y}`);
    }
  }, [tags]);

  /* ---------- labels ---------- */

  /** Every joint that can be seen, for taps. */
  const dots = useRef<{ id: string; x: number; y: number }[]>([]);
  useEffect(() => {
    if (!viewer) return;
    const wide = innerWidth >= 900;
    const p = panel.current?.getBoundingClientRect();
    const s = stage.current!.getBoundingClientRect();
    const right = wide && p ? box.w - (s.right - p.left) - 12 : box.w;
    const bottom = !wide && p ? p.top - s.top - 10 : box.h - 16;
    const top = wide ? (place ? 92 : 40) : 74;
    const pins: { id: string; name: string; at: [number, number, number]; rig: number }[] = [];
    if (picked && !mark && (mode === "attach" || mode === "alone" || mode === "move"))
      for (const [role, name] of [[1, "Origin"], [2, "Insertion"]] as const) {
        const each = (SPLIT[picked] ?? []).filter((x) => x.role === role);
        // Once it moves there's only room for one word at each end.
        const want = each.length && mode !== "move" ? each : [{ name, at: each[0]?.at }];
        want.forEach((x, i) => {
          const a = parts.map((p) => viewer.attachment(p.id, role, x.at)).find(Boolean);
          if (a) pins.push({ id: `pin-${role}${i ? `-${i}` : ""}`, name: x.name, ...a });
        });
      }
    if (picked && !mark && !line && !(naming && !JOINED.has(picked)) && mode === "place" && POINTER[picked]) pins.push({ id: picked, name: short(card?.term ?? structureById.get(picked)?.name ?? "", picked), at: POINTER[picked], rig: 0 });
    else if (joint) pins.push({ id: joint.id, name: short(card?.term ?? joint.name), at: joint.at[0]!.slice(0, 3) as [number, number, number], rig: 0 });
    if (mark && picked) pins.push({ id: picked, name: mark.name, at: mark.at, rig: 0 });
    // The word points to where the nerve comes closest to the muscle, which is only known once the nerves have loaded.
    const pinNerves = () => {
      if (mode !== "nerve" || pins.length) return;
      for (const id of nerveIds) {
        const n = structureById.get(id)!;
        const [x, y, z] = parts[0]!.at.body!;
        const at = viewer.closest(withBranches(n).map((s) => s.id), [x, y, z]);
        if (at) pins.push({ id, name: short(n.name), at, rig: 0 });
      }
    };

    let turns = 0;
    const settle = async () => {
      if (state !== "ready") return;
      pinNerves();
      const turn = ++turns;
      let list: { id: string; name: string; x: number; y: number; side?: "left" | "right" }[];
      if (!place) {
        list = PLACES.flatMap((q) => {
          const back = Math.cos((viewer.where.az * Math.PI) / 180) < 0;
          if (!q.label || (q.id === "back" && !back) || (q.id === "chest" && back)) return [];
          const [x, y] = viewer.project(q.label.at);
          return [{ id: `place-${q.id}`, name: q.name, x, y, side: back ? (q.label.side === "left" ? ("right" as const) : ("left" as const)) : q.label.side }];
        });
      } else if (pins.length && !naming) {
        const at = pins.map((q) => {
          const [x, y] = viewer.project(q.at, q.rig);
          return { id: q.id, name: q.name, x, y };
        });
        // Two places level with each other get their words on opposite sides, or one's line would run over the other.
        list = at.map((q) => {
          const beside = at.find((o) => o !== q && pinClass(o.id) && pinClass(o.id) === pinClass(q.id) && Math.abs(o.y - q.y) < 30);
          return beside ? { ...q, side: q.x < beside.x || (q.x === beside.x && q.id < beside.id) ? ("left" as const) : ("right" as const) } : q;
        });
      } else {
        // The phone can take the graphics away before it answers.
        const found = await viewer.spotsSoon(asked || line || naming ? 620 : 260).catch(() => null);
        // If it moved off in the meantime, this runs again when it stops.
        if (!found || turn !== turns || !viewer.still) return;
        const { spots, near } = found;
        if (naming) {
          const inside = (q: { x: number; y: number }) => q.x > 10 && q.x < right - 10 && q.y > top - 8 && q.y < bottom - 4;
          const [az, el] = [(viewer.where.az * Math.PI) / 180, (viewer.where.el * Math.PI) / 180];
          list = [
            ...pins.map((q) => ({ id: q.id, name: q.name, p: viewer.project(q.at) })).map(({ p: [x, y], ...q }) => ({ ...q, x, y })),
            ...makeup.flatMap((p, n) => {
              if (only !== null && n !== only) return [];
              const label = { id: `part-${n}`, name: p.name, colour: colourOf(makeup, n) };
              if (!p.mark) return found.parts.filter((q) => q.part === n && q.size > 0.00012 && inside(q)).map(({ x, y }) => ({ ...label, x, y }));
              // A bump can be seen from the side, but a hole only from nearly straight in front.
              const [x, y] = viewer.project(p.mark.at);
              const [nx, ny, nz] = p.mark.n;
              const facing = (nx * Math.sin(az) + nz * Math.cos(az)) * Math.cos(el) + ny * Math.sin(el);
              return inside({ x, y }) && (p.mark.hole ? Math.abs(facing) > 0.7 : facing > -0.1 && near(x, y, parts[0])) ? [{ ...label, x, y }] : [];
            }),
          ];
          setTags(arrange(list, right, top, bottom, wide));
          return tagsRef.current?.classList.remove("moving");
        }
        const inView = spots.filter((q) => (asked ? shownBy(structureById.get(q.id)!, asks) || parts.some((x) => x.id === q.id) : true) && q.size > (asked || line ? 0.00016 : 0.0012) && q.x > 10 && q.x < right - 10 && q.y > top - 8 && q.y < bottom - 4);
        // In a region, a nerve at the edge of the picture belongs to the part of the body next door, so it's listed last and not labelled.
        const { at, r } = viewer.where;
        const [cx, cy] = viewer.project(at);
        const reach = Math.abs(viewer.project([at[0], at[1] + r, at[2]])[1] - cy);
        const central = (q: { x: number; y: number }) => !region || !asked || Math.hypot((q.x - cx) * 1.5, q.y - cy) < reach;
        // A joint is in view if it's coloured in, and what's drawn there is one of its own bones.
        const coloured = new Set(pointsOf(joints, place.at));
        const behind = Math.cos((viewer.where.az * Math.PI) / 180) < 0;
        dots.current = joints.filter((j) => !j.front || !behind).flatMap((j) => j.at.filter((p) => coloured.has(p)).map((p) => viewer.project([p[0], p[1], p[2]])).filter(([x, y]) => x > 10 && x < right - 10 && y > top - 8 && y < bottom - 4 && j.bones.some((b) => near(x, y, structureById.get(b)))).map(([x, y]) => ({ id: j.id, x, y })));
        const meets = joints.flatMap((j) => dots.current.find((d) => d.id === j.id && central(d)) ?? []);
        if (!picked) setSeen([...meets.map((d) => d.id), ...[...inView].sort((a, b) => Number(central(b)) - Number(central(a))).map((q) => q.id)]);
        const from = structureById.get(picked ?? "")?.from;
        // What was picked comes first, then its own parts, then what it comes from and what comes off it.
        const rank = (id: string) => (id === picked ? 5 : parts.some((x) => x.id === id) ? 4 : line && (id === from || structureById.get(id)!.from === picked) ? 3 : picked && !stays ? 0 : cardById.has(id) || (layer === 4 && placeId === "head" && skullBone(id)) ? 2 : 1);
        const chosen = inView.filter((q) => rank(q.id) > (central(q) ? 0 : 2)).sort((a, b) => rank(b.id) - rank(a.id) || b.size - a.size);
        const room = picked && !line ? 4 : wide ? 14 : 9;
        list = [...meets.map((d) => ({ ...d, name: short(called(d.id)) })), ...chosen.map((q) => ({ id: q.id, name: short(called(q.id), q.id), x: q.x, y: q.y }))].slice(0, room);
        if (layer === 4 && region && !picked && !asked)
          // The biggest bones, then the landmarks, then the rest.
          list = [
            ...list.slice(0, 6),
            ...landmarks
              .filter((l) => cardById.has(l.id))
              .sort((a, b) => away(a.at, place.at) - away(b.at, place.at))
              .slice(0, wide ? 9 : 6)
              .flatMap((l) => {
                const [x, y] = viewer.project(l.at);
                // Only if the bone it's on is what's really there, and not something in front.
                const az = (viewer.where.az * Math.PI) / 180;
                const facing = l.n[0] * Math.sin(az) + l.n[2] * Math.cos(az) > -0.1;
                return facing && x > 20 && x < right - 20 && y > top && y < bottom && near(x, y, boneOf(l.id)) ? [{ id: l.id, name: l.name, x, y }] : [];
              }),
            ...list.slice(6),
          ].slice(0, wide ? 14 : 11);
      }
      setTags(arrange(list, right, top, bottom, wide));
      tagsRef.current?.classList.remove("moving");
    };
    const follow = () => {
      if (mode === "move" && move) {
        // While the joint moves, its two labels ride on the bones.
        for (const q of pins) {
          const [x, y] = viewer.project(q.at, q.rig);
          const el = tagsRef.current?.querySelector<HTMLElement>(`[data-pin="${q.id}"]`);
          if (el) el.style.transform = `translate(${x}px, ${y}px)`;
        }
        // They may have been hidden for a camera that was still on its way here.
        tagsRef.current?.classList.remove("moving");
      } else tagsRef.current?.classList.add("moving");
    };
    // The words from before the movement would flash up in the wrong places when it's over.
    if (mode === "move") setTags((t) => (t.length ? [] : t));
    viewer.onRest = () => void settle();
    viewer.onMove = follow;
    viewer.wake();
    return () => {
      turns = -1e9;
      viewer.onRest = viewer.onMove = () => {};
    };
  }, [viewer, state, placeId, picked, layer, kinds, deep, mode, move, box, only, into]);

  /* ---------- touch and keys ---------- */

  const open = (id: string, here = true) => {
    // A branch that isn't in an organ's own files is shown where it's among its neighbours, not floating beside the organ.
    const [first] = partsOf(id);
    const to = place && !region && (!first || [...place.packs, "body" as const].some((p) => first.at[p])) ? place : (placeOf(id) ?? place);
    // Something at the edge of this region is still opened here, so the camera doesn't wander off.
    app.go("atlas", { args: [(place && place.packs.includes("body") && (structureById.get(id)?.at.body || landmarkById.has(id) || jointById.has(id) || (here && asked && structureById.has(id) && shownBy(structureById.get(id)!, asks))) ? place : to)?.id ?? "shoulder", id], replace: !!picked });
  };
  /** A part with a page of its own is opened. Any other is picked out from the rest, and pressed again to put it back. */
  const pressPart = (n: number) => (makeup[n]!.opens ? open(makeup[n]!.opens!) : makeup[n]!.inside ? enter(n) : setOnly(n === only ? null : n));
  const enter = (n: number | null) => {
    setOnly(null);
    setInto(n);
  };
  const goPlace = (id: string) => app.go("atlas", { args: [id] });
  useEffect(() => {
    if (!viewer) return;
    viewer.onTap = (x, y) => {
      if (state !== "ready") return;
      // Nerves and vessels are thin, so when they're on, one near the finger is chosen before a bone right under it.
      const s = (asked && viewer.pick(x, y, 20, (q) => shownBy(q, asks))) || viewer.pick(x, y);
      if (!place) {
        if (!s) return;
        const near = PLACES.filter((q) => q.label).map((q) => {
          const flip = [[...q.at] as [number, number, number], [-q.at[0], q.at[1], q.at[2]] as [number, number, number]];
          return { q, d: Math.min(...flip.map((c) => { const [a, b] = viewer.project(c); return Math.hypot(a - x, b - y) / q.r; })) + (q.id === "back" && Math.cos((viewer.where.az * Math.PI) / 180) > 0 ? 9e3 : 0) + (q.id === "chest" && Math.cos((viewer.where.az * Math.PI) / 180) < 0 ? 9e3 : 0) };
        });
        return goPlace(near.reduce((a, b) => (b.d < a.d ? b : a)).q.id);
      }
      const far = (d: { x: number; y: number }) => Math.hypot(d.x - x, d.y - y);
      const dot = joints.length ? dots.current.reduce<(typeof dots.current)[number] | null>((a, d) => (far(d) < (a ? far(a) : 24) ? d : a), null) : null;
      const own = naming && (!s || parts.some((p) => p.id === s.id)) ? viewer.pickPart(x, y) : null;
      if (dot) open(dot.id);
      else if (own !== null) pressPart(own);
      else if (only !== null && (!s || s.id === picked)) setOnly(null);
      else if (into !== null && !s) setInto(null);
      else if (s && s.id !== picked) open(s.id);
      else if (!s && picked) app.go("atlas", { args: [place.id], replace: true });
    };
  }, [viewer, state, placeId, picked, layer, kinds, deep, seen, mode, only, into]);

  const up = () => (only !== null ? setOnly(null) : into !== null ? setInto(null) : picked ? app.go("atlas", { args: [place!.id], replace: true }) : place ? app.go("atlas") : app.go("today"));
  const spin = (az: number, el = 0) => () => viewer?.turn(az, el);
  const zoom = (by: number) => () => viewer?.zoom(by);
  useKeys({ Escape: up, ArrowLeft: spin(20), ArrowRight: spin(-20), ArrowUp: spin(0, 12), ArrowDown: spin(0, -12), "+": zoom(0.8), "=": zoom(0.8), "-": zoom(1.25), t: () => setTurned((x) => !x) });

  const card = picked ? cardById.get(picked) : undefined;
  const structure = picked ? structureById.get(picked) : undefined;
  const title = card?.term ?? mark?.name ?? joint?.name ?? structure?.name ?? place?.name ?? "Atlas";
  const topic = card ? topicById.get(card.topic) : undefined;
  const moving = mode === "move" && !!move;
  // Some muscles have only one end marked on the model, or neither, so only what's marked gets its word and can be shown.
  const ends = useMemo(() => (viewer && state === "ready" && card?.action ? [1, 2].filter((r) => parts.some((p) => viewer.attachment(p.id, r as 1 | 2))) : []), [viewer, state, picked]);
  const unmarked = card && ends.length ? [...(card.origin && !ends.includes(1) ? ["the origin"] : []), ...(card.insertion && !ends.includes(2) ? ["the insertion"] : []), ...(UNMARKED[card.id] ? [UNMARKED[card.id]] : [])].join(", and ") : "";
  const parent = structureById.get(structure?.from ?? "");
  const off = picked ? branchesOf(picked) : [];
  const onwards = off.filter((s) => s.how === "C");
  const branches = off.filter((s) => s.how !== "C");
  const go = (id: string) => open(id, seen.includes(id));
  /** The bones that meet at a joint, or the joints a bone is part of. */
  const meets = joint ? joint.bones : structure?.kind === "bone" ? JOINTS.filter((j) => j.bones.includes(structure.id)).map((j) => j.id) : [];
  const ofSkull = picked ? skullBone(picked) : null;
  const flick = (sort: Sort) => {
    const next = new Set(on);
    if (!next.delete(sort)) next.add(sort);
    setOn(next);
    // With the muscles peeled away there would be none to pick out.
    if (next.has("muscles") && layer === 4) setLayer(1);
  };
  const peel = (n: number) => {
    setLayer(n);
    if (n === 4 && on.has("muscles")) setOn(new Set([...on].filter((s) => s !== "muscles")));
  };
  // Origin and insertion are shown together, so going from one to the other keeps them.
  const row = useRef("");
  const choose = (m: Mode, from = "") => {
    const swapped = m === mode && from !== row.current;
    row.current = from;
    if (swapped) return;
    if (m !== "alone") enter(null);
    setMove(m === "move" ? (actions[0] ?? null) : null);
    setMode(mode === m ? "place" : m);
    if (mode === m) setMove(null);
  };

  return (
    <Page app={app} name={`atlas-page ${place ? "in" : "whole"}`} deck={picked ? card?.deck : undefined}>
      <main>
        <div class={`stage ${state}`} ref={stage}>
          {state === "opening" && <Plate id="body-front" class="poster" alt="" />}
          <div class="tags moving" ref={tagsRef}>
            <svg aria-hidden="true">
              {!moving && tags.map((t) => (
                <g key={t.id} class={t.colour ? "part" : pinClass(t.id)} style={t.colour ? { color: `var(${t.colour})` } : undefined}>
                  <polyline points={`${t.tx},${t.ty} ${t.x},${t.y}`} />
                  <circle cx={t.x} cy={t.y} r="3.4" />
                </g>
              ))}
            </svg>
            {moving
              ? ends.map((r) => (
                  <span key={r} data-pin={`pin-${r}`} class={`ride pin-${r}`}>
                    <b>{r === 1 ? "Origin" : "Insertion"}</b>
                  </span>
                ))
              : tags.map((t, i) => {
                  const part = t.id.startsWith("part-") ? Number(t.id.slice(5)) : null;
                  const style = { top: `${t.ty}px`, [t.side]: `${t.side === "left" ? t.tx : box.w - t.tx}px` };
                  return t.id.startsWith("pin-") || t.id === picked || nerveIds.includes(t.id) ? (
                    <span key={t.id} data-tag={i} class={`tag ${t.side} still ${pinClass(t.id)}`} style={style}>
                      {split(t.name)}
                    </span>
                  ) : (
                    <button key={t.id} data-tag={i} type="button" class={`tag ${t.side}`} style={style} aria-pressed={part !== null && !makeup[part]?.opens ? part === only : undefined} onClick={() => (part !== null ? pressPart(part) : t.id.startsWith("place-") ? goPlace(t.id.slice(6)) : open(t.id))}>
                      {t.colour && <i style={{ background: `var(${t.colour})` }} />}
                      {split(t.name)}
                    </button>
                  );
                })}
          </div>
          {(place || picked) && (
            <button type="button" class="round back" onClick={up} aria-label={picked ? `Back to ${place!.name.toLowerCase()}` : "Back to the whole body"}>
              <Back />
            </button>
          )}
          {state === "ready" && (
            <div class="tools">
              <button type="button" class="round" onClick={() => setTurned((x) => !x)} aria-label="Turn round to the other side" title="Turn round">
                <Turn />
              </button>
              {structure && structure.at.body && (
                <button type="button" class="round" aria-pressed={mode === "alone"} onClick={() => choose("alone")} aria-label="Show it on its own" title="On its own">
                  <Alone />
                </button>
              )}

            </div>
          )}
          {(state === "none" || state === "failed") && (
            <div class="sorry" role="alert">
              <p>{state === "none" ? "This browser can't show the 3D body. The guides have pictures of every part." : "The 3D body couldn't be loaded. It needs a connection the first time, and then works offline."}</p>
              {state === "failed" ? (
                <button type="button" class="btn" onClick={retry}>
                  Try again
                </button>
              ) : (
                <button type="button" class="btn" onClick={() => app.go("guides")}>
                  Open the guides
                </button>
              )}
            </div>
          )}
          {state === "ready" && lacking.length > 0 && (
            <div class="sorry short" role="alert">
              <p>{missing(lacking)} couldn't be loaded. They need a connection the first time.</p>
              <button type="button" class="chip" onClick={retry}>
                Try again
              </button>
            </div>
          )}
        </div>

        <section class="panel" ref={panel} aria-label={title}>
          {!place && (
            <>
              <h1 ref={heading} tabIndex={-1}>
                Atlas
              </h1>
              <p class="hint">{state === "opening" ? "Opening the 3D body." : "Tap a part to go in. Drag to turn, pinch to zoom."}</p>
              <ul class="organs-row">
                {PLACES.filter((p) => !p.label).map((p) => (
                  <li key={p.id}>
                    <button type="button" onClick={() => goPlace(p.id)}>
                      <Plate id={`place-${p.id}`} alt="" />
                      <span>{p.name}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          {place && !picked && (
            <>
              <h1 ref={heading} tabIndex={-1}>
                {place.name}
              </h1>
              {region && (
                <div class="sorts" role="group" aria-label="Pick out">
                  {SORTS.map(([sort, name, says, Icon]) => (
                    <button key={sort} type="button" class={sort} aria-pressed={on.has(sort)} aria-label={says} onClick={() => flick(sort)}>
                      <Icon />
                      {name}
                    </button>
                  ))}
                </div>
              )}
              {on.has("joints") && (
                <fieldset class="peel depth">
                  <legend>Which joints</legend>
                  {[false, true].map((all) => (
                    <label key={String(all)}>
                      <input type="radio" name="depth" checked={deep === all} onChange={() => setDeep(all)} />
                      <span>{all ? "Small ones too" : "Main joints"}</span>
                    </label>
                  ))}
                </fieldset>
              )}
              {place.peel.length > 0 && (!on.has("joints") || on.has("muscles")) && (
                <fieldset class="peel">
                  <legend>Peel back</legend>
                  {place.peel.map(([n, name]) => (
                    <label key={n}>
                      <input type="radio" name="layer" checked={layer === n} onChange={() => peel(n)} />
                      <span>
                        <Glass n={place.peel.findIndex(([x]) => x === n)} of={place.peel.length} />
                        {name}
                      </span>
                    </label>
                  ))}
                </fieldset>
              )}
              {seen.length > 0 && (
                <div class="parts">
                  <h2>{inView(asks)}</h2>
                  <ul>
                    {seen.slice(0, 40).map((id) => (
                      <li key={id}>
                        <button type="button" onClick={() => open(id)}>
                          <i class={structureById.get(id)?.kind ?? "joint"} />
                          {short(called(id), id)}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div class="links">
                {place.topics.map((t) => (
                  <button key={t} type="button" class="chip" data-deck={topicById.get(t)!.deck} onClick={() => app.go("guide", { args: [t] })}>
                    <Book />
                    {topicById.get(t)!.name}
                  </button>
                ))}
              </div>
            </>
          )}
          {place && picked && (
            <>
              <h1 ref={heading} tabIndex={-1} data-long={title.length > 22 || undefined}>
                {title}
              </h1>
              {card?.full && <p class="full">{card.full}</p>}
              <p class="what">{card ? card.definition : joint ? `${joint.what}.` : ofSkull ? `${ofSkull.what}.` : (KIND_OF[picked] ?? (structure && isNerve(structure) ? "Nerve" : KIND[structure?.kind ?? "bone"]))}</p>
              {makeup.length > 0 && (
                <div class="off">
                  <h2>{into === null ? headed(picked) : `Parts of ${whole[into]!.name}`}</h2>
                  <ul class="makeup">
                    {makeup.map((p, n) => drawnIn(picked, p, need) && (
                      <li key={p.name}>
                        <button type="button" class="chip" aria-pressed={p.opens ? undefined : n === only} onClick={() => (mode !== "place" && mode !== "alone" ? choose("place") : undefined, pressPart(n))}>
                          <i style={{ background: colourOf(makeup, n) ? `var(${colourOf(makeup, n)})` : undefined }} />
                          {p.name}
                        </button>
                      </li>
                    ))}
                    {into !== null && (
                      <li>
                        <button type="button" class="chip back" onClick={() => enter(null)}>
                          <Back />
                          All of them
                        </button>
                      </li>
                    )}
                  </ul>
                </div>
              )}
              {parent && (
                <p class="from">
                  {comes(structure!)}{" "}
                  <button type="button" onClick={() => go(parent.id)}>
                    {small(short(parent.name))}
                  </button>
                </p>
              )}
              {onwards.map((s) => (
                <p key={s.id} class="from">
                  Continues as the{" "}
                  <button type="button" onClick={() => go(s.id)}>
                    {small(short(s.name))}
                  </button>
                </p>
              ))}
              {branches.length > 0 && (
                <div class="off">
                  <h2>{structure!.kind === "vein" ? "Veins that drain into it" : "Branches"}</h2>
                  <ul>
                    {branches.map((s) => (
                      <li key={s.id}>
                        <button type="button" class="chip" onClick={() => go(s.id)}>
                          {short(s.name)}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {meets.length > 0 && (
                <div class="off">
                  <h2>{joint ? "Bones that meet here" : "Its joints"}</h2>
                  <ul>
                    {meets.map((id) => (
                      <li key={id}>
                        <button type="button" class="chip" onClick={() => go(id)}>
                          {short(cardById.get(id)?.term ?? called(id))}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {ofSkull && (
                <div class="off">
                  <h2>{`Others in the ${ofSkull.group}`}</h2>
                  <ul>
                    {ofSkull.others.map((id) => (
                      <li key={id}>
                        <button type="button" class="chip" onClick={() => go(id)}>
                          {called(id)}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {card && (card.origin || card.action || card.nerve) && (
                <ul class="rows">
                  {card.origin && (
                    <li>
                      <Row name="Origin" text={card.origin} kind="origin" on={mode === "attach"} press={ends.includes(1) ? () => choose("attach", "origin") : undefined} />
                    </li>
                  )}
                  {card.insertion && (
                    <li>
                      <Row name="Insertion" text={card.insertion} kind="insertion" on={mode === "attach"} press={ends.includes(2) ? () => choose("attach", "insertion") : undefined} />
                    </li>
                  )}
                  {mode === "attach" && unmarked && (
                    <li class="unmarked">Not coloured on the body: {unmarked}.</li>
                  )}
                  {card.action && (
                    <li>
                      <Row name="Action" text={card.action} kind="muscle" on={mode === "move"} press={actions.length ? () => choose("move") : undefined} />
                      {moving && (
                        <div class="moves" role="group" aria-label="Movements">
                          {actions.map((a) => (
                            <button key={a} type="button" class="chip" aria-pressed={a === move} onClick={() => setMove(a)}>
                              {MOVES[a].name}
                            </button>
                          ))}
                        </div>
                      )}
                    </li>
                  )}
                  {card.nerve && (
                    <li>
                      <Row name="Nerve" text={card.nerve} kind="nerve" on={mode === "nerve"} press={nerveIds.length ? () => choose("nerve") : undefined} />
                    </li>
                  )}
                </ul>
              )}
              {card && !card.origin && <p class="more">{card.explanation}</p>}
              {card && <MemoryAid card={card} />}
              {!card && <p class="more">There's no card on this one. It's here for the full picture.</p>}
              {!card && joint?.type && (
                <div class="links">
                  <button type="button" class="chip" data-deck="msk" onClick={() => app.go("guide", { args: [cardById.get(joint.type!)!.topic, joint.type!] })}>
                    <Book />
                    {topicById.get(cardById.get(joint.type)!.topic)!.name} guide
                  </button>
                </div>
              )}
              {topic && (
                <div class="links">
                  <button type="button" class="chip" data-deck={topic.deck} onClick={() => app.go("guide", { args: [topic.id, card!.id] })}>
                    <Book />
                    {topic.name} guide
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </main>
    </Page>
  );
}

/** The colour of a word at an end of a muscle: red where it starts, blue where it ends. */
const pinClass = (id: string) => id.match(/^pin-[12]/)?.[0] ?? "";

function Row({ name, text, kind, on, press }: { name: string; text: string; kind: string; on: boolean; press?: () => void }) {
  const inside = (
    <>
      <i class={kind} />
      <b>{name}</b>
      <span>{text}</span>
    </>
  );
  return press ? (
    <button type="button" class="row" aria-pressed={on} onClick={press}>
      {inside}
    </button>
  ) : (
    <div class="row">{inside}</div>
  );
}
