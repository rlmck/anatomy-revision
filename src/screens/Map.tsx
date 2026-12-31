import { useLayoutEffect, useRef, useState } from "preact/hooks";
import type { App } from "../app";
import { cards } from "../content";
import { Turn } from "../icons";
import { flip } from "../motion";
import { Painted, type PaintedApi } from "../Painted";
import { Plate } from "../Plate";
import type { Level } from "../progress";
import { colouring, ORGANS, organShare, type Region, regionOf, REGIONS } from "../regions";
import { Ring } from "./Guides";

const tally = (app: App, r: Region) => {
  const all = cards.filter((c) => r.topics.includes(c.topic));
  return { all: all.length, met: all.filter((c) => app.level(c.id) > 0).length, learnt: all.filter((c) => app.learnt(c.id)).length };
};
const open = (app: App, r: Region, from?: Element) => app.go("guide", { args: [r.topics[0]!], ...(from && { from }) });

type View = "front" | "back";
interface Props {
  app: App;
  /** What each card's level was before, to show the colour arriving. */
  before?: (id: string) => Level;
  /** Only the names, without how many cards have been met. */
  plain?: boolean;
  children?: preact.ComponentChildren;
}

function Figure({ app, view, before }: { app: App; view: View; before?: ((id: string) => Level) | undefined }) {
  const paint = useRef<PaintedApi>(null);
  const met = cards.filter((c) => c.deck === "msk" && app.level(c.id) > 0).length;
  const learnt = cards.filter((c) => c.deck === "msk" && app.level(c.id) === 2).length;
  const summary = met ? `${learnt} body cards learnt and ${met - learnt} met. What you've learnt is in full colour.` : "Nothing is coloured in yet.";
  return (
    <div
      class="figure"
      data-view={view}
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const part = paint.current?.at((e.clientX - r.x) / r.width, (e.clientY - r.y) / r.height);
        const region = part && regionOf(part);
        if (region) open(app, region);
      }}
    >
      <Painted id={`body-${view}`} api={paint} weight={colouring(app.level)} {...(before && { from: colouring(before) })} slow={1100} delay={450} label={`${view === "front" ? "Front" : "Back"} view of the body. ${summary}`} />
    </div>
  );
}

const wide = matchMedia("(min-width: 900px)");
/** Which figure a label belongs to: the one showing, or with room for both, the one on its side. */
const figureFor = (r: { side: "left" | "right" }, view: View): View => (wide.matches ? (r.side === "left" ? "front" : "back") : view);

/** A line from each word to the part it names, drawn once the words are in place. */
function Lines({ view }: { view: View }) {
  const ref = useRef<SVGSVGElement>(null);
  useLayoutEffect(() => {
    const svg = ref.current!;
    const map = svg.parentElement!;
    const draw = () => {
      const box = map.getBoundingClientRect();
      svg.setAttribute("viewBox", `0 0 ${box.width} ${box.height}`);
      svg.innerHTML = [...map.querySelectorAll<HTMLElement>(".lab")]
        .map((b) => {
          const r = REGIONS.find((x) => x.name === b.dataset.region)!;
          const which = figureFor(r, view);
          const fig = map.querySelector(`.figure[data-view="${which}"]`)!.getBoundingClientRect();
          const w = b.querySelector("b")!.getBoundingClientRect();
          const [x, y] = [fig.x - box.x + r[which][0] * fig.width, fig.y - box.y + r[which][1] * fig.height];
          const from = r.side === "left" ? w.right - box.x + 6 : w.x - box.x - 6;
          const level = w.y - box.y + w.height / 2;
          return `<polyline pathLength="1" points="${from},${level} ${x},${y}"/><circle cx="${x}" cy="${y}" r="3.2"/>`;
        })
        .join("");
    };
    draw();
    void document.fonts?.ready.then(draw);
    const watch = new ResizeObserver(draw);
    watch.observe(map);
    return () => watch.disconnect();
  }, [view]);
  return <svg class="leaders" aria-hidden="true" ref={ref} />;
}

/** Cards met, which counts from the first evening, and cards learnt, which takes a few days to begin. */
const Count = ({ all, met, learnt }: { all: number; met: number; learnt: number }) => (
  <span>
    {met} of {all} met
    {learnt > 0 && <span class="and">{learnt} learnt</span>}
    <span class="sr">. Open the guide.</span>
  </span>
);

/** The whole figure, with brain, heart and lungs, pale until its cards are learnt. Every part leads to its guide. */
export function BodyMap({ app, before, plain, children }: Props) {
  const [view, setView] = useState<View>("front");
  const body = useRef<HTMLDivElement>(null);
  return (
    <section class="body-map" aria-label="Body map">
      <div class="map">
        <div class="bodies" ref={body} data-showing={view} data-give="165">
          <Figure app={app} view="front" before={before} />
          <Figure app={app} view="back" before={before} />
        </div>
        {REGIONS.map((r) => {
          const n = tally(app, r);
          return (
            <button type="button" class={`lab ${r.side}`} key={r.name} data-region={r.name} style={{ top: `${r[figureFor(r, view)][1] * 100}%` }} onClick={() => open(app, r)}>
              <b>{r.name}</b>
              {plain ? <span class="sr">. Open the guide.</span> : <Count {...n} />}
            </button>
          );
        })}
        <Lines view={view} />
        <button type="button" class="round turn" onClick={() => flip(body.current, () => setView(view === "front" ? "back" : "front"))} aria-label={view === "front" ? "Show the back" : "Show the front"}>
          <Turn />
        </button>
      </div>
      <div class="organs">
        {ORGANS.map((r) => {
          const n = tally(app, r);
          return (
            <button type="button" key={r.name} onClick={(e) => open(app, r, e.currentTarget)}>
              <span class="organ" data-growable="" style={{ "--full": 0.28 + 0.72 * organShare(r.topics, app.level), "--was": 0.28 + 0.72 * organShare(r.topics, before ?? app.level) }}>
                <Plate id={`place-${r.art}`} alt="" eager />
              </span>
              {!plain && <Ring {...n} />}
              <span class="say">
                <b>{r.name}</b>
                {plain ? <span class="sr">. Open the guide.</span> : <Count {...n} />}
              </span>
            </button>
          );
        })}
      </div>
      {children}
    </section>
  );
}

/** What the shades mean, for Progress. */
export const MapKey = () => (
  <ul class="key" aria-label="Key">
    {["New", "Met", "Learnt"].map((name, i) => (
      <li key={name}>
        <i class={`k${i}`} />
        {name}
      </li>
    ))}
  </ul>
);
