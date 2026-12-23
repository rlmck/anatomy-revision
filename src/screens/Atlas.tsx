import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "preact/hooks";
import type { App } from "../app";
import { ACTIONS, boneOf, branchesOf, isNerve, isVessel, NERVES, onBody, partsOf, PLACES, placeById, placeOf, shownBy, withBranches } from "../atlas/anatomy";
import { look, type Mode } from "../atlas/looks";
import { type Move, MOVES, type MoveName } from "../atlas/moves";
import { POINTER, MARK_CLEAR, onLost, takeViewer, viewOf, viewOfMark, WHOLE } from "../atlas/stage";
import { landmarkById, landmarks, type Pack, type Structure, structureById } from "../atlas/structures";
import type { Viewer } from "../atlas/viewer";
import { cardById, topicById } from "../content";
import { useFocus, useKeys } from "../hooks";
import { Alone, Back, Book, Drop, Glass, Nerve, Turn } from "../icons";
import { Plate } from "../Plate";
import { Page } from "./Root";

const KIND: Record<string, string> = { bone: "Bone", muscle: "Muscle", tendon: "Tendon or fascia", cartilage: "Cartilage", ligament: "Ligament", nerve: "Nervous system", artery: "Artery", vein: "Vein", lung: "Lung", airway: "Airway", valve: "Heart valve" };
const KIND_OF: Record<string, string> = { "cardio:right-atrium": "Heart chamber", "cardio:left-atrium": "Heart chamber", "cardio:right-ventricle": "Heart chamber", "cardio:left-ventricle": "Heart chamber" };

interface Tag {
  id: string;
  name: string;
  x: number;
  y: number;
  /** Where the word sits. */
  tx: number;
  ty: number;
  side: "left" | "right";
}

const SHORT: Record<string, string> = { "neuro:primary-somatosensory-cortex": "Sensory cortex", "neuro:primary-motor-cortex": "Motor cortex" };
const short = (s: string, id = "") => SHORT[id] ?? s.replace(/ \(.*\)$/, "").replace(/^(Upper|Lower) and .*? (?=\w+$)/, "");

interface Label { id: string; name: string; x: number; y: number; side?: "left" | "right" }

/**
 * Shares the labels out down both sides of the picture, as level with what they point at as they can be without covering
 * any dot. In a crowd, a label whose dot can't be seen is left out: the part can still be tapped, and found by searching.
 */
function arrange(list: Label[], width: number, top: number, bottom: number, wide: boolean): Tag[] {
  const inset = wide ? 28 : 12;
  const most = wide ? 210 : 142;
  const long = (l: Label) => l.name.length * (wide ? 8.8 : 8) + 24;
  const across = (l: Label) => Math.min(most, long(l));
  const tall = (l: Label) => Math.max(34, 6 + Math.ceil((l.name.length * (wide ? 8.8 : 8)) / (most - 24)) * (wide ? 20 : 18));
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
    // The least important of the hidden ones goes first, then everything is laid out again.
    const hidden = shown.filter((q) => !fixed(q) && out.some((l) => over(l, l.side, l.ty, q) && Math.abs(q.y - l.ty) < tall(l) / 2 + 3));
    if (!hidden.length) return out;
    shown = shown.filter((l) => l !== hidden.at(-1));
  }
}

/** Nerves and vessels are picked and named among each other, without the camera going anywhere. */
const isLine = (s: Structure | undefined) => !!s && (isNerve(s) || isVessel(s));
/** "Branch of the" and so on, for one or several. */
const COMES: Record<string, [one: string, many: string]> = { B: ["Branch of the", "Branches of the"], C: ["Continues from the", "Continue from the"], D: ["Drains into the", "Drain into the"] };
const comes = (s: Structure) => COMES[s.how!]![/(arteries|veins|branches)$/i.test(s.name.split(/ of | beside /)[0]!) ? 1 : 0];
const small = (name: string) => name[0]!.toLowerCase() + name.slice(1);

const away = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);

export function Atlas({ app }: { app: App }) {
  const [placeId, partId] = app.args;
  const place = placeById.get(placeId ?? "") ?? null;
  const picked = partId && onBody(partId) ? partId : null;
  const parts = picked ? partsOf(picked) : [];
  const mark = picked ? landmarkById.get(picked) : undefined;

  const stage = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const tagsRef = useRef<HTMLDivElement>(null);
  const [viewer, setViewer] = useState<Viewer | null>(null);
  const [state, setState] = useState<"opening" | "ready" | "none" | "failed">("opening");
  const [tags, setTags] = useState<Tag[]>([]);
  const [layer, setLayer] = useState(1);
  const [nerves, setNerves] = useState(false);
  const [vessels, setVessels] = useState(false);
  const [mode, setMode] = useState<Mode>("place");
  const [move, setMove] = useState<MoveName | null>(null);
  const [turned, setTurned] = useState(false);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [seen, setSeen] = useState<string[]>([]);
  const [again, setAgain] = useState(0);
  const heading = useFocus<HTMLHeadingElement>(`${placeId}/${partId}`);

  const actions = (picked && ACTIONS[picked]) || [];
  const nerveIds = (picked && NERVES[picked]) || [];
  const region = !!place?.packs.includes("body");
  const line = !mark && parts.length > 0 && parts.every(isLine);
  // Picked in a region, a nerve or vessel stays among the others there. One opened by its address switches its own kind on.
  const stays = region && line;
  const showNerves = nerves || (stays && parts.some(isNerve));
  const showVessels = vessels || (stays && parts.some(isVessel));
  /** What gets named and picked first: only what's switched on, if anything is. */
  const [askNerves, askVessels] = region ? [showNerves, showVessels] : [placeId === "nerves", placeId === "vessels"];
  const asked = askNerves || askVessels;

  // A new place starts whole, and a new part starts among its neighbours.
  const last = useRef("");
  if (last.current !== `${placeId}`) {
    last.current = `${placeId}`;
    if (layer !== 1) setLayer(1);
    if (nerves) setNerves(false);
    if (vessels) setVessels(false);
  }
  const lastPart = useRef<string | null>(null);
  if (lastPart.current !== picked) {
    const stayed = region && (stays || (!picked && isLine(structureById.get(lastPart.current ?? ""))));
    lastPart.current = picked;
    if (mode !== "place") setMode("place");
    if (move) setMove(null);
    if (turned && !stayed) setTurned(false);
  }

  useLayoutEffect(() => {
    const v = takeViewer(stage.current!);
    if (!v) return setState("none");
    v.inPage = false;
    setViewer(v);
    onLost(() => setAgain((n) => n + 1));
    const measure = () => setBox({ w: stage.current?.clientWidth ?? 0, h: stage.current?.clientHeight ?? 0 });
    const watch = new ResizeObserver(measure);
    watch.observe(stage.current!);
    if (panel.current) watch.observe(panel.current);
    measure();
    return () => {
      watch.disconnect();
      v.onRest = v.onMove = v.onPlay = () => {};
      v.onTap = v.onHover = () => {};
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
    viewer.resize(box.w, box.h, wide ? { top: 24, bottom: 24, left: 24, right: p ? s.right - p.left + 12 : 24 } : { top: 60, bottom: p ? Math.max(12, s.bottom - p.top + 8) : 12, left: 8, right: 8 });
  }, [viewer, box, placeId, picked]);

  // What to load. The first thing opened is the body, and everything else follows once that's on screen.
  const need = [...new Set<Pack>([...(place?.packs ?? ["body" as const]), "body", ...(showNerves || mode === "nerve" ? (["nerves", "brain"] as const) : []), ...(showVessels ? (["vessels"] as const) : [])])];
  useEffect(() => {
    if (!viewer) return;
    let here = true;
    Promise.all(need.map((p) => viewer.load(p)))
      .then(() => {
        if (!here) return;
        setState("ready");
        app.keepAtlas();
      })
      .catch((e) => {
        console.warn(e);
        if (here) setState("failed");
      });
    return () => void (here = false);
  }, [viewer, need.join()]);

  useEffect(() => {
    if (!viewer) return;
    viewer.halve(place?.id === "brain" && layer === 2 && !parts.length);
    viewer.setLook(look({ place, layer, nerves: showNerves, vessels: showVessels, parts: mark ? [boneOf(picked!)!] : parts, mode, nerveIds, whole: mode === "move" ? parts.filter((p) => !viewer.pulls(p.id)).map((p) => p.id) : [], ...(mark && { clear: MARK_CLEAR[picked!] ?? [] }) }), mode === "move");
  }, [viewer, placeId, picked, layer, showNerves, showVessels, mode, state]);

  // Where to look from. Turning it round goes to the opposite side.
  const first = useRef(true);
  const was = useRef({ placeId, stays, turned });
  useEffect(() => {
    if (!viewer || !box.w) return;
    const before = was.current;
    was.current = { placeId, stays, turned };
    if (!first.current && before.placeId === placeId && (stays || (before.stays && !picked))) {
      if (before.turned !== turned) viewer.fly({ ...viewer.where, az: viewer.where.az + 180 }, 950);
      return;
    }
    const view = (picked && !stays && (mark ? viewOfMark(picked) : viewOf(picked, parts, place))) || (place ? { at: place.at, r: place.r * (innerWidth < 900 && !place.packs.includes("body") && place.r < 0.5 ? 1.22 : 1), ...(place.r > 0.5 && { wide: 0.62 }), az: place.az, el: place.el ?? 0 } : WHOLE);
    const m: Move | null = move ? MOVES[move] : null;
    const to = m ? { ...view, r: Math.max(view.r * 1.5, 0.26), az: m.az ?? 0, el: m.el ?? 0 } : mode === "nerve" ? { ...view, r: Math.max(view.r * 1.25, 0.16) } : view;
    viewer.fly({ ...to, az: to.az + (turned ? 180 : 0) }, first.current ? 0 : 950);
    first.current = false;
  }, [viewer, placeId, picked, turned, move, mode === "nerve", !!box.w]);

  useEffect(() => {
    if (!viewer || state !== "ready") return;
    viewer.play(parts.map((p) => p.id), mode === "move" ? move : null);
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
        const a = parts.map((x) => viewer.attachment(x.id, role)).find(Boolean);
        if (a) pins.push({ id: `pin-${role}`, name, ...a });
      }
    if (picked && !mark && !line && mode === "place" && POINTER[picked]) pins.push({ id: picked, name: short(card?.term ?? structureById.get(picked)?.name ?? "", picked), at: POINTER[picked], rig: 0 });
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
      } else if (pins.length) {
        list = pins.map((q) => {
          const [x, y] = viewer.project(q.at, q.rig);
          return { id: q.id, name: q.name, x, y };
        });
      } else {
        const { spots, near } = await viewer.spotsSoon(asked || line ? 620 : 260);
        // If it moved off in the meantime, this runs again when it stops.
        if (turn !== turns || !viewer.still) return;
        const inView = spots.filter((q) => (asked ? shownBy(structureById.get(q.id)!, askNerves, askVessels) : true) && q.size > (asked || line ? 0.00016 : 0.0012) && q.x > 10 && q.x < right - 10 && q.y > top - 8 && q.y < bottom - 4);
        // In a region, a nerve at the edge of the picture belongs to the part of the body next door, so it's listed last and not labelled.
        const { at, r } = viewer.where;
        const [cx, cy] = viewer.project(at);
        const reach = Math.abs(viewer.project([at[0], at[1] + r, at[2]])[1] - cy);
        const central = (q: { x: number; y: number }) => !region || !asked || Math.hypot((q.x - cx) * 1.5, q.y - cy) < reach;
        if (!picked) setSeen([...inView].sort((a, b) => Number(central(b)) - Number(central(a))).map((q) => q.id));
        const from = structureById.get(picked ?? "")?.from;
        // What was picked comes first, then its own parts, then what it comes from and what comes off it.
        const rank = (id: string) => (id === picked ? 5 : parts.some((x) => x.id === id) ? 4 : line && (id === from || structureById.get(id)!.from === picked) ? 3 : picked && !stays ? 0 : cardById.has(id) ? 2 : 1);
        const chosen = inView.filter((q) => rank(q.id) > (central(q) ? 0 : 2)).sort((a, b) => rank(b.id) - rank(a.id) || b.size - a.size);
        list = chosen.slice(0, picked && !line ? 4 : wide ? 14 : 9).map((q) => ({ id: q.id, name: short(structureById.get(q.id)!.name, q.id), x: q.x, y: q.y }));
        if (layer === 4 && region && !picked && !asked)
          list = [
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
            ...list,
          ].slice(0, wide ? 14 : 9);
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
      } else tagsRef.current?.classList.add("moving");
    };
    viewer.onRest = () => void settle();
    viewer.onMove = follow;
    viewer.wake();
    return () => {
      turns = -1e9;
      viewer.onRest = viewer.onMove = () => {};
    };
  }, [viewer, state, placeId, picked, layer, showNerves, showVessels, mode, move, box]);

  /* ---------- touch and keys ---------- */

  const open = (id: string, here = true) => {
    const to = place && !place.packs.includes("body") ? place : (placeOf(id) ?? place);
    // Something at the edge of this region is still opened here, so the camera doesn't wander off.
    app.go("atlas", { args: [(place && place.packs.includes("body") && (structureById.get(id)?.at.body || (here && asked && shownBy(structureById.get(id)!, askNerves, askVessels))) ? place : to)?.id ?? "shoulder", id], replace: !!picked });
  };
  const goPlace = (id: string) => app.go("atlas", { args: [id] });
  useEffect(() => {
    if (!viewer) return;
    viewer.onTap = (x, y) => {
      if (state !== "ready") return;
      // Nerves and vessels are thin, so when they're on, one near the finger is chosen before a bone right under it.
      const s = (asked && viewer.pick(x, y, 20, (q) => shownBy(q, askNerves, askVessels))) || viewer.pick(x, y);
      if (!place) {
        if (!s) return;
        const near = PLACES.filter((q) => q.label).map((q) => {
          const flip = [[...q.at] as [number, number, number], [-q.at[0], q.at[1], q.at[2]] as [number, number, number]];
          return { q, d: Math.min(...flip.map((c) => { const [a, b] = viewer.project(c); return Math.hypot(a - x, b - y) / q.r; })) + (q.id === "back" && Math.cos((viewer.where.az * Math.PI) / 180) > 0 ? 9e3 : 0) + (q.id === "chest" && Math.cos((viewer.where.az * Math.PI) / 180) < 0 ? 9e3 : 0) };
        });
        return goPlace(near.reduce((a, b) => (b.d < a.d ? b : a)).q.id);
      }
      if (s && s.id !== picked) open(s.id);
      else if (!s && picked) app.go("atlas", { args: [place.id], replace: true });
    };
  }, [viewer, state, placeId, picked, layer, showNerves, showVessels, seen]);

  const up = () => (picked ? app.go("atlas", { args: [place!.id] }) : place ? app.go("atlas") : app.go("today"));
  const spin = (az: number, el = 0) => () => viewer?.turn(az, el);
  const zoom = (by: number) => () => viewer?.zoom(by);
  useKeys({ Escape: up, ArrowLeft: spin(20), ArrowRight: spin(-20), ArrowUp: spin(0, 12), ArrowDown: spin(0, -12), "+": zoom(0.8), "=": zoom(0.8), "-": zoom(1.25), t: () => setTurned((x) => !x) });

  const card = picked ? cardById.get(picked) : undefined;
  const structure = picked ? structureById.get(picked) : undefined;
  const title = card?.term ?? mark?.name ?? structure?.name ?? place?.name ?? "Atlas";
  const topic = card ? topicById.get(card.topic) : undefined;
  const moving = mode === "move" && !!move;
  // Some muscles have only one end marked on the model, so only that one gets its word.
  const ends = useMemo(() => (moving && viewer ? [1, 2].filter((r) => parts.some((p) => viewer.attachment(p.id, r as 1 | 2))) : []), [moving, viewer, picked]);
  const parent = structureById.get(structure?.from ?? "");
  const off = picked ? branchesOf(picked) : [];
  const onwards = off.filter((s) => s.how === "C");
  const branches = off.filter((s) => s.how !== "C");
  const go = (id: string) => open(id, seen.includes(id));
  // Origin and insertion are shown together, so going from one to the other keeps them.
  const row = useRef("");
  const choose = (m: Mode, from = "") => {
    const swapped = m === mode && from !== row.current;
    row.current = from;
    if (swapped) return;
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
                <g key={t.id} class={t.id.startsWith("pin-") ? t.id : ""}>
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
                  const style = { top: `${t.ty}px`, [t.side]: `${t.side === "left" ? t.tx : box.w - t.tx}px` };
                  return t.id.startsWith("pin-") || t.id === picked || nerveIds.includes(t.id) ? (
                    <span key={t.id} data-tag={i} class={`tag ${t.side} still ${t.id}`} style={style}>
                      {t.name}
                    </span>
                  ) : (
                    <button key={t.id} data-tag={i} type="button" class={`tag ${t.side}`} style={style} onClick={() => (t.id.startsWith("place-") ? goPlace(t.id.slice(6)) : open(t.id))}>
                      {t.name}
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
              {!picked && place?.packs.includes("body") && (
                <>
                  <button type="button" class="round nerve" aria-pressed={nerves} onClick={() => setNerves(!nerves)} aria-label="Nerves" title="Nerves">
                    <Nerve />
                  </button>
                  <button type="button" class="round artery" aria-pressed={vessels} onClick={() => setVessels(!vessels)} aria-label="Blood vessels" title="Blood vessels">
                    <Drop />
                  </button>
                </>
              )}
            </div>
          )}
          {(state === "none" || state === "failed") && (
            <div class="sorry" role="alert">
              <p>{state === "none" ? "This browser can't show the 3D body. The guides have pictures of every part." : "The 3D body couldn't be loaded. It needs a connection the first time, and then works offline."}</p>
              {state === "failed" ? (
                <button type="button" class="btn" onClick={() => location.reload()}>
                  Try again
                </button>
              ) : (
                <button type="button" class="btn" onClick={() => app.go("guides")}>
                  Open the guides
                </button>
              )}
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
              {place.peel.length > 0 && (
                <fieldset class="peel">
                  <legend>Peel back</legend>
                  {place.peel.map(([n, name]) => (
                    <label key={n}>
                      <input type="radio" name="layer" checked={layer === n} onChange={() => setLayer(n)} />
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
                  <h2>{askNerves && askVessels ? "Nerves and vessels in view" : askNerves ? "Nerves in view" : askVessels ? "Vessels in view" : "In view"}</h2>
                  <ul>
                    {seen.slice(0, 40).map((id) => (
                      <li key={id}>
                        <button type="button" onClick={() => open(id)}>
                          <i class={structureById.get(id)!.kind} />
                          {short(structureById.get(id)!.name, id)}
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
              <p class="what">{card ? card.definition : (KIND_OF[picked] ?? (structure && isNerve(structure) ? "Nerve" : KIND[structure?.kind ?? "bone"]))}</p>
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
              {card && (card.origin || card.action || card.nerve) && (
                <ul class="rows">
                  {card.origin && (
                    <li>
                      <Row name="Origin" text={card.origin} kind="origin" on={mode === "attach"} press={() => choose("attach", "origin")} />
                    </li>
                  )}
                  {card.insertion && (
                    <li>
                      <Row name="Insertion" text={card.insertion} kind="insertion" on={mode === "attach"} press={() => choose("attach", "insertion")} />
                    </li>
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
              {!card && <p class="more">There's no card on this one. It's here for the full picture.</p>}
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
