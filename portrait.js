import {tailSpine} from './moment.js';

const vertex = 'attribute vec2 a;varying vec2 uv;void main(){uv=vec2((a.x+1.)*.5,(1.-a.y)*.5);gl_Position=vec4(a,0.,1.);}';
const fragment = `precision mediump float;
varying vec2 uv;
uniform sampler2D photo;
uniform vec3 moveFace;
vec2 warp(vec2 q, vec2 center, vec2 radius, vec2 delta, float rotation){
 vec2 v=q-center;float w=1.-smoothstep(.48,1.,length(v/radius));
 float a=rotation*w;return center+mat2(cos(a),-sin(a),sin(a),cos(a))*v-delta*w;
}
vec2 eye(vec2 q, vec2 center, vec2 radius,vec2 delta){
 float w=1.-smoothstep(.22,1.,length((q-center)/radius));return q-delta*w;
}
void main(){
 vec2 q=uv*500.;float cx=moveFace.x;float cy=moveFace.y;float kid=moveFace.z;
 q=warp(q,vec2(325.,274.),vec2(102.,92.),vec2(-18.,4.)*kid,-.13*kid);
 q=eye(q,vec2(306.,268.),vec2(13.,10.),vec2(-4.6,1.8)*kid);
 q=eye(q,vec2(346.,274.),vec2(13.,10.),vec2(-4.6,1.8)*kid);
 q=warp(q,vec2(174.,309.),vec2(97.,77.),vec2(cx*10.,cy*10.),cx*.095);
 q=eye(q,vec2(158.,309.),vec2(10.,9.),vec2(cx*3.5,cy*2.7));
 q=eye(q,vec2(193.,309.),vec2(10.,9.),vec2(cx*3.5,cy*2.7));
 gl_FragColor=texture2D(photo,q/500.);
}`;

function gpu(canvas,image) {
  const gl=canvas.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true});
  if(!gl) return null;
  function shader(type,src) {
    const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error('portrait shader');
    return s;
  }
  const program=gl.createProgram();
  gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('portrait shader link');
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const attr=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);
  const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
  for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
  for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,image);
  const move=gl.getUniformLocation(program,'moveFace');
  return p=>{gl.viewport(0,0,canvas.width,canvas.height);gl.uniform3f(move,p.catX,p.catY,p.child);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);};
}

// The feathered face layers keep the same poses available in browsers without WebGL.
export function paperLayer(image,x,y,rx,ry) {
  const a=document.createElement('canvas');a.width=rx*4;a.height=ry*4;
  const c=a.getContext('2d');c.scale(2,2);
  const src=image.naturalWidth/500;
  c.drawImage(image,(x-rx)*src,(y-ry)*src,rx*2*src,ry*2*src,0,0,rx*2,ry*2);
  c.globalCompositeOperation='destination-in';c.translate(rx,ry);c.scale(rx,ry);
  const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(.70,'#000');g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(-1,-1,2,2);
  return {a,x,y,rx,ry};
}
function paperRenderer(canvas,image) {
  const c=canvas.getContext('2d');
  const cat=paperLayer(image,174,309,81,61),kid=paperLayer(image,325,274,87,75);
  return p=>{
    c.setTransform(canvas.width/500,0,0,canvas.height/500,0,0);c.drawImage(image,0,0,500,500);
    for(const [s,x,y,a] of [[cat,10*p.catX,10*p.catY,.095*p.catX],[kid,-18*p.child,4*p.child,-.13*p.child]]){
      if(!x&&!y&&!a)continue;
      c.save();c.translate(s.x+x,s.y+y);c.rotate(a);c.drawImage(s.a,-s.rx,-s.ry,2*s.rx,2*s.ry);c.restore();
    }
  };
}
export function grain(c) {
  const swatch=document.createElement('canvas');swatch.width=swatch.height=85;
  const g=swatch.getContext('2d');let seed=88;
  const r=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<3600;i++){g.fillStyle=i%3?'#81411f42':'#ffdb8c70';g.fillRect(r()*85,r()*85,r()*2+.3,r()*1.4+.2);}
  return c.createPattern(swatch,'repeat');
}
export class Portrait {
  constructor(base,overlay,image) {
    this.base=base;this.overlay=overlay;this.image=image;this.ctx=overlay.getContext('2d');this.pattern=grain(this.ctx);
    const fallback=()=>{
      const replacement=this.base.cloneNode(false);this.base.replaceWith(replacement);this.base=replacement;
      this.paintBase=paperRenderer(replacement,image);this.last='';if(this.current)this.draw(this.current);
    };
    try{this.paintBase=gpu(base,image);}catch{this.paintBase=null;}
    if(!this.paintBase)fallback();
    else base.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback();},{once:true});
  }
  resize() {
    const side=Math.min(1100,Math.max(350,Math.ceil(this.overlay.clientWidth*Math.min(devicePixelRatio||1,2))));
    if(this.base.width!==side){for(const el of [this.base,this.overlay])el.width=el.height=side;this.last='';}
    if(this.current)this.draw(this.current);
  }
  draw(p) {
    this.current=p;const key=[p.catX,p.catY,p.child].join('/');
    if(this.last!==key){this.paintBase(p);this.last=key;}
    const c=this.ctx,s=this.overlay.width/500;
    c.setTransform(s,0,0,s,0,0);c.clearRect(0,0,500,500);
    if(p.blink>.04) this.eyelids(c,p.blink);
    drawTail(c,p,this.pattern);
  }
  eyelids(c,b) {
    for(const [x,ey,tilt] of [[221,74,.10],[258,82,.12]]){
      c.save();c.translate(x,ey);c.rotate(tilt);c.scale(1,b);
      c.fillStyle='#eeb071';c.beginPath();c.ellipse(0,0,10,9,0,0,Math.PI*2);c.fill();
      c.strokeStyle='#5f3824';c.lineWidth=1.65;c.beginPath();c.moveTo(-8,0);c.quadraticCurveTo(0,5,8,0);c.stroke();c.restore();
    }
  }
}

export function drawTail(c,p,pattern) {
    const spine=tailSpine(p);
    c.save();c.lineJoin='round';c.lineCap='round';
    const outline=new Path2D(), left=[],right=[];
    spine.forEach((v,i)=>{
      const prev=spine[Math.max(0,i-1)],next=spine[Math.min(i+1,spine.length-1)];
      const a=Math.atan2(next.y-prev.y,next.x-prev.x),nx=-Math.sin(a),ny=Math.cos(a);
      v.a=a;left.push([v.x+nx*v.radius,v.y+ny*v.radius]);right.push([v.x-nx*v.radius,v.y-ny*v.radius]);
    });
    outline.moveTo(...left[0]);left.slice(1).forEach(pt=>outline.lineTo(...pt));
    const end=spine.at(-1);outline.arc(end.x,end.y,end.radius,end.a+Math.PI/2,end.a-Math.PI/2,true);
    right.reverse().forEach(pt=>outline.lineTo(...pt));outline.closePath();
    c.fillStyle='#d78a41';c.strokeStyle='#724622';c.lineWidth=2.8;c.fill(outline);c.stroke(outline);
    c.clip(outline);
    for(const i of [4,10,16,22,28,34,39]){
      const v=spine[i];c.save();c.translate(v.x,v.y);c.rotate(v.a);
      c.fillStyle=i===39?'#ad602a':'#a55b28';c.beginPath();c.moveTo(-8,-24);c.quadraticCurveTo(-7,-5,3,9);c.quadraticCurveTo(0,-2,4,-4);c.lineTo(9,2);c.lineTo(4,-24);c.closePath();c.fill();c.restore();
    }
    c.fillStyle=pattern;c.fillRect(0,105,220,308);c.restore();
}
