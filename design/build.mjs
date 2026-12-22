// Writes the static design pages. Run: node design/build.mjs
// This only exists to keep the artwork in one place while a direction is chosen. It isn't app code.
import { readFileSync, writeFileSync } from "node:fs";
const at = (f) => new URL(f, import.meta.url);
const json = (f) => JSON.parse(readFileSync(at(f), "utf8"));
const cards = json("../content/cards.json");
const card = (id) => cards.find((c) => c.id === id) ?? (() => { throw new Error(`no card ${id}`); })();

/* ---------- artwork ---------- */
const body = json("art/body.json");
const mat = (m) => (m && m.join() !== "1,0,0,1,0,0" ? ` transform="matrix(${m.join(" ")})"` : "");
const defs = () =>
  Object.entries(body.shapes).map(([i, s]) => `<path id="p${i}" d="${s.d}"/>`).join("") +
  Object.entries(body.grads).map(([k, g]) => `<linearGradient id="${k}" gradientUnits="userSpaceOnUse" x1="${g.x1}" y1="${g.y1}" x2="${g.x2}" y2="${g.y2}"${g.t ? ` gradientTransform="matrix(${g.t.join(" ")})"` : ""}>${g.s.map(([o, a]) => `<stop offset="${o}" style="stop-color:var(--tendon);stop-opacity:${a}"/>`).join("")}</linearGradient>`).join("") +
  Object.entries(body.clips).map(([k, c]) => `<clipPath id="${k}"><path d="${c.d}"${mat(c.t)}/></clipPath>`).join("");
const LINE = { mu: "--line", ln: "--line", te: "--line-soft", bo: "--line-soft", sk: "--line-soft", ot: "--line-soft" };
function figure(view) {
  return body.inst.filter((x) => x[2] === view).map(([i, side, , m]) => {
    const s = body.shapes[i];
    const st = `stroke="var(${LINE[s.t]})"`;
    const clip = s.c ? ` clip-path="url(#${s.c})"` : "";
    if (s.t === "ln") return `<use href="#p${i}" fill="none" ${st}${mat(m)}/>`;
    const flat = { te: "var(--tendon)", bo: "var(--bone)", sk: "var(--skin)", ot: "var(--tendon)" }[s.t];
    const fill = flat ?? `var(--s${i}${side},var(--s${i},var(--r-${s.r},var(--rest))))`;
    if (s.g && s.t === "mu") return `<g${mat(m)}${clip}><use href="#p${i}" style="fill:${fill}"/><use href="#p${i}" fill="url(#${s.g})" ${st}/></g>`;
    return `<use href="#p${i}" style="fill:${fill}" ${st}${mat(m)}${clip}/>`;
  }).join("");
}
function inset(name) {
  const a = json(`art/${name}.json`);
  const out = a.p.map((p) => {
    let fill = p.fill, st = p.st === "none" ? "none" : "var(--line)", sw = p.sw;
    if (name === "brain") {
      const lobe = { 0: "parietal", 1: "frontal", 3: "cerebellum", 4: "temporal", 5: "occipital" }[p.i];
      fill = lobe ? `var(--${lobe},var(--rest))` : p.i === 2 ? "var(--rest)" : fill === "none" ? "none" : "var(--line)";
      sw = p.sw * 1.6;
    }
    if (name === "heart") {
      const [r, , b] = fill.match(/\d+/g).map(Number);
      fill = p.i === 20 ? "var(--heart-wall,var(--rest))" : p.i >= 15 && p.i <= 18 ? "var(--bone)" : b > r ? "var(--vein)" : r > b + 40 && r < 235 ? "var(--artery)" : "var(--heart,var(--artery))";
      if (p.i === 8 || p.i === 11 || p.i === 6) fill = "var(--heart-wall,var(--rest))";
      sw = 2;
    }
    if (name === "lungs") {
      fill = { "rgb(230, 230, 230)": "var(--bone)", "rgb(227, 183, 184)": "var(--lung,var(--rest))", "rgb(238, 211, 213)": "var(--airway,var(--bone))", "rgb(153, 153, 153)": "var(--line-soft)", none: "none" }[p.fill] ?? "var(--line)";
      if (st !== "none") st = "var(--line-soft)";
    }
    return `<path d="${p.d}"${mat(p.m)} style="fill:${fill};stroke:${st}" stroke-width="${sw}"/>`;
  }).join("");
  return `<symbol id="${name}" viewBox="${a.vb}">${out}</symbol>`;
}
const sprite = (parts) => `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${defs()}
${parts.map((p) => (p === "front" ? `<g id="front" style="stroke-width:var(--sw,.5)">${figure("f")}</g>` : p === "back" ? `<g id="back" style="stroke-width:var(--sw,.5)">${figure("b")}</g>` : inset(p))).join("\n")}</defs></svg>`;
const FRONT = "8.9 11 186 337", BACK = "222.2 11 186 337";
const fig = (view, vb, cls = "", attr = "") => `<svg class="fig ${cls}" viewBox="${vb}" ${attr}><use href="#${view}"/></svg>`;
// Lying figures: rotate a quarter turn so the head is on the left.
const lying = (view, vb, attr) => { const [x, y, w, h] = vb.split(" ").map(Number); return `<svg class="fig lying" viewBox="0 0 ${h} ${w}" ${attr}><g transform="translate(${-y} ${x + w}) rotate(-90)"><use href="#${view}"/></g></svg>`; };
const ins = (n, attr = "") => `<svg class="inset" viewBox="${json(`art/${n}.json`).vb}" ${attr}><use href="#${n}"/></svg>`;

/* ---------- sample progress, the same in both directions ---------- */
const REGIONS = {
  shoulder: ["Shoulder", 15, 18], arm: ["Elbow, forearm and hand", 14, 39], trunk: ["Spine and trunk", 16, 30],
  hip: ["Hip and thigh", 21, 39], knee: ["Knee", 8, 18], ankle: ["Ankle and foot", 2, 15],
  brain: ["Brain", 17, 36], heart: ["Heart", 19, 33], lungs: ["Lungs and airways", 6, 31],
};
const TOPICS = [
  ["Plexuses and peripheral nerves", 48, 23], ["Elbow, forearm and hand", 56, 32], ["Lung volumes and spirometry", 60, 10],
  ["Knee", 71, 28], ["Brain", 78, 41], ["Heart structure", 86, 37], ["Shoulder", 92, 52], ["Ankle and foot", null, 3],
];
const word = (p) => (p < 60 ? "Needs work" : p < 85 ? "Getting there" : "Strong");
const MISSED = [["neuro:musculocutaneous-nerve", 4, 6], ["msk:supinator", 3, 5], ["msk:lumbricals", 3, 6], ["msk:popliteus", 2, 4]];
const SESSION = [["18 reviews", "Cards you've met before"], ["6 new cards", "Knee and forearm"], ["Sort it", "Flexor or extensor?"], ["A case", "A shoulder injury at rugby"]];
const POINTS = { // root coordinates on the back view, checked against OpenStax fig. 11.5
  trapezius: ["Trapezius", 336.5, 72.5], spine: ["Spine of scapula", 345, 80.6], deltoid: ["Deltoid", 354, 92], infraspinatus: ["Infraspinatus", 338.4, 96.6],
  rhomboid: ["Rhomboid major", 330.7, 98.6], teresmajor: ["Teres major", 343, 104.4], lat: ["Latissimus dorsi", 337, 122], long: ["Triceps, long head", 350.4, 119], lateral: ["Triceps, lateral head", 360.4, 120],
};
const DELTOID_TABLE = [["Origin", "Lateral third of the clavicle, acromion and spine of the scapula", "bone"], ["Insertion", "Deltoid tuberosity of the humerus", "bone"], ["Action", "Abducts the arm; front fibres flex it, back fibres extend it", "muscle"], ["Nerve", "Axillary nerve, C5 and C6", "nerve"]];

/* ---------- shared page shell ---------- */
const tick = `<svg class="ico" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const cross = `<svg class="ico" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>`;
const flag = `<svg class="ico" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 18V3h10l-2.5 3.5L15 10H5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>`;
const SCRIPT = `<script>
const q=new URLSearchParams(location.search),t=q.get("theme")||(matchMedia("(prefers-color-scheme:dark)").matches?"dark":"light");
document.documentElement.dataset.theme=t;
if(q.get("theme"))addEventListener("DOMContentLoaded",()=>document.querySelectorAll("a[href$='.html']").forEach(a=>a.href+="?theme="+t));
// Leader lines: from a label to a point given in the artwork's own coordinates.
function leaders(){document.querySelectorAll(".plate").forEach(p=>{const o=p.querySelector(".leaders");if(!o)return;const b=p.getBoundingClientRect();o.setAttribute("viewBox","0 0 "+b.width+" "+b.height);
o.innerHTML=[...p.querySelectorAll("[data-to]")].map(l=>{const r=l.getBoundingClientRect();if(!r.width)return"";const [f,x,y]=l.dataset.to.split(",");const s=p.querySelector("[data-fig="+f+"]");const m=s.getScreenCTM(),q=new DOMPoint(+x,+y).matrixTransform(m);
const X=q.x-b.x,Y=q.y-b.y,L=r.x-b.x,R=L+r.width,T=r.y-b.y,B=T+r.height,a=l.dataset.a||(X>R?"r":X<L?"l":Y>B?"b":"t"),g=l.dataset.c?10:5;
const s0=a=="r"?[R+g,T+Math.min(r.height/2,13)]:a=="l"?[L-g,T+Math.min(r.height/2,13)]:a=="b"?[(L+R)/2,B+2]:[(L+R)/2,T-2];
return '<g class="'+(l.dataset.c||"")+'"><line x1="'+s0[0]+'" y1="'+s0[1]+'" x2="'+X+'" y2="'+Y+'"/><circle cx="'+X+'" cy="'+Y+'" r="'+(l.dataset.c?4.5:2.6)+'"/></g>'}).join("")})}
addEventListener("load",leaders);addEventListener("resize",leaders);document.fonts&&document.fonts.ready.then(leaders);
</script>`;
const page = (dir, file, title, main, parts, extra = "") => writeFileSync(at(`${dir}/${file}.html`), `<!DOCTYPE html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex"><title>${title}</title>
${SCRIPT}<link rel="stylesheet" href="style.css"></head><body class="${file}">
${sprite(parts)}
${main}
${extra}</body></html>`);
const nav = (on) => `<nav aria-label="Main">${[["home", "Today"], ["label", "Practise"], ["progress", "Progress"]].map(([f, n]) => `<a href="${f}.html"${f === on ? ' aria-current="page"' : ""}>${n}</a>`).join("")}</nav>`;
const quizScript = (right, name) => `<script>
document.querySelectorAll("[data-pick]").forEach(b=>b.onclick=()=>{const ok=b.dataset.pick=="${right}";document.body.classList.add("answered",ok?"right":"wrong");
document.querySelectorAll("[data-pick]").forEach(o=>{o.disabled=true;if(o.dataset.pick=="${right}")o.classList.add("is-right");else if(o==b)o.classList.add("is-wrong")});
const v=document.getElementById("verdict");v.hidden=false;v.querySelector("h2").innerHTML=ok?${JSON.stringify(tick)}+"Correct":${JSON.stringify(cross)}+"Not quite. It's ${name.toLowerCase()}.";dispatchEvent(new Event("resize"))});
addEventListener("keydown",e=>{const b=document.querySelectorAll("[data-pick]")[+e.key-1];if(b&&!b.disabled)b.click()});
</script>`;

const infra = card("msk:infraspinatus"), delt = card("msk:deltoid");
const SHORT = { arm: "Arm and hand", trunk: "Trunk" };
const lab = (k, to, y, a) => { const [n, l, t] = REGIONS[k]; return `<a class="lab" href="label.html" data-to="${to}" data-a="${a}" style="top:${y}%"><b>${SHORT[k] ?? n}</b><span>${l} of ${t}</span></a>`; };

/* ---------- direction A: Plate ---------- */
// Muscles fill in one at a time, as each card is learnt.
const LEARNT_A = [156, 167, 72, 140, 139, 137, 79, 82, 86, 153, 154, 91, 92, 93, 94, 71, 133, 132, 22, 25, 32, 125, 126, 14].map((i) => `--s${i}:var(--muscle)`).join(";");
const plateA = (labels) => `<section class="plate" aria-label="Body map" style="${LEARNT_A}">
${fig("front", FRONT, "f", 'data-fig="f" role="img" aria-label="Front view. Muscles fill in as they are learnt."')}${fig("back", BACK, "k", 'data-fig="k" role="img" aria-label="Back view"')}
${labels}<svg class="leaders" aria-hidden="true"></svg></section>`;
const mapLabels = `<div class="labs">${[lab("shoulder", "k,281,86", 0, "r"), lab("arm", "f,165,139", 14.2, "l"), lab("trunk", "f,129,126", 28.4, "l"), lab("hip", "k,288,188", 59.5, "r"), lab("knee", "f,115,245", 73, "l"), lab("ankle", "k,302,312", 86.5, "r")].join("")}</div>`;
const insetsA = `<section class="insets" aria-label="Organs">
<a href="label.html" style="--frontal:var(--nerve);--parietal:var(--nerve)">${ins("brain")}<b>${REGIONS.brain[0]}</b><span>17 of 36</span></a>
<a href="label.html" style="--heart-wall:var(--muscle)">${ins("heart")}<b>${REGIONS.heart[0]}</b><span>19 of 33</span></a>
<a href="label.html" style="--airway:var(--lung-on)">${ins("lungs")}<b>${REGIONS.lungs[0]}</b><span>6 of 31</span></a></section>`;
page("a", "home", "Today, direction A", `<header class="top"><strong>Anatomy</strong>${nav("home")}</header>
<main><section class="session"><h1>Today's session</h1><p class="lede">About 15 minutes, already mixed.</p>
<ol class="list">${SESSION.map(([a, b]) => `<li><i></i><b>${a}</b><span>${b}</span></li>`).join("")}</ol>
<div class="go"><a class="btn" href="card.html">Start today's session</a></div>
<p class="course"><b>20 days to 11 January, and you're on course.</b> You know 134 of the 300 core cards. Six new ones a day covers the rest by 9 January.</p></section>
${plateA(mapLabels)}${insetsA}</main>`, ["front", "back", "brain", "heart", "lungs"]);

const bar = (n, of, what) => `<header class="run"><a href="home.html" class="quit" aria-label="Stop for now">${cross}<span>Stop for now</span></a><div class="track" role="img" aria-label="${what} ${n} of ${of}"><i style="width:${(n / of) * 100}%"></i></div><span class="count">${n} of ${of}</span></header>`;
const table = `<table>${DELTOID_TABLE.map(([a, b, t]) => `<tr class="${t}"><th scope="row">${a}</th><td>${b}</td></tr>`).join("")}</table>`;
const rate = `<div class="rate"><button class="no">${cross}Didn't know<kbd>1</kbd></button><button class="yes">${tick}Knew it<kbd>2</kbd></button></div>`;
page("a", "card", "Flashcard answer, direction A", `${bar(7, 24, "Card")}
<main class="plate" style="--s156m:var(--muscle)"><div class="art">${fig("back", "252 46 74 96", "zoom", 'data-fig="k" role="img" aria-label="Back view of the left shoulder with deltoid filled in"')}</div>
<svg class="leaders" aria-hidden="true"></svg>
<article><h1><span data-to="k,272,90" data-a="r" data-c="main">${delt.term}</span></h1><p class="q">${delt.definition}</p>
<p class="ex">${delt.explanation}</p>${table}</article>
<footer>${rate}<button class="flag">${flag}Flag this card</button></footer></main>`, ["back"]);

const labA = (k, x, y, a, state) => `<span class="lab ${state}" data-to="k,${POINTS[k][1]},${POINTS[k][2]}" data-a="${a}"${state === "ask" ? ' data-c="main"' : ""} style="left:${x}%;top:${y}%">${state === "done" ? POINTS[k][0] : state === "ask" ? `<b class="qm">?</b><b class="name">${POINTS[k][0]}</b>` : "<i>later</i>"}</span>`;
const OPTS = ["Supraspinatus", "Infraspinatus", "Teres major", "Rhomboid major"];
page("a", "label", "Label it, direction A", `${bar(4, 9, "Label")}
<main class="plate"><div class="art">${fig("back", "306 50 76 92", "zoom", 'data-fig="k" role="img" aria-label="Back view of the right shoulder. A line points to the muscle below the spine of the scapula."')}</div><svg class="leaders" aria-hidden="true"></svg>
${labA("trapezius", 3, 13, "r", "done")}${labA("rhomboid", 3, 45, "r", "blank")}${labA("lat", 3, 78, "r", "blank")}${labA("spine", 88, 12, "l", "done")}${labA("deltoid", 88, 28, "l", "done")}${labA("infraspinatus", 88, 45, "l", "ask")}${labA("teresmajor", 88, 58, "l", "blank")}${labA("long", 88, 71, "l", "blank")}${labA("lateral", 88, 84, "l", "blank")}
<section class="ask"><h1>Which muscle is this?</h1><p class="where">Right shoulder, from behind</p>
<div class="opts">${OPTS.map((o, i) => `<button data-pick="${o}"><kbd>${i + 1}</kbd><span>${o}</span>${tick}${cross}</button>`).join("")}</div>
<div id="verdict" role="status" hidden><h2></h2><p>${infra.explanation}</p><a class="btn" href="label.html">Next label</a></div></section></main>`, ["back"], quizScript("Infraspinatus", "Infraspinatus"));

const topicRows = TOPICS.map(([n, p, a]) => `<tr><th scope="row">${n}</th><td class="m">${p === null ? "" : `<span class="meter"><i style="width:${p}%"></i></span>`}</td><td class="w">${p === null ? "Two more answers to rate this" : `${word(p)}<span>${p}%</span>`}</td></tr>`).join("");
const missedRows = MISSED.map(([id, w, n]) => `<li><b>${card(id).term}</b><span>${card(id).definition}</span><em>Missed ${w} of ${n}</em></li>`).join("");
page("a", "progress", "Progress, direction A", `<header class="top"><strong>Anatomy</strong>${nav("progress")}</header>
<main><section class="map"><h1>134 of 300 core cards learnt</h1><p class="lede">Each muscle fills in once you've recalled it on two different days.</p>${plateA(mapLabels)}${insetsA}</section>
<section class="detail"><h2>Strength by topic</h2><table class="topics">${topicRows}</table>
<div class="go"><a class="btn" href="card.html">Practise weak spots</a></div>
<h2>Missed most</h2><ul class="missed">${missedRows}</ul><p class="flags">${flag}2 flagged cards<button>Copy as a list</button></p></section></main>`, ["front", "back", "brain", "heart", "lungs"]);

/* ---------- direction B: Plinth ---------- */
const lvl = (k) => { const p = REGIONS[k][1] / REGIONS[k][2]; return p >= 0.75 ? 4 : p >= 0.5 ? 3 : p >= 0.25 ? 2 : p > 0 ? 1 : 0; };
const LEVELS = Object.keys(REGIONS).slice(0, 6).map((k) => `--r-${k}:var(--m${lvl(k)})`).join(";");
// Positions along the body, as a percentage of head-to-toe length.
const RULER = [["shoulder", 11, 26, "Shoulder"], ["trunk", 26, 43, "Trunk"], ["hip", 43, 64, "Hip and thigh"], ["knee", 64, 76, "Knee"], ["ankle", 76, 99, "Ankle and foot"]];
const ruler = `<div class="ruler">${RULER.map(([k, a, b, n]) => `<a href="label.html" style="left:${a}%;width:${b - a}%"><b>${n}</b><span>${REGIONS[k][1]}/${REGIONS[k][2]}</span></a>`).join("")}</div>`;
const insetsB = `<div class="insets"><a href="label.html" style="--frontal:var(--nerve);--temporal:var(--nerve)">${ins("brain")}<span><b>Brain</b>17/36</span></a><a href="label.html" style="--heart-wall:var(--m3)">${ins("heart")}<span><b>Heart</b>19/33</span></a><a href="label.html" style="--lung:var(--m1)">${ins("lungs")}<span><b>Lungs</b>6/31</span></a></div>`;
const plinth = `<section class="plinth" aria-label="Body map" style="${LEVELS}">
<figure class="supine">${lying("front", FRONT, 'role="img" aria-label="Front of the body, lying face up. Deeper red means more of that region is learnt."')}<figcaption><b>Supine</b> face up</figcaption><a class="armtag" href="label.html"><b>Forearm and hand</b><span>14/39</span></a></figure>${ruler}
<figure class="prone">${lying("back", BACK, 'role="img" aria-label="Back of the body, lying face down"')}<figcaption><b>Prone</b> face down</figcaption></figure>${insetsB}</section>`;
page("b", "home", "Today, direction B", `<header class="top">${nav("home")}</header>
<main>${plinth}<section class="say"><h1>20 days to go. You're on course.</h1><p>You know 134 of the 300 core cards. Six new ones a day covers the rest by 9 January.</p></section>
<section class="today"><ol>${SESSION.map(([a, b]) => `<li><i></i><b>${a}</b><span>${b}</span></li>`).join("")}</ol></section>
<div class="go"><a class="btn" href="card.html"><b>Start today's session</b><span>About 15 minutes</span></a></div></main>`, ["front", "back", "brain", "heart", "lungs"]);

page("b", "card", "Flashcard answer, direction B", `<main style="--s156:var(--m4)">
<div class="art">${fig("back", "303 44 82 96", "zoom", 'preserveAspectRatio="xMidYMid slice" role="img" aria-label="Back view of the right shoulder with deltoid lit"')}${bar(7, 24, "Card")}</div>
<article><h1>${delt.term}</h1><p class="q">${delt.definition}</p><p class="ex">${delt.explanation}</p>${table}
<footer><button class="flag">${flag}Flag this card</button>${rate}</footer></article></main>`, ["back"]);

const TAP = ["trapezius", "spine", "deltoid", "rhomboid", "infraspinatus", "teresmajor", "lat", "long", "lateral"];
page("b", "label", "Label it, direction B", `<main><div class="art plate">${fig("back", "316 60 60 78", "zoom", 'data-fig="k" role="img" aria-label="Back view of the right shoulder with nine numbered structures"')}
${TAP.map((k, i) => `<button class="spot" data-pick="${k}" data-x="${POINTS[k][1]}" data-y="${POINTS[k][2]}" aria-label="Structure ${i + 1}"><span>${i + 1}</span></button>`).join("")}${bar(4, 9, "Label")}</div>
<section class="ask"><p class="where">Right shoulder, from behind</p><h1>Tap infraspinatus</h1><p class="hint">Or press its number.</p>
<div id="verdict" role="status" hidden><h2></h2><p>${infra.explanation}</p><a class="btn" href="label.html"><b>Next label</b></a></div></section></main>`, ["back"], quizScript("infraspinatus", "Infraspinatus") + `<script>
function spots(){const s=document.querySelector("[data-fig=k]"),b=s.parentElement.getBoundingClientRect(),m=s.getScreenCTM();document.querySelectorAll(".spot").forEach(e=>{const p=new DOMPoint(+e.dataset.x,+e.dataset.y).matrixTransform(m);e.style.left=p.x-b.x+"px";e.style.top=p.y-b.y+"px"})}
addEventListener("load",spots);addEventListener("resize",spots);</script>`);

page("b", "progress", "Progress, direction B", `<header class="top">${nav("progress")}</header>
<main>${plinth}<section class="say"><h1>134 of 300 core cards learnt</h1><p>A region deepens as its cards are recalled on two different days.</p><ul class="key"><li><i style="background:var(--m0)"></i>Not started</li><li><i style="background:var(--m1)"></i>Just started</li><li><i style="background:var(--m2)"></i>Under half</li><li><i style="background:var(--m3)"></i>Over half</li><li><i style="background:var(--m4)"></i>Nearly all</li></ul>
<div class="go"><a class="btn" href="card.html"><b>Practise weak spots</b><span>15 cards</span></a></div></section>
<section class="detail"><h2>Strength by topic</h2><table class="topics">${topicRows}</table></section>
<section class="detail"><h2>Missed most</h2><ul class="missed">${missedRows}</ul><p class="flags">${flag}2 flagged cards<button>Copy as a list</button></p></section></main>`, ["front", "back", "brain", "heart", "lungs"]);
console.log("Wrote 8 pages");
