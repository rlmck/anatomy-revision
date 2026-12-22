// Content rules that must hold before anything ships. Run: node scripts/check-content.mjs
// Exits 1 if any rule fails. Add checks for cases, sequences, sorts and diagrams as those files appear.
import { readFileSync } from "node:fs";

const read = (f) => JSON.parse(readFileSync(new URL(`../content/${f}`, import.meta.url), "utf8"));
const cards = read("cards.json");
const unchecked = read("unchecked.json");
const { decks, topics } = read("topics.json");
const topicDeck = new Map(topics.map((t) => [t.id, t.deck]));

const problems = {};
const fail = (rule, msg) => (problems[rule] ??= []).push(msg);

// Words that name a category, so sharing them with the definition gives nothing away.
const GENERIC = new Set(
  ("plane muscle muscles nerve nerves joint artery vessel valve vertebrae ligament tendon bone cells cell " +
    "volume capacity pressure reflex system movement breathing heart blood brain spinal lobe tract fibres " +
    "ventricle atrium motor sensory neuron neurons pulse circulation contraction cartilage anterior posterior " +
    "superior inferior medial lateral right cranial oxygen").split(" "),
);
const words = (s) => s.toLowerCase().split(/[^a-z]+/).filter((w) => w.length >= 5);

const live = new Set(cards.map((c) => c.id));
const ranks = new Map();

const seen = { id: new Map(), term: new Map(), definition: new Map() };
const perTopic = new Map(topics.map((t) => [t.id, 0]));

for (const c of cards) {
  for (const k of ["id", "deck", "topic", "term", "definition", "explanation"])
    if (!c[k]?.trim?.()) fail("missing field", `${c.id}: ${k}`);
  if (!decks[c.deck]) fail("unknown deck", `${c.id}: ${c.deck}`);
  if (topicDeck.get(c.topic) !== c.deck) fail("topic not in this deck", `${c.id}: ${c.topic}`);
  if (!["core", "extra"].includes(c.tier)) fail("tier not set (core or extra)", c.id);
  if (!c.source?.trim?.()) fail("no source, so not fact-checked", c.id);
  for (const k of ["source", "source2"]) {
    if (c[k] && !/^https:\/\/\S+$/.test(c[k])) fail("source is not a web address", `${c.id}: ${c[k]}`);
    if (/openstax/i.test(c[k] ?? "")) fail("source not allowed by PLAN.md", c.id);
  }
  // Without three named confusions the quiz would fill the gap at random, which can put two right answers on screen.
  const wrong = new Set((c.confuse ?? []).filter((id) => live.has(id) && id !== c.id));
  if (wrong.size < 3) fail("under 3 wrong options that are live cards", `${c.id} (${wrong.size})`);
  if (c.tier === "core") {
    if (!Number.isInteger(c.rank)) fail("core card with no rank", c.id);
    else if (ranks.has(c.rank)) fail("duplicate rank", `${c.id} and ${ranks.get(c.rank)}`);
    ranks.set(c.rank, c.id);
  }
  if (c.definition.length > 110) fail("definition over 110 characters", `${c.id} (${c.definition.length})`);
  for (const k of Object.keys(seen)) {
    const v = c[k].toLowerCase();
    if (seen[k].has(v)) fail(`duplicate ${k}`, `${c.id} and ${seen[k].get(v)}`);
    seen[k].set(v, c.id);
  }
  perTopic.set(c.topic, (perTopic.get(c.topic) ?? 0) + 1);
  // Set "giveawayOk": true on a card only after a human-style read says the quiz is still fair.
  if (!c.giveawayOk) {
    const def = words(c.definition).map((w) => w.slice(0, 6));
    const hit = words(c.term).find((w) => !GENERIC.has(w) && def.includes(w.slice(0, 6)));
    if (hit) fail("definition gives away the term", `${c.id}: "${hit}" in "${c.definition}"`);
  }
}
for (const [t, n] of perTopic) if (n < 6) fail("topic has under 6 cards", `${t} (${n})`);

for (const c of unchecked.cards) {
  if (live.has(c.id)) fail("card is both checked and unchecked", c.id);
  if (c.source) fail("card has a source, so belongs in cards.json", c.id);
}

// Guides say only what checked cards say, so every sentence names the cards it comes from.
const guides = read("guides.json");
const pictures = JSON.parse(readFileSync(new URL("../src/plates.json", import.meta.url), "utf8"));
for (const t of topics) if (!guides[t.id]) fail("topic has no guide", t.id);
for (const [topic, g] of Object.entries(guides)) {
  if (!topicDeck.has(topic)) fail("guide for an unknown topic", topic);
  const said = [...g.big, ...g.groups, ...g.together.steps, ...g.physio];
  for (const s of said) {
    if (!s.t?.trim()) fail("guide has an empty sentence", topic);
    if (!s.from?.length) fail("guide sentence names no card", `${topic}: ${s.t}`);
    for (const id of s.from ?? []) if (!live.has(id)) fail("guide sentence comes from a card that isn't live", `${topic}: ${id}`);
  }
  const listed = g.groups.flatMap((x) => x.cards);
  for (const c of cards) if (c.topic === topic && !listed.includes(c.id)) fail("card missing from its guide", c.id);
  for (const id of listed) if (cards.find((c) => c.id === id)?.topic !== topic) fail("guide lists a card from elsewhere", `${topic}: ${id}`);
  if (new Set(listed).size !== listed.length) fail("guide lists a card twice", topic);
  for (const m of g.mix) for (const id of [m.a, m.b]) if (!live.has(id)) fail("mix-up isn't a live card", `${topic}: ${id}`);
  const drawn = readFileSync(new URL("../src/figures/index.tsx", import.meta.url), "utf8").match(/const FIGURES[^\n]+/)[0];
  for (const name of [g.figure, ...g.together.steps.map((s) => s.fig)]) if (name && !drawn.includes(`${name.split(":")[0]}:`)) fail("guide drawing doesn't exist", `${topic}: ${name}`);
  for (const s of g.together.steps) if (!s.pic && !s.move && !s.fig) fail("guide step has nothing to look at", `${topic}: ${s.h}`);
  for (const s of g.together.steps) if (s.pic && !pictures[s.pic]) fail("guide picture doesn't exist", `${topic}: ${s.pic}`);
  if (g.big.length < 2 || g.physio.length < 2 || !g.mix.length || g.together.steps.length < 2) fail("guide is missing a part", topic);
}
// A file name must never say what a picture shows.
for (const [id, p] of Object.entries(pictures)) for (const f of [p.f, p.map]) if (f && !/^[0-9a-f]{10}\.(avif|png)$/.test(f)) fail("picture's file name could give it away", `${id}: ${f}`);

const rules = Object.entries(problems);
for (const [rule, list] of rules) {
  console.error(`\n✗ ${rule}: ${list.length}`);
  for (const m of list.slice(0, 12)) console.error(`   ${m}`);
  if (list.length > 12) console.error(`   … and ${list.length - 12} more`);
}
console.log(`\n${cards.length} cards, ${topics.length} topics, ${cards.filter((c) => c.tier === "core").length} core. ${unchecked.cards.length} more waiting in unchecked.json.`);
if (rules.length) process.exit(1);
console.log("✓ Content checks pass");
