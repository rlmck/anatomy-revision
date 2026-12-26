import { useLayoutEffect, useMemo, useRef, useState } from "preact/hooks";
import { drag, useGlide } from "../../drag";
import { useKeys } from "../../hooks";
import { Cross } from "../../icons";
import { Plate } from "../../Plate";
import { dealOrder, type Order } from "../../play";
import { lower } from "../../words";
import { Frame, type GameProps } from "./index";

/** Steps in a muddle. The next one is tapped, or dragged up to the gap, and joins the line. */
export function InOrder({ app, step, set, finish }: GameProps<Order>) {
  const deal = useMemo(() => dealOrder(set, Math.random), []);
  const over = !!step.picked;
  const all = set.steps.length;
  const [placed, setPlaced] = useState(0);
  // A game that's already over shows what was missed in it.
  const [missed, setMissed] = useState<number[]>(() => (step.marks ?? []).flatMap((m, i) => (m.right ? [] : [i])));
  /** `n` counts up, so the same wrong step shakes again. */
  const [wrong, setWrong] = useState<{ i: number; n: number } | null>(null);
  const [aim, setAim] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const from = useGlide(box);
  const at = over ? all : placed;
  const left = deal.filter((i) => i >= at);
  useLayoutEffect(() => {
    const on = document.activeElement as HTMLButtonElement | null;
    if (placed && !over && (!on || on === document.body || on.disabled)) box.current?.querySelector<HTMLElement>(".waiting .step")?.focus({ preventScroll: true });
  }, [placed]);

  const put = (i: number, start?: DOMRect) => {
    if (over || at >= all) return;
    if (start) from(`o${i}`, start);
    if (i !== at) {
      const now = { i, n: (wrong?.n ?? 0) + 1 };
      setWrong(now);
      setTimeout(() => setWrong((w) => (w === now ? null : w)), 700);
      // What should have come next is the one that was missed.
      if (!missed.includes(at)) setMissed([...missed, at]);
      return;
    }
    setWrong(null);
    setPlaced(at + 1);
    if (at + 1 < all) return;
    setTimeout(() => finish({ right: all - missed.length, all, put: [] }, set.steps.map((s, n) => ({ id: s.card, right: !missed.includes(n) }))), 420);
  };
  useKeys(over ? {} : Object.fromEntries(left.map((i, n) => [String(n + 1), () => put(i)])));

  const seen = at > 0 ? set.steps[at - 1]!.pic : undefined;
  const pics = set.steps.some((s) => s.pic);
  return (
    <Frame app={app} step={step} set={set} name="order" aside={!over && <p class="score small">{at} of {all}</p>}>
      <div class={`ordering ${pics ? "with-pics" : ""}`} ref={box}>
        {pics && <div class="shown">{seen ? <Plate key={seen} id={seen} alt="" eager class="arrive" /> : <p>Each part appears here as you place it.</p>}</div>}
        <div class="lists">
          <ol class="line">
            {set.steps.slice(0, at).map((s, i) => (
              <li key={i} data-glide={`o${i}`} class={`step placed ${missed.includes(i) ? "no" : ""}`}>
                <i>{i + 1}</i>
                <span>
                  {s.t}
                  {missed.includes(i) && <span class="sr"> (missed the first time)</span>}
                </span>
                {missed.includes(i) && <Cross />}
              </li>
            ))}
            {!over && at < all && (
              <li class={`gap ${aim ? "over" : ""}`}>
                <i>{at + 1}</i>
                <span>{at ? "What comes next?" : "What comes first?"}</span>
              </li>
            )}
          </ol>
          {!over && (
            <div class="waiting" data-quick="" role="group" aria-label="Still to place">
              {left.map((i, n) => (
                <button
                  type="button"
                  key={i}
                  data-glide={`o${i}`}
                  class={`step ${wrong?.i === i ? `bad n${wrong.n % 2}` : ""}`}
                  onPointerDown={(e) => drag(e, ".gap", { over: (t) => setAim(!!t), drop: (t, start) => (setAim(false), t && put(i, start)) })}
                  onClick={() => put(i)}
                >
                  <kbd>{n + 1}</kbd>
                  <span>{set.steps[i]!.t}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      <p class="sr" role="status">
        {wrong ? `Not ${lower(set.steps[wrong.i]!.t)} yet.` : at ? `${set.steps[at - 1]!.t} is number ${at}.` : ""}
      </p>
    </Frame>
  );
}
