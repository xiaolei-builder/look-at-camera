import {chapter,fresh,control,advance,fan,pop,bubbles,trainX,kiteHeight,canopy,girlRuns,exposureTicks,openShutter,verdict,pack,unpack,clamp,STEP,cupLift} from './album-rules.js';
import {images,paint} from './album-camera.js';
import {sharePhoto} from './share.js';
import {decode,evaluate,pose} from './moment.js';
import {birthdayResult,unpackBirthday} from './birthday-moment.js';
import {selfiePose,unpackSelfie} from './self-timer-moment.js';

const $=id=>document.getElementById(id), room=$('room'), canvas=$('photo'), motion=matchMedia('(prefers-reduced-motion: reduce)');
const url=new URL(location.href);
const validLevel=n=>Number.isInteger(n)&&n>=4&&n<=13;
const first=url.searchParams.get('first'),birthday=url.searchParams.get('birthday'),selfie=url.searchParams.get('selfie');
let ancestors=[];
for(const [name,key,valid,href] of [
 ['客厅全家福',first,k=>{const m=decode(k);return m&&evaluate(pose(m)).faces===4;},'./'],
 ['生日蜡烛',birthday,k=>{const m=unpackBirthday(k);return m&&birthdayResult(m).won;},'./birthday.html'],
 ['摄影师也要入镜',selfie,k=>{const m=unpackSelfie(k);return m&&selfiePose(m).photo==='win';},'./self-timer.html']]){
 if(valid(key))ancestors.push({name,href:href+'#shot='+key});
}
let shots=[],s=fresh(4),img,phase='loading',version=0,frame=0,anchor=null,remainder=0,grip=null,returnToBook=false;
let saved=history.state?.albumVersion===1?history.state:null;
if(saved&&!url.hash&&Array.isArray(saved.shots))shots=saved.shots.filter(k=>unpack(k));
function txt(id,v){if($(id).textContent!==v)$(id).textContent=v;}
function msg(v=''){txt('message',v);$('message').hidden=!v;}
function mode(v){phase=v;room.dataset.phase=v;room.classList.toggle('finished',v==='shot');}
function writeState(){
 const u=new URL(location.href);u.hash='';u.searchParams.set('l',s.n);
 try{history.replaceState({albumVersion:1,shots,level:s.n,phase,current:phase==='shot'?pack(s):null},'',u);}catch{}
}
function stop(){if(frame)cancelAnimationFrame(frame);frame=0;anchor=null;remainder=0;grip=null;s.held=false;}
const timed=n=>[5,6,7,8,9,11,12,13].includes(n);
function schedule(){
 if(!frame&&!motion.matches&&!document.hidden&&['live','exposing'].includes(phase)&&timed(s.n)){
  if(anchor===null)anchor=performance.now();frame=requestAnimationFrame(loop);
 }
}
function ticks(count){while(count-->0&&['live','exposing'].includes(phase)){
 advance(s);if(phase==='exposing'&&!s.remaining){capture();return;}
}}
function sync(now=performance.now()){
 if(anchor===null)return;
 const total=remainder+Math.max(0,now-anchor);anchor=now;remainder=total%STEP;ticks(Math.floor(total/STEP));
}
function loop(now){frame=0;sync(now);if(phase==='live'||phase==='exposing')draw();schedule();}
function resize(){const side=Math.min(960,Math.max(320,Math.ceil(canvas.clientWidth*Math.min(2,devicePixelRatio||1))));if(canvas.width!==side||canvas.height!==side)canvas.width=canvas.height=side;if(img&&phase!=='book')draw();}
new ResizeObserver(resize).observe($('glass'));
function feedback(){
 switch(s.n){
 case 4:return s.a<435?'帽檐下还有阴影':s.a>685?'镜片正在反光':'眼睛看清了';
 case 5:return '木夹可重复挪动，右边的布角还会随风起伏。';
 case 6:return '画面里还有 '+[1,2,4].filter(b=>s.mask&b).length+' 颗泡泡';
 case 7:return kiteHeight(s)>635?'风筝在画框上方':kiteHeight(s)<330?'风筝太靠近人群了':'风筝进入画面';
 case 8:return '移动镜头留住两张脸，再等鳐鱼游过。';
 case 9:return s.track>=12?'跟住了，保持速度。':'沿着「车窗」标记移动相机。';
 case 10:{const diff=[0,1,2].map(i=>canopy(s,i));return diff.some(d=>d< -135)?'伞面还挡着脸':diff.some(d=>d>135)?'有人站到了雨里':'雨伞和人都排好了';}
 case 11:return s.wind<0?'风正吹向爸爸':s.wind>=480?'蒸汽散开了':'蒸汽正往上冒';
 case 12:return phase==='exposing'?'正在曝光…':girlRuns(s.t)?'她在跑…':'她停下来看灯了。';
 case 13:return Math.min(cupLift(s.t,'left'),cupLift(s.t,'right'))>.86?'两边都举杯了！':'等爷爷和奶奶一起举杯。';
 }
}
function draw(){
 if(!img)return;paint(canvas,s,img);
 if(phase!=='live'&&phase!=='exposing')return;
 for(const input of $('tools').querySelectorAll('input[type=range]')){
  const k=input.dataset.key;input.value=s[k];input.parentElement.querySelector('output').value=s.n===12?(exposureTicks(s)*.02).toFixed(2)+' 秒':Math.round(s[k]/10)+'%';
 }
 if($('moving-marker'))$('moving-marker').style.left=(trainX(s.t)/10)+'%';
 if($('live-feedback'))txt('live-feedback',feedback());
 if(s.n===6)bubbles(s.t).forEach(([x,y,r],i)=>{
  const b=$('targets').children[i];if(b){b.hidden=!(s.mask&(1<<i));Object.assign(b.style,{left:x/10+'%',top:y/10+'%',width:r/5+'%',height:r/5+'%'});}
 });
}
function interactive(fn){if(phase!=='live')return;sync();if(phase==='live'){fn();draw();}}
function slider(k,label){
 const wrap=document.createElement('label');wrap.className='control';
 const name=document.createElement('span'),out=document.createElement('output');name.append(label,out);
 const el=document.createElement('input');el.type='range';el.min=0;el.max=1000;el.step=5;el.dataset.key=k;el.setAttribute('aria-label',label);el.value=s[k];
 el.oninput=()=>{const value=+el.value;interactive(()=>control(s,k,value));};wrap.append(name,el);$('tools').append(wrap);
 if(s.n===9){const mark=document.createElement('i');mark.id='moving-marker';mark.className='marker';mark.textContent='▲车窗';wrap.append(mark);}
}
function tool(label,fn){
 const b=document.createElement('button');b.type='button';b.className='bait';b.textContent=label;b.onclick=()=>interactive(fn);$('tools').append(b);return b;
}
function tools(){
 $('tools').replaceChildren();$('targets').replaceChildren();
 switch(s.n){
 case 4:slider('a','反光板角度');break;
 case 5:slider('a','夹子左右');slider('b','夹子上下');break;
 case 6:
   ['中央大泡泡','左侧小泡泡','右侧小泡泡'].forEach((name,i)=>{
    const b=document.createElement('button');b.className='bubble-hit';b.setAttribute('aria-label','戳'+name);
    b.onclick=()=>interactive(()=>{const [x,y]=bubbles(s.t)[i];pop(s,x,y);});$('targets').append(b);
   });break;
 case 7:{
   const b=tool('按住收线 · 松开放线',()=>{});b.id='reel';
   b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);interactive(()=>s.held=true);};
   b.onpointerup=b.onlostpointercapture=()=>interactive(()=>s.held=false);
   b.onkeydown=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();interactive(()=>s.held=true);}};
   b.onkeyup=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();interactive(()=>s.held=false);}};
   b.onblur=()=>{s.held=false;};
   if(motion.matches)tool('收线 0.2 秒',()=>{s.held=true;ticks(10);s.held=false;});
   break;
 }
 case 8:slider('a','取景左右');break;
 case 9:slider('a','跟拍位置');break;
 case 10:slider('a','后排蓝伞');slider('b','左侧黄伞');slider('c','前排红伞');break;
 case 11:tool('向左扇一下',()=>fan(s,-420));tool('向右扇一下',()=>fan(s,420));break;
 case 12:slider('a','快门曝光时长');break;
 case 13:slider('a','远近 · 拉近');slider('b','取景左右');break;
 }
 const info=document.createElement('p');info.id='live-feedback';info.className='feedback-line';$('tools').append(info);
}
function buttons(items){for(const id of ['shoot','next','step','retry','share','return'])$(id).hidden=!items.includes(id);}
async function enter(n,key=null,fromBook=false,own=false){
 stop();const id=++version;img=null;s=key?unpack(key):fresh(n);returnToBook=fromBook;
 room.dataset.level=s.n;mode('loading');$('studio').hidden=false;$('book').hidden=true;$('targets').replaceChildren();$('tools').replaceChildren();$('tools').hidden=true;
 $('link').hidden=$('photo-label').hidden=true;msg();buttons([]);txt('location',chapter(s.n)[1]);txt('chapter','第 '+s.n+' 关 / 共十三关');txt('status','正在装入底片…');txt('hint','');
 try{const result=await images(s.n);if(id!==version)return;img=result;}
 catch{if(id!==version)return;txt('status','底片还没装好');txt('hint','检查网络，再试一次。');buttons(['retry']);txt('retry','重新载入');$('retry').onclick=()=>enter(n,key,fromBook,own);return;}
 $('retry').onclick=()=>{enter(s.n);};txt('retry','重拍本关');resize();
 if(key){showShot(!own);return;}
 mode('live');txt('status',chapter(n)[2]);txt('hint',chapter(n)[3]);txt('shoot',n===12?'开始曝光':'按快门');
 $('shoot').disabled=false;$('tools').hidden=false;tools();buttons(['shoot',...(timed(n)&&motion.matches?['step']:[])]);
 writeState();draw();schedule();if(n<13)images(n+1).catch(()=>{});
}
function showShot(viewing){
 stop();mode('shot');const r=verdict(s),ch=chapter(s.n);room.dataset.result=r.won?'win':'miss';
 $('tools').hidden=true;$('targets').replaceChildren();$('photo-label').hidden=false;
 txt('photo-label',ch[1]+'　·　'+(r.won?'拍齐了':'差一点'));txt('status',r.caption);
 txt('hint',viewing?(returnToBook?'这张相片收在本轮相册里。':'这张照片可以从同一关重新拍。'):(r.won?'这张收进相册了。':ch[3]));
 txt('retry',viewing&&!returnToBook?'我来重拍':'重拍本关');txt('next',s.n===13?'翻开本轮相册':'下一关 · '+chapter(s.n+1)[0]);
 buttons([...(r.won&&!viewing?['next']:[]),'retry','share',...(returnToBook?['return']:[])]);draw();
}
function capture(){const key=pack(s);shots.push(key);showShot(false);writeState();}
$('shoot').onclick=()=>{
 if(phase!=='live')return;sync();
 if(openShutter(s)){mode('exposing');$('shoot').disabled=true;$('tools').querySelectorAll('input,button').forEach(b=>b.disabled=true);txt('shoot','曝光中…');draw();schedule();}
 else capture();
};
$('step').onclick=()=>{if(motion.matches&&['live','exposing'].includes(phase)){ticks(10);draw();}};
$('next').onclick=()=>{if(phase==='shot'&&verdict(s).won){if(s.n===13)book();else enter(s.n+1);}};
$('return').onclick=()=>book();
$('again').onclick=()=>{shots=[];ancestors=[];url.search='';try{history.replaceState(null,'',location.pathname);}catch{}enter(4);};
$('share').onclick=()=>{
 if(phase!=='shot')return;const target=new URL(location.href);target.search='';target.searchParams.set('l',s.n);target.hash='shot='+pack(s);
 sharePhoto(target,'这张全家照，换你来拍。',msg,$('link'));
};
async function book(){
 stop();const v=++version;mode('book');$('studio').hidden=true;$('book').hidden=false;txt('location','家庭相册');
 txt('count','本轮拍下 '+(shots.length+ancestors.length)+' 张，点相片可以回看。');
 $('legacy').replaceChildren();for(const a of ancestors){const link=document.createElement('a');link.href=a.href;link.textContent=a.name;$('legacy').append(link);}
 $('prints').replaceChildren();writeState();
 const imgs=new Map();
 for(const key of shots){
  const m=unpack(key);if(!m)continue;
  const button=document.createElement('button'),thumb=document.createElement('canvas');button.className='print';thumb.width=thumb.height=200;
  button.append(thumb,chapter(m.n)[0]+' · '+(verdict(m).won?'拍齐':'差一点'));button.onclick=()=>enter(m.n,key,true);$('prints').append(button);
  if(!imgs.has(m.n))imgs.set(m.n,images(m.n));
  imgs.get(m.n).then(im=>{if(version===v)paint(thumb,m,im);}).catch(()=>{thumb.hidden=true;});
 }
}
function pos(e){
 const r=$('glass').getBoundingClientRect();
 return {x:clamp(1000*(e.clientX-r.left)/r.width),y:clamp(1000*(e.clientY-r.top)/r.height)};
}
function movePoint(p){
 switch(s.n){
 case 4:case 8:case 9:control(s,'a',p.x);break;
 case 5:control(s,'a',p.x);control(s,'b',p.y);break;
 case 10:control(s,grip.k,grip.value+(grip.y-p.y)*(grip.k==='c'?-2:2));break;
 case 13:control(s,'b',p.x);control(s,'a',grip.value+(p.y-grip.y)*1.5);break;
 }
}
$('glass').onpointerdown=e=>{
 if(phase!=='live'||grip||e.button!==0||e.target.closest('button'))return;
 const p=pos(e);let k='a';
 if(s.n===10)k=p.y>545?'c':p.x<400?'b':'a';
 grip={id:e.pointerId,...p,k,value:s[k]};
 $('glass').setPointerCapture(e.pointerId);
 interactive(()=>{if(s.n===6)pop(s,p.x,p.y);else if(s.n===7)s.held=true;else movePoint(p);});
};
$('glass').onpointermove=e=>{
 if(!grip||grip.id!==e.pointerId)return;
 const p=pos(e);
 interactive(()=>{movePoint(p);});
 if(s.n===11&&phase==='live'){
  const c=canvas.getContext('2d');c.save();c.strokeStyle='#fffcdd';c.lineWidth=7;c.lineCap='round';c.beginPath();c.moveTo(grip.x,grip.y);c.lineTo(p.x,p.y);c.stroke();c.restore();
 }
};
$('glass').onpointerup=e=>{
 if(!grip||grip.id!==e.pointerId)return;
 const p=pos(e);interactive(()=>{if(s.n===11)fan(s,p.x-grip.x,p.y-grip.y);else movePoint(p);s.held=false;});grip=null;
};
$('glass').onlostpointercapture=()=>{grip=null;s.held=false;};
function pause(){
 if(anchor!==null)sync(performance.now());anchor=null;
 if(frame)cancelAnimationFrame(frame);frame=0;grip=null;s.held=false;
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else schedule();});
motion.addEventListener('change',()=>{
 pause();if(phase==='live'){tools();$('step').hidden=!timed(s.n)||!motion.matches;draw();}
 if(phase==='exposing')$('step').hidden=!motion.matches;schedule();
});
function route(){
 const u=new URL(location.href), level=Number(u.searchParams.get('l')||4);
 const fallback=validLevel(level)?level:4;
 const key=u.hash.startsWith('#shot=')?u.hash.slice(6):'';
 const photo=unpack(key);
 if(photo){enter(photo.n,key);return;}
 const earlyPage={1:'./',2:'./birthday.html',3:'./self-timer.html'}[level];
 if(earlyPage){
  const dest=new URL(earlyPage,u);
  u.searchParams.delete('l');dest.search=u.search;dest.hash=u.hash;
  location.replace(dest.href);return;
 }
 if(u.hash){
  enter(fallback).then(()=>msg('这张相片无法还原，可以从本关重新拍。'));return;
 }
 if(saved&&saved.level===fallback&&saved.phase==='book'){s=fresh(fallback);saved=null;book();return;}
 if(saved&&saved.level===fallback&&saved.phase==='shot'&&saved.current&&unpack(saved.current)?.n===fallback){
  const key=saved.current;saved=null;enter(fallback,key,false,true);return;
 }
 saved=null;enter(fallback);
}
window.addEventListener('hashchange',route);window.addEventListener('popstate',()=>{saved=history.state?.albumVersion===1?history.state:null;route();});
route();
