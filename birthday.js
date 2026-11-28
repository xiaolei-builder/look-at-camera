import {clamp,decode,evaluate,lens,pose,STEP} from './moment.js';
import {birthdayPose,birthdayResult,END_TICK,newBirthday,offerFish,packBirthday,unpackBirthday} from './birthday-moment.js';
import {BirthdayPortrait} from './birthday-portrait.js';
import {sharePhoto} from './share.js';

const $=id=>document.getElementById(id);
const slow=matchMedia('(prefers-reduced-motion: reduce)');
const firstKey=new URLSearchParams(location.search).get('first');
const firstPhoto=decode(firstKey);
const hasFirst=!!firstPhoto && evaluate(pose(firstPhoto)).faces===4;
let round=newBirthday(),phase='loading',painter,frame=0,elapsed=0,anchor=null,grip=null;
let shared=false;
function state(value){phase=value;$('room').dataset.phase=value;}
function copy(id,text){if($(id).textContent!==text)$(id).textContent=text;}
function message(text=''){copy('message',text);$('message').hidden=!text;}
function stop(){cancelAnimationFrame(frame);frame=0;anchor=null;grip=null;}
function schedule(){
  if(!frame&&phase==='running'&&!slow.matches&&!document.hidden)frame=requestAnimationFrame(loop);
}
function loop(now){frame=0;sync(now);schedule();}
function sync(now=performance.now()){
  if(phase!=='running'||anchor===null||slow.matches)return;
  const tick=Math.min(END_TICK,Math.floor((elapsed+Math.max(0,now-anchor))/STEP));
  if(tick===round.tick)return;
  round.tick=tick;
  if(tick===END_TICK)finish();else paint();
}
function pin(x,y) {
  $('pin').hidden=false;
  $('pin').style.left=x*100+'%';$('pin').style.top=y*100+'%';
}
function paint() {
  const p=birthdayPose(round);
  painter.draw(p);
  copy('timer','◷ '+((END_TICK-round.tick)*STEP/1000).toFixed(1)+'s');
  if(phase!=='running')return;
  const age=round.bait ? (round.tick-round.bait.tick)*STEP : 0;
  if(!grip){if(round.bait&&age<650)pin(round.bait.x/255,round.bait.y/255);else $('pin').hidden=true;}
  if(p.expired)copy('status','她又低头看蛋糕了。');
  else if(p.raised>.5)copy('status','她抬头了！');
  else if(!p.flame)copy('status','蜡烛吹灭了。');
  else if(p.breath>.35)copy('status','火苗歪了……');
  else copy('status','孩子在慢慢吹气。');
  copy('hint',round.bait ? (age>1650?'鱼干吃完了，猫尾巴又摆回来了。':'鱼干已经放好。看着孩子和爷爷，决定什么时候拍。')
    :'鱼干只够用一次。看着火苗，点「现在引猫」，或把鱼干拖到取景框里。');
}
function reset() {
  stop();round=newBirthday();elapsed=0;shared=false;state('ready');
  $('next').hidden=true;$('room').classList.remove('advance','finished');$('photo-label').hidden=$('share').hidden=$('link').hidden=$('pin').hidden=$('step').hidden=$('bait').hidden=true;
  $('back').hidden=false;$('shot').disabled=false;$('bait').disabled=false;
  copy('chapter','第二关 / 共十三关');copy('shot','开始拍摄');copy('bait-text','现在引猫');copy('status','等她吹完，再拍。');
  copy('hint',slow.matches?'按「开始拍摄」，再用「推后 0.2 秒」观察火苗。鱼干只能用一次。':'你有六秒和一条小鱼干。先观察火苗，等尾巴让开、孩子抬头时再拍。');
  message();
  if(location.hash.startsWith('#shot='))try{history.replaceState(null,'',location.pathname+location.search);}catch{}
  paint();
}
function start(){
  if(phase!=='ready')return;
  state('running');elapsed=0;anchor=document.hidden||slow.matches?null:performance.now();
  $('bait').hidden=false;$('back').hidden=true;$('step').hidden=!slow.matches;
  copy('shot','按快门');message();paint();schedule();
}
function finish(){
  if(phase==='done')return;
  stop();state('done');$('room').classList.add('finished');
  const r=birthdayResult(round);painter.draw(birthdayPose(round));
  $('share').hidden=false;$('photo-label').hidden=false;$('shot').disabled=false;
  $('pin').hidden=$('step').hidden=$('bait').hidden=true;$('back').hidden=false;
  const reasons=[];
  if(r.blocked)reasons.push('猫尾巴挡住了爷爷的眼镜');
  if(r.turned)reasons.push(r.childReason);
  copy('status',r.won?'生日快乐！':r.turned&&r.blocked?'还差两张脸。':r.turned?(birthdayPose(round).expired?'孩子又低头了。':'拍到吹蜡烛了。'):'这次又差爷爷。');
  copy('hint',(shared?'朋友拍下了这一刻。':'')+(r.won?'蜡烛刚灭，四个人都看着镜头。':reasons.join('，')+'。'));
  copy('chapter',shared?'朋友的生日照':r.won?'生日照拍齐了':'第二关 · 拍摄结果');
  copy('photo-label','生日照　·　'+r.faces+'/4 看镜头　·　'+(round.tick*STEP/1000).toFixed(2)+' 秒');
  copy('shot',shared?'我来重拍':r.won?'再拍生日照':'重拍这关');
  const next=!shared&&r.won;$('next').hidden=!next;$('room').classList.toggle('advance',next);
  if(next){
    const dest=new URL('./self-timer.html?v=album',location.href);
    dest.searchParams.set('birthday',packBirthday(round));
    if(hasFirst)dest.searchParams.set('first',firstKey);
    $('next').href=dest.href;
  }
}
function commitFish(x,y){
  sync();
  if(phase!=='running'||!offerFish(round,x,y))return;
  $('bait').disabled=true;copy('bait-text','鱼干已用');paint();
}
function coords(event){
  const b=$('glass').getBoundingClientRect();
  return {x:(event.clientX-b.left)/b.width,y:(event.clientY-b.top)/b.height};
}
for(const el of [$('glass'),$('bait')]){
  el.addEventListener('pointerdown',e=>{
    sync();if(phase!=='running'||round.bait||grip||e.button!==0)return;
    grip={id:e.pointerId,button:el===$('bait'),x:e.clientX,y:e.clientY};el.setPointerCapture(e.pointerId);
  });
  el.addEventListener('pointermove',e=>{
    if(grip?.id!==e.pointerId)return;
    const p=coords(e);if(p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1)pin(p.x,p.y);
  });
  el.addEventListener('pointerup',e=>{
    if(grip?.id!==e.pointerId)return;
    const tap=grip.button&&Math.hypot(e.clientX-grip.x,e.clientY-grip.y)<8;
    const p=tap?lens:coords(e);grip=null;
    if(p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1)commitFish(clamp(p.x),clamp(p.y));else paint();
  });
  el.addEventListener('lostpointercapture',e=>{if(grip?.id===e.pointerId){grip=null;if(phase==='running')paint();}});
}
$('bait').onclick=e=>{if(e.detail===0)commitFish(lens.x,lens.y);};
$('shot').onclick=()=>{
  if(phase==='done')reset();else if(phase==='ready')start();
  else if(phase==='running'){sync();if(phase==='running')finish();}
};
$('step').onclick=()=>{
  if(phase!=='running'||!slow.matches)return;
  round.tick=Math.min(END_TICK,round.tick+10);if(round.tick===END_TICK)finish();else paint();
};
document.addEventListener('visibilitychange',()=>{
  if(phase!=='running')return;
  if(document.hidden){
    if(anchor!==null){const now=performance.now();sync(now);if(phase==='running')elapsed+=Math.max(0,now-anchor);}
    anchor=null;cancelAnimationFrame(frame);frame=0;grip=null;
  }else{anchor=slow.matches?null:performance.now();schedule();}
});
slow.addEventListener('change',()=>{
  if(phase!=='running')return;
  elapsed=round.tick*STEP;anchor=slow.matches||document.hidden?null:performance.now();
  $('step').hidden=!slow.matches;paint();schedule();
});
$('share').onclick=()=>{
  if(phase!=='done')return;
  const url=new URL(location.href);url.search='';url.hash='shot='+packBirthday(round);
  sharePhoto(url,'生日蜡烛吹灭的瞬间，换你来拍。',message,$('link'));
};
function route(){
  $('back').href=hasFirst?'./#shot='+firstKey:'./';copy('back',hasFirst?'看第一张合照':'回到客厅');
  const raw=location.hash,from=raw.startsWith('#shot=')?unpackBirthday(raw.slice(6)):null;
  if(!from){reset();if(raw)message('这张生日照无法还原，可以重新拍。');return;}
  stop();round=from;shared=true;message();$('link').hidden=true;state('ready');finish();
}
async function load(name){const img=new Image();img.src='./birthday-'+name+'.webp';await img.decode();return img;}
(async()=>{
  const [blow,smile]=await Promise.all([load('blow'),load('smile')]);
  painter=new BirthdayPortrait($('birthday-photo'),blow,smile);new ResizeObserver(()=>painter.resize()).observe($('glass'));painter.resize();
  route();window.addEventListener('hashchange',route);
})().catch(()=>{
  copy('status','生日照还没准备好。');copy('hint','请检查连接，再打开一次蛋糕和相机。');
  $('shot').disabled=false;copy('shot','重新载入');$('shot').onclick=()=>location.reload();
});
