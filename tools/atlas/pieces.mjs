// Lists what the 3D model calls each piece of a structure that's drawn in several, in the order the app's files have them.
// The atlas uses the names to colour and label the parts (src/atlas/parts.ts). Run it after pack.mjs.
//   node tools/atlas/pieces.mjs <parts.json>
import { readFileSync, writeFileSync } from "node:fs";

const { structures } = JSON.parse(readFileSync(process.argv[2], "utf8"));
const data = JSON.parse(readFileSync("src/atlas/structures.json", "utf8"));
const out = {};
for (const [pack, [file]] of Object.entries(data.files)) {
  const buf = readFileSync(`public/atlas/${file}`);
  const { pieces } = JSON.parse(buf.subarray(4, 4 + buf.readUInt32LE(0)));
  for (const { id, objects } of structures.filter((s) => s.pack === pack)) {
    // One of a pair comes before anything in the midline, as in pack.mjs.
    const names = [...objects].sort((a, b) => b.endsWith(".r") - a.endsWith(".r")).map((n) => n.replace(/\.r$/, ""));
    const have = pieces.filter(([s, role]) => !role && data.structures[s].id === id).length;
    if (have !== names.length) throw new Error(`${pack} ${id}: ${names.length} names for ${have} pieces`);
    if (names.length > 1) (out[pack] ??= {})[id] = names;
  }
}
writeFileSync("src/atlas/pieces.json", `{\n${Object.entries(out).map(([p, all]) => `"${p}": {\n${Object.entries(all).map(([id, n]) => `${JSON.stringify(id)}: ${JSON.stringify(n)}`).join(",\n")}\n}`).join(",\n")}\n}\n`);
