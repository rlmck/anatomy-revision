import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { clock, useClock, useClockless } from "../../clock";
import { drag, tilt } from "../../drag";
import { useKeys } from "../../hooks";
import { Cross, Tick } from "../../icons";
import { reduced } from "../../motion";
import { type Claim, dealClaims, type Pairs } from "../../play";
import type { Mark, Said } from "../../session";
import { bestOf, Frame, type GameProps } from "./index";

const MINUTE = 60;
/** Without a clock there still has to be an end. */
const CALM = 12;

/** One claim after another for a minute: true or false? Tap a side, throw the card that way, or use the arrow keys. */
export function Blitz({ app, step, set, finish }: GameProps<Pairs>) {
  // Dealt again when it runs out, never the same claim twice running.
  const deck = useRef<Claim[]>(useMemo(() => dealClaims(set, Math.random), []));
  const [at, setAt] = useState(0);
  const [marks, setMarks] = useState<(Mark & Said)[]>([]);
  const [last, setLast] = useState<{ right: boolean; truth: string; n: number; side: 1 | -1 } | null>(null);
  const [lean, setLean] = useState(0);
  const [clockless, setClockless] = useClockless();
  const over = !!step.picked;
  const started = marks.length > 0;
  const time = useClock(started && !over && !clockless);
  const left = Math.max(0, MINUTE - time());
  const claim = deck.current[at]!;
  const card = useRef<HTMLDivElement>(null);
  const best = bestOf(app, step);

  const stop = (all = marks) => finish({ right: all.filter((m) => m.right).length, all: all.length, put: [], ...(clockless && { calm: true }), said: all.map(({ t, ok, right, truth }) => ({ t, ok, right, truth })) }, all.map(({ id, right }) => ({ id, right })));
  const out = left <= 0 && started && !clockless;
  useEffect(() => {
    if (out && !over) stop();
  }, [out]);

  const say = (yes: boolean, from?: DOMRect) => {
    if (over || out) return;
    const right = yes === claim.ok;
    const all = [...marks, { id: claim.card, right, t: claim.t, ok: claim.ok, truth: claim.truth }];
    fly(card.current, yes ? 1 : -1, from);
    setLast({ right, truth: claim.truth, n: all.length, side: yes ? 1 : -1 });
    setMarks(all);
    setLean(0);
    if (at + 1 >= deck.current.length) {
      const more = dealClaims(set, Math.random);
      if (more[0]!.card === claim.card) more.push(more.shift()!);
      deck.current = [...deck.current, ...more];
    }
    setAt(at + 1);
    if (clockless && all.length >= CALM) stop(all);
  };
  useKeys(over ? {} : { "1": () => say(false), "2": () => say(true), ArrowLeft: () => say(false), ArrowRight: () => say(true) });

  const right = marks.filter((m) => m.right).length;
  return (
    <Frame
      app={app}
      step={step}
      set={set}
      name="blitz"
      title="True or false?"
      aside={
        over ? null : started ? (
          <p class="score" key={right}>
            {right}
            <span class="sr"> right</span>
          </p>
        ) : (
          <button type="button" class="text" onClick={() => setClockless(!clockless)}>
            {clockless ? "Use the clock" : "No clock"}
          </button>
        )
      }
    >
      {!over && (
        <div class="blitz-play">
          {clockless ? (
            <p class="hint">
              {started ? `${marks.length + 1} of ${CALM}` : `${CALM} claims, in your own time.`}
            </p>
          ) : (
            <>
              <div class={`fuse ${left < 10 ? "low" : ""}`} aria-hidden="true">
                <i style={{ transform: `scaleX(${left / MINUTE})` }} />
              </div>
              <p class="hint">
                {started ? <span role="timer">{clock(Math.ceil(left))}</span> : `A minute, starting with your first answer.${best !== undefined ? ` Your best is ${best}.` : ""}`}
              </p>
            </>
          )}
          <div class="pile">
            <i class="under" aria-hidden="true" />
            <div
              key={at}
              ref={card}
              class={`claim ${lean < 0 ? "no" : lean > 0 ? "yes" : ""}`}
              onPointerDown={(e) =>
                drag(e, ".never", {
                  over: (_, x) => setLean(Math.abs(x - middle(card.current)) < 60 ? 0 : Math.sign(x - middle(card.current))),
                                    drop: (_, from, [dx]) => (Math.abs(dx) > 80 ? say(dx > 0, from) : setLean(0)),
                })
              }
            >
              <p>{claim.t}</p>
            </div>
          </div>
          <div class={`telling ${last ? (last.right ? "yes" : "no") : ""}`} role="status">
            {last && (
              <p key={last.n}>
                {last.right ? <Tick /> : <Cross />}
                {last.right ? "Right" : last.truth}
              </p>
            )}
          </div>
          <div class="rate">
            <button type="button" class="false" onClick={() => say(false)}>
              <Cross />
              False<kbd>1</kbd>
            </button>
            <button type="button" class="true" onClick={() => say(true)}>
              <Tick />
              True<kbd>2</kbd>
            </button>
          </div>
        </div>
      )}
    </Frame>
  );
}

const middle = (el: HTMLElement | null) => (el ? el.parentElement!.getBoundingClientRect().x + el.parentElement!.offsetWidth / 2 : 0);

/** The answered card leaves to its side while the next is already there to read. */
function fly(el: HTMLElement | null, side: 1 | -1, from?: DOMRect) {
  if (!el || reduced()) return;
  const ghost = el.cloneNode(true) as HTMLElement;
  ghost.setAttribute("aria-hidden", "true");
  ghost.classList.add("ghost");
  // It sets off from just where the finger let go, at the same lean.
  const own = el.getBoundingClientRect();
  const [x, y] = from ? [from.x + from.width / 2 - own.x - own.width / 2, from.y + from.height / 2 - own.y - own.height / 2] : [0, 0];
  el.parentElement!.append(ghost);
  ghost.animate([{ transform: `translate(${x}px, ${y}px) ${tilt(x)}`, opacity: 1 }, { transform: `translate(${side * 120}%, ${y}px) rotate(${side * 9}deg)`, opacity: 0 }], { duration: 260, easing: "ease-in" }).onfinish = () => ghost.remove();
}
