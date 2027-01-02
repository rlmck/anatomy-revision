// Runs the journey: one line after another, moving on by itself, waiting at a question, and going wherever you ask.
import { CHAPTERS } from "./chapters.js";
import { acting, fact, line, NO, reading, YES } from "./text.js";
import { keepJourney } from "./keep";
import { make } from "./toys.js";
import * as sound from "./sound.js";
import { calm, calmly, cam, clamp, depart, fit, fresh, gl, now, onScreen, onTap, onTouch, open as load, paint, pick, put, ready, render, shot, size, tall, w } from "./stage.js";

/** A blank, silent film. While it plays, a phone leaves its screen on. */
const WAKE = "data:video/webm;base64,GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQRChYECGFOAZwEAAAAAAA3PEU2bdLpNu4tTq4QVSalmU6yBoU27i1OrhBZUrmtTrIHYTbuMU6uEElTDZ1OsggGETbuMU6uEHFO7a1Osgg257AEAAAAAAABZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmsirXsYMPQkBNgI1MYXZmNjAuMTYuMTAxV0GNTGF2ZjYwLjE2LjEwMUSJiECvUAAAAAAAFlSua0CmrgEAAAAAAAA414EBc8WIWw08zIdYj9icgQAitZyDdW5kiIEAhoVWX1ZQOIOBASPjg4QL68IA4ImwgRC6gRCagQKuAQAAAAAAAFzXgQJzxYgwn6F4z5kgFJyBACK1nIN1bmSIgQCGhkFfT1BVU1aqg2MuoFa7hATEtACDgQLhkZ+BAbWIQNdwAAAAAABiZIEQY6KTT3B1c0hlYWQBATgBwF0AAAAAABJUw2dA1nNzoGPAgGfImkWjh0VOQ09ERVJEh41MYXZmNjAuMTYuMTAxc3PWY8CLY8WIWw08zIdYj9hnyKFFo4dFTkNPREVSRIeUTGF2YzYwLjMxLjEwMiBsaWJ2cHhnyKFFo4hEVVJBVElPTkSHkzAwOjAwOjA0LjAwMDAwMDAwMABzc9djwItjxYgwn6F4z5kgFGfIokWjh0VOQ09ERVJEh5VMYXZjNjAuMzEuMTAyIGxpYm9wdXNnyKFFo4hEVVJBVElPTkSHkzAwOjAwOjA0LjAwODAwMDAwMAAfQ7Z1S1PngQCji4IAAIAIC+Y7I6tgo6OBAACAEAIAnQEqEAAQAABHCIWFiIWEiAICAAwNYAD+/6tQgKOKggAVgAgIrLMOxqOKggApgAgIrLMOxqOKggA9gAgIrLMOxqOKggBRgAgIrLMOxqOKggBlgAgIrLMOxqOKggB5gAgIrLMOxqOKggCNgAgIrLMOxqOKggChgAgIrLMOxqOKggC1gAgIrLMOxqOKggDJgAgIrLMOxqOVgQDIALEBAAEQEAAYABhYL/QACAAAo4qCAN2ACAissw7Go4qCAPGACAissw7Go4qCAQWACAissw7Go4qCARmACAissw7Go4qCAS2ACAissw7Go4qCAUGACAissw7Go4qCAVWACAissw7Go4qCAWmACAissw7Go4qCAX2ACAissw7Go4qCAZGACAissw7Go5WBAZAAsQEAARAQABgAGFgv9AAIAACjioIBpYAICKyzDsajioIBuYAICKyzDsajioIBzYAICKyzDsajioIB4YAICKyzDsajioIB9YAICKyzDsajioICCYAICKyzDsajioICHYAICKyzDsajioICMYAICKyzDsajioICRYAICKyzDsajioICWYAICKyzDsajlYECWACxAQABEBAAGAAYWC/0AAgAAKOKggJtgAgIrLMOxqOKggKBgAgIrLMOxqOKggKVgAgIrLMOxqOKggKpgAgIrLMOxqOKggK9gAgIrLMOxqOKggLRgAgIrLMOxqOKggLlgAgIrLMOxqOKggL5gAgIrLMOxqOKggMNgAgIrLMOxqOKggMhgAgIrLMOxqOVgQMgALEBAAEQEAAYABhYL/QACAAAo4qCAzWACAissw7Go4qCA0mACAissw7Go4qCA12ACAissw7Go4qCA3GACAissw7Go4qCA4WACAissw7Go4qCA5mACAissw7Go4qCA62ACAissw7Go4qCA8GACAissw7Go4qCA9WACAissw7Go4qCA+mACAissw7Go5WBA+gAsQEAARAQABgAGFgv9AAIAACjioID/YAICKyzDsajioIEEYAICKyzDsajioIEJYAICKyzDsajioIEOYAICKyzDsajioIETYAICKyzDsajioIEYYAICKyzDsajioIEdYAICKyzDsajioIEiYAICKyzDsajioIEnYAICKyzDsajioIEsYAICKyzDsajlYEEsACxAQABEBAAGAAYWC/0AAgAAKOKggTFgAgIrLMOxqOKggTZgAgIrLMOxqOKggTtgAgIrLMOxqOKggUBgAgIrLMOxqOKggUVgAgIrLMOxqOKggUpgAgIrLMOxqOKggU9gAgIrLMOxqOKggVRgAgIrLMOxqOKggVlgAgIrLMOxqOKggV5gAgIrLMOxqOVgQV4ALEBAAEQEBRgAGFgv9AAIAAAo4qCBY2ACAissw7Go4qCBaGACAissw7Go4qCBbWACAissw7Go4qCBcmACAissw7Go4qCBd2ACAissw7Go4qCBfGACAissw7Go4qCBgWACAissw7Go4qCBhmACAissw7Go4qCBi2ACAissw7Go4qCBkGACAissw7Go5WBBkAAsQEAARAQABgAGFgv9AAIAACjioIGVYAICKyzDsajioIGaYAICKyzDsajioIGfYAICKyzDsajioIGkYAICKyzDsajioIGpYAICKyzDsajioIGuYAICKyzDsajioIGzYAICKyzDsajioIG4YAICKyzDsajioIG9YAICKyzDsajioIHCYAICKyzDsajlYEHCACxAQABEBAAGAAYWC/0AAgAAKOKggcdgAgIrLMOxqOKggcxgAgIrLMOxqOKggdFgAgIrLMOxqOKggdZgAgIrLMOxqOKggdtgAgIrLMOxqOKggeBgAgIrLMOxqOKggeVgAgIrLMOxqOKggepgAgIrLMOxqOKgge9gAgIrLMOxqOKggfRgAgIrLMOxqOVgQfQALEBAAEQEAAYABhYL/QACAAAo4qCB+WACAissw7Go4qCB/mACAissw7Go4qCCA2ACAissw7Go4qCCCGACAissw7Go4qCCDWACAissw7Go4qCCEmACAissw7Go4qCCF2ACAissw7Go4qCCHGACAissw7Go4qCCIWACAissw7Go4qCCJmACAissw7Go5WBCJgAsQEAARAQABgAGFgv9AAIAACjioIIrYAICKyzDsajioIIwYAICKyzDsajioII1YAICKyzDsajioII6YAICKyzDsajioII/YAICKyzDsajioIJEYAICKyzDsajioIJJYAICKyzDsajioIJOYAICKyzDsajioIJTYAICKyzDsajioIJYYAICKyzDsajlYEJYACxAQABEBAAGAAYWC/0AAgAAKOKggl1gAgIrLMOxqOKggmJgAgIrLMOxqOKggmdgAgIrLMOxqOKggmxgAgIrLMOxqOKggnFgAgIrLMOxqOKggnZgAgIrLMOxqOKggntgAgIrLMOxqOKggoBgAgIrLMOxqOKggoVgAgIrLMOxqOKggopgAgIrLMOxqOVgQooALEBAAEQEAAYABhYL/QACAAAo4qCCj2ACAissw7Go4qCClGACAissw7Go4qCCmWACAissw7Go4qCCnmACAissw7Go4qCCo2ACAissw7Go4qCCqGACAissw7Go4qCCrWACAissw7Go4qCCsmACAissw7Go4qCCt2ACAissw7Go4qCCvGACAissw7Go5WBCvAAsQEAARAQABgAGFgv9AAIAACjioILBYAICKyzDsajioILGYAICKyzDsajioILLYAICKyzDsajioILQYAICKyzDsajioILVYAICKyzDsajioILaYAICKyzDsajioILfYAICKyzDsajioILkYAICKyzDsajioILpYAICKyzDsajioILuYAICKyzDsajlYELuACxAQABEBAAGAAYWC/0AAgAAKOKggvNgAgIrLMOxqOKggvhgAgIrLMOxqOKggv1gAgIrLMOxqOKggwJgAgIrLMOxqOKggwdgAgIrLMOxqOKggwxgAgIrLMOxqOKggxFgAgIrLMOxqOKggxZgAgIrLMOxqOKggxtgAgIrLMOxqOKggyBgAgIrLMOxqOVgQyAALEBAAEQEAAYABhYL/QACAAAo4qCDJWACAissw7Go4qCDKmACAissw7Go4qCDL2ACAissw7Go4qCDNGACAissw7Go4qCDOWACAissw7Go4qCDPmACAissw7Go4qCDQ2ACAissw7Go4qCDSGACAissw7Go4qCDTWACAissw7Go4qCDUmACAissw7Go5WBDUgAsQEAARAQABgAGFgv9AAIAACjioINXYAICKyzDsajioINcYAICKyzDsajioINhYAICKyzDsajioINmYAICKyzDsajioINrYAICKyzDsajioINwYAICKyzDsajioIN1YAICKyzDsajioIN6YAICKyzDsajioIN/YAICKyzDsajioIOEYAICKyzDsajlYEOEACxAQABEBAUYABhYL/QACAAAKOKgg4lgAgIrLMOxqOKgg45gAgIrLMOxqOKgg5NgAgIrLMOxqOKgg5hgAgIrLMOxqOKgg51gAgIrLMOxqOKgg6JgAgIrLMOxqOKgg6dgAgIrLMOxqOKgg6xgAgIrLMOxqOKgg7FgAgIrLMOxqOKgg7ZgAgIrLMOxqOVgQ7YALEBAAEQEAAYABhYL/QACAAAo4qCDu2ACAissw7Go4qCDwGACAissw7Go4qCDxWACAissw7Go4qCDymACAissw7Go4qCDz2ACAissw7Go4qCD1GACAissw7Go4qCD2WACAissw7Go4qCD3mACAissw7Go4qCD42ACAissw7GoJOhioIPoQAICKyzDsZ1ooQAzf5gHFO7a5G7j7OBALeK94EB8YICYPCBEA==";
const $ = (id) => document.getElementById(id);
/** Every line of the journey, in order. */
const ALL = CHAPTERS.flatMap((c, ci) => { let n = 0; return c.scenes.flatMap((s, si) => s.beats.map((b, bi) => ({ c, ci, s, si, b, bi, n: n++, key: `${c.id}-${s.id}`, id: `${c.id}-${s.id}-${bi + 1}` }))); });
CHAPTERS.forEach((c, ci) => { c.all = ALL.filter((x) => x.ci === ci); c.from = ALL.indexOf(c.all[0]); });
const PARTS = { frontal: "frontal-lobe", parietal: "parietal-lobe", temporal: "temporal-lobe", occipital: "occipital-lobe", motor: "primary-motor-cortex", sensory: "primary-somatosensory-cortex", callosum: "corpus-callosum", ganglia: "basal-ganglia", thalamus: "thalamus", hypothalamus: "hypothalamus", ventricles: "brain-ventricles", cerebellum: "cerebellum", midbrain: "midbrain", pons: "pons", medulla: "medulla-oblongata", cord: "spinal-cord", roots: "spinal-nerve", tibialis: "tibialis-anterior", white: "white-matter", greyCut: "grey-matter", grey: "grey-matter", trDown: "corticospinal-tract", trTouch: "dorsal-columns", trPain: "spinothalamic-tract", hornFront: "anterior-horn", hornBack: "posterior-horn", rootBack: "dorsal-root", rootFront: "ventral-root", drg: "dorsal-root-ganglion", nerveOut: "spinal-nerve", sender: "axon-terminal", locks: "synapse", catcher: "synapse", wrapFast: "myelin", schwann: "schwann-cell", oligo: "oligodendrocyte", wrapBrain: "myelin", axonFast: "axon", axonSlow: "axon", axonBrain: "axon", cn1: "olfactory-nerve", cn2: "optic-nerve", cn3: "oculomotor-nerve", cn4: "trochlear-nerve", cn5: "trigeminal-nerve", cn6: "abducens-nerve", cn7: "facial-nerve", cn8: "vestibulocochlear-nerve", cn9: "glossopharyngeal-nerve", cn10: "vagus-nerve", cn11: "accessory-nerve", cn12: "hypoglossal-nerve", deltoid: "deltoid", chain: "sympathetic-nervous-system" };

/* ---------- what's saved ---------- */
const KEY = "inside-nervous-system-2", mine = { done: {}, right: {}, at: null, mute: false, wait: false };
try { Object.assign(mine, JSON.parse(localStorage.getItem(KEY)) ?? {}); } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mine)); } catch {} };

/* ---------- where you are ---------- */
/** i: which line. st: what's happening in it. t: how far along a ride. held: paused. */
const here = { on: false, i: 0, st: { age: 0, k: 0, sc: { age: 0 } }, t: 0, rate: 0, held: false, quick: null, card: 0 };
const at = () => ALL[here.i];
function enter(i, { jump = false } = {}) {
  const was = here.on ? ALL[here.i] : null, next = ALL[i], { b, c, s } = next, fresh = !was || was.c !== c;
  clearTimeout(here.later); tip(); over(false); here.i = i; here.quick = null; here.wait = null;
  const sc = was && was.s === s && !jump ? here.st.sc : { age: 0 };
  here.st = { age: 0, k: 0, since: 0, sc, b, lead: fresh && !next.n ? 2.3 : 0 };
  mine.at = next.id; save(); try { if (!was || was.s !== s) history.replaceState(null, "", "#" + next.key); } catch {}
  if (c.ride && (jump || fresh || !was || b.from !== undefined)) { here.t = b.from ?? (next.bi ? s.beats[next.bi - 1].t : s.t0 ?? 0); here.rate = 0; if (!fresh) depart(0.01); }
  const view = b.see ?? (c.ride ? (b.near ? "near" : c) : null), old = was && (was.b.see ?? (was.c.ride ? (was.b.near ? "near" : was.c) : null));
  if (was ? view !== old || jump : true) depart(b.move ?? (fresh ? 3.2 : 2)); else if (jump) depart(1.2);
  if (was && (jump || !(c.ride && !b.near && !was.b.near && was.c === c))) now.soft = 0.5;
  now.leap = was && jump ? 1 : 0;
  b.start?.(here.st); card(fresh && !next.n ? c.name : ""); layout(was); draw(); bar(); lift();
}
let cardOff;
function card(name) { const el = $("card"); clearTimeout(cardOff); if (!name) { el.classList.remove("in"); return; } el.textContent = name; el.offsetWidth; el.classList.add("in"); sound.play("whoosh", 0, 1.6); cardOff = setTimeout(() => el.classList.remove("in"), 2300); }

/* ---------- nothing pops in or out ---------- */
/** Leaves a copy of something behind for a moment, to fade where it was. What's in it is moved across if `take`, because a graph can't be copied. */
function ghost(el, { take = false, flat = take, from = 1, secs = 0.24, by = 0 } = {}) {
  if (calm) return; const r = el.getBoundingClientRect(), y = el.scrollTop, g = el.cloneNode(!take); if (take) g.append(...el.childNodes);
  g.inert = true; g.setAttribute("aria-hidden", "true"); g.style.animation = "none"; g.style.pointerEvents = "none"; if (flat) Object.assign(g.style, { position: "fixed", left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, margin: 0 });
  el.after(g); g.scrollTop = y; g.animate([{ opacity: from, translate: "0 0" }, { opacity: 0, translate: `0 ${by}px` }], { duration: secs * 1000, easing: "ease-out", fill: "forwards" }).onfinish = () => g.remove();
}
/** Brings something new in softly, after `wait` seconds. */
const dawn = (el, secs = 0.4, wait = 0) => { if (!calm) el.animate([{ opacity: 0 }, {}], { duration: secs * 1000, delay: wait * 1000, easing: "ease-out", fill: "backwards" }); };

/* ---------- the words ---------- */
let capOff;
/** `room`: whether answers sit under it. Their space comes and goes while no words are showing, so nothing on screen ever shifts. */
function caption(nodes, cls = "", room = false) {
  const box = $("cap"), old = box.lastElementChild, p = make("p", "pre " + cls); p.append(...nodes); clearTimeout(capOff);
  const show = () => { $("picks").classList.toggle("room", room); box.replaceChildren(p); lift(); p.offsetWidth; p.classList.remove("pre"); };
  if (old?.textContent && !calm) { old.classList.add("out"); capOff = setTimeout(show, 240); } else show();
}
let tool = null;
/** A control is kept when the next line uses the same one. */
function layout(was) { const b = at().b, kind = b.toy ?? b.show ?? null; if (kind && was?.b.show === kind && tool) return; tool = null; const box = $("toy"); if (box.firstChild) ghost(box, { take: true }); box.replaceChildren(); $("foot").classList.toggle("busy", !!kind); if (kind) { tool = kind(box, here.st, api) ?? {}; dawn(box, 0.5, 0.24); } }
const api = {
  say: (text) => caption(line(text, showFact)),
  ready: () => { here.wait = "go"; bar(); },
  next: (secs) => { const st = here.st; here.later = setTimeout(() => here.st === st && onward(), secs * 1000); },
  quick: (slow, end) => { here.t = 0.6; here.quick = { slow, end }; },
};
function draw() {
  const { b } = at(), st = here.st, picks = $("picks"); picks.classList.remove("in"); now.plain = !!b.ask;
  const begin = () => {
    if (here.st !== st) return; st.begun = true; st.age = 0;
    if (b.ask) { question(b.ask); return; }
    if (b.find) { finder(b.find); return; }
    caption(line(b.say, showFact)); st.T = acting(b.say) + 0.45 + (b.hold ?? 0); st.read = reading(b.say); if (b.toy) { here.wait = "toy"; st.read = 0; } bar();
  };
  // A chapter opens on its name alone, so the words before it leave first.
  if (st.lead) { const box = $("cap"); clearTimeout(capOff); if (calm) box.replaceChildren(); else { box.lastElementChild?.classList.add("out"); capOff = setTimeout(() => box.replaceChildren(), 240); } st.begin = begin; } else begin();
}
function question(a) {
  const box = $("picks"), st = here.st; caption([document.createTextNode(a.q)], "q", true); here.wait = "ask"; sound.play("ask");
  box.replaceChildren(...a.a.map((x, k) => { const b = make("button", "", x); b.onclick = () => answer(k); return b; })); here.later = setTimeout(() => here.st === st && !st.answered && box.classList.add("in"), calm ? 0 : 800); bar();
}
function answer(k) {
  const { b, id } = at(), a = b.ask, st = here.st, ok = k === a.right; if (st.answered) return;
  st.answered = true; st.ok = ok; st.since = 0; st.read = 99; mine.right[id] = ok ? 1 : 0; save(); sound.play(ok ? "right" : "wrong"); now.plain = false;
  [...$("picks").children].forEach((c, j) => { c.disabled = true; c.className = j === a.right ? "right" : j === k ? "wrong" : "dim"; });
  const n = Object.keys(mine.right).length, lead = ok ? a.lead ?? YES[n % YES.length] : NO[n % NO.length];
  here.later = setTimeout(() => { if (here.st !== st) return; $("picks").classList.remove("in"); const em = make("em", ok ? "" : "no", lead); caption([em, " ", ...line(a.why, showFact)]); st.age = 0; st.T = 1.5 + acting(a.why); st.read = reading(a.why) + 0.6; here.wait = null; st.then = { at: 0.9 }; bar(); lift(); }, ok ? 1000 : 1700);
  bar();
}
/** Asks you to tap one part after another. */
function finder(list) {
  const st = here.st; st.n = -1; st.good = 0; here.wait = "find"; caption(line(at().b.say, showFact)); bar(); let busy = true;
  const later = (secs, f) => { here.later = setTimeout(() => { if (here.st === st) f(); }, secs * 1000); };
  const next = () => {
    st.show = st.miss = null; st.tries = 0; st.n++; if (st.n >= list.length) { st.over = true; const t = `You found ${st.good} of the ${list.length} first time.`; caption([t]); sound.play("end"); later(3.2, onward); return; }
    const [ask, , mode] = list[st.n]; if ((mode ?? null) !== (st.mode ?? null)) { st.mode = mode; depart(2); } busy = false; caption([ask], "q");
  };
  st.hit = (n) => {
    if (st.over || busy) return true; const want = list[st.n][1];
    if (n === want) { if (!st.tries) st.good++; busy = true; st.miss = null; st.show = want; sound.play("right"); caption([make("em", "", "Yes."), ` That’s the ${name(want)}.`]); later(1.8, next); }
    else { st.tries++; st.miss = n; sound.play("wrong"); const nm = name(n); if (st.tries > 1) { busy = true; st.miss = null; st.show = want; caption([make("em", "no", "It’s here."), ` This is the ${name(want)}.`]); later(3, next); } else caption([make("em", "no", nm ? `That’s the ${nm}.` : "Not there."), " Have another go."]); }
    return true;
  };
  later(reading(at().b.say) + 0.8, next);
}
const name = (n) => { const f = fact(PARTS[n] ?? ""); return f ? f[0][0].toLowerCase() + f[0].slice(1) : n === "deep" ? "cortex" : null; };

/* ---------- moving on ---------- */
function onward() {
  const x = at(); if (x.b.end) { finish(); return; } const n = ALL[here.i + 1];
  if (n && n.s !== x.s) { mine.done[x.key] = 1; save(); } if (n) enter(here.i + 1);
}
function hold(on) { if (here.held === on) return; here.held = on; if (!on) wake(); bar(); }
$("next").onclick = () => { if (here.held) hold(false); here.wait = null; if (here.i < ALL.length - 1) onward(); };
$("back").onclick = () => { const back = here.i && ((here.st.been ?? 0) < 3 || at().b.ask) ? here.i - 1 : here.i; if (here.held) hold(false); enter(back, { jump: true }); };
$("play").onclick = () => { if (here.wait === "go") { here.wait = null; onward(); } else hold(!here.held); };
function bar() {
  const { c, n } = at(), p = $("play"), busy = here.wait === "ask" || here.wait === "find" || here.wait === "toy"; if ($("where").textContent !== c.name) { if ($("where").textContent) for (const k of ["where", "line"]) { ghost($(k), { flat: true }); dawn($(k), 0.7, 0.2); } $("where").textContent = c.name; } $("menu").setAttribute("aria-label", `${c.name}. See all the chapters`);
  const cls = here.wait === "go" ? "on" : busy ? "rest" : here.held ? "paused" : ""; if (p.className !== cls) { if (cls === "on" || p.className === "on") dawn(p, 0.35); p.className = cls; } p.setAttribute("aria-label", here.wait === "go" ? "Carry on" : here.held ? "Play" : "Pause");
  $("back").disabled = !here.i; $("next").disabled = here.i === ALL.length - 1;
  const box = $("line"); if (box.c !== c) { box.c = c; box.replaceChildren(...c.scenes.map((s) => { const i = make("i"); i.style.setProperty("--n", s.beats.length); i.title = s.name; return i; })); box.setAttribute("aria-valuemax", c.all.length); } box.setAttribute("aria-valuenow", n + 1); box.setAttribute("aria-valuetext", at().s.name);
  $("map").classList.toggle("in", !!c.where && !(at().b.ask && !here.st.answered && at().s.beats[0] && /side of your brain/.test(at().b.ask.q)));
}
/** Moves the picture up out from under the words, by the same amount for every line. */
function lift() { const h = here.on ? $("foot").offsetHeight : 0; now.liftTo = here.on ? Math.min(size.H * 0.27, h * (size.W >= 900 ? 0.4 : 0.42)) : titleLift(); now.backTo = here.on && $("picks").classList.contains("room") ? (tall() ? 1.08 : 1.18) : 1; now.slideTo = !here.on && !tall() ? size.W * 0.19 : 0; }
const titleLift = () => (tall() ? size.H * 0.17 : 0);
{ // The line along the bottom: tap it, or drag along it, to go to another part of the chapter.
  const el = $("line"), go = (e) => { const r = el.getBoundingClientRect(), list = at().c.all, n = clamp(Math.floor(((e.clientX - r.left) / r.width) * list.length), 0, list.length - 1); if (n !== at().n) enter(at().c.from + n, { jump: true }); }; let on = false;
  el.onpointerdown = (e) => { on = true; el.setPointerCapture(e.pointerId); go(e); }; el.onpointermove = (e) => on && go(e); el.onpointerup = el.onpointercancel = () => { on = false; };
}

/* ---------- a card, and the list of chapters ---------- */
let from = null, was = false;
const shutFact = () => { if ($("fact").hidden) return; ghost($("fact"), { by: 30 }); $("fact").hidden = true; for (const id of ["foot", "bar"]) $(id).inert = false; from?.isConnected && from.focus({ preventScroll: true }); if (!was) hold(false); };
function showFact(id, el) {
  const f = fact(id), box = $("fact"), b = make("button", "solid", "Carry on"); from = el; was = here.held; hold(true); b.onclick = shutFact;
  box.replaceChildren(make("h2", "", f[0]), make("p", "big", f[1] + (/[.?!]$/.test(f[1]) ? "" : ".")), make("p", "", f[2]), b); box.setAttribute("aria-label", f[0]); box.hidden = false; box.scrollTop = 0; for (const id of ["foot", "bar"]) $(id).inert = true; b.focus({ preventScroll: true });
}
const SVG = "http://www.w3.org/2000/svg", ring = (k) => { const s = document.createElementNS(SVG, "svg"); s.setAttribute("viewBox", "0 0 24 24"); for (const d of [1, k]) { const c = document.createElementNS(SVG, "circle"); for (const [n, v] of Object.entries({ cx: 12, cy: 12, r: 9, pathLength: 100, "stroke-dasharray": `${d * 100} 200`, "stroke-linecap": "butt" })) c.setAttribute(n, v); s.append(c); } return s; };
let held = false;
function contents(on, open = at().ci) {
  const box = $("contents"); if (!on) { if (!box.hidden) ghost(box); box.hidden = true; for (const id of ["foot", "bar", "title"]) $(id).inert = id === "title" && here.on; if (here.on && !held) hold(false); $("menu").focus({ preventScroll: true }); return; }
  if (box.hidden) { held = here.held; if (here.on) hold(true); }
  const top = make("div", "top"), shut = make("button", "shut"); shut.setAttribute("aria-label", "Close"); shut.innerHTML = '<svg viewBox="0 0 24 24"><path d="m6.500 6.500 11 11m0-11-11 11"/></svg>'; shut.onclick = () => contents(false); top.append(make("h2", "", "Chapters"), shut);
  const list = make("ol"); CHAPTERS.forEach((c, ci) => {
    const li = make("li"), n = c.scenes.filter((s) => mine.done[`${c.id}-${s.id}`]).length, b = make("button", "chapter" + (n === c.scenes.length ? " done" : "")); b.append(ring(n / c.scenes.length), c.name); b.setAttribute("aria-expanded", ci === open); b.onclick = () => { contents(true, ci === open ? -1 : ci); $("contents").querySelectorAll(".chapter")[ci].focus({ preventScroll: true }); }; li.append(b);
    if (ci === open) { const ul = make("ul"); for (const s of c.scenes) { const k = `${c.id}-${s.id}`, l = make("li"), g = make("button", (mine.done[k] ? "done" : "") + (here.on && at().s === s ? " here" : ""), s.name); g.onclick = () => { held = false; contents(false); begin(ALL.findIndex((x) => x.s === s)); }; l.append(g); ul.append(l); } li.append(ul); }
    list.append(li);
  });
  const opts = make("div", "opts"), add = (text, f) => { const b = make("button", "", text); b.onclick = () => f(b); opts.append(b); };
  if (document.documentElement.requestFullscreen) add(document.fullscreenElement ? "Leave full screen" : "Full screen", (b) => { full(!document.fullscreenElement); b.textContent = document.fullscreenElement ? "Full screen" : "Leave full screen"; });
  add("Back to the app", leave);
  add(mine.wait ? "Move on by itself" : "Wait for me after each line", (b) => { mine.wait = !mine.wait; save(); if (!mine.wait && here.wait === "go" && !at().b.toy) here.wait = null; b.textContent = mine.wait ? "Move on by itself" : "Wait for me after each line"; });
  const y = box.hidden ? 0 : box.scrollTop; box.replaceChildren(top, list, opts, make("p", "credit", "The body is from Z-Anatomy (CC BY-SA 4.0). The big cells, the fibres, the wrappings of the brain and the slice of cord were drawn for this journey, and nerve cells are shown far bigger than life. About lists everyone whose work is in the app."));
  if (box.hidden) { box.hidden = false; shut.focus({ preventScroll: true }); box.querySelector(".here")?.scrollIntoView({ block: "center" }); } else box.scrollTop = y; for (const id of ["foot", "bar", "title"]) $(id).inert = true;
}
$("menu").onclick = () => contents(true);
function finish() {
  const x = at(); mine.done[x.key] = 1; save(); here.wait = "end"; const qs = ALL.filter((q) => q.b.ask), ok = qs.filter((q) => mine.right[q.id]).length; const n = qs.filter((q) => q.id in mine.right).length; sound.play("end"); mine.at = null; save();
  $("score").textContent = n ? (ok === n ? (n > 1 ? `You got all ${n} questions you answered right.` : "You got the question you answered right.") : `You got ${ok} of the ${n} questions you answered right.`) : "Every chapter is there to come back to."; over(true); here.held = false; bar();
}

/** The last screen, which sits where the first one did. */
function over(on) { document.body.classList.toggle("over", on); $("end").inert = !on; $("foot").inert = on; }
$("again").onclick = () => contents(true, -1);

/** Back to where you came from in the app, so its own back button still makes sense. */
const leave = () => { if (document.referrer.startsWith(location.origin) && history.length > 1) history.back(); else location.replace(`${import.meta.env.BASE_URL}#/guides`); };
for (const a of document.querySelectorAll(".leave")) { a.href = `${import.meta.env.BASE_URL}#/guides`; a.onclick = (e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); leave(); }; }

/* ---------- touching the body ---------- */
let tipFor = null, tipAt = null, hands = 0;
function tip(n, p) { if (!$("tip").hidden) ghost($("tip"), { secs: 0.18 }); tipFor = n ? PARTS[n] : null; $("tip").hidden = !tipFor; if (tipFor) { tipAt = [p.x, p.y, p.z]; $("tip").textContent = fact(tipFor)[0]; hands = 3.5; } }
$("tip").onclick = () => { const f = tipFor; tip(); showFact(f, $("menu")); };
onTap((x, y) => { if (!here.on) return; const st = here.st; if (st.tapAt?.(x, y)) return; const h = pick(x, y); if (!h) { tip(); return; } if (st.hit?.(h.name)) return; if (here.wait === "ask" || here.quick) return; if (PARTS[h.name]) { tip(h.name, h.at); sound.play("tick"); } else tip(); });
onTouch(() => { hands = 2.5; });

/* ---------- names over the picture ---------- */
/** Each name on show. One that's in the next line too stays as it is, and one that isn't fades where it was. */
const pool = new Map(); let footH = 0;
/** How much of the screen the words and controls take, measured only when it changes. */
new ResizeObserver(() => { footH = $("foot").hidden ? 0 : $("foot").offsetHeight; }).observe($("foot"));
function float(dt) {
  const { c, b } = at(), st = here.st; let list = [];
  if (here.on && st.begun && (!b.ask || (st.answered && !$("picks").classList.contains("in")))) { if (c.marks && !b.near) list = c.marks.filter((m) => here.t >= m[0] && here.t < m[1]).map((m) => m.slice(2)); if (b.tags && (!b.tagsAfter || st.answered)) list = b.tags; }
  const floor = size.H - footH, used = new Map(), named = $("card").classList.contains("in");
  list.forEach((item) => {
    const [p, words, flip, when, out] = item;
    const cls = (flip ? "flip" : "") + (out ? " far" : ""); let key = words + cls; while (used.has(key)) key += "+"; let el = pool.get(key); if (!el) { el = make("span", cls); el.append(make("b", "", words)); el.style.opacity = el.a = 0; $("tags").append(el); el.wide = el.offsetWidth; pool.set(key, el); } used.set(key, el);
    const to = onScreen(typeof p === "function" ? p() : p), q = out ? onScreen(typeof out === "function" ? out() : out) : to, x = flip ? q.x - el.wide : q.x, left = clamp(x, 14, size.W - el.wide - 14), want = named || q.z > 1 || now.u < 0.75 || (when && !when(st)) ? 0 : clamp((q.y - 60) / 30) * clamp((floor - q.y) / 30) * clamp(1 - (Math.abs(left - x) - 80) / 60);
    // The same name for somewhere else mustn't leap there.
    if (el.at && el.at !== p && el.a > 0.04 && Math.hypot(left - el.x, q.y - el.y) > 12) { ghost(el, { from: el.a }); el.a = 0; } el.at = p; el.x = left; el.y = q.y;
    el.a += (want - el.a) * (1 - Math.exp(-dt * (when ? 11 : 5))); el.style.transform = `translate(${left.toFixed(1)}px, ${(q.y - 14).toFixed(1)}px)`; el.style.opacity = el.a.toFixed(2);
    // A name can sit out in the dark (a fifth item says where), with a line from it to its place.
    if (out) { const l = (el.l = el.children[1] ?? el.appendChild(make("i"))), far = Math.abs(to.y - q.y) > 22, sx = far ? clamp(to.x - left, 12, el.wide - 12) : to.x > left + el.wide / 2 ? el.wide : 0, sy = far ? Math.sign(to.y - q.y) * 14 : 0, dx = to.x - left - sx, dy = to.y - q.y - sy; l.style.left = `${sx}px`; l.style.top = `${13.3 + sy}px`; l.style.width = `${Math.hypot(dx, dy).toFixed(1)}px`; l.style.transform = `rotate(${Math.atan2(dy, dx).toFixed(4)}rad)`; } else el.children[1]?.remove();
  });
  for (const [key, el] of pool) if (!used.has(key)) { el.a *= Math.exp(-dt * 8); if (el.a < 0.01) { el.remove(); pool.delete(key); } else el.style.opacity = el.a.toFixed(2); }
  if (tipFor) { const q = onScreen(tipAt); $("tip").style.transform = `translate(${clamp(q.x - $("tip").offsetWidth / 2, 12, size.W - $("tip").offsetWidth - 12).toFixed(1)}px, ${clamp(q.y - 58, 60, size.H).toFixed(1)}px)`; }
  if (c.where) { const [p, dye, p2, dye2] = c.where(here.t), px = 50 / 150, k = 400 / 1.8, set = (el, p, dye) => { el.hidden = !p; if (!p) return; el.style.left = `${(75 - p[0] * k) * px}px`; el.style.top = `${(394 - p[1] * k) * px}px`; el.style.setProperty("--dye", dye); }; set($("dot"), p, dye); set($("dot2"), p2, dye2); }
  if (here.on) { const { si, bi, s } = at(), k = (bi + (here.wait === "ask" ? 0.4 : clamp(st.k))) / s.beats.length; [...$("line").children].forEach((i, j) => { const v = j < si ? 1 : j > si ? 0 : k; if (i.v !== v) { i.v = v; i.style.setProperty("--k", v.toFixed(3)); } }); }
}

/* ---------- running it ---------- */
let beat = 0;
const titleScene = () => { put("skeleton", { g: 0.5 }); put("skull", { g: 0.3 }); put("spine", { g: 0.6 }); put("cortex", { s: 1, busy: 0.95 }); put("cerebellum stem cord", { s: 1 }); put("cranial roots pns", { g: 1, glow: 0.35, dye: "#ffcf6a" }); return shot([0, tall() ? 1.5 : 1.49, -0.01], tall() ? 0.6 : 0.66, 146 + 2 * now.clock * (calm ? 0 : 1), 5, { fog: 0.12 }); };
/** How fast a ride goes: so as to get there as the line ends, without ever stopping dead. */
function ride(dt) {
  const { b, c } = at(), st = here.st, n = ALL[here.i + 1], far = b.t - here.t; if (here.quick) { const q = here.quick; here.t += dt * (here.t > q.slow[0] && here.t < q.slow[1] ? 38 : 1); if (here.t > q.end + 0.6) { here.quick = null; here.t = b.t; } return true; }
  if (b.ask && !st.answered) { const r = Math.min(0.25, Math.max(0, far) * 1.6 + 0.03); here.rate = Math.min(here.rate + (r - here.rate) * (1 - Math.exp(-dt * 3)), Math.max(0, far) * 3 + 0.03); here.t = Math.max(here.t, Math.min(b.t, here.t + here.rate * dt)); return here.t < b.t; }
  const left = Math.max(0.25, (st.T ?? 3) - st.age + Math.max(0, st.read ?? 0)), flows = n && n.c === c && !n.b.ask && !n.b.near && !b.near && n.b.t > b.t + 0.5 && n.b.from === undefined; let r = far > 0.001 ? clamp(far / left, 0.35, far > 16 ? 5 : 1.5) : 0; if (!flows) r = Math.min(r, far * 1.6 + 0.03);
  here.rate += (r - here.rate) * (1 - Math.exp(-dt * 2.2)); const was = here.t; here.t = Math.min(Math.max(b.t, here.t), here.t + here.rate * dt); return here.t > was + 1e-5;
}
function step(dt) {
  const { c, b } = at(), st = here.st, go = here.on && !here.held; let live = false;
  if (go) {
    hands = Math.max(0, hands - dt);
    if (!st.begun) { st.age += dt; if (st.age >= st.lead) st.begin(); }
    else {
      // Words first. Until there's been time to read them the picture only drifts, and then it acts them out.
      st.sc.age += dt; st.been = (st.been ?? 0) + dt; if (st.read > 0) st.read -= dt; else { st.age += dt; if (st.answered) st.since += dt; } st.k = st.T ? Math.min(1, st.age / st.T) : 0; live = c.ride && ride(dt);
      if (st.then && st.age >= st.then.at) st.then = null;
      if (!here.wait && st.T && !(st.read > 0) && st.age >= st.T && hands <= 0 && (!c.ride || b.t - here.t < 0.06 || (ALL[here.i + 1]?.c === c && !ALL[here.i + 1].b.ask && b.t - here.t < 0.4))) { if (mine.wait && ALL[here.i + 1]) { here.wait = "go"; bar(); } else { onward(); return step(0); } }
    }
    beat -= dt; if (beat < 0) { beat = c.ride ? 1.05 : 6; if (live) sound.play("beat"); }
  }
  now.flash = 0;
  const X = at(), S = here.st; paint(dt, (d) => (!here.on ? titleScene() : X.b.see ? X.b.see(d, S) : X.c.scene(here.t, d, live, S)), X.c.ride && here.on ? 0.3 : 0.4);
  if (here.on) tool?.frame?.(dt, S, X.b.run);
  const fl = calm ? 0 : now.flash * 0.3; if (fl !== here.flash) $("flash").style.opacity = here.flash = fl; sound.rush(go && live ? now.rush : 0);
}
let before = 0, pace = 16.7, owed = 0, slow = 16.7, count = 0, first = null;
function frame(ms) {
  requestAnimationFrame(frame); const real = ms - before; if (real < 10) return; // A screen that refreshes 120 times a second gets every other one, which is steadier than now and then missing one.
  before = ms; if (document.hidden || window.lesson?.held) { owed = 0; return; }
  // Frames never come quite evenly. The journey moves on by the usual gap between them, and makes up any difference a little at a time.
  if (real > 120) { owed = 0; } else { pace += (real - pace) * 0.1; owed = clamp(owed + real - pace, -60, 60); }
  const more = owed * 0.06; owed -= more; const dt = Math.min(0.05, (pace + more) / 1000);
  // If the phone can't keep up, it draws fewer dots rather than fewer frames.
  if (real < 1000) slow += (Math.min(real, 200) - slow) * 0.06;
  if (++count > (slow > 60 ? 12 : here.on ? 75 : 30) && !calmly() && first !== "left") {
    if (slow > 20 && size.sharp > 0.8) { first ??= { sharp: size.sharp, slow }; size.sharp = Math.max(0.8, size.sharp * 0.86); count = 0; fit(); }
    // Some phones only draw 30 a second to save power. Fewer dots don't help there, so it goes back to as sharp as it was.
    else if (slow > 20 && slow < 60 && first && slow > first.slow * 0.9) { size.sharp = first.sharp; first = "left"; fit(); }
  }
  step(dt); float(dt); render();
}
/** Goes through every picture once before the start, so that whatever each of them has to build is built by then. */
async function warm(tell) {
  let since = performance.now();
  for (const [i, { b, c, s }] of ALL.entries()) {
    if (!b.see && !c.scene) continue; s.warm ??= { age: 0 };
    const st = { age: 0, k: 0, since: 0, sc: s.warm, b, lead: 0, begun: true, T: 6, answered: false }, go = () => { try { paint(1 / 60, (d) => (b.see ? b.see(d, st) : c.scene(b.t, d, false, st))); } catch (e) { console.warn(e); } };
    try { b.start?.(st); } catch {} go(); for (const k of [0.5, 1, 1.6]) { st.age = st.sc.age = 6 * k; st.k = Math.min(1, k); go(); } if (b.ask) { st.answered = true; st.then = { at: 0.9 }; st.since = 1; go(); st.then = null; for (st.age = 4; st.age < 20; st.age *= 2) { st.since = st.age; go(); } }
    if (performance.now() - since > 14) { tell(i / ALL.length); await new Promise((f) => setTimeout(f)); since = performance.now(); }
  }
  for (const s of CHAPTERS.flatMap((c) => c.scenes)) delete s.warm; fresh();
}
function begin(i) { const first = !here.on; if (first) { sound.begin(); wake(); } here.held = false; enter(i, { jump: !first }); if (first) { here.on = true; document.body.classList.add("on"); $("title").classList.add("gone"); $("title").inert = true; $("bar").hidden = $("foot").hidden = false; enter(i); } }
/** Keeps the screen from going dark while you watch. */
let lock, film;
async function wake() { try { lock = await navigator.wakeLock?.request("screen"); if (lock) return; } catch {} try { film ??= Object.assign(document.createElement("video"), { src: WAKE, loop: true, playsInline: true }); film.style.cssText = "position:fixed;width:2px;height:2px;opacity:.01;pointer-events:none"; document.body.append(film); await film.play(); } catch {} }
const full = (on) => { try { (on ? document.documentElement.requestFullscreen({ navigationUI: "hide" }) : document.exitFullscreen())?.catch(() => {}); } catch {} };
const find = (id) => ALL.findIndex((x) => x.id === id || x.key === id);

$("go").onclick = () => { if (matchMedia("(pointer: coarse)").matches) full(true); const k = find(mine.at); begin(k > 0 && k < ALL.length - 2 ? k : 0); };
const quiet = (on) => { const b = $("mute"); b.setAttribute("aria-pressed", on); b.setAttribute("aria-label", on ? "Turn sound on" : "Turn sound off"); sound.mute(on); };
$("mute").onclick = () => { mine.mute = !mine.mute; save(); quiet(mine.mute); };
quiet(mine.mute);
addEventListener("resize", () => { fit(); lift(); });
addEventListener("keydown", (e) => {
  if (e.key === "Escape") { if (!$("contents").hidden) contents(false); else shutFact(); return; }
  if (!here.on || !$("contents").hidden || !$("fact").hidden) return;
  if (e.key === "ArrowRight") $("next").click(); else if (e.key === "ArrowLeft") $("back").click(); else if (e.key === " " && e.target.tagName !== "BUTTON") { e.preventDefault(); if (!$("play").classList.contains("rest")) $("play").click(); }
});
addEventListener("hashchange", () => { const k = find(location.hash.slice(1)); if (k >= 0 && here.on && ALL[k].s !== at().s) enter(k, { jump: true }); });
document.addEventListener("visibilitychange", () => { if (!here.on) return; if (document.hidden) { here.away = !here.held; hold(true); } else if (here.away && $("contents").hidden && $("fact").hidden) hold(false); sound.hold(document.hidden); });

try {
  const got = (k) => $("go").style.setProperty("--got", k); await load((k) => got(k * 0.5)); await warm((k) => got(0.5 + k * 0.3)); await ready((k) => got(0.8 + k * 0.2)); lift(); now.lift = now.liftTo; now.slide = now.slideTo; $("go").disabled = false;
  const k = find(location.hash.slice(1)); if (k > 0) mine.at = ALL[k].id; const back = find(mine.at), on = back > 0 && back < ALL.length - 2; $("wait").textContent = on ? "Carry on" : "Start"; if (on) $("lead").textContent = `You’re in chapter ${ALL[back].ci + 1}: ${ALL[back].c.name.replace(/^(The|One|A|Inside|When) /, (x) => x.toLowerCase())}.`;
  window.lesson = { gl, cam, size, fit, here, ALL, CHAPTERS, enter, begin, step, float, render, now, pick, w, held: false, contents, onward, hold, answer, at, showFact };
  requestAnimationFrame(frame); void keepJourney(true);
} catch (e) { console.warn(e); $("wait").textContent = navigator.onLine ? "This didn’t load" : "No signal"; $("lead").textContent = navigator.onLine ? "Close it and open it again." : "It needs a connection the first time. After that, it works without one."; }
