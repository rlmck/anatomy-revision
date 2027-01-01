// node tools/journey/smooth.mjs <chapter[:part/parts]…>   plays chapters frame by frame and lists every moment that isn't smooth:
//   made: something was built or sent to the graphics chip mid-journey, which makes a phone stutter
//   slow: this frame's own sums took far longer than the rest (in ms)
//   jerk: the view changed speed or direction all at once (one picture melting into another isn't one)
//   jump: the picture changed far more in this frame than in the ones around it
import { open } from "./open.mjs";
const one = async (which) => {
  const [id, part = "1/1"] = which.split(":");
  const { p, bad, shut } = await open(412, 915);
  const out = await p.evaluate(async ([id, part]) => {
    const l = window.lesson, log = [], nap = (ms) => new Promise((f) => setTimeout(f, ms)), DT = 1 / 30; l.size.sharp = l.size.full = 0.25; l.fit();
    const c2 = Object.assign(document.createElement("canvas"), { width: 52, height: 114 }), g2 = c2.getContext("2d", { willReadFrequently: true }), view = document.getElementById("view");
    const F = []; let was = null, px = null, made = l.gl.info.programs.length + l.gl.info.memory.geometries + l.gl.info.memory.textures; const [nth, of] = part.split("/"), all = l.ALL.map((x, i) => [x, i]).filter(([x]) => x.c.id === id), from = all[Math.round((all.length * (nth - 1)) / of)][1], to = all[Math.round((all.length * nth) / of) - 1][1]; l.begin(from); let n = 0, asked = 0, line = null, cost = 0;
    while (n++ < 30 * 60 * 14) {
      const x = l.at(), st = l.here.st; if (l.here.i > to) break;
      const t0 = performance.now(); l.step(DT); l.float(DT); const ms = performance.now() - t0; cost += ms;
      let diff = 0; if (n % 2) { l.render(DT); g2.drawImage(view, 0, 0, 52, 114); } const d = n % 2 ? g2.getImageData(0, 0, 52, 114).data : px; if (px && n % 2) for (let i = 0; i < d.length; i += 4) diff += Math.abs(d[i] - px[i]) + Math.abs(d[i + 1] - px[i + 1]) + Math.abs(d[i + 2] - px[i + 2]); px = d; diff /= 52 * 114 * 3;
      const s = l.now.shot, q = l.cam.quaternion, v = was && { a: 2 * Math.acos(Math.min(1, Math.abs(was.q.dot(q)))) / DT, x: s.at.clone().sub(was.at).divideScalar(s.d * DT), z: Math.log(s.d / was.d) / DT };
      const m = l.gl.info.programs.length + l.gl.info.memory.geometries + l.gl.info.memory.textures;
      F.push({ id: l.at().id, age: +(l.here.st.age ?? 0).toFixed(2), ms, diff, v, made: m - made, cuts: l.now.cuts, ans: !!l.here.st.answered }); made = m; was = { q: q.clone(), at: s.at.clone(), d: s.d };
      if (l.here.wait === "ask" && !l.here.st.answered && l.here.st.age > 1.5) { const a = l.at().b.ask; l.answer(a.right); await nap(1050); }
      else if (l.here.wait === "find") { await nap(3); const s2 = l.here.st; if (s2.n >= 0 && !s2.over && n % 20 === 0) s2.hit?.(l.at().b.find[s2.n]?.[1]); if (n % 30 === 0) await nap(300); }
      else if (l.here.wait === "toy") { if (n % 10 === 0) { document.querySelector("#toy button")?.click(); await nap(5); } }
      else if (l.here.wait === "go") document.getElementById("play").click(); else if (l.here.wait === "end") break;
      if (l.here.st !== line) { line = l.here.st; await nap(0); }
    }
    const say = (i, kind, much) => log.push(`${F[i].id}${F[i].ans ? "+" : ""} ${F[i].age}s ${kind} ${much}`), mid = (a) => a.sort((x, y) => x - y)[a.length >> 1];
    for (let i = 8; i < F.length - 8; i++) {
      const f = F[i]; if (f.made > 0) say(i, "made", f.made); if (f.ms > 14) say(i, "slow", f.ms.toFixed(0));
      const u = F[i - 1].v, v = f.v; if (u && v && F[i].cuts === F[i - 2].cuts) { const j = Math.abs(v.a - u.a) * 1.2 + v.x.distanceTo(u.x) + Math.abs(v.z - u.z); if (j > 0.25) say(i, "jerk", j.toFixed(2)); }
      const near = mid(F.slice(i - 7, i + 8).filter((_, k) => k % 2 === 1).map((q) => q.diff)); if (f.diff > 1.2 && f.diff > 3.2 * near + 0.5) say(i, "jump", `${f.diff.toFixed(1)} (around it ${near.toFixed(1)})`);
    }
    return { log, frames: F.length, cost: (cost / F.length).toFixed(2) };
  }, [id, part]);
  await shut(); return `== ${which}: ${out.frames} frames, ${out.cost} ms of sums each, ${out.log.length} moments\n${out.log.join("\n")}\n${[...new Set(bad)].join("\n")}`;
};
const ids = process.argv.slice(2); await Promise.all(ids.map(async (id) => console.log(await one(id))));
