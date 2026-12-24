import { useMemo, useRef, useState } from "preact/hooks";
import { drag, useGlide } from "../../drag";
import { useKeys } from "../../hooks";
import { Cross } from "../../icons";
import { Plate } from "../../Plate";
import { dealSort, type Sort } from "../../play";
import { Frame, type GameProps } from "./index";

/** One thing at a time, sent to the group it belongs in. A wrong one still lands where it should, marked, so the finished groups are always right. */
export function SortIt({ app, step, set, finish }: GameProps<Sort>) {
  // A game that's already over shows what was dealt in it.
  const items = useMemo(() => {
    const all = [...set.items];
    const was = (step.marks ?? []).flatMap((m) => {
      const i = all.findIndex((x) => x.card === m.id);
      return i < 0 ? [] : all.splice(i, 1);
    });
    return was.length && was.length === step.marks!.length ? was : dealSort(set, app.records, Math.random);
  }, []);
  const [at, setAt] = useState(0);
  const [wrong, setWrong] = useState<number[]>(() => (step.marks ?? []).flatMap((m, i) => (m.right ? [] : [i])));
  const [said, setSaid] = useState<{ right: boolean; bin: number; n: number } | null>(null);
  const [aim, setAim] = useState<number | null>(null);
  const over = !!step.picked;
  const item = items[at];
  const box = useRef<HTMLDivElement>(null);
  const from = useGlide(box);

  const send = (g: number, start?: DOMRect) => {
    if (!item || over) return;
    if (start) from(`s${at}`, start);
    const right = g === item.g;
    const missed = right ? wrong : [...wrong, at];
    setWrong(missed);
    setSaid({ right, bin: g, n: at });
    setAim(null);
    setAt(at + 1);
    if (at + 1 < items.length) return;
    // The groups already show where each missed one belongs.
    setTimeout(() => finish({ right: items.length - missed.length, all: items.length, put: [] }, items.map((x, i) => ({ id: x.card, right: !missed.includes(i) }))), 420);
  };
  useKeys(over ? {} : Object.fromEntries(set.groups.map((_, i) => [String(i + 1), () => send(i)])));

  const done = over ? items.length : at;
  return (
    <Frame app={app} step={step} set={set} name="sort" aside={!over && <p class="score small">{Math.min(at + 1, items.length)} of {items.length}</p>}>
      <div class={`sorting groups-${set.groups.length}`} ref={box}>
        {!over && (
          <div class="tray">
            {item ? (
              <div
                key={at}
                data-glide={`s${at}`}
                class="item"
                onPointerDown={(e) => drag(e, ".bin", { over: (t) => setAim(t ? Number(t.dataset.bin) : null), drop: (t, start) => t && send(Number(t.dataset.bin), start) })}
              >
                {set.pics && <Plate id={item.card} alt="" eager />}
                <span>{item.t}</span>
              </div>
            ) : (
              <div class="item none" />
            )}
          </div>
        )}
        <p class="sr" role="status">
          {said && `${items[said.n]!.t}: ${said.right ? "right" : `no, ${set.groups[items[said.n]!.g]}`}.${item && !over ? ` Next, ${item.t}.` : ""}`}
        </p>
        {!over && <p class={`hint ${at ? "gone" : ""}`}>Tap a group, or drag it there.</p>}
        <div class="bins">
          {set.groups.map((g, i) => (
            <div key={g} data-bin={i} class={`bin ${aim === i ? "over" : ""} ${said && !said.right && said.bin === i && !over ? `nope n${said.n % 2}` : ""}`}>
              <button type="button" disabled={over} onClick={() => send(i)}>
                <kbd>{i + 1}</kbd>
                {g}
              </button>
              <span class="held-in">
                {items.slice(0, done).map((x, n) =>
                  x.g === i ? (
                    <span key={n} data-glide={`s${n}`} class={`sorted ${wrong.includes(n) ? "no" : ""}`}>
                      {wrong.includes(n) && <Cross />}
                      {x.t}
                    </span>
                  ) : null,
                )}
              </span>
            </div>
          ))}
        </div>
      </div>
    </Frame>
  );
}
