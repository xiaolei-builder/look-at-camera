import {newMoment,lure,advance,pose,evaluate,encode,decode,clamp,lens,STEP,LAST} from './moment.js';
import {Portrait} from './portrait.js';

const $=id=>document.getElementById(id);
const room=$('room'), glass=$('glass'), bait=$('bait'), shot=$('shot'), slow=matchMedia('(prefers-reduced-motion: reduce)');
let moment=newMoment(), phase='loading', painter, clock=0, anchor=null, frame=0, grip=null, shared=false;
let idleEpoch=0, lastPaint=-100, lastHint='';
const playing=()=>phase==='running';
function msg(text=''){$('message').textContent=text;$('message').hidden=!text;}
function setText(title,hint) {
  if(lastHint===title+'|'+hint)return;lastHint=title+'|'+hint;
  $('status').textContent=title;$('hint').textContent=hint;
}
function setPhase(value){phase=value;room.dataset.phase=value;}
function queueFrame(){if(!frame&&!document.hidden)frame=requestAnimationFrame(loop);}
function stopFrame(){if(frame)cancelAnimationFrame(frame);frame=0;}
function loop(now) {
  frame=0;
  if(document.hidden||phase==='done'||phase==='loading')return;
  if(playing()) sync(now);
  if(phase==='done')return;
  if(now-lastPaint>=25){paint(now);lastPaint=now;}
  if(!slow.matches)queueFrame();
}
function sync(now) {
  if(!playing()||anchor===null||slow.matches)return;
  const elapsed=clock+Math.max(0,now-anchor);
  advance(moment,Math.floor(elapsed/STEP));
  if(moment.tick===LAST)finish();
}
function paint(now=performance.now()) {
  if(phase==='ready')moment.idlePhase=slow.matches?0:Math.floor((now-idleEpoch)*256/(475*2*Math.PI))&255;
  const p=pose(moment);
  painter.draw(p);
  if(!playing())return;
  $('timer').textContent='◷ '+((LAST-moment.tick)*STEP/1000).toFixed(1)+'s';
  $('pin').style.left=moment.x/255*100+'%';$('pin').style.top=moment.y/255*100+'%';
  if(p.child>.51)setText('孩子也来凑热闹了。','她跟着猫转过了头。换换鱼干的位置，或重拍时早点按。');
  else if(p.turned>.49)setText('爷爷探出头了！','看看四张脸，想留下这一刻就按快门。');
  else setText('猫在找鱼干……','把鱼干放到取景框中央附近，引开爷爷眼前的尾巴。');
}
function reset() {
  stopFrame();moment=newMoment();shared=false;grip=null;clock=0;anchor=null;
  idleEpoch=performance.now();lastPaint=-100;setPhase('ready');
  room.classList.remove('finished');bait.disabled=shot.disabled=false;
  bait.hidden=false;shot.textContent='拍一张';$('share').hidden=$('step').hidden=$('pin').hidden=$('reticle').hidden=$('photo-label').hidden=$('link').hidden=true;
  $('timer').textContent='◷ 3.0s';msg();setText('爷爷，露脸啦！',slow.matches?'挪鱼干后，用「推后 0.2 秒」慢慢挑选拍摄时机。':'把小鱼干拖进照片，或点一下放到镜头边。三秒内找准时机拍一张。');
  if(location.hash.startsWith('#shot='))try{history.replaceState(null,'',location.pathname+location.search);}catch{}
  paint();if(!slow.matches)queueFrame();
}
function start(){
  if(phase!=='ready')return;
  moment.idlePhase=0;setPhase('running');clock=0;anchor=document.hidden?null:performance.now();
  $('pin').hidden=$('reticle').hidden=false;$('step').hidden=!slow.matches;msg();paint();queueFrame();
}
function place(x,y) {
  if(phase==='ready')start();
  if(!playing())return;
  sync(performance.now());if(!playing())return;
  lure(moment,x,y);paint();
}
function inGlass(e) {
  const b=glass.getBoundingClientRect();
  return {x:(e.clientX-b.left)/b.width,y:(e.clientY-b.top)/b.height};
}
function hold(e) {
  if((phase!=='ready'&&!playing())||grip||e.button!==0)return;
  const onButton=e.currentTarget===bait;
  grip={id:e.pointerId,onButton,moved:false,left:e.clientX,top:e.clientY};
  e.currentTarget.setPointerCapture(e.pointerId);
  if(onButton)start();
  else {const p=inGlass(e);place(p.x,p.y);}
}
function move(e){
  if(grip?.id!==e.pointerId||!playing())return;
  const p=inGlass(e);
  if(Math.hypot(e.clientX-grip.left,e.clientY-grip.top)>5)grip.moved=true;
  if(!grip.onButton||(grip.moved&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1))place(p.x,p.y);
}
function release(e){
  if(grip?.id!==e.pointerId)return;
  if(grip.onButton&&!grip.moved&&playing()) place(lens.x,lens.y);
  grip=null;
}
for(const el of [glass,bait]){
  el.addEventListener('pointerdown',hold);el.addEventListener('pointermove',move);el.addEventListener('pointerup',release);
  el.addEventListener('lostpointercapture',e=>{if(grip?.id===e.pointerId)grip=null;});
}
bait.onclick=e=>{if(e.detail===0)place(lens.x,lens.y);};
function finish() {
  if(phase==='done')return;
  stopFrame();grip=null;anchor=null;setPhase('done');room.classList.add('finished');
  const p=pose(moment),r=evaluate(p);painter.draw(p);
  const reasons=[];
  if(r.blocked)reasons.push('猫尾巴扫到了爷爷的眼镜');
  if(r.turned)reasons.push('孩子转头看猫了');
  if(r.closed)reasons.push('爸爸刚好眨了眼');
  const title=r.faces===4?'这张，齐了！':r.blocked?'爷爷只剩半副眼镜。':r.turned?'她的眼里只有猫。':'爸爸眨眼啦。';
  setText(title,(shared?'朋友拍下了这一刻。':'')+(reasons.length?reasons.join('，')+'。':'一家四口都露脸，正好都看着镜头。'));
  $('photo-label').textContent='客厅合照　·　'+r.faces+'/4 看镜头　·　'+(moment.tick*STEP/1000).toFixed(2)+' 秒';
  $('photo-label').hidden=false;$('pin').hidden=$('reticle').hidden=$('step').hidden=true;
  bait.hidden=true;shot.disabled=false;shot.textContent=shared?'我来重拍':'重拍这张';$('share').hidden=false;
}
shot.onclick=()=>{
  if(phase==='done'){reset();return;}
  if(phase==='ready'||playing()){sync(performance.now());if(phase!=='done')finish();}
};
$('step').onclick=()=>{
  if(!playing()||!slow.matches)return;
  advance(moment,moment.tick+10);if(moment.tick===LAST)finish();else paint();
};
document.addEventListener('keydown',e=>{
  if(e.target===$('link')||e.altKey||e.metaKey||e.ctrlKey)return;
  if(['ArrowUp','ArrowDown','ArrowRight','ArrowLeft'].includes(e.key)&&(playing()||phase==='ready')){
    e.preventDefault();const d={ArrowUp:[0,-.08],ArrowDown:[0,.08],ArrowLeft:[-.08,0],ArrowRight:[.08,0]}[e.key];
    place(moment.x/255+d[0],moment.y/255+d[1]);
  }else if(e.code==='Space'&&!e.repeat&&playing()&&e.target.tagName!=='BUTTON'){
    e.preventDefault();shot.click();
  }
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
    if(playing()&&anchor!==null){const now=performance.now();sync(now);if(playing())clock+=Math.max(0,now-anchor);}
    anchor=null;stopFrame();grip=null;
  }else if(playing()||phase==='ready'){
    if(playing())anchor=performance.now();queueFrame();
  }
});
slow.addEventListener('change',()=>{
  if(playing()){clock=moment.tick*STEP;anchor=performance.now();$('step').hidden=!slow.matches;}
  if(phase!=='done'&&phase!=='loading'){paint();queueFrame();}
});
$('share').onclick=async()=>{
  if(phase!=='done')return;
  const url=new URL(location.href);url.hash='shot='+encode(moment);
  const text='这张全家福，换你来拍。';
  if(navigator.share){try{await navigator.share({title:'看镜头！',text,url:url.href});return;}catch(e){if(e.name==='AbortError')return;}}
  try{await navigator.clipboard.writeText(url.href);msg('链接已复制，朋友点开就能接手。');}
  catch{$('link').hidden=false;$('link').value=url.href;$('link').focus();$('link').select();msg('复制这个链接，请朋友来拍。');}
};
function route() {
  const raw=location.hash;
  const m=raw.startsWith('#shot=')?decode(raw.slice('#shot='.length)):null;
  if(m){moment=m;shared=true;setPhase('ready');msg();$('link').hidden=true;finish();}
  else{reset();if(raw)msg('这张相片无法还原，可以从客厅重新拍。');}
}
(async()=>{
  const img=$('picture');await img.decode();
  painter=new Portrait($('people'),$('tail'),img);new ResizeObserver(()=>painter.resize()).observe(glass);painter.resize();route();
  window.addEventListener('hashchange',route);
})().catch(()=>{
  setText('相机还没准备好。','请检查连接，重新载入客厅。');
  shot.disabled=false;shot.textContent='重新载入';shot.onclick=()=>location.reload();
});
