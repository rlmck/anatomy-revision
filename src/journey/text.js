// The words: which ones can be looked up, and how long each line stays up.
import cards from "../../content/cards.json";
import { make } from "./toys.js";

const facts = Object.fromEntries(cards.map((c) => [c.id.slice(c.id.indexOf(":") + 1), c]));
/** The live card about a word: its name, meaning, explanation and memory aid. */
export const fact = (id) => { const c = facts[id]; return c && [c.full ? `${c.term} (${c.full})` : c.term, c.definition, c.explanation, c.aid?.t, c.aid?.m]; };
const slug = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[’']/g, "-").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
/** A line as pieces: plain text, or a term that has a card. */
export const pieces = (text) => text.split("**").map((x, i) => { if (!(i % 2)) return [x]; const [word, id] = x.split("|"), k = id ?? slug(word); return [word, fact(k) ? k : null]; });
export const line = (text, open) => pieces(text).map(([x, id]) => { if (id === undefined) return document.createTextNode(x); if (!id) return make("b", "", x); const b = make("span", "term", x), go = (e) => { e.stopPropagation(); open(id, b); }; b.tabIndex = 0; b.setAttribute("role", "button"); b.onclick = go; b.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(e); } }; return b; });
/** A line without its marks. */
export const plain = (text) => text.replace(/\*\*([^*|]+)(\|[^*]+)?\*\*/g, "$1");
/** How long it takes to read some words. The picture waits that long before it does anything. */
export const reading = (text) => Math.max(1.8, 0.7 + plain(text).length / 18);
/** How long the picture then takes to act them out, with the words still there. */
export const acting = (text) => Math.max(2.2, plain(text).length / 21);
export const YES = ["Yes, that’s right.", "Yes, exactly.", "Exactly right."], NO = ["No, not quite.", "It isn’t that one."];
