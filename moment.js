// Inputs are sampled on a 20 ms clock. A shared photo is its shutter tick and
// the lure positions, so the recipient can reconstruct it without an upload.
export const STEP = 20;
export const LAST = 150;
export const lens = {x:.51, y:.48};
export const clamp = (v, a=0, b=1) => Math.max(a,Math.min(b,v));
export function newMoment() {
  return {tick:0, idlePhase:0, x:34, y:200, catX:0, catY:0, turned:0, child:0, notice:0, moves:[]};
}
export function lure(m,x,y) {
  const a=Math.round(clamp(x)*255), b=Math.round(clamp(y)*255);
  if (m.x===a && m.y===b) return;
  m.x=a; m.y=b;
  if(m.moves.at(-1)?.[0]===m.tick) m.moves.pop();
  m.moves.push([m.tick,a,b]);
}
export function advance(m,tick) {
  const limit=Math.min(LAST,tick);
  while(m.tick<limit) {
    const x=m.x/255,y=m.y/255;
    const interest=clamp(1-Math.hypot((x-lens.x)*1.78,(y-lens.y)*1.42));
    m.catX+=(clamp((x-.29)*2.5,-.8,1)-m.catX)*.101;
    m.catY+=(clamp((y-.67)*2,-.75,.6)-m.catY)*.095;
    m.turned+=(interest-m.turned)*.068;
    if(m.turned>.28) m.notice=clamp(m.notice+STEP/1000,0,3);
    else m.notice=clamp(m.notice-STEP/650,0,3);
    // The child has to notice the cat first. Pulling the lure back away
    // buys her time to settle, but brings the tail back into the shot.
    m.child+=((m.notice>1.10 && m.turned>.32?1:0)-m.child)*.085;
    m.tick++;
  }
}
export function pose(m, idleWave=m.idlePhase*2*Math.PI/256) {
  const t=m.tick*STEP/1000;
  const wave=Math.sin(t*4.8+idleWave);
  const blink=clamp(1-Math.abs(t-2.47)/.135);
  return {catX:m.catX,catY:m.catY,child:m.child,blink,
    tipX:172-139*m.turned+wave*6, tipY:171+49*m.turned+wave*6, bend:m.turned};
}
function cubic(a,b,c,d,t) {
  const u=1-t;return u*u*u*a+3*u*u*t*b+3*u*t*t*c+t*t*t*d;
}
// The same variable-width spine drives paint and eye occlusion in viewfinder coordinates.
export function tailSpine(p) {
  const split=.55, pts=[];
  for(let i=0;i<=40;i++){
    const t=i/40, first=t<=split, u=first?t/split:(t-split)/(1-split);
    const x=first?cubic(94,34,42,62-10*p.bend,u):cubic(62-10*p.bend,70-12*p.bend,79-41*p.bend,p.tipX,u);
    const y=first?cubic(369,414,323,251+10*p.bend,u):cubic(251+10*p.bend,204,165+24*p.bend,p.tipY,u);
    const radius=9+7*Math.sin(Math.PI*t*.85)+2*t;
    pts.push({x,y,radius});
  }
  return pts;
}
export function evaluate(p) {
  const tail=tailSpine(p);
  const blocked=[[119,171],[159,178]].some(([x,y])=>tail.some(a=>Math.hypot(x-a.x,y-a.y)<a.radius+2));
  const turned=p.child>.51, closed=p.blink>.68;
  return {blocked,turned,closed,faces:4-Number(blocked)-Number(turned)-Number(closed)};
}
export function encode(m) {
  const bytes=[1,m.tick,m.idlePhase,...m.moves.flat()];
  return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
}
export function decode(key) {
  if(typeof key!=='string'||key.length>610||!/^[A-Za-z0-9_-]+$/.test(key))return null;
  let bytes;
  try {bytes=Array.from(atob(key.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));} catch{return null;}
  const [version,end,phase]=bytes;
  if(version!==1||phase===undefined||end>LAST||(bytes.length-3)%3)return null;
  let previous=-1; const m=newMoment();m.idlePhase=phase;
  for(let i=3;i<bytes.length;i+=3) {
    const [tick,x,y]=bytes.slice(i,i+3);
    if(tick<=previous||tick>end)return null;
    advance(m,tick);lure(m,x/255,y/255);previous=tick;
  }
  advance(m,end);return m;
}
