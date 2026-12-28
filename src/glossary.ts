import glossaryJson from "../content/glossary.json";
import { cardById } from "./content";
import { pictures } from "./Plate";

/** A word as it's written down. One that a card explains already is only the card's id, so the two can't disagree. */
interface Written {
  id: string;
  card?: string;
  w?: string;
  pl?: string;
  t?: string;
  /** Another name for the same thing. */
  or?: string;
  /** Other spellings and forms that a search should find it by. */
  also?: string;
  /** What it looks like in a sentence, as patterns. Left out, it's the word and its plural, or never for a card's word. Empty, it's never picked out, because it has everyday meanings too. */
  in?: string[];
  pic?: string;
  /** Where it is in that picture, as a share of the width and height. Left out, it's what the picture is of. */
  at?: [x: number, y: number];
  /** Cards that show one. */
  see?: string[];
  src?: string[];
}

export interface Word {
  id: string;
  name: string;
  plural?: string;
  or?: string;
  also: string;
  means: string;
  pic?: string;
  /** What to show close up. A card's picture is shown as it is. */
  at?: [x: number, y: number];
  /** Whether that needs a dot. It doesn't when the picture already has it in a strong colour. */
  dot: boolean;
  deck?: string;
  /** The card that explains it. */
  card?: string;
  see: string[];
  src: string[];
}
export interface Group {
  id: string;
  /** A short name, for the row of choices. */
  name: string;
  h: string;
  words: Word[];
}

const written = glossaryJson.groups as { id: string; name: string; h: string; words: Written[] }[];

const read = (x: Written): Word => {
  const card = x.card ? cardById.get(x.card)! : undefined;
  const pic = card?.id ?? x.pic;
  return {
    id: x.id,
    name: card?.term ?? x.w!,
    // "Tubercles" needs no telling, but "fossae" does.
    plural: x.pl && (!x.pl.endsWith("s") || x.pl.endsWith("yses")) ? x.pl : undefined,
    or: x.or,
    also: x.also ?? "",
    means: card ? `${card.definition}.` : x.t!,
    pic: pic && pictures[pic] ? pic : undefined,
    at: card ? undefined : (x.at ?? pictures[pic!]?.at),
    dot: !!x.at || !pictures[pic!]?.from,
    deck: card?.deck ?? cardById.get(x.see?.[0] ?? "")?.deck,
    card: card?.id,
    see: x.see ?? [],
    src: x.src ?? [],
  };
};

export const glossary: Group[] = written.map((g) => ({ ...g, words: g.words.map(read) }));
export const glossarySources = glossaryJson.sources as Record<string, { n: string; u: string }>;
export const wordById = new Map(glossary.flatMap((g) => g.words.map((w) => [w.id, w] as const)));
export const groupOf = (id: string) => glossary.find((g) => g.id === id || g.words.some((w) => w.id === id));

/** Every form to look for in a sentence, longest first, so that "epicondyle" isn't taken for "condyle". */
const forms = written
  .flatMap((g) => g.words)
  .flatMap((x) => (x.in ?? (x.card ? [] : [x.w!, x.pl ?? []].flat())).map((form) => ({ word: wordById.get(x.id)!, form })))
  .sort((a, b) => b.form.length - a.form.length);
const whole = forms.map((f) => new RegExp(`^(?:${f.form})$`, "i"));
const any = new RegExp(`\\b(?:${forms.map((f) => f.form).join("|")})\\b`, "gi");

/** Splits a sentence round the words in the glossary. Each is picked out the first time only. */
export function pickOut(text: string): (string | { word: Word; as: string })[] {
  const out: (string | { word: Word; as: string })[] = [];
  const seen = new Set<Word>();
  let from = 0;
  for (const m of text.matchAll(any)) {
    const word = forms[whole.findIndex((r) => r.test(m[0]))]!.word;
    if (seen.has(word)) continue;
    seen.add(word);
    if (m.index > from) out.push(text.slice(from, m.index));
    out.push({ word, as: m[0] });
    from = m.index + m[0].length;
  }
  if (from < text.length) out.push(text.slice(from));
  return out;
}
