import {clamp,bubbles,clothCorner,pegFit,kiteHeight,rayX,trainX,canopy,girlRuns,cupLift,dinnerFrame} from './album-rules.js';
const extra={4:['before'],5:['cloth'],7:['kite'],8:['ray'],10:['umbrella0','umbrella1','umbrella2'],11:['before'],12:['before'],13:['before']};
const cache=new Map();
export function images(n){
 if(!cache.has(n)){
   const keys=['base',...(extra[n]||[])];
   const promise=Promise.all(keys.map(async key=>{
     const im=new Image();im.src='./album-art/'+n+'-'+key+'.webp';await im.decode();return [key,im];
   })).then(Object.fromEntries).catch(e=>{cache.delete(n);throw e;});
   cache.set(n,promise);
 }
 return cache.get(n);
}
function layer(c,img,alpha=1,x=0,y=0,w=1000,h=1000){
 if(alpha<=0)return;c.save();c.globalAlpha=clamp(alpha,0,1);c.drawImage(img,x,y,w,h);c.restore();
}
function scene(c,img,z,dx,dy=0){
 const w=z*1000,x=(1000-w)/2+dx,y=(1000-w)/2+dy;
 // Extend only peripheral scenery where the photographer points past the scene.
 if(x>0)c.drawImage(img,0,0,1,img.height,0,y,x+1,w);
 if(x+w<1000)c.drawImage(img,img.width-1,0,1,img.height,x+w-1,y,1001-x-w,w);
 c.drawImage(img,x,y,w,w);
}
function ellipse(c,x,y,rx,ry,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();}
function bubble(c,img,x,y,r){
 c.save();c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.clip();
 c.translate(x,y);c.scale(1.17,1.17);c.translate(-x,-y);layer(c,img);c.restore();
 const g=c.createRadialGradient(x-r*.28,y-r*.35,0,x,y,r);
 for(const [p,v] of [[0,'#fff8d511'],[.65,'#b8dafa24'],[.83,'#e9aef157'],[.96,'#ffce7766'],[1,'#e7faffaa']])g.addColorStop(p,v);
 ellipse(c,x,y,r,r,g);c.strokeStyle='#fff9e2c9';c.lineWidth=3;c.beginPath();c.arc(x,y,r-3,0,7);c.stroke();
 c.strokeStyle='#f9faffda';c.lineWidth=r*.055;c.lineCap='round';c.beginPath();c.arc(x,y,r*.84,3.75,4.48);c.stroke();
}
function peg(c,x,y){
 c.save();c.translate(x,y);c.rotate(.19);c.fillStyle='#db9d4b';c.strokeStyle='#694930';c.lineWidth=3;c.beginPath();c.roundRect(-10,-24,20,48,3);c.fill();c.stroke();c.fillStyle='#6d563c';c.fillRect(-10,0,20,4);c.restore();
}
function mist(c,s){
 const a=clamp(1-s.wind/850,0,1);
 for(let i=0;i<6;i++){
  const phase=((s.t+i*18)%112)/112;
  const x=290+Math.sin(phase*7+i)*45-s.wind*.54*phase;
  const y=750-phase*520,r=42+phase*90;
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(255,246,219,'+(.14*a+.055)+')');g.addColorStop(1,'#fff5e000');
  ellipse(c,x,y,r,r,g);
 }
}
export function paint(canvas,s,img){
 const c=canvas.getContext('2d'),size=canvas.width;c.setTransform(size/1000,0,0,size/1000,0,0);
 c.fillStyle='#d8cbaa';c.fillRect(0,0,1000,1000);layer(c,img.base);
 const t=s.t;
 switch(s.n){
 case 4:{
  layer(c,img.before,clamp((486-s.a)/340,0,1));
  const glare=clamp((s.a-647)/170,0,1);
  c.save();c.globalAlpha=glare;ellipse(c,394,272,49,42,'#fff8d4');ellipse(c,518,288,44,40,'#fff8d4');c.restore();
  break;
 }
 case 5:{
  const fit=pegFit(s),[,cy]=clothCorner(t),w=1-fit*.84;
  c.save();c.translate(40,120);c.transform(w,0,.045*(1-fit)*Math.sin(t/18),1-fit*.15,0,0);c.translate(-40,-120);
  layer(c,img.cloth,1,0,(cy-332)*.27*(1-fit));c.restore();
  peg(c,fit>.72?74+(1-fit)*180:s.a,fit>.72?115:s.b);
  break;
 }
 case 6:
  bubbles(t).forEach(([x,y,r],i)=>{if(s.mask&(1<<i))bubble(c,img.base,x,y,r);});break;
 case 7:{
  const x=560+Math.sin(t/29)*26,y=115+(500-kiteHeight(s))*1.35;
  c.strokeStyle='#efe2a8';c.lineWidth=2;c.beginPath();c.moveTo(540,788);c.quadraticCurveTo(x-19,(y+788)/2,x,y+18);c.stroke();
  layer(c,img.kite,1,x-568,y-62);break;
 }
 case 8:{
  const dx=(500-s.a)*1.18;
  scene(c,img.base,1.08,dx);
  c.save();c.translate(dx+rayX(t),140+Math.sin(t/37)*34);c.scale(.72,.72);layer(c,img.ray,1,-510,-166);c.restore();break;
 }
 case 9:{
  const dx=(trainX(t)-s.a)*.91;
  scene(c,img.base,1.08,dx);
  const motion=clamp((12-s.track)/12,0,1);
  if(motion>.05){c.save();c.globalAlpha=.19*motion;scene(c,img.base,1.08,dx+18*motion);c.restore();}
  break;
 }
 case 10:{
  const layers=['umbrella0','umbrella1','umbrella2'];
  layers.forEach((k,i)=>{const error=canopy(s,i);
   const offset=-error*(i===2?.43:.53);
   const side=i===2?error*.16:error*.05;
   layer(c,img[k],1,side,offset);
  });break;
 }
 case 11:{
  layer(c,img.before,clamp(1-Math.max(0,s.wind)/655,0,1));mist(c,s);break;
 }
 case 12:{
  const moving=girlRuns(t),im=moving?img.before:img.base;
  const shift=moving?Math.sin(t/12)*13:0;
  scene(c,im,1.035,shift);
  if(s.smear>0){
   const dist=Math.min(45,s.smear*2.8);
   for(let i=1;i<=3;i++){c.save();c.globalAlpha=.17;scene(c,img.before,1.035,shift+dist*i/3);c.restore();}
  }
  c.fillStyle='rgba(20,20,50,'+clamp(.62-s.a*.00136,0,.6)+')';c.fillRect(0,0,1000,1000);break;
 }
 case 13:{
  const {z,shift}=dinnerFrame(s);
  scene(c,img.before,z,-shift);
  // Each side of the table raises its cup on its own beat.
  for(const [start,end,side] of [[0,518,'left'],[518,1000,'right']]){
   c.save();c.beginPath();c.rect(start,0,end-start,1000);c.clip();c.globalAlpha=cupLift(t,side);scene(c,img.base,z,-shift);c.restore();
  }
  break;
 }
 }
}
