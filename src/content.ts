import asksJson from "../content/asks.json";
import cardsJson from "../content/cards.json";
import topicsJson from "../content/topics.json";

export interface Card {
  id: string;
  deck: string;
  topic: string;
  term: string;
  /** The whole name, when the term is an abbreviation. */
  full?: string;
  definition: string;
  explanation: string;
  /** A memory aid that's widely known, shown only when asked for. `t` is the aid, `m` what it stands for, `src` a page that gives it. */
  aid?: { t: string; m?: string; src: string };
  tier: "core" | "extra";
  /** Teaching order for core cards. 1 is first. */
  rank?: number;
  source: string;
  source2?: string;
  /** Ids of cards that make good wrong options, best first. */
  confuse?: string[];
  origin?: string;
  insertion?: string;
  action?: string;
  nerve?: string;
  giveawayOk?: boolean;
}

export interface Topic {
  id: string;
  deck: string;
  name: string;
  short: string;
}

export const cards = cardsJson as Card[];
export const topics = topicsJson.topics as Topic[];
/** Deck ids and names, in teaching order. */
export const decks = topicsJson.decks as Record<string, string>;
export const cardById = new Map(cards.map((c) => [c.id, c]));
/** What a flashcard asks under each name, in words its definition answers. Kept out of quizzes, where it could point to one option. */
export const askOf = new Map(asksJson.flatMap((a) => a.cards.map((id) => [id, a.q] as const)));
export const topicById = new Map(topics.map((t) => [t.id, t]));
