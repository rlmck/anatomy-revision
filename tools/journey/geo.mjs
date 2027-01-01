import { createRequire } from "node:module"; import fs from "node:fs";
const need=createRequire(process.cwd() + "/package.json"); const { MeshoptDecoder:M } = await import(need.resolve("meshoptimizer")); await M.ready;
const buf=fs.readFileSync("public/atlas/"+JSON.parse(fs.readFileSync("src/journey/file.json")).file); const n=buf.readUInt32LE(0), parts=JSON.parse(buf.subarray(4,4+n)); let at=4+n;
export const G={};
for(const p of parts){const raw=new Uint8Array(p.v*12),idx=new Uint32Array(p.i);M.decodeVertexBuffer(raw,p.v,12,new Uint8Array(buf.subarray(at,at+=p.bytes[0])));M.decodeIndexBuffer(new Uint8Array(idx.buffer),p.i,4,new Uint8Array(buf.subarray(at,at+=p.bytes[1])));const u=new Uint16Array(raw.buffer),pos=new Float32Array(p.v*3),fold=new Float32Array(p.v);for(let i=0;i<p.v;i++){for(let k=0;k<3;k++)pos[i*3+k]=p.lo[k]+u[i*6+k]/65535*p.size;fold[i]=raw[i*12+11]/255}G[p.name]={pos,idx,fold,v:p.v}}
export const box=(g,f=()=>true)=>{const lo=[9,9,9],hi=[-9,-9,-9];for(let i=0;i<g.v;i++){const q=[0,1,2].map(k=>g.pos[i*3+k]);if(!f(q))continue;q.forEach((v,k)=>{lo[k]=Math.min(lo[k],v);hi[k]=Math.max(hi[k],v)})}return[lo,hi].map(a=>a.map(v=>+v.toFixed(4)))};
