import type { ComponentChildren } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import type { App } from "../app";
import { pointOf, type Spot } from "../atlas/spot";
import { type Bend, Hand3D } from "../Hand3D";
import { useFocus, useKeys } from "../hooks";
import { Alert, Back, Next } from "../icons";
import { Mover } from "../Mover";
import { type Answers, type Cause, causeById, type Exercise, exercises, faceOf, flagsOf, focusOf, type Go, goFor, honest, later, type Match, nameOf, none, painSources, PLACES, type Question, questionsFor, rank, showFor, underOf, urgent } from "../pain";
import { scrollTop } from "../shell";
import { list } from "../words";
import { Sources } from "./Conditions";
import { Page } from "./Root";

type P3 = [number, number, number];
const SOON: Record<Go["level"], string> = { now: "Get it seen today", days: "Worth getting checked soon" };
const PHYSIO = "When to see a physio";
const TABS = ["What it is", "Check it", "Get better"] as const;
type Tab = (typeof TABS)[number];

const spotName = (s: Spot) => [nameOf(s), faceOf(s)].filter(Boolean).join(", ");

/** Which hand is showing. It starts on the right one, and never asks. */
const Side = ({ left, set }: { left: boolean; set: (left: boolean) => void }) => (
  <fieldset class="modes two side-switch">
    <legend class="sr">Which hand?</legend>
    {([[true, "Left"], [false, "Right"]] as const).map(([is, name]) => (
      <label key={name}>
        <input type="radio" name="side" checked={left === is} onChange={() => set(is)} />
        <span>{name}</span>
      </label>
    ))}
  </fieldset>
);

/** The same places as words, for anyone who can't tap the hand. */
function Places({ choose }: { choose: (s: Spot) => void }) {
  const [group, setGroup] = useState(PLACES[4]!.name);
  const spots = PLACES.find((g) => g.name === group)!.spots;
  const [at, setAt] = useState(0);
  return (
    <form
      class="places"
      onSubmit={(e) => {
        e.preventDefault();
        choose(spots[at]!);
      }}
    >
      <label>
        <span>Which part?</span>
        <select value={group} onChange={(e) => (setGroup(e.currentTarget.value), setAt(0))}>
          {PLACES.map((g) => (
            <option key={g.name}>{g.name}</option>
          ))}
        </select>
      </label>
      <label>
        <span>Where on it?</span>
        <select value={at} onChange={(e) => setAt(Number(e.currentTarget.value))}>
          {spots.map((s, i) => (
            <option key={i} value={i}>
              {spotName(s)}
            </option>
          ))}
        </select>
      </label>
      <button type="submit" class="btn quiet">
        Choose this
      </button>
    </form>
  );
}

const wide = matchMedia("(min-width: 900px)");
/** Three stops on a slider, each a third of the way it bends. */
const stopOf = (k: number) => Math.min(2, Math.floor(k * 3));

function Ask({ q, spot, given, answer, bend, setBend }: { q: Question; spot: Spot; given: string[] | undefined; answer: (a: string[]) => void; bend: Bend | null; setBend: (b: Bend) => void }) {
  const [picked, setPicked] = useState<string[]>(given ?? []);
  if (q.id === "angle") {
    const now = q.options[stopOf(bend?.k ?? 0)]!;
    return (
      <div class="angle">
        <p class="hint">Slide it to bend the {spot.digit ? "finger" : "wrist"}, and stop where it hurts most.</p>
        <output>{now.t}</output>
        <input type="range" min="0" max="100" aria-label={q.ask} aria-valuetext={now.t} value={(bend?.k ?? 0) * 100} onInput={(e) => setBend({ digit: spot.digit, k: Number(e.currentTarget.value) / 100 })} />
        <div class="ends" aria-hidden="true">
          <span>{q.options[0]!.t}</span>
          <span>{q.options.at(-1)!.t}</span>
        </div>
        <button type="button" class="btn" onClick={() => answer([now.id])}>
          It hurts most here
        </button>
        <button type="button" class="btn quiet" onClick={() => answer(["any"])}>
          {q.none}
        </button>
      </div>
    );
  }
  if (!q.many)
    return (
      <div class="replies">
        {[...q.options.map((o) => [o.id, o.t] as const), ["", q.none] as const].map(([id, t]) => (
          <button type="button" key={id} class="reply" aria-pressed={given ? (given[0] ?? "") === id : undefined} onClick={() => answer(id ? [id] : [])}>
            {t}
            <Next />
          </button>
        ))}
      </div>
    );
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  return (
    <div class={`ticks ${q.id}`}>
      <ul data-quick="">
        {q.options.map((o) => (
          <li key={o.id}>
            <button type="button" class="chip" aria-pressed={picked.includes(o.id)} onClick={() => toggle(o.id)}>
              {o.t}
            </button>
          </li>
        ))}
      </ul>
      <button type="button" class={`btn ${picked.length ? "" : "quiet"}`} onClick={() => answer(picked)}>
        {picked.length ? "Next" : q.none}
      </button>
    </div>
  );
}

const Urgent = ({ flags }: { flags: string[] }) => (
  <section class="urgent" role="alert">
    <h2>
      <Alert />
      Get this seen today
    </h2>
    {flags.map((id) => (
      <p key={id}>{urgent[id]!.t}</p>
    ))}
  </section>
);

function Fit({ m, first, go, open }: { m: Match; first: boolean; go: Go | undefined; open: () => void }) {
  const { cause: c, why } = m;
  return (
    <li>
      <a
        href={`#/diagnose/${c.id}`}
        class={first ? "first" : ""}
        onClick={(e) => {
          e.preventDefault();
          open();
        }}
      >
        <b>{c.name}</b>
        <span>{c.sub}</span>
        {why.length > 0 && <em>Fits: {why.join(", ")}.</em>}
        {go && <i>{SOON[go.level]}</i>}
        <Next />
      </a>
    </li>
  );
}

function Exercises({ ids, seen }: { ids: string[]; seen: Set<string> }) {
  return (
    <ul class="moves">
      {ids.map((id) => {
        const e: Exercise = exercises[id]!;
        const again = seen.has(id);
        seen.add(id);
        return (
          <li key={id}>
            <b>{e.n}</b>
            {!again && <span>{e.t}</span>}
            <strong>{e.dose}</strong>
            {!again && e.move && <Mover id={e.move} label={e.n} />}
          </li>
        );
      })}
    </ul>
  );
}

const Said = ({ all }: { all: { t: string }[] }) => (
  <ul class="facts">
    {all.map((f) => (
      <li key={f.t}>{f.t}</li>
    ))}
  </ul>
);

function Told({ c, flags, go, tab }: { c: Cause; flags: string[]; go: Go | undefined; tab: Tab }): ComponentChildren {
  if (tab === "What it is")
    return (
      <>
        <p class="what">{c.what.t}</p>
        <h2>How it shows itself</h2>
        <Said all={c.gives} />
        {flags.length > 0 ? (
          <Urgent flags={flags} />
        ) : go ? (
          <section class="flags">
            <h2>
              <Alert />
              {SOON[go.level]}
            </h2>
            <p>{go.t}</p>
          </section>
        ) : (
          <>
            <h2>{c.seen.h ?? PHYSIO}</h2>
            <p>{c.seen.t}</p>
          </>
        )}
        <Sources from={[c.what, ...c.gives, ...(flags.length ? flags.map((id) => urgent[id]!) : [go ?? c.seen])]} pages={painSources} />
      </>
    );
  if (tab === "Check it")
    return (
      <>
        <h2>How to check</h2>
        <dl class="tests">
          {c.tests.map((t) => (
            <div key={t.n}>
              <dt>{t.n}</dt>
              <dd>{t.t}</dd>
              {t.move && (
                <dd>
                  <Mover id={t.move} label={t.n} />
                </dd>
              )}
            </div>
          ))}
        </dl>
        <Sources from={c.tests} pages={painSources} />
      </>
    );
  const seen = new Set<string>();
  const used = c.rehab.flatMap((r) => r.ex.map((id) => exercises[id]!));
  return (
    <>
      <h2>Right away</h2>
      <Said all={c.now} />
      <h2>Building back up</h2>
      <ol class="stages">
        {c.rehab.map((r, i) => (
          <li key={r.h}>
            <i>{i + 1}</i>
            <div>
              <h3>{r.h}</h3>
              <p>{r.t}</p>
              {r.ex.length > 0 && <Exercises ids={r.ex} seen={seen} />}
            </div>
          </li>
        ))}
      </ol>
      <h2>How long it takes</h2>
      <p>{c.time.t}</p>
      {c.climb && (
        <>
          <h2>Back to climbing</h2>
          <p>{c.climb.t}</p>
        </>
      )}
      <p class="aside-note">These are general plans. A physio or hand therapist would fit one to the hand in front of them.</p>
      <Sources from={[...c.now, ...c.rehab, ...used, c.time, c.climb]} pages={painSources} />
    </>
  );
}

function CausePage({ app, c, back, flags, go, tab, setTab }: { app: App; c: Cause; back: string; flags: string[]; go: Go | undefined; tab: Tab; setTab: (t: Tab) => void }) {
  const heading = useFocus<HTMLHeadingElement>(c.id);
  const first = tab === TABS[0] ? "" : flags.length || go?.level === "now" ? "From what you said, get this seen today before trying any of this." : go ? "From what you said, it's worth getting this checked before you build it back up." : "";
  const pick = (t: Tab) => {
    setTab(t);
    scrollTop();
  };
  const step = (by: number) => () => pick(TABS[(TABS.indexOf(tab) + by + TABS.length) % TABS.length]!);
  useKeys({ Escape: () => app.go("diagnose"), ArrowRight: step(1), ArrowLeft: step(-1), ...Object.fromEntries(TABS.map((t, i) => [String(i + 1), () => pick(t)])) });
  return (
    <>
      <div class="title">
        <a
          href="#/diagnose"
          class="up"
          onClick={(e) => {
            e.preventDefault();
            app.go("diagnose");
          }}
        >
          <Back />
          {back}
        </a>
        <h1 ref={heading} tabIndex={-1}>
          {c.name}
        </h1>
        <p class="first">{c.sub}</p>
      </div>
      <div class="tabs" role="group" aria-label="About this">
        {TABS.map((t, i) => (
          <button type="button" key={t} aria-pressed={t === tab} onClick={() => pick(t)}>
            {t}
            <kbd>{i + 1}</kbd>
          </button>
        ))}
      </div>
      <div class="told-of" key={tab}>
        {first && (
          <p class="see-first">
            <Alert />
            {first}
          </p>
        )}
        <Told c={c} flags={flags} go={go} tab={tab} />
      </div>
    </>
  );
}

/**
 * Where does it hurt? A hand to turn and tap, a few questions about that spot, then what it might be and how to get
 * better. Nothing is saved, so leaving starts it afresh.
 */
export function Diagnose({ app }: { app: App }) {
  const cause = causeById.get(app.args[0] ?? "");
  const [left, setLeft] = useState(false);
  const [at, setAt] = useState<{ spot: Spot; point: P3 } | null>(null);
  const [answers, setAnswers] = useState<Answers>({});
  /** -1 while choosing the spot, then the number of the question, and past the last one is the end. */
  const [step, setStep] = useState(-1);
  const [warned, setWarned] = useState(false);
  const [words, setWords] = useState(false);
  const [no3d, setNo3d] = useState(false);
  const [bend, setBend] = useState<Bend | null>(null);
  const [tab, setTab] = useState<Tab>("What it is");
  /** Past the first tab, movements want the 3D, and on a phone the hand has done its job. */
  const deeper = !!cause && tab !== TABS[0];
  const panel = useRef<HTMLDivElement>(null);
  const spot = at?.spot ?? null;
  const all = spot ? questionsFor(spot) : [];
  const q = step >= 0 ? all[step] : undefined;
  const red = answers.red ?? [];
  const stopHere = !!q && red.length > 0 && !warned && q.id !== "red";
  const ended = !!spot && step >= all.length;
  const flags = ended ? flagsOf(answers) : [];
  const phase = cause ? "cause" : step < 0 || !spot ? "where" : ended ? "fits" : "ask";
  const found = ended && spot ? rank(spot, answers) : null;
  const fell = answers.start?.includes("fall");
  const top = found?.likely[0];
  /** Only one of the list says to get it seen, the one that matters most, or a sore wrist would be told so four times. */
  const rankOf = ({ cause: c }: Match) => (goFor(c, answers)?.level === "now" ? 0 : 2) + (c.seen.level === "now" ? 0 : 1);
  const pointed = flags.length ? undefined : found?.likely.filter((m) => goFor(m.cause, answers)).sort((a, b) => rankOf(a) - rankOf(b))[0];
  const under = spot && underOf(spot);

  const choose = (s: Spot, point: P3 = pointOf(s) as P3) => {
    if (cause) return;
    // Somewhere else on the hand has questions of its own.
    if (step >= 0 && (!spot || s.part !== spot.part || s.face !== spot.face || s.digit !== spot.digit)) {
      setAnswers(answers.red ? { red: answers.red } : {});
      setStep(-1);
    }
    setAt({ spot: s, point });
    setWords(false);
  };
  const goTo = (n: number) => {
    setStep(n);
    const next = all[n];
    setBend(next?.id === "angle" && spot ? { digit: spot.digit, k: spot.digit ? 0 : 0.5 } : null);
    panel.current?.scrollTo(0, 0);
    scrollTop();
  };
  const answer = (a: string[]) => {
    setAnswers({ ...answers, [q!.id]: a });
    if (q!.id === "red") setWarned(false);
    goTo(step + 1);
  };
  const again = () => {
    setAt(null);
    setAnswers({});
    setWarned(false);
    goTo(-1);
  };
  const heading = useFocus<HTMLHeadingElement>(cause ? "" : `${phase} ${step} ${stopHere}`);
  useEffect(() => {
    setTab(TABS[0]);
    if (cause) setBend(null);
  }, [cause]);
  useKeys(cause ? {} : { Escape: () => (step >= 0 ? goTo(step - 1) : app.go("guides")) });

  const show = cause ? showFor(cause, spot) : top ? showFor(top.cause, spot) : (under?.show ?? []);
  return (
    <Page app={app} name={`diagnose at-${phase} ${cause ? "condition" : ""} ${deeper ? "deeper" : ""}`} deck="msk">
      <main>
        <div class="hand-side">
          {deeper && !wide.matches ? null : no3d ? (
            phase === "where" && <p class="sorry">The 3D hand couldn't be opened here, so choose the place from the lists.</p>
          ) : (
            <Hand3D left={left} spot={spot} point={at?.point ?? null} focus={cause ? focusOf(cause, spot) : null} r={cause ? 0.078 : undefined} show={show} tendon={cause?.tendon ?? top?.cause.tendon} bend={bend} glass={!!spot || !!cause} inPage={phase === "fits" || phase === "cause"} awake={!deeper} onPick={choose} onFail={() => setNo3d(true)} />
          )}
          {!no3d && phase === "where" && <Side left={left} set={setLeft} />}
        </div>
        <div class="panel-side" ref={panel}>
          {phase === "where" && (
            <div class="choosing">
              <h1 ref={heading} tabIndex={-1}>
                {spot ? spotName(spot) : "Where does it hurt?"}
              </h1>
              <div aria-live="polite">
                {spot ? under && <p class="under">Under here: {list(under.names)}.</p> : !no3d && <p class="hint">Turn the hand and tap the sorest spot.</p>}
              </div>
              {spot && (
                <button type="button" class="btn" onClick={() => goTo(0)}>
                  This is the spot
                </button>
              )}
              {words || no3d ? (
                <Places choose={choose} />
              ) : (
                <button type="button" class="text" onClick={() => setWords(true)}>
                  {spot ? "Choose from a list instead" : "Or choose from a list"}
                </button>
              )}
            </div>
          )}
          {phase === "ask" && stopHere && (
            <div class="asking">
              <h1 ref={heading} tabIndex={-1} class="sr">
                Get this seen today
              </h1>
              <Urgent flags={red} />
              <button type="button" class="btn quiet" onClick={() => setWarned(true)}>
                Carry on with the questions
              </button>
              <button type="button" class="text" onClick={() => goTo(0)}>
                Change that answer
              </button>
            </div>
          )}
          {phase === "ask" && !stopHere && q && spot && (
            <div class="asking" key={q.id}>
              <div class="so-far">
                <button type="button" class="round" onClick={() => goTo(step - 1)} aria-label="Back">
                  <Back />
                </button>
                <span>{spotName(spot)}</span>
                <span class="dots" role="img" aria-label={`Question ${step + 1} of ${all.length}`}>
                  {all.map((x, i) => (
                    <i key={x.id} class={i <= step ? "on" : ""} />
                  ))}
                </span>
              </div>
              <h1 ref={heading} tabIndex={-1}>
                {q.ask}
              </h1>
              <Ask q={q} spot={spot} given={answers[q.id]} answer={answer} bend={bend} setBend={setBend} />
            </div>
          )}
          {phase === "fits" && found && spot && (
            <div class="fits">
              {flags.length > 0 && <Urgent flags={flags} />}
              <p class="up-line">{spotName(spot)}</p>
              <h1 ref={heading} tabIndex={-1}>
                What it might be
              </h1>
              {top ? <p class="hint">A guide, not a diagnosis.</p> : <p class="no-fit">{none.t}</p>}
              <ol class="likely">
                {found.likely.map((m, i) => (
                  <Fit key={m.cause.id} m={m} first={!i} go={m === pointed ? goFor(m.cause, answers) : undefined} open={() => app.go("diagnose", { args: [m.cause.id] })} />
                ))}
              </ol>
              {found.also.length > 0 && (
                <>
                  <h2>Less likely</h2>
                  <div class="also">
                    {found.also.map((m) => (
                      <button type="button" class="chip" key={m.cause.id} onClick={() => app.go("diagnose", { args: [m.cause.id] })}>
                        {m.cause.name}
                      </button>
                    ))}
                  </div>
                </>
              )}
              {!flags.length && (
                <section class="later">
                  {!pointed && (
                    <p>
                      {later.ease.t} {!fell && later.easy.t}
                    </p>
                  )}
                  <h2>{PHYSIO}</h2>
                  <ul>
                    {later.if.map((f) => (
                      <li key={f.t}>{f.t}</li>
                    ))}
                  </ul>
                  <p>{later.how.t}</p>
                  {fell && <p>{later.knock.t}</p>}
                  <p>{later.soon.t}</p>
                </section>
              )}
              <p class="aside-note">{honest.t}</p>
              <div class="pair">
                <button type="button" class="btn quiet" onClick={() => goTo(0)}>
                  Change my answers
                </button>
                <button type="button" class="btn quiet" onClick={again}>
                  Start again
                </button>
              </div>
            </div>
          )}
          {cause && <CausePage key={cause.id} app={app} c={cause} flags={flags} go={goFor(cause, answers)} tab={tab} setTab={setTab} back={ended ? "What it might be" : "Diagnose"} />}
        </div>
      </main>
    </Page>
  );
}
