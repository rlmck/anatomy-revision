const NAMES = /^(Achilles|Babinski|Broca|Brown-Séquard|Dupuytren|Golgi|Purkinje|Schwann|Trendelenburg|Wernicke)/;
/** For use in the middle of a sentence. Names of people keep their capital, and so do letters such as SA, C5 and T1. */
export const lower = (s: string) => (/^(A |[A-Z][a-z])/.test(s) && !NAMES.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);
