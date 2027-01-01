import { expect, it, vi } from "vitest";
import cards from "../content/cards.json";
import journey from "../content/journey.json";

// The journey's lines sit beside their pictures, which need a screen to draw on. A stand-in will do, because only the words are read here.
const anything: unknown = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? undefined : anything), apply: () => anything, construct: () => anything as object, set: () => true });
vi.mock("three", async (real) => ({ ...(await real<object>()), WebGLRenderer: anything, WebGLRenderTarget: anything }));
vi.stubGlobal("document", anything);
vi.stubGlobal("addEventListener", () => {});
vi.stubGlobal("matchMedia", () => ({ matches: false }));
for (const k of ["innerWidth", "innerHeight", "devicePixelRatio"]) vi.stubGlobal(k, 1);

interface Line { say?: string; find?: [string, string][]; ask?: { q: string; a: string[]; right: number; why: string } }
const { CHAPTERS } = (await import("../src/journey/chapters.js" as string)) as { CHAPTERS: { id: string; scenes: { id: string; beats: Line[] }[] }[] };
const { pieces, plain, fact } = (await import("../src/journey/text.js" as string)) as { pieces: (t: string) => [string, string | null | undefined][]; plain: (t: string) => string; fact: (id: string) => string[] | undefined };
const lines = new Map<string, Line>(CHAPTERS.flatMap((c) => c.scenes.flatMap((s) => s.beats.map((b, i) => [`${c.id}-${s.id}-${i + 1}`, b] as const))));
const texts = [...lines].flatMap(([id, b]) => [b.say, b.ask?.q, b.ask?.why, ...(b.ask?.a ?? [])].filter((t) => t !== undefined).map((t) => [id, t] as const));

it("has eight chapters and its questions", () => {
  expect(CHAPTERS.length).toBe(8);
  expect([...lines.values()].filter((b) => b.ask).length).toBeGreaterThan(30);
});
it("opens a live card from every word that can be tapped", () => {
  const linked = texts.flatMap(([id, t]) => [...t.matchAll(/\*\*[^*|]+\|([^*]+)\*\*/g)].map((m) => [id, m[1]!] as const));
  expect(linked.length).toBeGreaterThan(40);
  expect(linked.filter(([, k]) => !fact(k))).toEqual([]);
  expect(texts.filter(([, t]) => pieces(t).some(([, k]) => k === null)).map(([id, t]) => `${id}: ${pieces(t).find(([, k]) => k === null)![0]}`)).toEqual([]);
});
it("names a page or a card for each fact that the tapped words don't cover", () => {
  const ids = new Set(cards.map((c) => c.id));
  const used = new Set<string>();
  for (const f of journey.facts as { at: string[]; fact: string; src?: string[]; from?: string[] }[]) {
    for (const at of f.at) expect(lines.has(at), at).toBe(true);
    expect((f.src ?? f.from ?? []).length, f.fact).toBeGreaterThan(0);
    for (const k of f.from ?? []) expect(ids.has(k), k).toBe(true);
    for (const k of f.src ?? []) expect(journey.sources, k).toHaveProperty(k), used.add(k);
  }
  expect(Object.keys(journey.sources).filter((k) => !used.has(k))).toEqual([]);
  for (const s of Object.values(journey.sources)) expect(s.url).toMatch(/^https:\/\//);
});
it("never gives away an answer", () => {
  for (const [id, b] of lines) {
    if (!b.ask) continue;
    const q = plain(b.ask.q).toLowerCase(), named = (a: string) => q.includes(plain(a).toLowerCase().replace(/^the /, ""));
    expect(new Set(b.ask.a).size, id).toBe(b.ask.a.length);
    // A question can name its answer only if it names every choice, or asks for a side, or yes or no.
    if (b.ask.a.every(named) || b.ask.a.every((a) => /^(the (left|right)|yes.*|no.*)$/i.test(a))) continue;
    expect(named(b.ask.a[b.ask.right]!), `${id} says its answer: ${q}`).toBe(false);
  }
});
it("keeps to the app's own words", () => {
  const all = texts.map(([, t]) => plain(t));
  expect(all.filter((t) => /narrat|\bpractise|—|\bclimb/i.test(t))).toEqual([]);
});
