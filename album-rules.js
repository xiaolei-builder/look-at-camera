// Coordinates and controls use 0..1000; a tick is 20 ms of foreground play.
export const STEP=20;
export const clamp=(v,min=0,max=1000)=>Math.max(min,Math.min(max,v));
const q=v=>Math.round(clamp(v));
const wave=(tick,period,offset=0)=>Math.sin(2*Math.PI*tick/period+offset);
export const chapters=[
 ['草帽底下','院子','把光送到帽檐下','左右拖动反光板。光太低照不到眼睛，太高会晃到镜片。','帽檐底下也看清了。'],
 ['床单抢镜','天台','一枚夹子夹哪里？','拖动木夹，夹住迎风的红布角。留意哪一端还在晃。','爸爸终于从被单里出来了。'],
 ['泡泡眼镜','花园','给她留两个泡泡','点破挡在眼前的大泡泡，把旁边两颗留在照片里。','两颗小泡泡刚好做相框。'],
 ['风筝别出框','山坡','让风筝和人一起入镜','按住收线，松手放线。让风筝停在头顶上方，再按快门。','人和风筝都在照片里。'],
 ['鳐鱼飞过头顶','水族馆','给鳐鱼留一条路','左右拖动取景，两张脸都留在框里。等鳐鱼游到两颗头之间。','鳐鱼刚好从中间飞过。'],
 ['下一扇车窗','小火车站','跟着车窗一起走','拖动相机跟住移动的车窗，稳稳跟一小段，再按快门。','两扇窗，两只手，都拍清了。'],
 ['伞下点名','雨巷','三把伞，四张脸','逐把调整伞的位置。既要露脸，也别让人站到雨里。','雨还在下，四张脸齐了。'],
 ['蒸笼开盖','厨房','给爸爸扇条缝','在取景器里向左划扇子，趁蒸汽还没回拢拍下饺子。','爸爸和热饺子都清清楚楚。'],
 ['兔灯别糊','灯会','把夜里的兔灯拍清楚','先选曝光时长。小姑娘跑跑停停，按下后要等曝光结束。','灯亮了，脸也是清楚的。'],
 ['这杯要拍全','年夜饭','全家举杯，谁都别裁掉','后退取景，再左右挪镜头。等桌子两头都举起杯子时拍。','全家这一年，收进相册。']
];
export const chapter=n=>chapters[n-4];
export function fresh(n){
 const values={4:[150,500,0],5:[55,120,0],7:[850,500,0],8:[120,500,0],9:[500,500,0],10:[260,220,850],12:[60,500,0],13:[820,230,0]};
 const [a,b,c]=values[n]||[0,500,0];
 return {n,t:0,a,b,c,mask:7,wind:0,track:0,speed:0,last:a,held:false,expose:0,remaining:0,smear:0};
}
export function control(s,k,value){if(['a','b','c'].includes(k)&&Number.isFinite(value))s[k]=q(value);}
export function fan(s,dx,dy=0){s.wind=Math.round(clamp(s.wind-dx*1.9/(1+Math.abs(dy)/500),-1000,1000));}
export function bubbles(t){
 return [[497+wave(t,150)*48,390+wave(t,200)*24,175],[112+wave(t,200)*30,191+wave(t,120)*40,68],[888+wave(t,150,.4)*30,649+wave(t,200)*49,75]];
}
export function pop(s,x,y){
 const hit=bubbles(s.t).findIndex(([px,py,r],i)=>(s.mask&(1<<i))&&Math.hypot(x-px,y-py)<=r);
 if(hit>=0)s.mask&=~(1<<hit);return hit;
}
export const clothCorner=t=>[810+wave(t,150)*28,332+wave(t,200)*57];
export const pegFit=s=>clamp(1-Math.hypot(s.a-810,(s.b-332)*1.2)/500,0,1);
export const kiteHeight=s=>s.a+wave(s.t,150)*19;
export const rayX=t=>500+460*wave(t,300,-Math.PI/2);
export const trainX=t=>500+382*wave(t,300,-1.2);
export const trainSpeed=t=>(trainX(t)-trainX(t-1))/STEP;
export const canopyTargets=[775,605,285];
export function canopy(s,i){return ([s.a,s.b,s.c][i]-canopyTargets[i])*(i===2?-1:1);}
export const girlRuns=t=>t%200<84||t%200>177;
export const exposureTicks=s=>6+Math.round(s.a*0.054);
export const cupLift=(t,side)=>clamp((65-Math.abs(t%250-(side==='left'?103:133)))/23,0,1);
export function dinnerFrame(s){
 const z=1+s.a*.00078, shift=(s.b-500)*.43;
 return {z,shift,left:500+(63-500)*z-shift,right:500+(936-500)*z-shift};
}
export function advance(s){
 const previous=s.t;s.t=(s.t+1)%6000;
 switch(s.n){
 case 7:s.a=q(s.a+(s.held?-9:4)+wave(s.t,150)*1.4);break;
 case 9:{
   const v=(s.a-s.last)/STEP;s.speed=clamp(s.speed*.87+v*.13,-4,4);s.last=s.a;
   const matched=Math.abs(s.a-trainX(s.t))<118&&Math.abs(s.speed-trainSpeed(s.t))<.33&&Math.abs(s.speed)>.038;
   s.track=clamp(s.track+(matched?1:-2),0,35);break;
 }
 case 11:s.wind=Math.trunc(s.wind*.977);break;
 case 12:if(s.remaining){if(girlRuns(previous))s.smear++;s.remaining--;}break;
 }
}
export function openShutter(s){
 if(s.n!==12||s.remaining)return false;
 s.expose=exposureTicks(s);s.remaining=s.expose;s.smear=0;return true;
}
export function verdict(s){
 let why='';
 switch(s.n){
 case 4:why=s.a<435?'帽檐的影子还压在眼睛上。':s.a>685?'镜片亮成了两片白光。':'';break;
 case 5:why=pegFit(s)<.72?'夹子离自由端太远，红布又盖住爸爸的脸。':'';break;
 case 6:why=(s.mask&1)?'大泡泡还罩着眼睛。':(s.mask&6)!==6?'脸露出来了，旁边的泡泡却少了。':'';break;
 case 7:why=kiteHeight(s)>635?'风筝飞到了框外。':kiteHeight(s)<330?'线收得太多，风筝挡住了家人。':'';break;
 case 8:why=Math.abs(s.a-500)>195?'取景偏了，有人被挤到了框外。':Math.abs(rayX(s.t)-500)>170?'鳐鱼还没游进两人之间。':'';break;
 case 9:why=Math.abs(s.a-trainX(s.t))>125?'后面那扇车窗被切掉了。':s.track<12?'镜头没稳稳跟住车，两只手拍糊了。':'';break;
 case 10:{const labels=['蓝伞','黄伞','红伞'];for(let i=0;i<3;i++){const d=canopy(s,i);if(Math.abs(d)>135){why=labels[i]+(d<0?'挡住了脸。':'离人太远，有人淋到了雨。');break;}}break;}
 case 11:why=s.wind<480?(s.wind<0?'风吹反了，蒸汽扑向爸爸。':'热气又把爸爸裹住了。'):'';break;
 case 12:why=s.expose<22?'曝光太短，人脸还在暗处。':s.smear>6?'曝光时孩子还在跑，兔灯拖出了一条红尾巴。':'';break;
 case 13:{const f=dinnerFrame(s);why=f.left<15||f.right>985?'两边没留够位置，有人或杯子被裁掉了。':Math.min(cupLift(s.t,'left'),cupLift(s.t,'right'))<.86?'两边的杯子还没一起举起来。':'';break;}
 }
 return {won:!why,caption:why||chapter(s.n)[4]};
}
// A frozen shot needs only compositing parameters and the measured tracking / exposure result.
export function pack(s){return [1,s.n,s.t,s.a,s.b,s.c,s.mask,s.wind+1000,s.track,s.expose,s.smear].map(v=>v.toString(36)).join('.');}
export function unpack(key){
 if(typeof key!=='string'||key.length>51||!/^1(?:\.[0-9a-z]{1,3}){10}$/.test(key))return null;
 const [,n,t,a,b,c,mask,w,track,expose,smear]=key.split('.').map(v=>parseInt(v,36));
 if(n<4||n>13||t>=6000||Math.max(a,b,c)>1000||mask>7||w>2000||track>35||expose>60||smear>expose||(n===12 ? expose!==exposureTicks({a}):expose!==0))return null;
 const s=Object.assign(fresh(n),{t,a,b,c,mask,wind:w-1000,track,expose,smear});return pack(s)===key?s:null;
}
