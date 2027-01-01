export const ease = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
export const MIX = (p, q, k) => p.map((v, i) => v + (q[i] - v) * k);
