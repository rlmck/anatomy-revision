// Looks things up across every card at once. It reads the cards afresh each time, so it can't go out of date.
//   node scripts/cards.mjs                      counts: pictures, facts, memory aids and where cards are used
//   node scripts/cards.mjs --no memory          cards without one (picture, fact, memory, game, case, mixup, viva, second)
//   node scripts/cards.mjs --no memory --core   only core cards. Also --topic vessel, --deck cardio
//   node scripts/cards.mjs --has repeat         cards whose back only says what the front did, either way round
//   node scripts/cards.mjs --has drawing        cards with one. A picture is either "photo" (the 3D body) or "drawing"
//   node scripts/cards.mjs capillary            everything about the cards whose id or name matches
//   Add --json for a list that another script can read.
import { readFileSync } from "node:fs";
import { repeats } from "./repeats.mjs";

const read = (f) => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url), "utf8"));
const args = process.argv.slice(2);
const take = (name) => { const i = args.indexOf(`--${name}`); return i < 0 ? undefined : args.splice(i, 2)[1]; };
const flag = (name) => { const i = args.indexOf(`--${name}`); return i >= 0 && !!args.splice(i, 1); };
const [no, has, topic, deck, core, json] = [take("no"), take("has"), take("topic"), take("deck"), flag("core"), flag("json")];
const search = args[0]?.toLowerCase();

const pictures = read("src/plates.json");
const uses = Object.fromEntries(Object.entries({ game: "games", case: "cases", mixup: "mixups", viva: "viva", joint: "joints", condition: "conditions", pulse: "pulse" }).map(([k, f]) => [k, readFileSync(new URL(`../content/${f}.json`, import.meta.url), "utf8")]));

const askOf = new Map(read("content/asks.json").flatMap((a) => a.cards.map((id) => [id, a.q])));

const index = read("content/cards.json").map((c) => {
  const pic = pictures[c.id];
  return {
    id: c.id, term: c.term, deck: c.deck, topic: c.topic, tier: c.tier,
    picture: pic ? (pic.drawn ? "drawing" : "photo") : null,
    file: pic?.f ?? null,
    shows: pic?.drawn ?? null,
    fact: c.explanation?.trim() || null,
    memory: c.aid ? [c.aid.t, c.aid.m].filter(Boolean).join(": ") : null,
    muscle: ["origin", "insertion", "action", "nerve"].filter((k) => c[k]),
    asks: askOf.get(c.id) ?? null,
    repeats: repeats(c, askOf.get(c.id)),
    second: !!c.source2,
    ...Object.fromEntries(Object.entries(uses).map(([k, text]) => [k, text.includes(`"${c.id}"`)])),
  };
});
const KINDS = ["picture", "fact", "memory", "repeat", "second", ...Object.keys(uses)];
const have = (c, k) => (k === "photo" || k === "drawing" ? c.picture === k : k === "muscle" ? c.muscle.length > 0 : k === "repeat" ? c.repeats.length > 0 : !!c[k]);
for (const k of [no, has]) if (k && ![...KINDS, "photo", "drawing", "muscle"].includes(k)) {
  console.error(`"${k}" isn't something a card can have. Try: ${KINDS.join(", ")}, photo, drawing, muscle`);
  process.exit(1);
}
const list = index.filter((c) => (!no || !have(c, no)) && (!has || have(c, has)) && (!topic || c.topic === topic) && (!deck || c.deck === deck) && (!core || c.tier === "core") && (!search || c.id.includes(search) || c.term.toLowerCase().includes(search)));

if (json) console.log(JSON.stringify(list, null, 1));
else if (search) {
  for (const c of list) {
    console.log(`\n${c.term}  (${c.id}, ${c.topic}, ${c.tier})`);
    console.log(`  Picture     ${c.picture ? `${c.picture}, public/plates/${c.file}${c.shows ? `: ${c.shows}` : ""}` : "none"}`);
    console.log(`  Asks        ${c.asks ?? "no question of its own"}`);
    if (c.repeats.length) console.log(`  Repeats     ${c.repeats.join("; ")}`);
    console.log(`  Fact        ${c.fact ?? "none"}`);
    console.log(`  Memory aid  ${c.memory ?? "none"}`);
    console.log(`  Also in     ${Object.keys(uses).filter((k) => c[k]).join(", ") || "nothing else"}`);
  }
  console.log(`\n${list.length} card${list.length === 1 ? "" : "s"}`);
} else if (no || has) {
  for (const c of list) console.log(`${c.id.padEnd(44)} ${c.tier.padEnd(6)} ${c.topic.padEnd(12)} ${c.term}`);
  console.log(`\n${list.length} of ${index.length} cards`);
} else {
  const row = (name, k) => { const n = list.filter((c) => have(c, k)).length; console.log(`${name.padEnd(34)} ${String(n).padStart(4)} have it ${String(list.length - n).padStart(5)} don't`); };
  console.log(`${list.length} cards, ${list.filter((c) => c.tier === "core").length} of them core\n`);
  row("Picture", "picture");
  console.log(`${"".padEnd(34)} ${list.filter((c) => c.picture === "photo").length} from the 3D body, ${list.filter((c) => c.picture === "drawing").length} drawn`);
  row("Fact beyond the definition", "fact");
  row("Well-known memory aid", "memory");
  row("Second source", "second");
  console.log(`${"Back only repeats the front".padEnd(34)} ${String(list.filter((c) => have(c, "repeat")).length).padStart(4)} do`);
  for (const k of Object.keys(uses)) row(`In a ${k}`, k);
  const gaps = Object.entries(Object.groupBy(list.filter((c) => !c.picture), (c) => c.topic));
  if (gaps.length) console.log(`\nNo picture, by topic: ${gaps.map(([t, x]) => `${t} ${x.length}`).join(", ")}`);
}
