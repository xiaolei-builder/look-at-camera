import {drawTail,grain,paperLayer} from './portrait.js?v=birthday';

export class BirthdayPortrait {
  constructor(canvas,blow,smile) {
    this.canvas=canvas;this.c=canvas.getContext('2d');this.blow=blow;this.smile=smile;
    this.grain=grain(this.c);
    this.cat=paperLayer(blow,161,303,73,51);
  }
  resize() {
    const side=Math.min(1100,Math.max(320,Math.round(this.canvas.clientWidth*Math.min(2,devicePixelRatio||1))));
    if(this.canvas.width!==side||this.canvas.height!==side)this.canvas.width=this.canvas.height=side;
    if(this.current)this.draw(this.current);
  }
  draw(p) {
    this.current=p;
    const c=this.c,s=this.canvas.width/500;
    c.setTransform(s,0,0,s,0,0);c.globalAlpha=1;
    if(p.raised<1)c.drawImage(this.blow,0,0,500,500);
    if(p.raised>0){c.globalAlpha=p.raised;c.drawImage(this.smile,0,0,500,500);c.globalAlpha=1;}
    if(p.bend>.01){
      const cat=this.cat;c.save();c.translate(cat.x+7*p.catLean,cat.y-3*p.bend);c.rotate(.055*p.catLean);
      c.drawImage(cat.a,-cat.rx,-cat.ry,cat.rx*2,cat.ry*2);c.restore();
    }
    if(p.flame)this.flame(p);
    else if(p.raised<1)this.smoke(p);
    drawTail(c,p,this.grain);
  }
  flame(p) {
    const c=this.c, gust=p.breath, flicker=Math.sin(p.t*18);
    const dx=-3-27*gust+2*flicker,dy=-23+9*gust+Math.sin(p.t*13)*1.7;
    c.save();c.translate(266.2,354.5);
    const glow=c.createRadialGradient(dx*.35,-9,1,dx*.35,-9,23);glow.addColorStop(0,'#ffcd5490');glow.addColorStop(1,'#ffac2500');
    c.fillStyle=glow;c.fillRect(-48,-40,85,65);
    c.beginPath();c.moveTo(0,1);c.bezierCurveTo(-8,-2,dx*.7,dy+6,dx,dy);c.bezierCurveTo(dx*.4,dy+8,9,-12,2,-1);
    c.closePath();c.fillStyle='#f7a22f';c.fill();c.beginPath();c.moveTo(1,0);c.quadraticCurveTo(-3,-3,dx*.66,dy*.66);
    c.quadraticCurveTo(5,-8,2,-1);c.fillStyle='#fff6b9';c.fill();c.restore();
  }
  smoke(p) {
    const c=this.c;
    const alpha=Math.max(0,1-(p.t-2.88)/1.85)*(1-p.raised);
    c.save();c.globalAlpha=alpha*.72;c.lineWidth=1.7;c.lineCap='round';c.strokeStyle='#f4e8c9';
    c.beginPath();c.moveTo(266.2,354.5);c.bezierCurveTo(272,342,252+4*Math.sin(p.t*4),332,261,319);c.stroke();c.restore();
  }
}
