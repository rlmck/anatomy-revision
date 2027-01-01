import { G } from "./geo.mjs"; import { cut } from "./slice.mjs"; import fs from "node:fs";
const Y=+(process.argv[2]??1.66),S=.00025,X0=-.08,Z0=-.115,NX=640,NZ=900,N=NX*NZ;
// each closed piece of the cortex, cut at Y, filled by parity
const pieces=(n)=>{const g=G[n],key=new Map(),w=new Int32Array(g.v),par=[];const find=a=>{while(par[a]!==a)a=par[a]=par[par[a]];return a};for(let i=0;i<g.v;i++){const k=[0,1,2].map(c=>Math.round(g.pos[i*3+c]*2e4)).join();if(!key.has(k)){key.set(k,key.size);par.push(par.length)}w[i]=key.get(k)}for(let i=0;i<g.idx.length;i+=3){const a=find(w[g.idx[i]]);par[find(w[g.idx[i+1]])]=a;par[find(w[g.idx[i+2]])]=find(a)}const segs=new Map();for(let i=0;i<g.idx.length;i+=3){const t=[0,1,2].map(k=>{const j=g.idx[i+k]*3;return[g.pos[j],g.pos[j+1]+1.3e-7,g.pos[j+2]]}),q=[];for(let k=0;k<3;k++){const a=t[k],b=t[(k+1)%3];if((a[1]-Y)*(b[1]-Y)<0){const f=(Y-a[1])/(b[1]-a[1]);q.push([a[0]+(b[0]-a[0])*f,a[2]+(b[2]-a[2])*f])}}if(q.length===2){const r=find(w[g.idx[i]]);if(!segs.has(r))segs.set(r,[]);segs.get(r).push(q)}}return[...segs.values()]};
const fill=(m,segs)=>{for(let z=0;z<NZ;z++){const zz=Z0+(z+.5)*S,xs=[];for(const[a,b]of segs)if((a[1]>zz)!==(b[1]>zz))xs.push(a[0]+(b[0]-a[0])*(zz-a[1])/(b[1]-a[1]));xs.sort((p,q)=>p-q);for(let i=0;i+1<xs.length;i+=2)for(let x=Math.max(0,Math.ceil((xs[i]-X0)/S-.5));x<NX&&X0+(x+.5)*S<xs[i+1];x++)m[z*NX+x]=1}};
export const rib=new Uint8Array(N);for(const n of["frontal","parietal","temporal","occipital","motor","sensory","deep"])for(const s of pieces(n))fill(rib,s);
const sk=new Uint8Array(N);for(const[a,b]of cut("skull",1,Y)){const n=Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/S*2)+1;for(let i=0;i<=n;i++){const x=Math.round((a[0]+(b[0]-a[0])*i/n-X0)/S),z=Math.round((a[2]+(b[2]-a[2])*i/n-Z0)/S);for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++)sk[(z+v)*NX+x+u]=1}}
const flood=(ok,seeds)=>{const o=new Uint8Array(N),q=[];for(const i of seeds)if(ok(i)&&!o[i])o[i]=1,q.push(i);while(q.length){const i=q.pop(),x=i%NX;for(const j of[x?i-1:-1,x<NX-1?i+1:-1,i-NX,i+NX])if(j>=0&&j<N&&!o[j]&&ok(j))o[j]=1,q.push(j)}return o};
export const dist=(m)=>{const d=new Float32Array(N).fill(1e6);for(let i=0;i<N;i++)if(m[i])d[i]=0;const W=[[-1,0,1],[0,-1,1],[-1,-1,1.4142],[1,-1,1.4142],[-2,-1,2.2361],[2,-1,2.2361],[-1,-2,2.2361],[1,-2,2.2361]];for(const s of[1,-1])for(let c=0;c<N;c++){const i=s>0?c:N-1-c,x=i%NX,z=i/NX|0;for(const[u,v,w]of W){const a=x+u*s,b=z+v*s;if(a>=0&&a<NX&&b>=0&&b<NZ)d[i]=Math.min(d[i],d[b*NX+a]+w)}}return d.map(v=>v*S)};
export const outSk=flood(i=>!sk[i],[0]),inSk=flood(i=>!sk[i],[Math.round((.03-X0)/S)+Math.round((0-Z0)/S)*NX]);
export const deep=dist(inSk.map(v=>1-v)); // how far inside the skull
export const fromRib=dist(rib),gap=.0011;
const open=i=>inSk[i]&&!rib[i],all=[...Array(N).keys()];
const o1=flood(i=>open(i)&&(fromRib[i]>gap||deep[i]<.0012),all.filter(i=>inSk[i]&&deep[i]>.0002&&deep[i]<.0006)),w1=flood(i=>open(i)&&fromRib[i]>gap&&!o1[i],[.036,-.036].flatMap(x=>[-.05,-.03,0,.03].map(z=>Math.round((x-X0)/S)+Math.round((z-Z0)/S)*NX)));
// what's left goes to whichever it's nearer, walking round the cortex
const own=new Uint8Array(N);let front=[];for(let i=0;i<N;i++){if(o1[i])own[i]=1,front.push(i);else if(w1[i])own[i]=2,front.push(i)}
while(front.length){const nx=[];for(const i of front)for(const j of[i-1,i+1,i-NX,i+NX])if(!own[j]&&open(j))own[j]=own[i],nx.push(j);front=nx}
export const fluid=own.map(v=>v===1?1:0);
export const P={S,X0,Z0,NX,NZ,N,Y};
if(process.argv[1].endsWith("fill.mjs")){const buf=Buffer.alloc(N*3);for(let i=0;i<N;i++)buf.set(outSk[i]?[20,20,30]:!inSk[i]?[170,165,150]:rib[i]?[200,120,120]:fluid[i]?(deep[i]<.0005?[200,80,200]:deep[i]<.0012?[40,40,80]:[90,170,230]):[240,225,205],i*3);fs.writeFileSync(process.argv[3],Buffer.concat([Buffer.from(`P6 ${NX} ${NZ} 255\n`),buf]))}
