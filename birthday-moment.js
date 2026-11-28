import {clamp,evaluate,lens,STEP} from './moment.js';

export const END_TICK=6000/STEP;
export const newBirthday=()=>({tick:0,bait:null});
export function offerFish(round,x=lens.x,y=lens.y) {
  if(round.bait || round.tick>=END_TICK) return false;
  round.bait={tick:round.tick,x:Math.round(clamp(x)*255),y:Math.round(clamp(y)*255)};
  return true;
}
function smooth(v) {
  const n=clamp(v);
  return n*n*(3-2*n);
}
export function birthdayPose(round) {
  const t=round.tick*STEP/1000;
  const fish=round.bait;
  let attention=0, direction=0;
  if(fish) {
    const age=(round.tick-fish.tick)*STEP/1000;
    const x=fish.x/255,y=fish.y/255;
    const strength=clamp(1-Math.hypot((x-lens.x)*1.7,(y-lens.y)*1.35));
    attention=strength*smooth(age/.42)*(1-smooth((age-1.04)/.60));
    direction=clamp((x-.31)*3,-1,1);
  }
  const wave=Math.sin(t*4.8);
  const raised=smooth((t-2.90)/.20)*(1-smooth((t-4.64)/.22));
  return {
    t, raised, child:1-raised, blink:0, bend:attention,
    tipX:172-139*attention+wave*6, tipY:171+49*attention+wave*6,
    catLean:attention*direction,
    flame:t<2.88, breath:smooth((t-1.72)/.68), expired:t>4.75
  };
}
export function birthdayResult(round) {
  const p=birthdayPose(round);
  const result=evaluate(p);
  return {...result,won:result.faces===4&&!p.flame,
    childReason:p.expired?'孩子又低头看蛋糕了':p.flame?'孩子正低着头吹蜡烛':'孩子还没抬起头'};
}
// Each birthday photo needs one timestamp and at most one bait placement.
// The page path and version keep these separate from the original living-room links.
export function packBirthday(round) {
  const fields=[1,round.tick];
  if(round.bait) fields.push(round.bait.tick,round.bait.x,round.bait.y);
  return fields.map(n=>n.toString(36)).join('.');
}
export function unpackBirthday(key) {
  if(typeof key!=='string'||key.length>18||!/^1(?:\.[0-9a-z]{1,2})+$/.test(key))return null;
  const nums=key.split('.').map(s=>parseInt(s,36));
  if(![2,5].includes(nums.length))return null;
  const [,tick,used,x,y]=nums;
  if(tick>END_TICK || (nums.length===5&&(used>tick||used>=END_TICK||x>255||y>255)))return null;
  return {tick,bait:nums.length===5?{tick:used,x,y}:null};
}
