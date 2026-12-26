import { useLayoutEffect, useMemo, useRef, useState } from "preact/hooks";
import { clock, useClock, useClockless } from "../../clock";
import { drag, useGlide } from "../../drag";
import { useKeys } from "../../hooks";
import { Tick } from "../../icons";
import { Plate } from "../../Plate";
import { dealPairs, type Pairs, sentence } from "../../play";
import { shuffle } from "../../session";
import { bestOf, Frame, type GameProps } from "./index";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Seconds added for a wrong pair, so that guessing doesn't pay. */
const SLIP = 5;
type Cell = { side: "a" | "b"; i: number };

/**
 * Two columns to pair up. A right pair snaps into a row of its own, so by the end the board is a tidy table. Pairs are
 * made by tapping one side then the other, by pulling a line across, or by number.
 */
export function Match({ app, step, set, finish }: GameProps<Pairs>) {
  const deal = useMemo(() => {
    const pairs = dealPairs(set, app.records, Math.random);
    return { pairs, right: shuffle(pairs.map((_, i) => i), Math.random) };
  }, []);
  const { pairs } = deal;
  /** Which pair's right side sits in each row. */
  const [rows, setRows] = useState(deal.right);
  const [done, setDone] = useState<number[]>([]);
  const [held, setHeld] = useState<Cell | null>(null);
  /** `n` counts up, so the same wrong pair shakes again. */
  const [wrong, setWrong] = useState<[a: number, b: number, n: number] | null>(null);
  const [slips, setSlips] = useState<[a: number, b: number][]>([]);
  const [pull, setPull] = useState<{ x1: number; y1: number; x2: number; y2: number; over: string | null } | null>(null);
  const [clockless, setClockless] = useClockless();
  const over = !!step.picked;
  const started = held !== null || done.length > 0 || slips.length > 0;
  const time = useClock(started && !over && done.length < pairs.length, slips.length * SLIP);
  const board = useRef<HTMLDivElement>(null);
  useGlide(board);
  const best = bestOf(app, step);

  // A pair that has been made can't have focus any more, so it goes to the next one still to do.
  useLayoutEffect(() => {
    const on = document.activeElement as HTMLButtonElement | null;
    if (done.length && done.length < pairs.length && (!on || on === document.body || on.disabled)) board.current?.querySelector<HTMLElement>(".cell.a:not(.paired)")?.focus({ preventScroll: true });
  }, [done.length]);

  const pair = (a: number, b: number) => {
    setHeld(null);
    if (a !== b) {
      setSlips([...slips, [a, b]]);
      const now: typeof wrong = [a, b, slips.length];
      setWrong(now);
      setTimeout(() => setWrong((w) => (w === now ? null : w)), 700);
      return;
    }
    setWrong(null);
    // It changes places with whatever was opposite.
    const [from, to] = [rows.indexOf(b), a];
    const next = [...rows];
    [next[to], next[from]] = [next[from]!, next[to]!];
    setRows(next);
    const all = [...done, a];
    setDone(all);
    if (all.length < pairs.length) return;
    const missed = [...new Set(slips.map(([a]) => a))];
    const seconds = time();
    const end = () =>
      finish(
        { right: pairs.length, all: pairs.length + slips.length, ...(!clockless && { seconds }), put: missed.map((i) => sentence(set, pairs[i]!.a, pairs[i]!.b)) },
        pairs.map((p, i) => ({ id: p.card, right: !missed.includes(i) })),
        slips.map(([a, b]) => [pairs[a]!.card, pairs[b]!.card]),
      );
    setTimeout(end, 420);
  };
  const press = (c: Cell) => {
    if (done.includes(c.i) || over) return;
    if (!held || held.side === c.side) return setHeld(held?.side === c.side && held.i === c.i ? null : c);
    if (c.side === "a") pair(c.i, held.i);
    else pair(held.i, c.i);
  };
  // Numbers choose on the left first, then on the right.
  const side = held ? (held.side === "a" ? "b" : "a") : "a";
  const at = (row: number, s: "a" | "b"): Cell => ({ side: s, i: s === "a" ? row : rows[row]! });
  useKeys(over ? {} : { ...Object.fromEntries(pairs.map((_, r) => [String(r + 1), () => press(at(r, side))])), Backspace: () => setHeld(null) });

  const grab = (c: Cell) => (e: PointerEvent) => {
    if (done.includes(c.i) || over) return;
    const el = e.currentTarget as HTMLElement;
    const b = board.current!.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const [x1, y1] = [(c.side === "a" ? r.right : r.left) - b.x, r.y + r.height / 2 - b.y];
    const other = c.side === "a" ? "b" : "a";
    drag(e, `[data-cell^="${other}"]:not(.paired)`, {
      over: (t, x, y) => {
        setHeld(c);
        setPull({ x1, y1, x2: x - b.x, y2: y - b.y, over: t?.dataset.cell ?? null });
      },
      drop: (t) => {
        setPull(null);
        const i = t ? Number(t.dataset.cell!.slice(1)) : -1;
        if (i < 0) return setHeld(null);
        if (c.side === "a") pair(c.i, i);
        else pair(i, c.i);
      },
    }, true);
  };

  const cell = (c: Cell, row: number) => {
    const p = pairs[c.i]!;
    const paired = done.includes(c.i) || over;
    const isHeld = held?.side === c.side && held.i === c.i;
    const bad = wrong && (c.side === "a" ? wrong[0] : wrong[1]) === c.i;
    const name = `${c.side}${c.i}`;
    return (
      <button
        type="button"
        key={name}
        data-cell={name}
        data-glide={c.side === "b" ? name : undefined}
        class={`cell ${c.side} ${paired ? "paired" : ""} ${isHeld ? "chosen" : ""} ${bad ? `bad n${wrong[2] % 2}` : ""} ${pull?.over === name ? "over" : ""}`}
        aria-pressed={paired ? undefined : isHeld}
        disabled={paired}
        onPointerDown={grab(c)}
        onClick={() => press(c)}
      >
        {c.side === "a" && set.pics && <Plate id={p.card} alt="" eager />}
        {!paired && side === c.side && <kbd>{row + 1}</kbd>}
        <span>{cap(c.side === "a" ? p.a : p.b)}</span>

      </button>
    );
  };

  return (
    <Frame
      app={app}
      step={step}
      set={set}
      name="match"
      aside={
        over ? null : clockless ? (
          <button type="button" class="text" onClick={() => setClockless(false)}>
            Use the clock
          </button>
        ) : started ? (
          <p class="clock" role="timer">
            {clock(time())}
            {slips.length > 0 && <small key={slips.length}>+{SLIP}</small>}
          </p>
        ) : (
          <button type="button" class="text" onClick={() => setClockless(true)}>
            No clock
          </button>
        )
      }
    >
      <div class={`board ${set.pics ? "with-pics" : ""}`} ref={board} role="group" aria-label="Pairs">
        {!over && <p class="hint">{best !== undefined && !clockless ? `Your best is ${clock(best)}. ` : ""}Tap one from each side, or pull a line across.</p>}
        {(over && !done.length ? [] : pairs).map((_, row) => (
          <div class={`pairing ${done.includes(row) ? "paired" : ""}`} key={row}>
            {cell(at(row, "a"), row)}
            <i aria-hidden="true">{done.includes(row) && <Tick />}</i>
            {cell(at(row, "b"), row)}
          </div>
        ))}
        {pull && (
          <svg class="pull" aria-hidden="true">
            <line x1={pull.x1} y1={pull.y1} x2={pull.x2} y2={pull.y2} />
            <circle cx={pull.x1} cy={pull.y1} r="5" />
            <circle cx={pull.x2} cy={pull.y2} r="5" />
          </svg>
        )}
      </div>
      <p class="sr" role="status">
        {wrong ? `${pairs[wrong[0]]!.a} doesn't go with ${pairs[wrong[1]]!.b}.` : done.length ? `${done.length} of ${pairs.length} paired.` : ""}
      </p>
    </Frame>
  );
}
