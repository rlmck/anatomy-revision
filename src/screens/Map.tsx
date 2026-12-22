import type { App } from "../app";
import { Body } from "../art/Body";
import { shapesOf } from "../art/muscles";
import { Organ } from "../art/Organ";
import { ORGANS, type Region, REGIONS } from "../art/regions";
import { cards } from "../content";
import { Leaders } from "../Leaders";

/** Opens Practise set to one part of the body, ready to choose flashcards or a quiz. */
function open(app: App, r: Region) {
  app.setFilter({ deck: "", topics: r.topics, pool: "all" });
  app.go("practise");
}

const tally = (app: App, r: Region) => {
  const all = cards.filter((c) => r.topics.includes(c.topic));
  return { all: all.length, learnt: all.filter((c) => app.learnt(c.id)).length };
};

/** The whole figure, with brain, heart and lungs. Every part leads to practice on it. */
export function BodyMap({ app, children }: { app: App; children?: preact.ComponentChildren }) {
  const learnt = shapesOf((id) => app.level(id) === 2);
  const met = shapesOf((id) => app.level(id) === 1);
  const summary = learnt.size ? "Learnt muscles are filled in." : met.size ? "Muscles you've met are lightly filled in." : "Nothing is filled in yet.";
  return (
    <section class="atlas" aria-label="Body map">
      <div class="map plate">
        <Body view="front" fill={learnt} met={met} class="fig f" label={`Front view. ${summary}`} />
        <Body view="back" fill={learnt} met={met} class="fig k" label={`Back view. ${summary}`} />
        <div class="labs">
          {REGIONS.map((r) => {
            const n = tally(app, r);
            return (
              <button type="button" class="lab" key={r.name} style={{ top: `${r.top}%` }} onClick={() => open(app, r)}>
                <b data-to={r.to} data-from={r.from}>
                  {r.name}
                </b>
                <span>
                  {n.learnt} of {n.all}
                  <span class="sr"> learnt. Practise.</span>
                </span>
              </button>
            );
          })}
        </div>
        <Leaders />
      </div>
      <div class="organs">
        {ORGANS.map((r) => {
          const n = tally(app, r);
          return (
            <button type="button" key={r.name} onClick={() => open(app, r)}>
              <Organ name={r.art} level={app.level} />
              <b>{r.name}</b>
              <span>
                {n.learnt} of {n.all}
                <span class="sr"> learnt. Practise.</span>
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
    <li>
      <i class="k0" />
      New
    </li>
    <li>
      <i class="k1" />
      Met
    </li>
    <li>
      <i class="k2" />
      Learnt
    </li>
  </ul>
);
