// Content rules that must hold before anything ships. Run: node scripts/check-content.mjs
// Exits 1 if any rule fails. Add checks for cases, sequences, sorts and diagrams as those files appear.
import { readFileSync } from "node:fs";

const read = (f) => JSON.parse(readFileSync(new URL(`../content/${f}`, import.meta.url), "utf8"));
const cards = read("cards.json");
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

const seen = { id: new Map(), term: new Map(), definition: new Map() };
const perTopic = new Map(topics.map((t) => [t.id, 0]));

for (const c of cards) {
  for (const k of ["id", "deck", "topic", "term", "definition", "explanation"])
    if (!c[k]?.trim?.()) fail("missing field", `${c.id}: ${k}`);
  if (!decks[c.deck]) fail("unknown deck", `${c.id}: ${c.deck}`);
  if (topicDeck.get(c.topic) !== c.deck) fail("topic not in this deck", `${c.id}: ${c.topic}`);
  if (!["core", "extra"].includes(c.tier)) fail("tier not set (core or extra)", c.id);
  if (!c.source?.trim?.()) fail("no source, so not fact-checked", c.id);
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

const rules = Object.entries(problems);
for (const [rule, list] of rules) {
  console.error(`\n✗ ${rule}: ${list.length}`);
  for (const m of list.slice(0, 12)) console.error(`   ${m}`);
  if (list.length > 12) console.error(`   … and ${list.length - 12} more`);
}
console.log(`\n${cards.length} cards, ${topics.length} topics, ${cards.filter((c) => c.tier === "core").length} core.`);
if (rules.length) process.exit(1);
console.log("✓ Content checks pass");
