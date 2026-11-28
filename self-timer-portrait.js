import {selfiePose} from './self-timer-moment.js';

const SIZE=625;
const NAMES=['setup','win','scarf','late','stride','step','alert','eating'];
const PATHS={
  window:[[0,-115,674],[.17,105,615],[.50,260,601],[1,461,554]],
  stool:[[0,729,688],[.13,545,625],[.42,484,599],[.73,635,569],[.85,600,568],[1,472,552]]
};
function smooth(x){const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t);}
function position(route,t) {
  const points=PATHS[route];
  const i=points.findIndex(([at])=>at>=t);
  if(i===0)return {x:points[0][1],y:points[0][2]};
  const [a,x1,y1]=points[i-1], [b,x2,y2]=points[i];
  const f=(t-a)/(b-a);
  return {x:x1+(x2-x1)*f,y:y1+(y2-y1)*f};
}
function sprite(c,image,x,y,height,flip=false,angle=0){
  const w=height*image.naturalWidth/image.naturalHeight;
  c.save();c.translate(x,y);c.scale(flip?-1:1,1);c.rotate(angle);
  c.drawImage(image,-w/2,-height,w,height);c.restore();
}
export class SelfTimerPortrait {
  static async load(canvas) {
    const art={};
    for(let i=0;i<NAMES.length;i+=4){
      await Promise.all(NAMES.slice(i,i+4).map(async key=>{
        const img=new Image();img.src='./timer-'+key+'.webp';await img.decode();art[key]=img;
      }));
    }
    return new SelfTimerPortrait(canvas,art);
  }
  constructor(canvas,art) {
    this.canvas=canvas;this.c=canvas.getContext('2d');this.art=art;
  }
  resize(){
    const side=Math.min(1120,Math.max(320,Math.ceil(this.canvas.clientWidth*Math.min(devicePixelRatio||1,2))));
    if(this.canvas.width!==side||this.canvas.height!==side)this.canvas.width=this.canvas.height=side;
    if(this.round)this.draw(this.round,this.phase);
  }
  draw(round,phase){
    this.round=round;this.phase=phase;
    const c=this.c, art=this.art, k=this.canvas.width/SIZE, state=selfiePose(round);
    c.setTransform(k,0,0,k,0,0);c.globalAlpha=1;
    if(state.reached&&state.caught){c.drawImage(art.scarf,0,0,SIZE,SIZE);return;}
    c.drawImage(state.reached?art.win:art.setup,0,0,SIZE,SIZE);
    const t=state.progress, running=state.running&&!state.reached;
    // For the detour the photographer briefly goes behind the red stool,
    // turning her back to the lens exactly as in the approved missed shot.
    const around=running&&round.route==='stool'
      ?smooth((t-.65)/.11)*(1-smooth((t-.87)/.10)):0;
    if(around){c.globalAlpha=around;c.drawImage(art.late,0,0,SIZE,SIZE);c.globalAlpha=1;}
    const target=round.food==='window'?94:525;
    const dash=smooth(round.tick/17);
    let catX=144+(target-144)*dash, catY=584;
    if(running){
      const pos=position(round.route,t);
      const step=Math.floor((round.tick-round.depart)/6)%2;
      const bounce=Math.sin(t*Math.PI*10);
      const h=340-64*t;
      c.globalAlpha=1-around;
      sprite(c,step?art.step:art.stride,pos.x,pos.y-Math.abs(bounce)*7,h,round.route==='stool'&&t>.84,.025*bounce);
      c.globalAlpha=1;
      if(state.caught){
        catX=pos.x+(round.route==='window'?-46:30);
        catY=pos.y-51-Math.abs(Math.sin(t*Math.PI*3))*44;
      }
    }
    if(phase!=='ready'&&!state.eating&&!state.caught){
      c.save();c.translate(target+16,577);c.rotate(-.16);c.fillStyle='#ba762b';c.strokeStyle='#6e4529';c.lineWidth=1.5;
      c.beginPath();c.ellipse(0,0,10,4,0,0,7);c.moveTo(-7,0);c.lineTo(-14,-5);c.lineTo(-14,5);c.closePath();c.fill();c.stroke();c.restore();
    }
    const hopping=round.tick<18&&phase==='running'?Math.abs(Math.sin(dash*Math.PI*2))*9:0;
    const faceLeft=state.caught?round.route==='stool':round.food==='window'&&phase!=='ready';
    sprite(c,state.eating?art.eating:art.alert,catX,catY-hopping,state.eating?109:122,faceLeft,state.caught?-.13:0);
  }
}
