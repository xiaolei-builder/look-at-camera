import {STEP} from './moment.js';

export const SHUTTER = 3000 / STEP;
export const HEAD_DOWN = 52;
export const ROUTES = {
  window: {duration:70, crossing:12},
  stool: {duration:115, crossing:15}
};
export function newSelfie(food='window') {
  return {tick:0,food,route:null,depart:null};
}
export function leave(round,route) {
  if (!Object.hasOwn(ROUTES,route) || round.route!==null || round.tick>=SHUTTER) return false;
  round.route=route;
  round.depart=round.tick;
  return true;
}
export function selfiePose(round) {
  const running=round.route!==null;
  const leg=running?ROUTES[round.route]:null;
  const elapsed=running?round.tick-round.depart:0;
  const reached=running && elapsed>=leg.duration;
  const caught=running && round.food===round.route && elapsed>=leg.crossing &&
    round.depart+leg.crossing<HEAD_DOWN;
  const progress=running?Math.min(1,elapsed/leg.duration):0;
  return {running,progress,caught,reached,eating:round.tick>=HEAD_DOWN&&!caught,
    photo:reached?(caught?'scarf':'win'):(running?'late':'empty')};
}
// Version 1 always freezes after three seconds. Only the food, lane and departure
// time affect the photograph; no wall-clock or device identifiers are shared.
export function packSelfie(round) {
  const side=round.food==='window'?'w':'s';
  if(round.route===null)return '1.'+side+'.n';
  return ['1',side,round.route==='window'?'w':'s',round.depart.toString(36)].join('.');
}
export function unpackSelfie(key) {
  if(typeof key!=='string'||!/^1\.[ws]\.(?:n|[ws]\.[0-9a-z]{1,2})$/.test(key))return null;
  const [,food,route,at]=key.split('.');
  const round=newSelfie(food==='w'?'window':'stool');
  if(route!=='n'){
    const tick=parseInt(at,36);
    if(tick>=SHUTTER || tick.toString(36)!==at)return null;
    round.tick=tick;leave(round,route==='w'?'window':'stool');
  }
  round.tick=SHUTTER;return round;
}
