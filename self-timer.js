import {STEP,decode,evaluate,pose} from './moment.js';
import {unpackBirthday,birthdayResult} from './birthday-moment.js';
import {newSelfie,leave,selfiePose,packSelfie,unpackSelfie,SHUTTER} from './self-timer-moment.js';
import {SelfTimerPortrait} from './self-timer-portrait.js';
import {sharePhoto} from './share.js';

const $=id=>document.getElementById(id);
const foodButtons=[...document.querySelectorAll('[data-food]')];
const lanes=[...document.querySelectorAll('[data-run]')];
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const previous=new URLSearchParams(location.search);
const birthdayKey=previous.get('birthday'), birthday=unpackBirthday(birthdayKey);
const hasBirthday=birthday!==null&&birthdayResult(birthday).won;
const firstKey=previous.get('first'), first=decode(firstKey);
const hasFirst=first!==null&&evaluate(pose(first)).faces===4;
let round=newSelfie(), phase='loading', painter, frame=0, accumulated=0, since=null;

function text(id,value){if($(id).textContent!==value)$(id).textContent=value;}
function setPhase(value){phase=value;$('room').dataset.phase=value;}
function message(value=''){text('message',value);$('message').hidden=!value;}
function stopClock(){cancelAnimationFrame(frame);frame=0;since=null;}
function updateBack(){
  const target=new URL('./birthday.html',location.href);
  target.searchParams.set('v','self-timer');
  if(hasBirthday){
    if(hasFirst)target.searchParams.set('first',firstKey);
    target.hash='shot='+birthdayKey;
  }
  $('back').href=target.href;text('back',hasBirthday?'看上一张生日照':'回到生日关');
}
function setFood(side){
  if(phase!=='ready')return;
  round.food=side;
  for(const b of foodButtons)b.setAttribute('aria-pressed',String(b.dataset.food===side));
  painter.draw(round,phase);
}
function ready(){
  stopClock();accumulated=0;round=newSelfie();setPhase('ready');delete $('room').dataset.photo;$('album-next').hidden=true;$('room').classList.remove('finished');
  $('spots').hidden=false;$('start').hidden=false;$('start').disabled=false;$('back').hidden=false;
  $('photo-label').hidden=$('share').hidden=$('step').hidden=$('link').hidden=true;
  for(const b of lanes)b.hidden=true;
  text('chapter','第三关 / 共十三关');text('status','给奶奶留个座。');text('start','开始自拍');text('timer','◷ 3.0s');
  text('hint','奶奶在相机后面。先选一边放鱼干，再按自拍。窗边是近路，凳边需要绕一下。');
  if(location.hash.startsWith('#shot='))try{history.replaceState(null,'',location.pathname+location.search);}catch{}
  updateBack();message();setFood('window');
}
function paint(){
  const p=selfiePose(round);painter.draw(round,phase);
  text('timer','◷ '+((SHUTTER-round.tick)*STEP/1000).toFixed(1)+'s');
  if(!p.running){
    const where=round.food==='window'?'窗边':'凳边';
    text('status',p.eating?'猫低头吃了，快跑！':'奶奶，从哪边跑？');
    text('hint',p.eating?'猫顾不上围巾了。看清剩下的时间，再选路。':'鱼干在'+where+'。猫正盯着围巾，选路线就会起跑，也可以稍等。');
  }else if(p.caught){
    text('status','糟了，它扑围巾了！');text('hint','奶奶经过鱼干旁边的时候，猫还没低头。');
  }else if(p.reached){
    text('status','坐好了，看镜头！');text('hint','五个人都到了，等快门响。');
  }else{
    text('status',round.route==='window'?'奶奶贴窗跑过去了！':'奶奶正在绕红凳！');
    text('hint','已经起跑，相机会在倒数结束时自动拍照。');
  }
}
function finish(shared=false){
  stopClock();round.tick=SHUTTER;setPhase('done');$('room').classList.add('finished');
  const p=selfiePose(round);painter.draw(round,phase);
  const title={win:'这回，奶奶也在！',scarf:'围巾留下，人没拍好。',late:'快门比奶奶快一步。',empty:'还有一个空位。'};
  const lateHint=round.route==='stool'?'红凳挡住了近路。绕过去的时候，快门已经响了。':'奶奶出发得晚了一点，快门响时还没坐好。';
  const reason={win:'五个人都入镜了，猫也安安稳稳待在地上。',scarf:'奶奶从鱼干旁跑过，猫扑住围巾，正好蒙住她的眼睛。',late:lateHint,empty:'自拍已经拍好了，奶奶还在相机后面。下次倒数时选一条路。'};
  text('chapter',shared?'朋友的自拍照':p.photo==='win'?(hasBirthday&&hasFirst?'三关完成':'第三关拍齐了'):'第三关 · 自拍结果');
  text('status',title[p.photo]);text('hint',reason[p.photo]);
  text('photo-label','摄影师也要入镜　·　'+(p.photo==='win'?'5/5 入镜':p.photo==='scarf'?'4/5 露脸':'4/5 入座'));
  $('room').dataset.photo=p.photo;
  $('photo-label').hidden=$('start').hidden=$('share').hidden=$('back').hidden=false;
  $('start').disabled=false;$('spots').hidden=$('step').hidden=$('link').hidden=true;
  for(const b of lanes)b.hidden=true;
  const next=$('album-next');next.hidden=shared||p.photo!=='win';
  if(!next.hidden){
    const dest=new URL('./album.html',location.href);
    dest.searchParams.set('selfie',packSelfie(round));
    if(hasBirthday)dest.searchParams.set('birthday',birthdayKey);
    if(hasFirst)dest.searchParams.set('first',firstKey);
    next.href=dest.href;
  }
  text('start',shared?'我来重拍':'再拍一次');message();updateBack();
}
function setTick(value){
  if(phase!=='running')return;
  const tick=Math.min(SHUTTER,value);
  if(tick===round.tick)return;
  round.tick=tick;
  if(tick===SHUTTER)finish();else paint();
}
function sync(now=performance.now()){
  if(phase==='running'&&since!==null)setTick(Math.floor((accumulated+Math.max(0,now-since))/STEP));
}
function schedule(){
  if(!frame&&phase==='running'&&since!==null&&!document.hidden)frame=requestAnimationFrame(now=>{frame=0;sync(now);schedule();});
}
function start(){
  if(phase!=='ready')return;
  accumulated=0;since=motion.matches||document.hidden?null:performance.now();setPhase('running');message();
  $('start').hidden=$('spots').hidden=$('back').hidden=true;$('step').hidden=!motion.matches;
  for(const b of lanes){b.hidden=false;b.disabled=false;}
  paint();schedule();
}
for(const button of foodButtons)button.onclick=()=>setFood(button.dataset.food);
for(const button of lanes)button.onclick=()=>{
  sync();
  if(phase!=='running'||!leave(round,button.dataset.run))return;
  for(const b of lanes)b.disabled=true;
  paint();
};
$('start').onclick=()=>{if(phase==='done')ready();else start();};
$('step').onclick=()=>{if(motion.matches&&phase==='running')setTick(round.tick+10);};
$('share').onclick=()=>{
  if(phase!=='done')return;
  const url=new URL(location.href);url.search='';url.hash='shot='+packSelfie(round);
  sharePhoto(url,'给奶奶留个位置，这次换你拍。',message,$('link'));
};
function pause(){
  if(since!==null){
    const now=performance.now();const delta=Math.max(0,now-since);sync(now);
    if(phase==='running')accumulated+=delta;
  }
  stopClock();
}
function resume(){
  if(phase==='running'&&!motion.matches&&!document.hidden&&since===null){since=performance.now();schedule();}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else resume();});
motion.addEventListener('change',()=>{
  if(phase!=='running')return;
  pause();if(phase!=='running')return;
  accumulated=round.tick*STEP;$('step').hidden=!motion.matches;resume();
});
function route(){
  const key=location.hash.startsWith('#shot=')?location.hash.slice(6):null;
  const captured=unpackSelfie(key);
  if(captured){round=captured;finish(true);}
  else{const invalid=!!location.hash;ready();if(invalid)message('这张相片无法还原，可以从自拍起点重新拍。');}
}
(async()=>{
  painter=await SelfTimerPortrait.load($('scene'));
  new ResizeObserver(()=>painter.resize()).observe($('scene'));painter.resize();route();
  window.addEventListener('hashchange',route);
})().catch(()=>{
  text('status','相机还没准备好。');text('hint','请检查连接，重新载入自拍场景。');
  $('start').disabled=false;text('start','重新载入');$('start').onclick=()=>location.reload();
});
