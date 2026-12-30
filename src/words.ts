const NAMES = /^([A-C] fibres|Achilles|Babinski|Betz|Boyle|Broca|Brown-Séquard|Dupuytren|Golgi|Haversian|Purkinje|Schwann|Trendelenburg|Wernicke)/;
/** For use in the middle of a sentence. Names of people keep their capital, and so do letters such as SA, C5 and T1. */
export const lower = (s: string) => (/^(A |[A-Z][a-z])/.test(s) && !NAMES.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);

/** "1 card", "12 cards". */
export const some = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;

/** "a, b and c". */
export const list = (all: readonly string[]) => (all.length < 2 ? (all[0] ?? "") : `${all.slice(0, -1).join(", ")} and ${all.at(-1)}`);
