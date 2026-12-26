import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import type { App } from "../app";
import { cardById, topicById } from "../content";
import { useFocus, useKeys } from "../hooks";
import { AtlasIcon, Back, Next, Tick } from "../icons";
import { type Chapter, jointById, joints, jointSources, type JointText, type ListBlock, type TableBlock, titleOf } from "../jointPages";
import { Mover } from "../Mover";
import { pictures, Plate } from "../Plate";
import { EVERYTHING } from "../practice";
import { scrollTop } from "../shell";
import { partKey } from "../whole";
import { lower } from "../words";
import { Sources } from "./Conditions";
import { Page } from "./Root";
import { SoreDoor } from "./SoreDoor";

/** What's covered, and what has been uncovered since. A covered answer isn't on the page at all, so nothing can read it out. */
interface Cover {
  on: boolean;
  shown: ReadonlySet<string>;
  show: (key: string) => void;
}

function List({ b, at: key, cover }: { b: ListBlock; at: string; cover: Cover }) {
  const [picked, setPicked] = useState(-1);
  const list = useRef<HTMLOListElement>(null);
  const covers = cover.on && b.hide !== "none";
  const hidden = (i: number) => covers && !cover.shown.has(`${key}.${i}`);
  const pick = (i: number) => {
    if (hidden(i)) cover.show(`${key}.${i}`);
    else if (picked === i) return setPicked(-1);
    setPicked(i);
  };
  useEffect(() => setPicked(-1), [cover.on]);
  /** The numbers can sit closer together than a fingertip, so a tap goes to the nearest one, whichever button it landed on. */
  const nearest = (e: MouseEvent) => {
    const pins = [...(e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>(".pin")];
    const far = (p: HTMLElement) => {
      const r = p.getBoundingClientRect();
      return Math.hypot(r.x + r.width / 2 - e.clientX, r.y + r.height / 2 - e.clientY);
    };
    // The keyboard presses a button without a place.
    const hit = e.detail === 0 ? (e.target as HTMLElement).closest<HTMLElement>(".pin") : pins.sort((a, b) => far(a) - far(b)).find((p) => far(p) < 32);
    if (!hit) return;
    const i = Number(hit.dataset.i);
    pick(i);
    list.current?.children[i]?.scrollIntoView({ block: "nearest" });
  };
  const p = b.pic ? pictures[b.pic] : undefined;
  const numbered = !!p || b.hide === "all";
  return (
    <section class={`knowing ${p || b.move ? "drawn" : ""}`}>
      {b.h && <h3>{b.h}</h3>}
      {cover.on && b.prompt && <p class="by">{b.prompt}</p>}
      {b.move && <Mover id={b.move} label={b.label!} />}
      {p && (
        <figure>
          <div class="chart" onClick={nearest} style={{ aspectRatio: `${p.w} / ${p.h}`, "--shape": p.w / p.h }}>
            <Plate id={b.pic!} alt={b.alt!} eager />
            {b.items.map(
              (x, i) =>
                x.pin && (
                  <button
                    type="button"
                    key={i}
                    class="pin"
                    style={{ left: `${x.pin[0] * 100}%`, top: `${x.pin[1] * 100}%` }}
                    aria-pressed={picked === i}
                    aria-label={hidden(i) ? `Number ${i + 1}, show the answer` : `Number ${i + 1}, ${x.n}`}
                    data-i={i}
                    data-quick
                  >
                    <i>{i + 1}</i>
                  </button>
                ),
            )}
          </div>
          <figcaption>{b.view}</figcaption>
        </figure>
      )}
      <ol ref={list}>
        {b.items.map((x, i) => {
          const body = (
            <>
              {numbered && <i>{i + 1}</i>}
              <span>
                {(!hidden(i) || b.hide === "text") && <b>{x.n}</b>}
                {hidden(i) ? <span class="veil">{b.hide === "text" ? "Show" : "Show the answer"}</span> : <span>{x.t}</span>}
              </span>
            </>
          );
          return (
            <li key={i} class={numbered ? undefined : "plain"}>
              {x.pin || covers ? (
                <button type="button" data-quick aria-pressed={x.pin ? picked === i : undefined} onClick={() => pick(i)}>
                  {body}
                </button>
              ) : (
                <div>{body}</div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Table({ b, at: key, cover }: { b: TableBlock; at: string; cover: Cover }) {
  return (
    <section class="compare">
      {b.h && <h3>{b.h}</h3>}
      {/* The roles are spelt out because on a phone each row is laid out as a block, which would lose them. */}
      <table role="table" class={b.cols.length > 2 ? "wide" : undefined}>
        <thead role="rowgroup">
          <tr role="row">
            <td role="cell" />
            {b.cols.map((c) => (
              <th key={c} role="columnheader" scope="col">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {b.rows.map((r, i) => {
            const hidden = cover.on && !cover.shown.has(`${key}.${i}`);
            const show = () => cover.show(`${key}.${i}`);
            return (
              <tr key={r.h} role="row" class={hidden ? "hidden" : undefined} onClick={hidden ? show : undefined}>
                <th role="rowheader" scope="row">
                  {r.h}
                  {hidden && (
                    <button type="button" data-quick class="veil" onClick={show}>
                      Show<span class="sr"> {r.h}</span>
                    </button>
                  )}
                </th>
                {r.c.map((c, n) => (
                  <td key={n} role="cell" data-col={b.cols[n]}>
                    {hidden ? <span class="blank" /> : c}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}

const sizeOf = (b: ListBlock | TableBlock) => ("rows" in b ? b.rows : b.items).length;

function Body({ app, c, place, onCover }: { app: App; c: Chapter; place: string; onCover: (on: boolean) => void }) {
  const [on, setOn] = useState(false);
  const [shown, setShown] = useState<ReadonlySet<string>>(new Set());
  const cover: Cover = { on, shown, show: (key) => setShown((s) => new Set(s).add(key)) };
  const all = c.blocks.reduce((n, b) => n + ("hide" in b && b.hide === "none" ? 0 : sizeOf(b)), 0);
  const cardIds = [...new Set(c.blocks.flatMap((b) => ("rows" in b ? b.rows : b.items).flatMap((x) => x.card ?? [])))];
  const flip = () => {
    setShown(new Set());
    setOn(!on);
    onCover(!on);
  };
  useKeys({ c: flip });
  return (
    <>
      {c.extra && (
        <p class="beyond">
          <b>Extra to the course.</b> This is general information. It can't tell you what's wrong with a sore joint, or replace a physiotherapist's advice.
        </p>
      )}
      {c.extra && place === "hand" && <SoreDoor app={app} />}
      <div class="chapter-head">
        <h2>{c.h}</h2>
        <button type="button" class="chip" aria-pressed={on} onClick={flip}>
          {on ? "Uncover all" : "Cover the answers"}
          <kbd>C</kbd>
        </button>
      </div>
      <p class="tally" role="status">
        {on && `Say each one to yourself, then tap to check. ${shown.size} of ${all} shown.`}
      </p>
      {/* What's said in passing, the cards and the names of the sources could all give a covered answer away. What's said before an extra chapter is advice, so it stays. */}
      {(!on || c.extra) && c.intro && <p class="intro">{c.intro.t}</p>}
      {c.blocks.map((b, i) => ("rows" in b ? <Table key={i} b={b} at={String(i)} cover={cover} /> : <List key={i} b={b} at={String(i)} cover={cover} />))}
      {!on && (
        <>
          {c.note && <p class="aside-note">{c.note.t}</p>}
          <section class="anatomy">
            {cardIds.length > 0 && <h3>Cards about this</h3>}
            <ul>
              {cardIds.map((id) => {
                const card = cardById.get(id)!;
                return (
                  <li key={id}>
                    <button type="button" class="chip" onClick={() => app.go("guide", { args: [card.topic, id] })}>
                      {card.term}
                      <Next />
                    </button>
                  </li>
                );
              })}
              <li>
                <button type="button" class="chip" onClick={() => app.go("atlas", { args: [place] })}>
                  <AtlasIcon />
                  See it in 3D
                </button>
              </li>
            </ul>
          </section>
          <Sources from={[c.intro, ...c.blocks.flatMap((b): { src: string[] }[] => ("rows" in b ? b.rows : b.items)), c.note]} pages={jointSources} />
        </>
      )}
    </>
  );
}

/** After the last chapter: somewhere to arrive, and what to do with it all. */
function Finish({ app, j, again }: { app: App; j: JointText; again: () => void }) {
  const heading = useFocus<HTMLHeadingElement>("end");
  useEffect(() => app.opened(j.id, "end"), [j.id]);
  const topic = topicById.get(j.topic)!;
  const course = j.chapters.filter((c) => !c.extra).length;
  const round = (mode: "quiz" | "label") => () => app.practiseFrom({ ...EVERYTHING, deck: topic.deck, topics: [topic.id] }, mode);
  useKeys({ q: round("quiz"), l: round("label") });
  return (
    <section class="ending">
      <span class="done-mark">
        <Tick />
      </span>
      <h2 ref={heading} tabIndex={-1}>
        That's the whole {j.name.toLowerCase()}
      </h2>
      <p>All {course} chapters, from the type of joint to {j.chapters[course - 1]!.tab === "Ligaments" ? "its ligaments" : "how it moves"}{course < j.chapters.length && ", and there are extras to read any time"}. It sticks best if you call it to mind, so try some now or cover the answers another day.</p>
      <div class="go">
        <button type="button" class="btn" onClick={round("quiz")}>
          Quiz on the {topic.short}
          <kbd>Q</kbd>
        </button>
        <button type="button" class="btn quiet" onClick={round("label")}>
          Label it<kbd>L</kbd>
        </button>
        <button type="button" class="btn quiet" onClick={() => app.go("guide", { args: [j.topic] })}>
          Back to the {topic.short} guide<kbd>Esc</kbd>
        </button>
        <button type="button" class="text" onClick={again}>
          Start again from the first chapter
        </button>
      </div>
    </section>
  );
}

export function JointPage({ app, id }: { app: App; id: string }) {
  const j = jointById.get(id)!;
  const last = j.chapters.length - 1;
  const course = j.chapters.filter((c) => !c.extra).length;
  /** One past the last chapter is the finish. */
  const end = last + 1;
  const heading = useFocus<HTMLHeadingElement>(id);
  // The chapter is in the address, so coming back from a card or the atlas finds the same one.
  const asked = () => Math.min(end, Math.max(0, (Number(app.args[1]) || 1) - 1));
  const [at, setAt] = useState(asked);
  /** How tall the line under the title was when it was covered, so that nothing moves under a finger. */
  const [gap, setGap] = useState(0);
  const first = useRef<HTMLParagraphElement>(null);
  useLayoutEffect(() => setGap(0), [at]);
  useLayoutEffect(() => setAt(asked()), [app.args]); // a new list every time the address changes
  const pick = (n: number) => {
    if (n < 0 || n > end || n === at) return;
    history.replaceState(history.state, "", `#/joint/${id}/${n + 1}`);
    setAt(n);
    scrollTop();
  };
  const c = j.chapters[at];
  const back = () => app.go("guide", { args: [j.topic] });
  useKeys({ Escape: back, ArrowRight: () => pick(at + 1), ArrowLeft: () => pick(at - 1), ...Object.fromEntries(j.chapters.slice(0, 9).map((_, i) => [String(i + 1), () => pick(i)])) });
  return (
    <Page app={app} name={`guide condition joint ${c ? (at ? "deeper" : "") : "ended"}`} deck="msk">
      <main>
        <header class="hero">
          <a
            href={`#/guide/${j.topic}`}
            class="up"
            onClick={(e) => {
              e.preventDefault();
              back();
            }}
          >
            <Back />
            {topicById.get(j.topic)!.name} guide
          </a>
          <div class="title">
            <h1 ref={heading} tabIndex={-1}>
              {titleOf(j)}
            </h1>
            {at === 0 && (gap ? <div style={{ height: gap }} /> : <p ref={first} class="first">{j.what.t}</p>)}
          </div>
          <div class="art" data-grow="">
            <Plate id={j.pic} alt="" eager />
          </div>
        </header>
        <div class="tabs" role="group" aria-label="About this joint">
          {j.chapters.map((x, i) => (
            <button type="button" key={x.tab} class={x.extra ? "extra" : undefined} aria-pressed={i === at} onClick={() => pick(i)}>
              {x.tab}
              {i < 9 && <kbd>{i + 1}</kbd>}
            </button>
          ))}
        </div>
        <div class="turner" role="group" aria-label="Chapters">
          <button type="button" class="round prev" aria-label="Previous chapter" disabled={at === 0} onClick={() => pick(at - 1)}>
            <Next />
          </button>
          <select aria-label="Chapter" value={String(at)} onChange={(e) => pick(Number(e.currentTarget.value))}>
            {j.chapters.map((x, i) => (
              <option key={x.tab} value={String(i)}>
                {x.extra ? "Extra" : `${i + 1} of ${course}`}: {x.tab}
              </option>
            ))}
          </select>
          <button type="button" class={`round ${at === last ? "finish-it" : ""}`} aria-label={at === last ? "Finish" : "Next chapter"} onClick={() => pick(at + 1)}>
            {at === last ? <Tick /> : <Next />}
          </button>
        </div>
        <div class="told-of" key={at}>
          {c ? <Body app={app} c={c} place={j.place} onCover={(on) => setGap(on ? (first.current?.offsetHeight ?? 0) : 0)} /> : <Finish app={app} j={j} again={() => pick(0)} />}
          {c && at === course - 1 && course <= last && (
            <p class="course-done">
              That's the end of the course's part. The rest is extra.
              <button type="button" class="text" onClick={() => pick(end)}>
                Finish here
              </button>
            </p>
          )}
          {c && (
            <button type="button" class="btn quiet onward" onClick={() => pick(at + 1)}>
              {at === last ? "Finish" : `${j.chapters[at + 1]!.extra ? "Extra" : "Next"}: ${j.chapters[at + 1]!.tab.toLowerCase()}`}
              {at === last ? <Tick /> : <Next />}
            </button>
          )}
        </div>
      </main>
    </Page>
  );
}

/** The way in from a guide to its joints. */
export function JointLink({ app, topic }: { app: App; topic: string }) {
  const its = joints.filter((x) => x.topic === topic);
  if (!its.length) return null;
  return (
    <section class="in-full">
      {its.map((j) => (
        <a
          key={j.id}
          href={`#/joint/${j.id}`}
          onClick={(e) => {
            e.preventDefault();
            app.go("joint", { args: [j.id], from: e.currentTarget.querySelector(".pic") });
          }}
        >
          <Plate id={j.pic} alt="" grow />
          <span>
            <b>The {lower(titleOf(j))} in full</b>
            <span>{j.about ?? "Every landmark, muscle and ligament on numbered pictures. Cover the answers to test yourself."}</span>
            {app.read.includes(partKey(j.id, "end")) && (
              <span class="finished">
                <Tick />
                Read to the end
              </span>
            )}
          </span>
          <Next />
        </a>
      ))}
    </section>
  );
}
