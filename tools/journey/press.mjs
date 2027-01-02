// node tools/journey/press.mjs <from> <to>   presses next and back on each line, once and twice quickly, and says what isn't smooth:
//   jump: the picture changed far more in one frame than in the ones around it. It's drawn small here, so look again at full size before believing one under about 10
//   jerk: the view changed speed or direction all at once
//   empty: nothing to see on the way
// Lines are counted from 0 across all the chapters. About 10 minutes for 50, so run four parts at once.
import { open } from "./open.mjs";
const [from,to]=process.argv.slice(2).map(Number); const {p,bad,shut}=await open(412,915);
const ids=await p.evaluate(()=>window.lesson.ALL.length);
for(let i=from;i<Math.min(to,ids);i++) for(const how of ["next","back","next next","next back"]) {
 const r=await p.evaluate(async([i,how])=>{ const l=window.lesson, DT=1/24, nap=(t)=>new Promise(f=>setTimeout(f,t)), view=document.getElementById("view"); if(l.size.sharp!==0.2){l.size.sharp=l.size.full=0.2; l.fit();}
  const c=(window.__c??=Object.assign(document.createElement("canvas"),{width:52,height:114})), g=c.getContext("2d",{willReadFrequently:true});
  const grab=()=>{ l.render(DT); g.drawImage(view,0,0,52,114); return g.getImageData(0,0,52,76).data; };
  const keys=how.split(" "); if((keys[0]==="next"&&i>=l.ALL.length-1)||(keys[0]==="back"&&!i)) return null;
  l.begin(i); for(let k=0;k<(keys[0]==="next"?50:20);k++) l.step(keys[0]==="next"?0.1:0.125); await nap(0);
  const F=[]; let was=null,px=null; const press=(k)=>document.getElementById(k).click();
  for(let n=0;n<(keys.length>1?60:112);n++){ if(n===6) press(keys[0]); if(n===20&&keys[1]) press(keys[1]); l.step(DT); l.float(DT);
   const d=grab(); let diff=0,lit=0; for(let j=0;j<d.length;j+=4){ const b=d[j]+d[j+1]+d[j+2]; if(Math.max(d[j],d[j+1])>58) lit++; if(px) diff+=Math.abs(d[j]-px[j])+Math.abs(d[j+1]-px[j+1])+Math.abs(d[j+2]-px[j+2]); } px=d; diff/=52*76*3; lit/=52*76;
   const s=l.now.shot,q=l.cam.quaternion,v=was&&{a:2*Math.acos(Math.min(1,Math.abs(was.q.dot(q))))/DT,x:s.at.clone().sub(was.at).divideScalar(s.d*DT),z:Math.log(s.d/was.d)/DT}; F.push({diff,lit,v,cuts:l.now.cuts}); was={q:q.clone(),at:s.at.clone(),d:s.d}; }
  const mid=(a)=>[...a].sort((x,y)=>x-y)[a.length>>1], out=[]; let worst=0,wj=0,wn=0,jn=0;
  for(let n=6;n<F.length-3;n++){ const near=mid(F.slice(Math.max(1,n-5),n+6).map(f=>f.diff)), e=F[n].diff/(near+0.6); if(F[n].diff>2&&e>worst){worst=e;wn=n;} const u=F[n-1].v,v=F[n].v; if(u&&v&&F[n].cuts===F[n-1].cuts&&F[n].cuts===F[n-2].cuts){ const j=Math.abs(v.a-u.a)*1.2+v.x.distanceTo(u.x)+Math.abs(v.z-u.z); if(j>wj){wj=j;jn=n;} } }
  if(worst>2.6) out.push(`jump x${worst.toFixed(1)} (${F[wn].diff.toFixed(1)}) @${((wn-6)*DT).toFixed(2)}`); if(wj>0.45) out.push(`jerk ${wj.toFixed(2)} @${((jn-6)*DT).toFixed(2)}`);
  const ends=Math.min(mid(F.slice(0,5).map(f=>f.lit)),Math.max(.02,mid(F.slice(-5).map(f=>f.lit)))); const dark=F.filter((f,n)=>n>6&&f.lit<Math.min(0.025,ends*0.3)).length*DT; if(dark>0.3) out.push(`empty ${dark.toFixed(1)}s (ends ${ends.toFixed(2)})`);
  return out.length?`${l.ALL[i].id} ${how}: ${out.join(", ")}`:""; },[i,how]); if(r) console.log(r); }
if(bad.length) console.log([...new Set(bad)].join("\n")); await shut(); console.log("done",from,to);
