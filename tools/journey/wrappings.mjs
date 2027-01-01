// Draws src/journey/ch/wrappings.json, the head cut across, from the journey's world.   node tools/journey/wrappings.mjs 1.676 src/journey/ch/wrappings.json
import { rib,P,inSk,outSk,deep,dist,fluid } from "./fill.mjs"; import fs from "node:fs";
const {S,X0,Z0,NX,NZ,N,Y}=P;
const blur=(m,r=2)=>{let a=Float32Array.from(m);for(const s of[1,NX])for(let t=0;t<2;t++){const b=new Float32Array(N);for(let i=0;i<N;i++){let v=0;for(let k=-r;k<=r;k++){const j=i+k*s;v+=j>=0&&j<N?a[j]:0}b[i]=v/(2*r+1)}a=b}return a};
// signed fields, so that the edges are smooth
const sd=(m)=>{const a=dist(m),b=dist(m.map(v=>1-v));return blur(a.map((v,i)=>v-b[i]),1)};
const brain0=new Uint8Array(N);for(let i=0;i<N;i++)brain0[i]=inSk[i]&&!fluid[i]&&deep[i]>.0024?1:0;
// specks out
const keep=(m,least)=>{const o=new Uint8Array(N),seen=new Uint8Array(N);for(let s=0;s<N;s++)if(m[s]&&!seen[s]){const q=[s],l=[s];seen[s]=1;while(q.length){const i=q.pop();for(const j of[i-1,i+1,i-NX,i+NX])if(j>=0&&j<N&&m[j]&&!seen[j])seen[j]=1,q.push(j),l.push(j)}if(l.length>least)for(const i of l)o[i]=1}return o};
const brain=keep(brain0,400),holes=keep(brain.map(v=>1-v),400);for(let i=0;i<N;i++)brain[i]=holes[i]?0:1;
const white=keep(brain.map((v,i)=>v&&!rib[i]&&1),250);
const whole0=new Uint8Array(N);for(let i=0;i<N;i++)whole0[i]=rib[i]||(inSk[i]&&!fluid[i])?1:0;const h1=keep(whole0.map(v=>1-v),60),whole=h1.map(v=>1-v);const fr=sd(whole);
const fb=blur(sd(brain),3),fw=blur(sd(white),3),bone=new Uint8Array(N);for(let i=0;i<N;i++)bone[i]=!outSk[i]&&!inSk[i]?1:0;const fo=sd(keep(bone,400));
const fin=blur(deep,4); // from the skull inwards
const SHAPES={bone:i=>fo[i],dura:i=>Math.max(-fin[i]+.0001,fin[i]-.00118),web:i=>Math.max(.0011-fin[i],fin[i]-.00155),fluid:i=>Math.max(.0015-fin[i],-fb[i]),pia:i=>Math.max(fb[i]-.0004,-fb[i]),grey:i=>Math.max(fb[i],-fw[i]),white:i=>fw[i],rind:i=>Math.max(fr[i]-.0001,-fw[i])};
const trace=(f)=>{ // marching squares where f < 0, on the left half only
  const cx=Math.round((0-X0)/S),val=(x,z)=>x<=cx||x>=NX-1||z<=0||z>=NZ-1?.001:f(z*NX+x),next=new Map();const key=(p)=>p[2];
  for(let z=0;z<NZ-1;z++)for(let x=cx;x<NX-1;x++){const v=[val(x,z),val(x+1,z),val(x+1,z+1),val(x,z+1)],c=v.map(q=>q<0),e=[[0,1],[1,2],[2,3],[3,0]],C=[[x,z],[x+1,z],[x+1,z+1],[x,z+1]],cr=[];e.forEach(([a,b])=>{if(c[a]!==c[b]){const k=v[a]/(v[a]-v[b]);const lo=C[a][0]+C[a][1]<C[b][0]+C[b][1]?C[a]:C[b];cr.push([[C[a][0]+(C[b][0]-C[a][0])*k,C[a][1]+(C[b][1]-C[a][1])*k,lo[0]+','+lo[1]+(C[a][0]===C[b][0]?'v':'h')],c[a]])}});
    if(cr.length===2){const[s,t]=cr[0][1]?[cr[1],cr[0]]:[cr[0],cr[1]];next.set(key(s[0]),[s[0],t[0]])}else if(cr.length===4){const k=cr[0][1]?1:0;for(const a of[k,k+2]){const s=cr[a%4],t=cr[(a+1)%4];next.set(key(s[0]),[s[0],t[0]])}}}
  const rings=[];while(next.size){const[k0,[s0]]=next.entries().next().value;const ring=[];let k=k0;while(next.has(k)){const[s,t]=next.get(k);next.delete(k);ring.push(s);k=key(t)}if(ring.length>12)rings.push(ring)}return rings};
const rdp=(p,e)=>{if(p.length<3)return p;const[a,b]=[p[0],p.at(-1)],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1e-9;let m=0,at=0;for(let i=1;i<p.length-1;i++){const d=L<1e-6?Math.hypot(p[i][0]-a[0],p[i][1]-a[1]):Math.abs((b[0]-a[0])*(a[1]-p[i][1])-(a[0]-p[i][0])*(b[1]-a[1]))/L;if(d>m)m=d,at=i}return m>e?[...rdp(p.slice(0,at+1),e).slice(0,-1),...rdp(p.slice(at),e)]:[a,b]};
const area=(r)=>r.reduce((s,p,i)=>{const q=r[(i+1)%r.length];return s+p[0]*q[1]-q[0]*p[1]},0)/2;
const inside=(p,r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++)if((r[i][1]>p[1])!==(r[j][1]>p[1])&&p[0]<(r[j][0]-r[i][0])*(p[1]-r[i][1])/(r[j][1]-r[i][1])+r[i][0])c=!c;return c};
const out={y:Y,shapes:{}};let tot=0;
for(const[n,f]of Object.entries(SHAPES)){const rings=trace(f).map(r=>{const h=r.length>>1;return[...rdp(r.slice(0,h+1),.13).slice(0,-1),...rdp([...r.slice(h),r[0]],.13).slice(0,-1)]}).filter(r=>r.length>3&&Math.abs(area(r))>25);
  // nesting: even depth is an edge, odd a hole in the one just outside it
  const d=rings.map((r,i)=>rings.filter((q,j)=>j!==i&&inside(r[0],q)).length);const polys=[];rings.forEach((r,i)=>{if(d[i]%2===0)polys.push({r,h:rings.filter((q,j)=>d[j]===d[i]+1&&inside(q[0],r))})});
  const enc=r=>r.flatMap(p=>[Math.round((X0+(p[0]+.5)*S)*1e5),Math.round((Z0+(p[1]+.5)*S)*1e5)]);out.shapes[n]=polys.map(p=>[enc(p.r),...p.h.map(enc)]);const c=rings.reduce((s,r)=>s+r.length,0);tot+=c;console.log(n,polys.length,"pieces",c,"points")}
fs.writeFileSync(process.argv[3],JSON.stringify(out));console.log(tot,JSON.stringify(out).length);
