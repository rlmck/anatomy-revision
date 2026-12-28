import { useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from "preact/hooks";
import type { ComponentChildren } from "preact";
import type { App } from "../app";
import { cardById } from "../content";
import { useFocus, useKeys } from "../hooks";
import { Back, Cross, Tick } from "../icons";
import { pictures, Plate, plateUrl, Whereabouts } from "../Plate";
import { ASKS, type Beat, beats, dateOf, deal, decode, encode, type Go, type Hit, MINUTE, message, MOST, nextAt, scoreOf, showing, sumOf, tally, trace, TRACE } from "../pulse";
import { holdUpdates } from "../update";
import { lower } from "../words";
import { Page } from "./Root";

const nameOf = (id: string) => cardById.get(id)!.term;
/** "Time's up" stays this long, so that a finger still answering doesn't land on whatever comes next. */
const LINGER = 1100;
const isPlaying = (go: Go, now: number) => !go.over && go.hits.length < MOST && now < go.at + MINUTE + LINGER;

/** A strip of the paper a heart trace is printed on. */
function Strip({ hits, until, label, now }: { hits: readonly Hit[]; until?: number; label?: string; now?: number }) {
  const line = useMemo(() => trace(hits, until ?? TRACE.w), [hits, until]);
  return (
    <div class="strip" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <svg viewBox={`0 0 ${TRACE.w} ${TRACE.h}`} preserveAspectRatio="none">
        <path d={line} />
      </svg>
      {now !== undefined && <i style={{ left: `${now * 100}%` }} />}
    </div>
  );
}

const EXAMPLE: Hit[] = [30, 52, 81, 104, 142, 158, 187, 214, 262, 291, 312, 340, 377, 399, 431, 470, 492, 521, 556, 580].map((t, i) => ({ t, right: i !== 7 && i !== 14 }));

/** The way out, beside the date. */
function Up({ app, children }: { app: App; children: ComponentChildren }) {
  return (
    <div class="pulse-up">
      <a
        href="#/practice"
        class="round"
        aria-label="Back to Practice"
        onClick={(e) => {
          e.preventDefault();
          app.go("practice");
        }}
      >
        <Back />
      </a>
      <p class="where">{children}</p>
    </div>
  );
}

/** The way in, on the Practice page. */
export function PulseDoor({ app }: { app: App }) {
  const go = app.pulse.days[app.pulseDay];
  const running = !!go && isPlaying(go, app.time);
  const open = () => app.go("pulse");
  useKeys({ d: open });
  return (
    <button type="button" class="pulse-door" onClick={open}>
      <Strip hits={go?.hits ?? EXAMPLE.filter((_, i) => i % 2 === 0)} />
      <span>
        <b>Pulse</b>
        <span>{running ? "The clock's still going" : go ? `Today: ${beats(scoreOf(go.hits))}` : "One minute, one go"}</span>
      </span>
      <em>{running ? "Go back" : go ? "See it" : "Play"}</em>
      <kbd>D</kbd>
    </button>
  );
}

export function Pulse({ app }: { app: App }) {
  const day = app.pulseDay;
  const go = app.pulse.days[day];
  const playing = !!go && isPlaying(go, app.time);
  useEffect(() => {
    if (!playing) app.endPulse();
  }, [playing]);
  return playing ? <Minute key={day} app={app} day={day} go={go} /> : <Front app={app} day={day} go={go} />;
}

/* ---------- the minute ---------- */

function Minute({ app, day, go }: { app: App; day: string; go: Go }) {
  const [, tick] = useReducer((n: number) => n + 1, 0);
  const asked = useMemo(() => deal(day), [day]);
  useEffect(() => {
    const each = setInterval(() => {
      if (app.time >= go.at + MINUTE + LINGER) app.endPulse();
      tick(0);
    }, 50);
    return () => clearInterval(each);
  }, [go.at]);
  // Each change comes exactly on time and not at the next tick, so no question waits longer than another.
  useEffect(() => {
    const at = [go.at, nextAt(go), go.at + MINUTE].filter((t) => t > app.time).map((t) => setTimeout(() => tick(0), t - app.time + 1));
    return () => at.forEach(clearTimeout);
  }, [go]);
  useLayoutEffect(() => holdUpdates(), []);

  const gone = app.time - go.at;
  const waiting = gone < 0;
  const out = gone >= MINUTE;
  // An answer stays up for a moment before the next picture.
  const { at, answer: shown } = showing(go, app.time);
  const beat = asked[Math.min(at, asked.length - 1)]!;
  const pick = (id: string) => app.answerPulse(day, beat, id);
  const leave = () => app.go("practice");
  useKeys({ Escape: leave, ...(waiting || shown || out ? {} : Object.fromEntries(beat.options.map((o, i) => [String(i + 1), () => pick(o)]))) });
  const heading = useFocus<HTMLHeadingElement>(waiting ? "wait" : at);
  const score = scoreOf(go.hits);
  const left = Math.ceil(Math.min(MINUTE, MINUTE - gone) / 1000);

  return (
    <main class={`pulse-run ${out ? "out" : ""}`}>
      <div class="pulse-top">
        <button type="button" class="leave" onClick={leave} aria-label="Leave. The clock keeps going." title="Leave (Esc). The clock keeps going.">
          <Cross />
        </button>
        <p class="left" role="timer">
          <span class="sr">Seconds left: </span>
          {Math.max(0, left)}
        </p>
        <Strip hits={go.hits} until={Math.max(0, Math.min(TRACE.w, gone / 100))} now={Math.max(0, Math.min(1, gone / MINUTE))} />
        <p class="score" key={score}>
          {score}
          <span class="sr"> right</span>
        </p>
        <h1 ref={heading} tabIndex={-1}>
          {waiting ? "Name what's lit up" : out ? "Time's up" : shown && !shown.right ? <>Next one in {Math.max(1, Math.ceil((nextAt(go) - app.time) / 1000))}</> : ASKS[beat.ask]}
        </h1>
      </div>
      <div class="look">
        {waiting ? (
          <p class="count-in" key={Math.ceil(-gone / 1000)}>
            {Math.min(3, Math.ceil(-gone / 1000))}
          </p>
        ) : null}
        {/* The next two wait underneath, already drawn. */}
        {[at, at + 1, at + 2].flatMap((i) => (asked[i] ? [<Look key={i} beat={asked[i]} hidden={waiting || i !== at} drawn />] : []))}
      </div>
      <div class="opts names" role="group" aria-label="Answers" data-quick="">
        {beat.options.map((o, i) => {
          const state = !shown ? "" : o === beat.id ? "is-right" : o === shown.pick ? "is-wrong" : "is-other";
          return (
            <button type="button" key={`${at}${o}`} class={state} aria-disabled={waiting || !!shown || out} onClick={() => !waiting && !shown && !out && pick(o)}>
              <kbd>{i + 1}</kbd>
              <span>{waiting ? "" : nameOf(o)}</span>
              {state === "is-right" && <Tick />}
              {state === "is-wrong" && <Cross />}
            </button>
          );
        })}
      </div>
      <p class="sr" role="status">
        {shown && (shown.right ? "Right" : `No, ${nameOf(beat.id)}`)}
      </p>
    </main>
  );
}

function Look({ beat, hidden, drawn }: { beat: Beat; hidden: boolean; drawn?: boolean }) {
  const p = pictures[beat.id]!;
  const alt = beat.ask === "spot" ? "One place on a bone is lit up" : "One part is lit up";
  return (
    <figure class="lit" hidden={hidden}>
      {drawn ? <Drawn id={beat.id} alt={alt} /> : <Plate id={beat.id} alt={alt} eager />}
      {drawn && p.from && (
        <figcaption>
          <Whereabouts id={beat.id} />
          <span>{p.from.say}</span>
        </figcaption>
      )}
    </figure>
  );
}

/** A picture that's unpacked before its turn. A browser only unpacks an ordinary one once it's showing, which can take a slow phone a moment. */
function Drawn({ id, alt }: { id: string; alt: string }) {
  const p = pictures[id]!;
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const img = new Image();
    img.src = plateUrl(p.f);
    img.decode().then(
      () => ref.current?.getContext("2d")!.drawImage(img, 0, 0, p.w, p.h),
      () => {},
    );
  }, [id]);
  return <canvas ref={ref} class="pic" width={p.w} height={p.h} role="img" aria-label={alt} data-f={p.f} />;
}

/* ---------- before and after ---------- */

/** Fetches the day's pictures before the clock can start, so that a slow connection never costs anyone a second. */
function usePictures(list: readonly Beat[] | null) {
  const [state, set] = useState<"loading" | "ready" | "failed">("loading");
  const [go, again] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    if (!list) return;
    let here = true;
    set("loading");
    const files = list.flatMap(({ id }) => [id, `figure-${pictures[id]!.from?.az}`]).flatMap((id) => pictures[id]?.f ?? []);
    const all = [...new Set(files)].map((f) => {
      const img = new Image();
      img.src = plateUrl(f);
      return img.decode();
    });
    Promise.all(all).then(() => here && set("ready"), () => here && set("failed"));
    return () => void (here = false);
  }, [list, go]);
  return [state, () => again(0)] as const;
}

function Front({ app, day, go }: { app: App; day: string; go: Go | undefined }) {
  const heading = useFocus<HTMLHeadingElement>(`${day}${!!go}`);
  const asked = useMemo(() => deal(day), [day]);
  const [pics, retry] = usePictures(go ? null : asked);
  const start = () => (pics === "ready" ? app.startPulse() : pics === "failed" ? retry() : undefined);
  const code = app.pulse.theirs[day];
  const theirs = useMemo(() => (code ? decode(code) : null), [code]);
  const same = !!theirs && theirs.sum === (go?.sum ?? sumOf(asked));
  useKeys({ Escape: () => app.go("practice"), ...(!go && { Enter: start }) });

  if (go) return <After app={app} day={day} go={go} asked={asked} theirs={theirs && same ? theirs.hits : null} odd={!!theirs && !same} heading={heading} />;
  return (
    <Page app={app} name="pulse">
      <main>
        <section class="tell">
          <Up app={app}>{dateOf(day, true)}</Up>
          <h1 ref={heading} tabIndex={-1}>
            Pulse
          </h1>
          <p class="lede">A minute of pictures, each with one part lit up. Name as many as you can. Every right answer is a beat.</p>
          <Sent app={app} today={day} />
          {same ? (
            <div class="versus">
              <h2>{beats(scoreOf(theirs!.hits))} to beat</h2>
              <Strip hits={theirs!.hits} label="The trace of the score you were sent" />
            </div>
          ) : (
            <Strip hits={EXAMPLE} />
          )}
          {!!theirs && !same && <Odd />}
          <ul class="rules">
            <li>
              <b>One go a day.</b> Once it starts, the clock doesn't stop.
            </li>
            <li>
              <b>A miss costs two seconds,</b> while you see the right name.
            </li>
            <li>
              <b>Everyone gets the same pictures,</b> so scores can be compared.
            </li>
          </ul>
        </section>
        <div class="go">
          {pics === "failed" && <p role="alert">The pictures couldn't be loaded. Check your connection, then try again.</p>}
          <button type="button" class="btn" disabled={pics === "loading"} onClick={start}>
            {pics === "loading" ? "Getting the pictures ready" : pics === "failed" ? "Try again" : "Start the clock"}
            <kbd>Enter</kbd>
          </button>
        </div>
        {/* There's only room for it on a laptop. */}
        {matchMedia("(min-width: 900px)").matches && <Plate id="topic-heart" alt="" class="pulse-heart" />}
      </main>
    </Page>
  );
}

const Odd = () => <p class="lede">The score you were sent is from different questions, so the two can't be compared. One of you needs the newest version: look in About.</p>;

/** What's said when a score has arrived that isn't for today's go. */
function Sent({ app, today }: { app: App; today: string }) {
  const day = app.sent;
  if (!day || day === today) return null;
  if (day === "broken") return <p class="notice-line" role="status">That score couldn't be read. Ask for the link again, and check that all of it was sent.</p>;
  const them = decode(app.pulse.theirs[day]!)!;
  const mine = app.pulse.days[day];
  return (
    <p class="notice-line" role="status">
      {dateOf(day)}: they got {beats(scoreOf(them.hits))}
      {!mine ? ", and you didn't play that day." : mine.sum === them.sum ? `, and you got ${scoreOf(mine.hits)}.` : ", from different questions to yours."}
    </p>
  );
}

function After({ app, day, go, asked, theirs, odd, heading }: { app: App; day: string; go: Go; asked: Beat[]; theirs: Hit[] | null; odd: boolean; heading: { current: HTMLHeadingElement | null } }) {
  const [told, setTold] = useState("");
  const score = scoreOf(go.hits);
  const misses = go.hits.flatMap((h, i) => (h.right ? [] : [{ id: asked[i]!.id, pick: h.pick }]));
  // The one nobody got to, if the minute ended on it.
  const end = showing(go, go.at + MINUTE);
  const unanswered = end.answer ? undefined : asked[end.at];
  const gap = theirs ? score - scoreOf(theirs) : 0;
  const earlier = Object.entries(app.pulse.days).filter(([d]) => d !== day);
  const best = Math.max(0, ...earlier.map(([, g]) => scoreOf(g.hits)));
  const both = tally(app.pulse);
  const share = async () => {
    const text = message(day, go, `${location.origin}${location.pathname}#/pulse/${day}/${encode(go, app.pulse.tag)}`);
    // On a computer the system's own sheet is mostly in the way, and pasting is quicker.
    if (matchMedia("(pointer: coarse)").matches && navigator.share) {
      try {
        return await navigator.share({ text });
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setTold("Copied. Paste it into a message.");
    } catch {
      setTold(text);
    }
  };
  useKeys({ s: () => void share() });
  return (
    <Page app={app} name="pulse">
      <main>
        <section class="tell">
          <Up app={app}>Pulse, {dateOf(day)}</Up>
          <h1 ref={heading} tabIndex={-1}>
            {beats(score)}
          </h1>
          <Sent app={app} today={day} />
          <div class="versus">
            {theirs && (
              <h2>
                You<b>{score}</b>
              </h2>
            )}
            <Strip hits={go.hits} label={`Your minute: ${score} right and ${misses.length} wrong`} />
            {theirs && (
              <>
                <h2>
                  Them<b>{scoreOf(theirs)}</b>
                </h2>
                <Strip hits={theirs} label={`Their minute: ${scoreOf(theirs)} right and ${theirs.length - scoreOf(theirs)} wrong`} />
              </>
            )}
          </div>
          <p class="so">
            {theirs ? (gap > 0 ? `You're ${gap} ahead today.` : gap < 0 ? `They're ${-gap} ahead today.` : "Dead level.") : earlier.length ? (score > best ? "Your best yet." : `Your best is ${best}.`) : "The taller the beat, the quicker the answer."}
            {both.days > 1 && ` Days won: you ${both.you}, them ${both.them}.`}
          </p>
          {odd && <Odd />}
          <div class="go">
            <button type="button" class="btn" onClick={() => void share()}>
              Send your score<kbd>S</kbd>
            </button>
            <p class="lede" role="status">
              {told || (theirs ? "New pictures tomorrow." : "It doesn't show the answers. When theirs comes back, open the link to see both. New pictures tomorrow.")}
            </p>
          </div>
        </section>
        <section class="again">
          <h2>{misses.length ? "What you missed" : go.hits.length ? "Not one miss" : "No answers this time"}</h2>
          <ul>
            {misses.map(({ id, pick }) => (
              <li key={id}>
                <Look beat={asked.find((b) => b.id === id)!} hidden={false} />
                <div>
                  <b>{nameOf(id)}</b>
                  <span>You said {lower(nameOf(pick))}.</span>
                </div>
              </li>
            ))}
            {unanswered && (
              <li>
                <Look beat={unanswered} hidden={false} />
                <div>
                  <b>{nameOf(unanswered.id)}</b>
                  <span>Time ran out on this one, so it doesn't count.</span>
                </div>
              </li>
            )}
          </ul>
        </section>
      </main>
    </Page>
  );
}
