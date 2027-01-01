// Things to do on the way: pushing a cell until it fires, tapping a tendon, and cutting a wire. And the graph of one spike.
import { CUTS } from "./sets.js";
import { depart, onScreen } from "./stage.js";
import * as sound from "./sound.js";

export const make = (tag, cls, text) => { const el = document.createElement(tag); if (cls) el.className = cls; if (text !== undefined) el.textContent = text; return el; };

/* ---------- the voltage of a nerve cell ---------- */
const REST = -70, FIRES = -55;
/** How a spike goes, in thousandths of a second from when it sets off. */
export const spike = (ms) => {
  const K = [[0, -55], [0.35, 10], [0.55, 32], [0.8, 12], [1.3, -48], [1.8, -76], [2.5, -78], [3.6, -73], [5, -70]];
  if (ms <= 0) return FIRES; if (ms >= 5) return REST;
  let i = 0; while (ms > K[i + 1][0]) i++;
  const k = (ms - K[i][0]) / (K[i + 1][0] - K[i][0]), e = k * k * (3 - 2 * k); return K[i][1] + (K[i + 1][1] - K[i][1]) * e;
};
const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
function sheet(el, h) {
  const c = make("canvas", "graph"); c.style.height = h + "px"; el.append(c);
  return { c, draw: (f) => { const W = c.clientWidth, d = Math.min(2, devicePixelRatio || 1); if (!W) return; if (c.width !== Math.round(W * d)) { c.width = Math.round(W * d); c.height = Math.round(h * d); } const g = c.getContext("2d"); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, h); g.font = "600 13px Atkinson, sans-serif"; f(g, W, h); } };
}
const Yof = (v, h) => 12 + ((45 - v) / 135) * (h - 24);
const frame = (g, W, h) => { g.strokeStyle = "#ffffff30"; g.fillStyle = css("--soft"); g.lineWidth = 1; for (const [v, t] of [[0, "0"], [FIRES, "−55 threshold"], [REST, "−70 rest"]]) { const y = Yof(v, h); g.setLineDash(v === FIRES ? [5, 5] : []); g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); g.fillText(t, 2, y - 4 + (v === REST ? 18 : 0)); } g.setLineDash([]); };

/** Push a cell until it fires. st.warm says how near it is, and st.fired when it last went. */
export function pushes(el, st, api) {
  const { c, draw } = sheet(el, 132); c.setAttribute("role", "img"); c.setAttribute("aria-label", "A graph of the voltage inside the cell");
  const row = make("div", "pair"), a = make("button", "push", "Push"), b = make("button", "hush", "Hold back"); row.append(a, b); el.append(row);
  let v = REST, goal = 0, went = -9, t = 0, fired = 0, tries = 0; const trace = [];
  const say = (x) => api.say(x, false);
  a.onclick = () => { if (t - went < 1.6) { say("It has only just fired, so it can’t go again yet."); return; } goal += 5.6; tries++; st.pushN = (st.pushN ?? 0) + 1; sound.play("push", Math.min(6, (v - REST) / 3)); if (tries === 1) say("One push isn’t enough, and it’s fading already. Try several close together."); };
  b.onclick = () => { goal -= 5.6; st.hushN = (st.hushN ?? 0) + 1; sound.play("hush"); say("That’s a cell telling this one to stay quiet. It takes more pushes to fire now."); };
  return { frame: (dt) => {
    t += dt; const since = t - went;
    if (since < 1.7) { v = spike(since * 3.2); goal = 0; }
    else { const s = goal * (1 - Math.exp(-dt * 14)); v += s; goal -= s; v += (REST - v) * (1 - Math.exp(-dt * 0.75)); v = Math.max(-84, v);
      if (v >= FIRES) { went = t; fired++; st.fired = st.age; sound.play("fire"); if (fired === 1) { say("It fired."); api.next(2.4); } else say("Fired again, exactly the same size."); } }
    st.warm = Math.min(1, Math.max(0, (v - REST) / 15)); trace.push([t, v]); while (trace[0][0] < t - 7) trace.shift();
    draw((g, W, h) => { frame(g, W, h); g.lineWidth = 2.6; g.lineJoin = "round"; g.strokeStyle = "#ff8a5c"; g.beginPath(); trace.forEach(([x, y], i) => { const X = W - ((t - x) / 7) * W * 0.96 - 8, Y = Yof(y, h); i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.stroke(); g.fillStyle = "#fff1e6"; g.beginPath(); g.arc(W - 8, Yof(v, h), 4.5, 0, 7); g.fill(); });
  } };
}


const PHASES = [[0, 0.62], [0.62, 1.55], [1.55, 3.4], [3.4, 9]];
/** One spike and the channels in the cell's wall, drawn as far as run says: [from, to] in thousandths of a second. It stays up while the lines change. */
export function spikeUp(el) {
  const { draw } = sheet(el, 112), wall = sheet(el, 104);
  const ions = Array.from({ length: 34 }, (_, i) => ({ k: i % 2, x: ((i * 0.618) % 1), p: (i * 0.377) % 1, q: (i * 0.733) % 1 })); let clock = 0;
  return { frame: (dt, st, run) => {
    clock += dt; const ms = run[0] + (run[1] - run[0]) * Math.min(1, st.k * 1.08), i = PHASES.findIndex(([a, b]) => ms >= a && ms < b), v = spike(ms);
    st.warm = Math.max(0, (v + 78) / 110);
    draw((g, W, h) => { frame(g, W, h); const X = (m) => 96 + (m / 4.6) * (W - 104); g.lineJoin = "round"; for (const [to, col, wide] of [[4.6, "#ffffff40", 2], [ms, "#ff8a5c", 3]]) { g.strokeStyle = col; g.lineWidth = wide; g.beginPath(); for (let m = 0; m <= to + 0.001; m += 0.03) { const y = Yof(spike(m), h); m ? g.lineTo(X(m), y) : g.moveTo(X(m), y); } g.stroke(); } g.fillStyle = "#fff1e6"; g.beginPath(); g.arc(X(ms), Yof(v, h), 5, 0, 7); g.fill(); });
    const na = i === 0, k = i === 1 || i === 2;
    wall.draw((g, W, h) => {
      const top = h * 0.37, bot = h * 0.6, doors = [[0.3, na, "#5aa9ff", "Sodium"], [0.7, k, "#c79bff", "Potassium"]];
      g.fillStyle = "#c8788a"; for (let x = 3; x < W; x += 9) { if (doors.some(([d]) => Math.abs(x - d * W) < 17)) continue; for (const y of [top, bot]) { g.beginPath(); g.arc(x, y, 3.8, 0, 7); g.fill(); } g.fillRect(x - 1, top, 2, bot - top); }
      for (const [d, open, col, t] of doors) { const x = d * W, gap = open ? 8 : 1; g.fillStyle = col; for (const m of [-1, 1]) { g.beginPath(); g.roundRect(x + (m < 0 ? -gap - 9 : gap), top - 7, 9, bot - top + 14, 4); g.fill(); } }
      for (const n of ions) { const col = n.k ? "#c79bff" : "#5aa9ff", d = n.k ? 0.7 : 0.3, open = n.k ? k : na, u = (clock * 0.75 + n.p) % 1; let x = ((n.x + Math.sin(clock * 0.6 + n.p * 9) * 0.02) % 1) * W, y; const inside = h * 0.7 + n.q * h * 0.1, outside = h * 0.17 + n.q * h * 0.1;
        if (open && n.p < 0.62) { const go = n.k ? [inside, outside] : [outside, inside]; const e = u * u * (3 - 2 * u); y = go[0] + (go[1] - go[0]) * e; const near = Math.exp(-(((y - h / 2) / (h * 0.2)) ** 2)); x = x + (d * W + (n.q - 0.5) * 8 - x) * Math.min(1, near * 1.6); } else y = n.k ? inside : outside;
        g.fillStyle = col; g.beginPath(); g.arc(x, y, 3.2, 0, 7); g.fill(); }
      g.fillStyle = css("--soft"); g.fillText("Outside", 2, 12); g.fillText("Inside", 2, h - 4); g.textAlign = "center"; g.fillStyle = "#8cc4ff"; g.fillText("Sodium", W * 0.3, h - 4); g.fillStyle = "#d9bcff"; g.fillText("Potassium", W * 0.7, h - 4); g.textAlign = "left";
    });
  } };
}

/** A tap on the tendon, at full speed. Tap the button or the leg, as often as you like. */
export function tapIt(el, st, api) {
  const b = make("button", "push", "Tap the tendon"), row = make("div", "pair"); row.append(b); el.append(row);
  const go = () => { if (st.tap !== undefined && st.age - st.tap < 0.7) return; st.tap = st.age; st.taps = (st.taps ?? 0) + 1; if (st.taps === 1) { setTimeout(() => { b.textContent = "Tap it again"; }, 900); api.ready(); } };
  b.onclick = go; st.hit = (n) => { if (!/patella|quads|shin|femur|foot|calf/.test(n)) return false; go(); return true; };
}

/** Somewhere to cut, and what you'd find in each leg afterwards: [left, right, why], where each leg has [movement, touch, pain]. */
const FINE = ["Normal", "Normal", "Normal"];
export const AFTER = {
  brain: [FINE, ["Weak, and may stiffen", "Reduced", "Reduced"], "Both ways up have crossed by now, and the way down crosses further on. So everything that’s wrong is on the right."],
  half: [["Normal", "Normal", "Lost"], ["Weak, and may stiffen", "Lost", "Normal"], "Movement, fine touch and position go on the same side. Pain and temperature go on the other, because they’d already crossed. It’s **Brown-Séquard syndrome**."],
  whole: [["Lost", "Lost", "Lost"], ["Lost", "Lost", "Lost"], "Nothing gets past in either direction. At first the legs are floppy, which is called **spinal shock**. Stiffness can follow."],
  fibula: [FINE, ["Can’t lift the foot", "Less on top of the foot", "Less on top of the foot"], "Only what this one nerve supplies is affected. The knee jerk is normal, because its nerve leaves higher up."],
};
/** Where they are on the body, for tapping. */
export const HOT = { brain: [0.022, 1.648, -0.02], half: [-0.008, 1.3, -0.06], whole: [0, 1.185, -0.055], fibula: [-0.112, 0.4, -0.045] };
/** How long after a tap the cut is made, and when what it does is shown. */
export const SNIP = 1.6, SHOWN = 4.7;
export function cutting(el, st, api) {
  const row = make("div", "places"), legs = make("div", "legs away"), sides = ["Left leg", "Right leg"].map((name) => { const d = make("div"), box = make("div"); d.append(make("h3", "", name), box); legs.append(d); return box; });
  // Only what has changed is listed. A leg where nothing has is just normal.
  const show = (k) => AFTER[k].slice(0, 2).forEach((list, n) => { const ps = ["Movement", "Fine touch", "Pain"].flatMap((t, i) => { if (list[i] === "Normal") return []; const p = make("p", ["down", "touch", "pain"][i]); p.append(make("span", "", t), make("b", "", list[i])); return [p]; }); sides[n].replaceChildren(...(ps.length ? ps : [make("p", "fine", "Normal")])); });
  const buttons = Object.fromEntries(Object.keys(AFTER).map((k) => { const b = make("button", "", CUTS[k].short); b.setAttribute("aria-pressed", false); b.onclick = () => go(k); row.append(b); return [k, b]; }));
  const go = (k) => { if (st.pick === k) return; for (const [n, b] of Object.entries(buttons)) b.setAttribute("aria-pressed", n === k); st.was = st.told ? st.pick : null; if (st.pick) depart(1); st.pick = k; st.cutAt = st.age; st.told = st.found = false; legs.classList.add("away"); };
  st.tapAt = (x, y) => { if (st.pick && !st.found) return false; let best = null, near = 46; for (const [k, p] of Object.entries(HOT)) { const q = onScreen(p), d = Math.hypot(q.x - x, q.y - y); if (d < near) { near = d; best = k; } } if (best) go(best); return !!best; };
  el.append(legs, row);
  return { frame: () => { if (!st.pick) return; const a = st.age - st.cutAt; if (a > SNIP && !st.told) { st.told = true; sound.play("cut"); api.say(AFTER[st.pick][2]); } if (a > SHOWN && !st.found) { st.found = true; show(st.pick); legs.classList.remove("away"); api.ready(); } } };
}
