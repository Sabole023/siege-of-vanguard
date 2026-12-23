// The touch of the interface: everything that answers the hand. Presses sink and spring back, cards lean toward the pointer,
// a dragged item has weight and is pulled into the right slot, numbers jump when they change, a refusal shakes its head.
import * as SND from './audio.js';
const q=(s,r=document)=>r.querySelector(s),clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const an=(e,k,o)=>{if(!e||calm)return null;try{return e.animate(k,o)}catch(_){return null}};
export const buzz=ms=>{try{navigator.userActivation?.hasBeenActive&&matchMedia('(pointer:coarse)').matches&&navigator.vibrate?.(ms)}catch(_){}};
let cv,cx,P=[],dpr=1;const app=()=>document.getElementById('app');
export function init(){cv=document.createElement('canvas');cv.id='juice';app().append(cv);cx=cv.getContext('2d');size();addEventListener('resize',size);sheen=document.createElement('i');sheen.id='sheen';sheen.hidden=true;app().append(sheen);
  addEventListener('pointerdown',e=>{if(e.button>0)return;const b=e.target.closest?.(PRESS);if(b&&!b.disabled)press(b);else if(e.target.id==='c')puff(e.clientX,e.clientY)},true);
  addEventListener('pointerup',release,true);addEventListener('pointercancel',release,true);addEventListener('pointermove',lean,true)}
function size(){dpr=Math.min(2,devicePixelRatio||1);cv.width=innerWidth*dpr;cv.height=innerHeight*dpr}
// ------------------------------------------------ press and lean
const PRESS='.bt,.mi,.sk,.uc,.sc .it,.pl .it,.bag .it,.df button,.seg button,.lk,#rdy .rm,.pl.add,.slot';let held=null,tilt=null,sheen;
function press(b){held=b;b._pr?.cancel();b._pr=an(b,[{scale:1},{scale:.92}],{duration:70,easing:'cubic-bezier(.2,.8,.4,1)',fill:'forwards'})}
function release(){const b=held;held=null;if(!b)return;b._pr?.cancel();b._pr=null;an(b,[{scale:.92},{scale:1.055,offset:.38},{scale:.985,offset:.68},{scale:1}],{duration:300,easing:'ease-out'})}
const LEAN='.uc,.sc .it,.pl .it,.bag .it,.df button';
function lean(e){if(calm||e.pointerType==='touch')return;const b=drag.on?null:e.target.closest?.(LEAN);if(b!==tilt){if(tilt){const o=tilt;o.style.rotate='';an(o,[{rotate:o._r||'0deg'},{rotate:'0deg'}],{duration:220,easing:'cubic-bezier(.2,1.6,.4,1)'})}tilt=b;sheen.hidden=!b}
  if(!b)return;const r=b.getBoundingClientRect(),x=clamp((e.clientX-r.left)/r.width,0,1)-.5,y=clamp((e.clientY-r.top)/r.height,0,1)-.5,m=Math.hypot(x,y)||1e-3;b.style.rotate=b._r=`${(-y/m).toFixed(3)} ${(x/m).toFixed(3)} 0 ${(m*26).toFixed(1)}deg`;
  sheen.style.cssText=`left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;background:radial-gradient(circle at ${(x+.5)*100}% ${(y+.5)*100}%,rgba(255,238,200,.30),rgba(255,220,160,.07) 45%,transparent 70%)`}
// ------------------------------------------------ dragging with weight
export const drag={on:false,x:0,y:0,tx:0,ty:0,vx:0,vy:0,r:0,mag:null,wide:1};
export function pick(x,y){drag.on=true;drag.x=drag.tx=x;drag.y=drag.ty=y;drag.vx=drag.vy=drag.r=0;drag.mag=null;tilt&&(tilt.style.rotate='');tilt=null;sheen.hidden=true;const g=document.getElementById('ghost');g.style.left=x+'px';g.style.top=y+'px';an(g,[{scale:.72},{scale:1.10,offset:.55},{scale:1}],{duration:240,easing:'ease-out'});SND.play('equip',{v:.28,rate:1.55,gap:.05});buzz(8)}
export function move(x,y,mag){drag.tx=x;drag.ty=y;if(mag!==drag.mag){drag.mag=mag;if(mag){SND.play('click',{v:.45,rate:2,gap:.03});an(mag,[{scale:1},{scale:1.09,offset:.4},{scale:1}],{duration:200});buzz(5)}}}
export function drop(){drag.on=false;drag.mag=null;const g=document.getElementById('ghost');g.style.rotate='';g.style.scale=''}
// ------------------------------------------------ answers
export function land(e,col='#ffd98a',big=0){if(!e)return;const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;an(e,[{scale:1.32},{scale:.88,offset:.34},{scale:1.07,offset:.62},{scale:1}],{duration:big?460:340,easing:'ease-out'});ring(x,y,r.width*(big?1.5:.95),col,big?.5:.34,big?5:3);burst(x,y,big?34:12,col,big?420:210);if(big){thump(7);ring(x,y,r.width*2.2,'#fff4d8',.62,2)}buzz(big?25:12)}
export function deny(e){if(!e)return;an(e,[0,-7,6,-5,3,-1,0].map(v=>({translate:`${v}px 0`})),{duration:330,easing:'ease-out'});an(e,[{filter:'brightness(1.5) saturate(2.2) hue-rotate(-28deg)'},{filter:'none'}],{duration:380});buzz([18,30,18])}
export function bump(e,up=1,txt){if(!e)return;const c=up>0?'#8dffb0':'#ff8a76';an(e,[{scale:1,color:c},{scale:1.36,color:c,offset:.28},{scale:1,color:c,offset:.7},{scale:1}],{duration:620,easing:'ease-out'});if(txt&&!calm){const r=e.getBoundingClientRect();if(!r.width)return;const s=document.createElement('b');s.className='flt';s.textContent=txt;s.style.cssText=`left:${r.left+r.width/2}px;top:${r.top}px;color:${c}`;app().append(s);s.animate([{transform:'translate(-50%,0) scale(.6)',opacity:0},{transform:'translate(-50%,-70%) scale(1.15)',opacity:1,offset:.25},{transform:'translate(-50%,-190%) scale(1)',opacity:0}],{duration:900,easing:'ease-out'}).onfinish=()=>s.remove()}}
export function ready(e,col='#ffd98a'){if(!e)return;const r=e.getBoundingClientRect();if(!r.width)return;ring(r.left+r.width/2,r.top+r.height*.4,r.width*.85,col,.5,3);an(e,[{scale:1},{scale:1.12,offset:.35},{scale:1}],{duration:380,easing:'ease-out'})}
// moves only blocks that are positioned themselves: a transform on the static #hud would become the frame for everything inside it
export function thump(k=5){for(const e of document.getElementById('hud').children)if(getComputedStyle(e).position!=='static')an(e,[1,-.8,.55,-.3,0].map((v,i)=>({translate:`${(i%2?-1:1)*v*k*.4}px ${v*k}px`})),{duration:240,easing:'ease-out'})}
export function count(e,a,b,ms=380){if(!e)return;const n=e.lastChild;if(calm||a===b||!n){return}const t0=performance.now();const f=()=>{if(!e.isConnected)return;const k=clamp((performance.now()-t0)/ms,0,1),z=1-Math.pow(1-k,3);n.textContent=' '+Math.round(a+(b-a)*z);if(k<1)requestAnimationFrame(f)};f();bump(e.closest('.purse')||e,b-a);const c=b>a?'#ffe08a':'#ff8a76',r=e.getBoundingClientRect();if(calm||!r.width)return;const s=document.createElement('b');s.className='flt';s.textContent=(b>a?'+':'−')+Math.abs(b-a);s.style.cssText=`left:${r.left+r.width/2}px;top:${r.bottom+4}px;color:${c}`;app().append(s);s.animate([{transform:'translate(-50%,-30%)',opacity:0},{transform:'translate(-50%,0)',opacity:1,offset:.2},{transform:'translate(-50%,90%)',opacity:0}],{duration:1000,easing:'ease-out'}).onfinish=()=>s.remove()}
// gold pieces hop from the purse to whatever was bought
export function pay(to,n=5){const a=document.getElementById('gold')?.getBoundingClientRect(),b=to?.getBoundingClientRect?.()||to;if(!a||!b||calm)return;for(let i=0;i<n;i++)P.push({k:'coin',x0:a.left+14,y0:a.top+a.height/2,x1:b.left+b.width/2,y1:b.top+b.height/2,t:-i*.035,T:.34+i*.02,h:60+Math.random()*60,s:7+Math.random()*3})}
// ------------------------------------------------ little sparks on a canvas above the interface
export function burst(x,y,n,col,v=220){if(calm)return;for(let i=0;i<n;i++){const a=Math.random()*6.283,s=v*(.35+Math.random()*.9);P.push({k:'sp',x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-60,t:0,T:.28+Math.random()*.34,c:Math.random()<.3?'#fff6dc':col,s:1.4+Math.random()*1.8})}}
export function ring(x,y,r,col,T=.4,w=3){if(calm)return;P.push({k:'rg',x,y,r,c:col,t:0,T,s:w})}
function puff(x,y){if(calm)return;ring(x,y,20,'rgba(255,232,190,.75)',.26,2);burst(x,y,4,'#ffe2ab',90)}
export function tick(dt){const g=document.getElementById('ghost');
  if(drag.on&&g){let x=drag.tx,y=drag.ty;if(drag.mag&&drag.mag.isConnected){const r=drag.mag.getBoundingClientRect();if(r.width<innerWidth*.12){x+=(r.left+r.width/2-x)*.62;y+=(r.top+r.height/2-y)*.62}}if(calm){drag.x=x;drag.y=y}else{const k=1-Math.exp(-dt*26),px=drag.x;drag.x+=(x-drag.x)*k;drag.y+=(y-drag.y)*k;const v=(drag.x-px)/Math.max(dt,.004);drag.r+=(clamp(v*.022,-24,24)-drag.r)*(1-Math.exp(-dt*11));g.style.rotate=drag.r.toFixed(2)+'deg';g.style.scale=drag.mag?1.06:1}g.style.left=drag.x+'px';g.style.top=drag.y+'px'}
  if(!P.length){if(cv._d){cx.clearRect(0,0,cv.width,cv.height);cv._d=0}return}cv._d=1;cx.setTransform(dpr,0,0,dpr,0,0);cx.clearRect(0,0,innerWidth,innerHeight);cx.globalCompositeOperation='lighter';cx.lineCap='round';
  for(let i=P.length-1;i>=0;i--){const p=P[i];p.t+=dt;if(p.t<0)continue;const u=p.t/p.T;if(u>=1){if(p.k==='coin')burst(p.x1,p.y1,3,'#ffd070',120);P.splice(i,1);continue}
    if(p.k==='sp'){p.vy+=520*dt;p.vx*=Math.exp(-dt*2.6);p.x+=p.vx*dt;p.y+=p.vy*dt;cx.globalAlpha=1-u;cx.strokeStyle=p.c;cx.lineWidth=p.s*(1-u*.6);cx.beginPath();cx.moveTo(p.x,p.y);cx.lineTo(p.x-p.vx*.026,p.y-p.vy*.026);cx.stroke()}
    else if(p.k==='rg'){const e=1-Math.pow(1-u,3);cx.globalAlpha=(1-u)*(1-u);cx.strokeStyle=p.c;cx.lineWidth=p.s*(1-u)+.4;cx.beginPath();cx.arc(p.x,p.y,p.r*(.25+.75*e),0,6.283);cx.stroke()}
    else{const e=u*u*(3-2*u),x=p.x0+(p.x1-p.x0)*e,y=p.y0+(p.y1-p.y0)*e-Math.sin(u*Math.PI)*p.h,w=p.s*Math.abs(Math.cos(p.t*19));cx.globalCompositeOperation='source-over';cx.globalAlpha=1;cx.fillStyle='#a86a1c';cx.beginPath();cx.ellipse(x,y+1,Math.max(1.5,w),p.s,0,0,6.283);cx.fill();cx.fillStyle='#ffd56e';cx.beginPath();cx.ellipse(x,y,Math.max(1,w*.82),p.s*.84,0,0,6.283);cx.fill();cx.globalCompositeOperation='lighter'}}
  cx.globalAlpha=1}
export const busy=()=>P.length>0;
