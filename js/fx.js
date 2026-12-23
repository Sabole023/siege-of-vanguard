// GPU particles, flames, health bars, weapon trails
import * as THREE from 'three';
import {U,S} from './gfx.js';
const N=1800;
function quadGeo(){const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);return g}
const PV=`attribute vec4 aP,aV,aC,aK;uniform float uTime;varying vec2 vQ;varying vec4 vC;varying float vA,vT,vS;
void main(){float t=(uTime-aP.w)/aV.w;vT=t;if(t<0.||t>=1.){gl_Position=vec4(2,2,2,1);return;}float s=t*aV.w;float dr=aK.z;float e=dr>0.?(1.-exp(-dr*s))/dr:s;vec3 p=aP.xyz+aV.xyz*e;p.y-=.5*aK.y*s*s;if(aK.w>2.5&&aK.w<3.5){}float sz=mix(aK.x,abs(aC.w),pow(t,.6));vQ=position.xy;vS=aK.w;vC=vec4(aC.rgb,1.);float ang=fract(aP.w*13.7+aP.x*3.1)*6.28+(aK.w>.5&&aK.w<1.5?s*.4:0.);
if(aK.w>2.5){vec4 w=modelViewMatrix*vec4(p+vec3(position.x*sz,.03,position.y*sz),1.);gl_Position=projectionMatrix*w;return;}
vec2 q=position.xy;if(aK.w<.5){vec3 v=(modelViewMatrix*vec4(aV.xyz*exp(-dr*s)-vec3(0,aK.y*s,0),0.)).xyz;float l=length(v.xy);vec2 d=l>.01?v.xy/l:vec2(0,1);q=vec2(q.x*d.y+q.y*d.x*(1.+l*.35),-q.x*d.x+q.y*d.y*(1.+l*.35));}else{q=mat2(cos(ang),sin(ang),-sin(ang),cos(ang))*q;}
vec4 mv=modelViewMatrix*vec4(p,1.);mv.xy+=q*sz;gl_Position=projectionMatrix*mv;}`;
const PF=`uniform float uTime;varying vec2 vQ;varying vec4 vC;varying float vT,vS;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){float r=length(vQ);float a;if(vS<.5){a=exp(-r*r*5.)*(1.-vT*vT);}else if(vS<1.5){float k=n(vQ*2.2+vC.r*9.+vT)*.6+n(vQ*5.+3.)*.4;a=smoothstep(1.,.15,r+(.5-k)*.9)*smoothstep(0.,.12,vT)*(1.-vT)*.55;}else if(vS<2.5){a=exp(-r*r*3.)*(1.-vT)*smoothstep(0.,.1,vT);}else if(vS<3.5){a=smoothstep(.10,.0,abs(r-.86))*(1.-vT)*(1.-vT)+smoothstep(1.,.2,r)*.18*(1.-vT);}else{float k=n(vQ*3.+vC.r*7.);a=smoothstep(.75,.45,r+k*.45)*(1.-smoothstep(.7,1.,vT))*.8;}
if(a<.004)discard;gl_FragColor=vec4(vC.rgb*OUT,a);}`;
class Pool{constructor(add){this.g=quadGeo();this.a={};for(const k of['aP','aV','aC','aK']){const b=new THREE.InstancedBufferAttribute(new Float32Array(N*4),4);b.setUsage(THREE.DynamicDrawUsage);this.g.setAttribute(k,b);this.a[k]=b}for(let i=0;i<N;i++)this.a.aP.array[i*4+3]=-1e3,this.a.aV.array[i*4+3]=1;this.g.instanceCount=N;this.i=0;this.lo=N;this.hi=-1;
  this.m=new THREE.Mesh(this.g,new THREE.ShaderMaterial({vertexShader:PV,fragmentShader:PF.replace('OUT',add?'a':'1.'),uniforms:{uTime:U.time},transparent:true,depthWrite:false,blending:add?THREE.CustomBlending:THREE.NormalBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor}));this.m.frustumCulled=false;this.m.renderOrder=add?12:10}
  put(x,y,z,vx,vy,vz,life,c,s0,s1,grav,drag,type,delay=0){const i=this.i;this.i=(i+1)%N;const A=this.a,k=i*4;A.aP.array.set([x,y,z,U.time.value+delay],k);A.aV.array.set([vx,vy,vz,life],k);A.aC.array.set([c[0],c[1],c[2],s1],k);A.aK.array.set([s0,grav,drag,type],k);for(const q in A)A[q].needsUpdate=true}}
const R=(a,b)=>a+Math.random()*(b-a);
export class FX{
  constructor(scene){this.add=new Pool(true);this.alp=new Pool(false);scene.add(this.add.m,this.alp.m);this.scene=scene}
  n(k){return Math.max(1,Math.round(k*S.particles))}
  sparks(p,n=14,c=[9,4.2,1.1],sp=4){for(let i=0;i<this.n(n);i++){const a=R(0,6.28),e=R(-.2,1.2),v=R(.4,1)*sp;this.add.put(p.x,p.y,p.z,Math.cos(a)*Math.cos(e)*v,Math.sin(e)*v,Math.sin(a)*Math.cos(e)*v,R(.18,.5),c,.030,.012,9,1.5,0)}this.add.put(p.x,p.y,p.z,0,0,0,.12,c.map(v=>v*.5),.22,.5,0,0,2)}
  hit(p,s=1,c=[5.5,3.6,1.8]){this.add.put(p.x,p.y,p.z,0,0,0,.10,c,.10*s,.42*s,0,0,2);for(let i=0;i<this.n(5);i++){const a=R(-1.1,1.1),v=R(2,4.5)*s;this.add.put(p.x,p.y,p.z,Math.cos(a)*v,Math.sin(a)*v*.8,R(-1,1)*s,R(.10,.20),c,.030*s,.010,0,3,0)}}
  blood(p,dir=1,n=9,c=[.10,.006,.004]){for(let i=0;i<this.n(n);i++)this.alp.put(p.x,p.y,p.z,dir*R(.5,2.6),R(.3,2.4),R(-1.1,1.1),R(.35,.7),c,R(.02,.05),R(.02,.07),9,.6,4);this.alp.put(p.x,p.y,p.z,dir*.5,.2,0,.4,c.map(v=>v*1.8),.10,.36,0,1,1)}
  dust(p,n=6,s=1,c=[.30,.26,.21]){for(let i=0;i<this.n(n);i++){const a=R(0,6.28);this.alp.put(p.x+Math.cos(a)*.15*s,p.y+.05,p.z+Math.sin(a)*.15*s,Math.cos(a)*R(.3,1.2)*s,R(.1,.6)*s,Math.sin(a)*R(.3,1.2)*s,R(.7,1.6),c.map(v=>v*R(.8,1.2)),.14*s,R(.5,.95)*s,-.05,1.6,1)}}
  dirt(p,n=10,s=1){for(let i=0;i<this.n(n);i++){const a=R(0,6.28);this.alp.put(p.x,p.y+.05,p.z,Math.cos(a)*R(.5,2.2)*s,R(1.5,4)*s,Math.sin(a)*R(.5,2.2)*s,R(.5,1),[.07,.05,.035],R(.02,.06)*s,R(.02,.05)*s,9.5,.3,4)}}
  ring(p,r=2,c=[2,1.2,.5],t=.55){this.add.put(p.x,p.y+.04,p.z,0,0,0,t,c,r*.15,r,0,0,3)}
  embers(p,n=2,w=.2,c=[7,2.4,.5]){for(let i=0;i<n;i++)this.add.put(p.x+R(-w,w),p.y+R(0,.2),p.z+R(-w,w),R(-.25,.35),R(.6,1.5),R(-.25,.25),R(1,2.6),c,.014,.006,-.15,.35,0)}
  smoke(p,n=1,s=1,c=[.10,.105,.11]){for(let i=0;i<n;i++)this.alp.put(p.x+R(-.1,.1),p.y,p.z+R(-.1,.1),R(.05,.3),R(.4,.9),R(-.1,.1),R(2.2,4),c,.16*s,R(.8,1.4)*s,-.06,.35,1)}
  magic(p,c=[.6,4,6],n=10,s=1){for(let i=0;i<this.n(n);i++){const a=R(0,6.28),e=R(-1.2,1.2);this.add.put(p.x+Math.cos(a)*.1,p.y,p.z+Math.sin(a)*.1,Math.cos(a)*Math.cos(e)*R(.4,2.6)*s,Math.sin(e)*R(.4,2.4)*s,Math.sin(a)*Math.cos(e)*R(.4,2.6)*s,R(.35,.9),c,.045*s,.008,-.3,2.2,0)}}
  heal(p){for(let i=0;i<this.n(9);i++)this.add.put(p.x+R(-.35,.35),p.y+R(0,.6),p.z+R(-.35,.35),0,R(.7,1.4),0,R(.6,1.1),[.9,3.2,1.2],.035,.01,0,.2,0,R(0,.25))}
}
// ---------------------------------------------- flames
export class Flames{
  constructor(scene,list){const g=quadGeo(),n=list.length;const a=new Float32Array(n*4),b=new Float32Array(n*4);list.forEach((f,i)=>{a.set([f.x,f.y,f.z,f.s||1],i*4);b.set([Math.random()*50,f.w||.6,f.k||1,0],i*4)});g.setAttribute('aP',new THREE.InstancedBufferAttribute(a,4));g.setAttribute('aS',new THREE.InstancedBufferAttribute(b,4));g.instanceCount=n;
  this.m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:{uTime:U.time},transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,vertexShader:`attribute vec4 aP,aS;varying vec2 vQ;varying float vS,vK;void main(){vQ=position.xy;vS=aS.x;vK=aS.z;vec4 mv=modelViewMatrix*vec4(aP.xyz,1.);vec3 up=(viewMatrix*vec4(0,1,0,0)).xyz;up.z=0.;up=normalize(up);vec3 rt=vec3(up.y,-up.x,0.);mv.xyz+=(rt*position.x*aS.y+up*(position.y+.82)*1.)*aP.w;mv.z+=.12;gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`uniform float uTime;varying vec2 vQ;varying float vS,vK;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 q=vQ;float y=q.y*.5+.5;float t=uTime*1.5+vS;float w=n(vec2(q.x*2.2+vS,y*2.4-t*2.1))*.6+n(vec2(q.x*5.-vS,y*5.-t*3.6))*.4;q.x+=(w-.5)*1.1*y;float sh=(1.-y)*.72+.10;float d=abs(q.x)/max(sh*sqrt(clamp(1.25-y*1.2,0.,1.)),.02);float f=smoothstep(1.,.0,d)*smoothstep(1.,.55,y+(.55-w)*.8)*smoothstep(0.,.10,y);float core=smoothstep(.35,1.,f)*smoothstep(.85,.1,y);vec3 c=mix(vec3(1.7,.16,.015),vec3(3.6,1.05,.12),f)+vec3(4.5,2.8,1.)*core;gl_FragColor=vec4(c*f*vK*.75,1.);}`}));this.m.frustumCulled=false;this.m.renderOrder=11;scene.add(this.m)}
}
// ---------------------------------------------- health bars (instanced)
export class Bars{
  constructor(scene,n=70){const g=quadGeo();this.n=n;this.p=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4);this.d=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4);this.p.setUsage(THREE.DynamicDrawUsage);this.d.setUsage(THREE.DynamicDrawUsage);g.setAttribute('aP',this.p);g.setAttribute('aD',this.d);g.instanceCount=0;this.g=g;
  this.m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,vertexShader:`attribute vec4 aP,aD;varying vec2 vQ;varying vec4 vD;void main(){vQ=position.xy;vD=aD;vec4 mv=modelViewMatrix*vec4(aP.xyz,1.);mv.xy+=position.xy*vec2(aP.w,.052+.02*step(.9,aP.w));gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`varying vec2 vQ;varying vec4 vD;void main(){float x=vQ.x*.5+.5;vec2 e=vec2(.5-abs(x-.5),.5-abs(vQ.y*.5));float bd=step(.022,e.x)*step(.16,e.y);vec3 c=vec3(.015);float a=.72;if(bd>0.){vec3 col=vD.z<.5?vec3(.10,.62,.42):vD.z<1.5?vec3(.80,.13,.07):vec3(.95,.42,.06);if(x<vD.x){c=col*(1.15+.5*vQ.y);a=1.;}else if(x<vD.y){c=vec3(1.3,1.1,.7);a=1.;}float seg=fract(x*vD.w);if(vD.w>1.&&seg<.05&&x<vD.x)c*=.45;}gl_FragColor=vec4(c,a);}`}));this.m.frustumCulled=false;this.m.renderOrder=30;scene.add(this.m)}
  begin(){this.k=0}
  add(x,y,z,w,hp,lag,kind,seg){const k=this.k++;if(k>=this.n)return;this.p.array.set([x,y,z,w],k*4);this.d.array.set([hp,lag,kind,seg],k*4)}
  end(){this.g.instanceCount=Math.min(this.k,this.n);this.p.needsUpdate=true;this.d.needsUpdate=true}
}
// ---------------------------------------------- weapon trail ribbon
export class Trail{
  constructor(scene,c=[1.2,1.5,1.7]){this.L=12;const n=this.L*2;this.pos=new Float32Array(n*3);this.al=new Float32Array(n);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(this.pos,3));g.setAttribute('al',new THREE.BufferAttribute(this.al,1));const ix=[];for(let i=0;i<this.L-1;i++)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);g.setIndex(ix);this.g=g;this.m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:{c:{value:new THREE.Vector3(...c)}},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,vertexShader:'attribute float al;varying float a;void main(){a=al;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 c;varying float a;void main(){gl_FragColor=vec4(c*a*a,1.);}'}));this.m.frustumCulled=false;this.m.renderOrder=13;this.m.visible=false;scene.add(this.m);this.h=[];this.scene=scene}
  push(a,b,on){if(on)this.h.unshift([a.clone(),b.clone()]);else this.h.pop();if(this.h.length>1&&this.h[0][1].distanceTo(this.h[1][1])>1.6)this.h.length=1;if(this.h.length>this.L)this.h.length=this.L;const n=this.h.length;this.m.visible=n>2;if(n<3)return;for(let i=0;i<this.L;i++){const q=this.h[Math.min(i,n-1)];const k=Math.max(0,1-i/(n-1));this.pos.set([q[0].x,q[0].y,q[0].z,q[1].x,q[1].y,q[1].z],i*6);this.al[i*2]=0;this.al[i*2+1]=k*.9}this.g.attributes.position.needsUpdate=true;this.g.attributes.al.needsUpdate=true}
  dispose(){this.scene.remove(this.m);this.g.dispose();this.m.material.dispose()}
}
