// Content rules that must hold before anything ships. Run: node scripts/check-content.mjs
// Exits 1 if any rule fails.
import { readFileSync, writeFileSync } from "node:fs";
import { repeats } from "./repeats.mjs";

const read = (f, each) => JSON.parse(readFileSync(new URL(`../content/${f}`, import.meta.url), "utf8"), each);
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

// What each flashcard asks under its name. One question can serve several cards, but a card has only one.
const askOf = new Map();
for (const { q, cards: ids } of read("asks.json"))
  for (const id of ids) {
    if (askOf.has(id)) fail("card has two questions in asks.json", id);
    askOf.set(id, q);
  }

const live = new Set(cards.map((c) => c.id));
for (const id of askOf.keys()) if (!live.has(id)) fail("question in asks.json for a card that isn't live", id);
const ranks = new Map();

const seen = { id: new Map(), term: new Map(), definition: new Map() };
const perTopic = new Map(topics.map((t) => [t.id, 0]));

for (const c of cards) {
  for (const k of ["id", "deck", "topic", "term", "definition", "explanation"])
    if (!c[k]?.trim?.()) fail("missing field", `${c.id}: ${k}`);
  if (/^[A-Z]{3,}$/.test(c.term) !== !!c.full?.trim()) fail("an abbreviation needs its whole name in full, and nothing else does", c.id);
  if (!decks[c.deck]) fail("unknown deck", `${c.id}: ${c.deck}`);
  if (topicDeck.get(c.topic) !== c.deck) fail("topic not in this deck", `${c.id}: ${c.topic}`);
  if (!["core", "extra"].includes(c.tier)) fail("tier not set (core or extra)", c.id);
  if (!c.source?.trim?.()) fail("no source, so not fact-checked", c.id);
  for (const k of ["source", "source2"]) {
    if (c[k] && !/^https:\/\/\S+$/.test(c[k])) fail("source is not a web address", `${c.id}: ${c[k]}`);
    if (/openstax/i.test(c[k] ?? "")) fail("source not allowed by CLAUDE.md", c.id);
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
  // Memory aids sit behind their own button. Each names a page that gives it, so none is made up here.
  if (c.aid && (!c.aid.t?.trim() || !/^https:\/\/\S+$/.test(c.aid.src ?? ""))) fail("memory aid needs its words and a page that gives it", c.id);
  if (/memory aid/i.test(c.explanation)) fail("memory aid belongs in aid, not the explanation", c.id);
  for (const r of repeats(c, askOf.get(c.id))) fail("the back of the card repeats the front", `${c.id}: ${r}`);
}
for (const [t, n] of perTopic) if (n < 6) fail("topic has under 6 cards", `${t} (${n})`);

const waiting = new Set();
for (const c of unchecked.cards) {
  if (live.has(c.id)) fail("card is both checked and unchecked", c.id);
  if (waiting.has(c.id)) fail("duplicate id", c.id);
  waiting.add(c.id);
  if (c.source) fail("card has a source, so belongs in cards.json", c.id);
}

// Saved progress is keyed on ids, so one that has been live can never go. content/ids.json lists them all.
const idFile = new URL("../content/ids.json", import.meta.url);
if (process.argv.includes("--ids")) writeFileSync(idFile, `${JSON.stringify([...new Set([...read("ids.json"), ...live])].sort(), null, 1)}\n`);
const ever = new Set(read("ids.json"));
for (const id of ever) if (!live.has(id) && !waiting.has(id)) fail("card id has gone, and saved progress goes with it", id);
for (const id of live) if (!ever.has(id)) fail("new card isn't in ids.json. Run: node scripts/check-content.mjs --ids", id);

// The commonest American spellings. "Meter" and "center" are left to a reader, because names use them.
const AMERICAN = /\b(hemo\w+|esophag\w+|fibers?|color\w*|gray|celiac|edema|anemia|ischemi\w+|hematoma|orthopedic\w*|pediatric\w*|tumors?|labor|(?:pneumat|stabil|mobil|general|organ|recogn|local|minim|maxim)iz\w+|analyz\w+|paralyz\w+)\b/gi;
for (const f of ["cards", "asks", "cases", "games", "guides", "viva", "mixups", "conditions", "joints", "pain", "glossary", "topics"])
  read(`${f}.json`, (k, v) => {
    // Addresses, and the names of papers and pages, are left as they were published.
    if (typeof v === "string" && k !== "n" && !v.startsWith("https:")) for (const [w] of v.matchAll(AMERICAN)) fail("American spelling", `${f}.json: ${w}`);
    return v;
  });

// Guides say only what checked cards say, so every sentence names the cards it comes from.
const guides = read("guides.json");
const pictures = JSON.parse(readFileSync(new URL("../src/plates.json", import.meta.url), "utf8"));
const motions = readFileSync(new URL("../src/atlas/motions.ts", import.meta.url), "utf8");
const hasMove = (where, id) => id && !motions.includes(`id: "${id}"`) && !motions.includes(`"${id}":`) && !motions.includes(`${id}:`) && fail("movement doesn't exist", `${where}: ${id}`);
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
  for (const s of g.together.steps) hasMove(`${topic}: ${s.h}`, s.move);
  for (const m of g.mix) if (!m.t?.trim()) fail("guide has an empty sentence", topic);
  for (const s of g.together.steps) if (!s.pic && !s.move && !s.fig) fail("guide step has nothing to look at", `${topic}: ${s.h}`);
  for (const s of g.together.steps) if (s.pic && !pictures[s.pic]) fail("guide picture doesn't exist", `${topic}: ${s.pic}`);
  if (g.big.length < 2 || g.physio.length < 2 || !g.mix.length || g.together.steps.length < 2) fail("guide is missing a part", topic);
}

/* ---------- the glossary ---------- */

const { sources: wordRefs, groups: kinds } = read("glossary.json");
const wordIds = new Set();
for (const g of kinds) {
  for (const x of [g, ...g.words]) {
    if (wordIds.has(x.id)) fail("glossary id used twice, and each one is an address", x.id);
    wordIds.add(x.id);
  }
  for (const x of g.words) {
    if (x.card) {
      if (!live.has(x.card)) fail("glossary word comes from a card that isn't live", x.id);
      if (x.t || x.src) fail("glossary word has a card, so the meaning comes from there", x.id);
    } else {
      if (!x.w?.trim() || !x.t?.trim()) fail("glossary word has no meaning", x.id);
      if (!x.src?.length) fail("glossary meaning names no page", x.id);
      if (cards.some((c) => c.term.toLowerCase() === x.w?.toLowerCase())) fail("glossary word already has a card, so use that", x.id);
    }
    for (const k of x.src ?? []) if (!wordRefs[k]) fail("glossary page isn't in sources", `${x.id}: ${k}`);
    for (const id of x.see ?? []) if (!live.has(id)) fail("glossary points to a card that isn't live", `${x.id}: ${id}`);
    if (x.pic && !pictures[x.pic]) fail("glossary picture doesn't exist", `${x.id}: ${x.pic}`);
  }
}
for (const [k, r] of Object.entries(wordRefs)) {
  if (!/^https:\/\/\S+$/.test(r.u) || /openstax/i.test(r.u)) fail("glossary page isn't one that can be used", k);
  if (!kinds.some((g) => g.words.some((x) => x.src?.includes(k)))) fail("glossary page isn't used by any word", k);
}

/* ---------- cases, games and spoken questions ---------- */

const cases = read("cases.json");
const games = read("games.json");
const vivas = read("viva.json");
const deckOf = new Map(cards.map((c) => [c.id, c.deck]));
const setIds = new Set();
const same = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

const isSet = (x, prefix) => {
  if (!x.id?.startsWith(`${prefix}:`)) fail("id has the wrong start", `${x.id} should start ${prefix}:`);
  if (setIds.has(x.id)) fail("duplicate id", x.id);
  setIds.add(x.id);
  if (!decks[x.deck]) fail("unknown deck", `${x.id}: ${x.deck}`);
};
const isLive = (where, id) => live.has(id) || fail("uses a card that isn't live", `${where}: ${id}`);
/** Every fact names the checked cards it rests on. One that goes further also names the page that says so. */
const sourced = (where, x) => {
  if (!x.from?.length) fail("names no card", where);
  for (const id of x.from ?? []) isLive(where, id);
  for (const u of x.src ?? []) {
    if (!/^https:\/\/\S+$/.test(u)) fail("source is not a web address", `${where}: ${u}`);
    if (/openstax/i.test(u)) fail("source not allowed by CLAUDE.md", where);
  }
};
const hasPicture = (where, id) => id && !pictures[id] && fail("picture doesn't exist", `${where}: ${id}`);

let longest = 0;
let asked = 0;
const places = [0, 0, 0, 0];
for (const c of cases) {
  isSet(c, "case");
  for (const k of ["title", "who", "story", "pic"]) if (!c[k]?.trim()) fail("case is missing a part", `${c.id}: ${k}`);
  hasPicture(c.id, c.pic);
  if (c.steps.length < 3 || c.steps.length > 5) fail("case must have 3 to 5 steps", `${c.id} (${c.steps.length})`);
  sourced(`${c.id} end`, c.end);
  c.steps.forEach((s, i) => {
    const where = `${c.id} step ${i + 1}`;
    for (const k of ["h", "q", "short", "say", "card"]) if (!s[k]?.trim()) fail("case is missing a part", `${where}: ${k}`);
    sourced(where, s);
    isLive(where, s.card);
    hasPicture(where, s.pic);
    hasMove(where, s.move);
    if (!s.options === !s.tap) fail("step needs options or a picture to tap, not both", where);
    if (s.tap && !pictures[s.tap.scene]?.targets?.[s.tap.id]) fail("nothing to tap there", `${where}: ${s.tap.id} in ${s.tap.scene}`);
    if (!s.options) return;
    const right = s.options.filter((o) => o.ok);
    if (right.length !== 1) fail("step must have one right answer", `${where} (${right.length})`);
    if (s.options.length < 3 || s.options.length > 4) fail("step needs 3 or 4 options", where);
    if (new Set(s.options.map((o) => same(o.t))).size !== s.options.length) fail("option appears twice", where);
    for (const o of s.options) if (!o.why?.trim()) fail("option doesn't say why", `${where}: ${o.t}`);
    asked++;
    places[s.options.findIndex((o) => o.ok)]++;
    // The right answer mustn't stand out as the one with the most to say.
    if (right[0] && s.options.every((o) => o.ok || o.t.length < right[0].t.length * 0.8)) longest++;
    // Nor can it be read off the question.
    const told = same(s.q);
    if (right[0] && right[0].t.length > 5 && told.includes(same(right[0].t))) fail("question gives away the answer", `${where}: ${right[0].t}`);
    if (s.pic === c.pic) fail("the picture beside the question is the answer's", where);
  });
}
if (asked >= 8 && Math.max(...places) > asked * 0.5) fail("right answers sit in the same place too often", places.join(", "));
if (longest > Math.max(1, asked * 0.35)) fail("right answers are too often the longest", `${longest} of ${asked}`);

for (const g of games.pairs) {
  isSet(g, "pairs");
  if (!g.say?.includes("{a}") || !g.say.includes("{b}")) fail("pairs need a sentence with {a} and {b}", g.id);
  if (new Set(g.pairs.map((p) => same(p.a))).size !== g.pairs.length) fail("left side appears twice", g.id);
  const rights = new Set(g.pairs.map((p) => p.b));
  // A board needs six pairs with six different right-hand sides.
  if (rights.size < 6) fail("under 6 different right-hand sides", `${g.id} (${rights.size})`);
  for (const p of g.pairs) {
    isLive(g.id, p.card);
    if (g.pics) pictures[p.card] || fail("picture doesn't exist", `${g.id}: ${p.card}`);
    for (const b of p.also ?? []) if (!rights.has(b)) fail("'also' names a right-hand side that isn't there", `${g.id}: ${p.a}, ${b}`);
    // Only the words that tell one answer from another count.
    const shared = words(p.a).filter((w) => !GENERIC.has(w) && words(p.b).some((x) => x.slice(0, 6) === w.slice(0, 6)));
    if (shared.length) fail("pair gives itself away", `${g.id}: ${p.a}, ${p.b}`);
  }
}
for (const g of games.sorts) {
  isSet(g, "sort");
  if (g.groups.length < 2 || g.groups.length > 4) fail("sort needs 2 to 4 groups", g.id);
  g.groups.forEach((name, i) => g.items.filter((x) => x.g === i).length < 2 && fail("group has under 2 to sort", `${g.id}: ${name}`));
  if (new Set(g.items.map((x) => same(x.t))).size !== g.items.length) fail("item appears twice", g.id);
  for (const x of g.items) {
    isLive(g.id, x.card);
    if (!g.groups[x.g]) fail("item has no group", `${g.id}: ${x.t}`);
    if (g.pics) hasPicture(g.id, x.card);
    const gives = words(x.t).find((w) => words(g.groups[x.g] ?? "").includes(w));
    if (gives) fail("item gives away its group", `${g.id}: ${x.t}`);
  }
}
for (const g of games.orders) {
  isSet(g, "order");
  if (g.steps.length < 5 || g.steps.length > 9) fail("order needs 5 to 9 steps", `${g.id} (${g.steps.length})`);
  if (new Set(g.steps.map((x) => same(x.t))).size !== g.steps.length) fail("step appears twice", g.id);
  for (const x of g.steps) {
    isLive(g.id, x.card);
    hasPicture(g.id, x.pic);
  }
}
for (const v of vivas) {
  isSet(v, "viva");
  sourced(v.id, v);
  isLive(v.id, v.card);
  if (deckOf.get(v.card) !== v.deck) fail("question is filed under another subject", v.id);
  if (!v.q?.trim() || v.points?.length < 2 || v.points?.length > 4) fail("spoken question needs 2 to 4 points", v.id);
  if (!v.why?.q?.trim() || !v.why?.a?.trim()) fail("spoken question has no why", v.id);
}
if (new Set(vivas.map((v) => v.card)).size !== vivas.length) fail("two spoken questions count towards one card", "viva.json");

const mixups = read("mixups.json");
const told = new Set(Object.values(guides).flatMap((g) => g.mix.map((m) => [m.a, m.b].sort().join("|"))));
const paired = new Set();
for (const m of mixups) {
  const where = `${m.a} and ${m.b}`;
  const key = [m.a, m.b].sort().join("|");
  for (const id of [m.a, m.b, ...(m.from ?? [])]) isLive(where, id);
  if (paired.has(key) || m.a === m.b) fail("mix-up is there twice", where);
  paired.add(key);
  if (!m.t?.trim() === !told.has(key)) fail("mix-up needs one difference, here or in a guide", where);
  if (m.clues?.length !== 2 || m.clues.some((l) => l.length < 2)) fail("mix-up needs two clues for each side", where);
  const all = m.clues.flat().map(same);
  if (new Set(all).size !== all.length) fail("clue appears twice", where);
  // A clue can share a word with both names, but not with only one of them. A short name, such as ACL, counts as a whole word.
  [m.a, m.b].forEach((id, i) => {
    const name = (x) => same(cards.find((c) => c.id === x)?.term ?? "").split(" ").filter((w) => w.length > 1 && w.length < 5 && !["of", "the", "and"].includes(w));
    for (const s of m.clues[i]) if (same(s).split(" ").some((w) => name(id).includes(w) && !name(i ? m.a : m.b).includes(w))) fail("clue gives away the answer", `${where}: ${s}`);
    const [own, other] = [id, i ? m.a : m.b].map((x) => words(cards.find((c) => c.id === x)?.term ?? "").map((w) => w.slice(0, 5)));
    for (const s of m.clues[i]) if (words(s).some((w) => own.includes(w.slice(0, 5)) && !other.includes(w.slice(0, 5)))) fail("clue gives away the answer", `${where}: ${s}`);
  });
}

/* ---------- conditions ---------- */

const { sources: refs, list: conditions } = read("conditions.json");
const cited = new Set();
for (const [k, v] of Object.entries(refs)) {
  if (!v.n?.trim() || !/^https:\/\/\S+$/.test(v.u ?? "")) fail("condition source needs a name and a web address", k);
  if (/openstax/i.test(v.u)) fail("source not allowed by CLAUDE.md", k);
}
const gradeDrawings = readFileSync(new URL("../src/figures/grades.tsx", import.meta.url), "utf8");
for (const c of conditions) {
  isSet({ ...c, deck: topicDeck.get(c.topic) }, "cond");
  hasPicture(c.id, c.pic);
  if (!c.pic) fail("condition has no picture", c.id);
  if (c.case && !cases.some((x) => x.id === c.case)) fail("condition names a case that doesn't exist", `${c.id}: ${c.case}`);
  if (!c.cards.length) fail("condition names no card", c.id);
  for (const id of c.cards) isLive(c.id, id);
  // The case is a puzzle, so its answer can't name it.
  const title = cases.find((x) => x.id === c.case)?.title;
  if (title && JSON.stringify(c).includes(title)) fail("condition names its case", `${c.id}: ${title}`);
  if (c.grades.fig && !gradeDrawings.includes(`  ${c.grades.fig}: {`)) fail("grade drawing doesn't exist", `${c.id}: ${c.grades.fig}`);
  if (c.stages.map((s) => s.h).join() !== "Early,Middle,Late") fail("condition needs an early, a middle and a late stage", c.id);
  if (c.tells.length < 2 || c.tests.length < 2 || !c.flags.length || c.treat.length < 2 || c.grades.list.length < 2) fail("condition is missing a part", c.id);
  // Everything it says names the page that says so, doses included.
  const facts = [c.what, ...c.tells, ...c.tests, c.testNote, ...c.flags, { ...c.grades, t: c.grades.by }, c.grades.note, ...c.treat, ...c.stages.flatMap((s) => [s.aim, ...s.ex.map((e) => ({ ...e, t: e.x })), s.note]), c.stageNote].filter(Boolean);
  for (const f of facts) {
    if (!f.t?.trim()) fail("condition has an empty sentence", c.id);
    if (!f.src?.length) fail("condition fact names no source", `${c.id}: ${f.t}`);
    for (const k of f.src ?? []) refs[k] ? cited.add(k) : fail("condition source doesn't exist", `${c.id}: ${k}`);
  }
}
for (const k of Object.keys(refs)) if (!cited.has(k)) fail("condition source is never used", k);

/* ---------- joints in full ---------- */

const { sources: jointRefs, list: joints } = read("joints.json");
const jointCited = new Set();
for (const [k, v] of Object.entries(jointRefs)) {
  if (!v.n?.trim() || !/^https:\/\/\S+$/.test(v.u ?? "")) fail("joint source needs a name and a web address", k);
  if (/openstax/i.test(v.u)) fail("source not allowed by CLAUDE.md", k);
}
for (const j of joints) {
  const says = (where, f, text) => {
    if (!text?.trim()) fail("joint has an empty sentence", where);
    if (!f.src?.length) fail("joint fact names no source", `${where}: ${text}`);
    for (const k of f.src ?? []) jointRefs[k] ? jointCited.add(k) : fail("joint source doesn't exist", `${where}: ${k}`);
    if (f.card) isLive(where, f.card);
  };
  if (!/^joint:[a-z-]+$/.test(j.id)) fail("joint id should start with joint:", j.id);
  if (!topicDeck.has(j.topic)) fail("joint for an unknown topic", j.id);
  if (!pictures[j.pic]) fail("joint picture doesn't exist", `${j.id}: ${j.pic}`);
  says(j.id, j.what, j.what.t);
  const firstExtra = j.chapters.findIndex((c) => c.extra);
  if (firstExtra === 0 || (firstExtra > 0 && j.chapters.slice(firstExtra).some((c) => !c.extra))) fail("joint's extra chapters should come after the course's", j.id);
  for (const c of j.chapters) {
    const where = `${j.id}, ${c.tab}`;
    for (const f of [c.intro, c.note]) if (f) says(where, f, f.t);
    for (const b of c.blocks) {
      if (b.rows) {
        for (const r of b.rows) {
          if (r.c.length !== b.cols.length) fail("joint table row has the wrong number of cells", `${where}: ${r.h}`);
          for (const x of [r.h, ...r.c]) says(where, r, x);
        }
        continue;
      }
      if (!["all", "text", "none"].includes(b.hide)) fail("joint list doesn't say what to cover", where);
      if (b.move) hasMove(where, b.move);
      if (b.pic && !pictures[b.pic]) fail("joint picture doesn't exist", `${where}: ${b.pic}`);
      if (b.pic && !(b.view && b.alt)) fail("joint picture needs a view and a description", `${where}: ${b.pic}`);
      if (b.pic && b.hide !== "all") fail("numbers on a joint picture would be named while covered", `${where}: ${b.pic}`);
      for (const x of b.items) {
        says(where, x, x.t);
        // Names of pages are left as published, but these are names of parts.
        for (const [w] of (x.n ?? "").matchAll(AMERICAN)) fail("American spelling", `joints.json: ${w}`);
        if (!x.n?.trim()) fail("joint has an empty sentence", where);
        if (x.pin && (!b.pic || x.pin.length !== 2 || x.pin.some((v) => !(v > 0.02 && v < 0.98)))) fail("number isn't on its picture", `${where}: ${x.n}`);
        // The words round a picture stay up when its answers are covered.
        if (b.hide === "all") for (const s of [b.h, b.view, b.alt, b.prompt]) if (s?.toLowerCase().includes(x.n.toLowerCase())) fail("joint picture's words give away an answer", `${where}: "${x.n}" in "${s}"`);
      }
    }
  }
}
// Answers are uncovered one at a time, and the rest of the chapter stays up.
const names = (s, n) => new RegExp(`\\b${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(s ?? "");
for (const j of joints)
  for (const c of j.chapters) {
    const shown = c.blocks.flatMap((b) => (b.rows ? [b.h, ...b.rows.map((r) => r.h)] : [b.h, b.prompt, b.view, b.alt, ...(b.hide === "text" ? b.items.map((x) => x.n) : [])]));
    for (const b of c.blocks)
      if (b.hide === "all")
        for (const [i, x] of b.items.entries()) {
          for (const s of shown) if (names(s, x.n)) fail("something still on show names a covered answer", `${j.id}, ${c.tab}: "${x.n}" in "${s}"`);
          for (const y of b.items.slice(0, i)) if (names(y.t, x.n)) fail("an answer names one that's still covered below it", `${j.id}, ${c.tab}: "${x.n}" in "${y.n}"`);
        }
  }
for (const k of Object.keys(jointRefs)) if (!jointCited.has(k)) fail("joint source is never used", k);

/* ---------- what a sore hand might be ---------- */

const pain = read("pain.json");
const handParts = JSON.stringify(JSON.parse(readFileSync(new URL("../src/atlas/hand.json", import.meta.url), "utf8")).parts);
const inBody = readFileSync(new URL("../src/atlas/structures.json", import.meta.url), "utf8");
const painCited = new Set();
for (const [k, v] of Object.entries(pain.sources)) {
  if (!v.n?.trim() || !/^https:\/\/\S+$/.test(v.u ?? "")) fail("pain source needs a name and a web address", k);
  if (/openstax/i.test(v.u)) fail("source not allowed by CLAUDE.md", k);
}
const cites = (where, x) => {
  if (!x?.src?.length) fail("pain fact names no source", where);
  for (const k of x?.src ?? []) pain.sources[k] ? painCited.add(k) : fail("pain source doesn't exist", `${where}: ${k}`);
};
const claims = (where, x) => {
  if (!x?.t?.trim()) fail("pain has an empty sentence", where);
  cites(where, x);
};
const lights = (where, ids) => {
  for (const id of ids) {
    const names = id.includes("#") ? [2, 3, 4, 5].map((n) => id.replace("#", n)) : [id];
    if (!names.every((n) => handParts.includes(`"${n}`) || inBody.includes(`"${n}"`))) fail("part of the hand to light up doesn't exist", `${where}: ${id}`);
  }
};
for (const k of ["honest", "none"]) claims(k, pain[k]);
for (const [k, v] of Object.entries(pain.later)) for (const f of [v].flat()) claims(`later ${k}`, f);
const replies = new Map(pain.questions.map((q) => [q.id, new Set(q.options.map((o) => o.id))]));
const allReplies = pain.questions.flatMap((q) => q.options.map((o) => o.id));
if (new Set(allReplies).size !== allReplies.length) fail("pain answers share an id", allReplies.filter((x, n) => allReplies.indexOf(x) !== n).join(", "));
for (const o of pain.questions.flatMap((q) => q.options)) if (!o.t?.trim() || !o.s?.trim()) fail("pain answer needs its words", o.id);
for (const id of new Set([...replies.get("red"), ...Object.keys(pain.urgent)])) {
  claims(`urgent, ${id}`, pain.urgent[id]);
  if (pain.urgent[id]?.level !== "now") fail("urgent advice must say today", id);
}
for (const [spot, u] of Object.entries(pain.under)) {
  cites(`under ${spot}`, u);
  lights(`under ${spot}`, u.show);
}
for (const [id, e] of Object.entries(pain.exercises)) {
  claims(`exercise ${id}`, e);
  if (!e.n?.trim() || !e.dose?.trim()) fail("exercise needs a name and a dose", id);
  if (e.move) hasMove(`exercise ${id}`, e.move);
  if (!pain.causes.some((c) => c.rehab.some((r) => r.ex.includes(id)))) fail("exercise is never used", id);
}
const causeIds = pain.causes.map((c) => c.id);
if (new Set(causeIds).size !== causeIds.length) fail("causes share an id", "pain.json");
for (const c of pain.causes) {
  if (!/^[a-z-]+$/.test(c.id) || !c.name?.trim() || !c.sub?.trim()) fail("cause needs an id, a name and a line about it", c.id);
  if (![c.seen?.level, c.seen?.hurt ?? "now"].every((x) => ["now", "days", "gp", "self"].includes(x))) fail("cause doesn't say how soon to be seen", c.id);
  for (const [k, xs] of Object.entries({ what: [c.what], gives: c.gives, tests: c.tests, now: c.now, rehab: c.rehab, time: [c.time], climb: c.climb ? [c.climb] : [], seen: [c.seen], go: c.go ?? [] })) {
    if (!xs.length && k !== "climb" && k !== "go") fail("cause leaves something out", `${c.id}: ${k}`);
    for (const x of xs) claims(`${c.id}, ${k}`, x);
  }
  for (const [spot, w] of Object.entries(c.at)) if (!(w > 0) || !(spot === "*" || pain.under[spot] || Object.keys(pain.under).some((k) => k.split("/")[0] === spot.split("/")[0]))) fail("cause hurts somewhere that doesn't exist", `${c.id}: ${spot}`);
  for (const [q, xs] of Object.entries(c.fits)) for (const x of xs) if (!replies.get(q)?.has(x) && x !== "any" && !(q === "signs" && replies.get("red").has(x))) fail("cause fits an answer that doesn't exist", `${c.id}: ${x}`);
  for (const x of [...c.strong, ...(c.needs ?? []).flatMap((x) => x.replaceAll("!", "").split("+")), ...(c.not ?? [])]) if (!allReplies.includes(x)) fail("cause fits an answer that doesn't exist", `${c.id}: ${x}`);
  for (const g of c.go ?? []) {
    if (!["now", "days"].includes(g.level) || !g.when?.length) fail("getting it seen needs a time and a reason", c.id);
    for (const x of (g.when ?? []).flatMap((x) => x.replaceAll("!", "").split("+"))) if (!allReplies.includes(x)) fail("getting it seen hangs on an answer that doesn't exist", `${c.id}: ${x}`);
  }
  // Told as fact, "see a GP" reads as an order to someone with a small niggle. With an "if" it's something to keep in mind.
  if (!/\b(if|when|unless)\b/i.test(c.seen?.t ?? "") && !/^To /.test(c.seen?.t ?? "")) fail("when to see someone must say if or when", c.id);
  for (const t of c.tests) if (t.move) hasMove(c.id, t.move);
  for (const r of c.rehab) for (const id of r.ex) if (!pain.exercises[id]) fail("exercise doesn't exist", `${c.id}: ${id}`);
  lights(c.id, c.show);
}
for (const k of Object.keys(pain.sources)) if (!painCited.has(k)) fail("pain source is never used", k);

const jointPics = new Set(joints.flatMap((j) => [j.pic, ...j.chapters.flatMap((c) => c.blocks.map((b) => b.pic))]));
// Every card has something to look at. The 3D body comes first (tools/atlas/scenes.ts), and what it lacks is drawn (tools/draw).
for (const c of cards) if (!pictures[c.id]) fail("card has no picture", c.id);
for (const [id, p] of Object.entries(pictures)) if (p.drawn && !live.has(id) && !jointPics.has(id)) fail("drawing belongs to no live card or joint", id);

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
console.log(`${cases.length} cases, ${games.pairs.length + games.sorts.length + games.orders.length} game sets, ${vivas.length} spoken questions, ${mixups.length} mix-ups, ${conditions.length} conditions, ${joints.length} joint${joints.length === 1 ? "" : "s"} in full, ${pain.causes.length} causes of a sore hand.`);
console.log("✓ Content checks pass");
