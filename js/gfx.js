// Renderer, settings, texture arrays, PBR uber material and the cinematic post pipeline
import * as THREE from 'three';
import {SMAAPass} from 'three/addons/postprocessing/SMAAPass.js';
import {FXAAShader} from 'three/addons/shaders/FXAAShader.js';
// contact-hardening soft shadows: find what blocks the light first, then blur by how far away it is. shadow.radius = blur per unit of depth
{const C=THREE.ShaderChunk,k='shadowmap_pars_fragment',s=C[k],a=s.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'),b=s.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )',a);
C[k]=s.slice(0,a)+`#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
	{int nB=shadowMapSize.x<1500.?6:shadowMapSize.x<2500.?10:14,nF=shadowMapSize.x<1500.?10:shadowMapSize.x<2500.?18:30;
	float ig=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853;vec2 tx=1./shadowMapSize;float zr=shadowCoord.z,sr=clamp(shadowRadius*.075,3.*tx.x,.016),zb=0.,nb=0.;
	#ifdef SKIN_SH
	{float w=max(1.5*tx.x,min(shadowRadius*.0125,.0022)),q=0.;for(int i=0;i<30;i++){float r=sqrt((float(i)+.5)/30.),a=float(i)*2.3999632+ig;vec2 o=vec2(cos(a),sin(a))*r*w;q+=texture2DCompare(shadowMap,shadowCoord.xy+o,zr-w*.10);}shadow=q/30.;}
	#else
	for(int i=0;i<14;i++){if(i>=nB)break;float r=sqrt((float(i)+.5)/float(nB)),a=float(i)*2.3999632+ig;vec2 o=vec2(cos(a),sin(a))*r*sr;float d=unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy+o)),z=zr+dot(rpG,o)-r*sr*.03;if(d<z){zb+=zr-d+dot(rpG,o);nb+=1.;}}
	if(nb>.5){float w=clamp(zb/nb*shadowRadius,1.2*tx.x,.016);float s=0.;for(int i=0;i<30;i++){if(i>=nF)break;float r=sqrt((float(i)+.5)/float(nF)),a=float(i)*2.3999632+ig;vec2 o=vec2(cos(a),sin(a))*r*w;s+=texture2DCompare(shadowMap,shadowCoord.xy+o,zr+dot(rpG,o)-r*w*.03);}shadow=s/float(nF);}
	#endif
	}
	`+s.slice(b);C[k]=C[k].replace(/(float getShadow\([^{]*\{[\s\S]*?shadowCoord\.z \+= shadowBias;)/,`$1
vec2 rpG=vec2(0.);{vec3 dx=dFdx(shadowCoord.xyz),dy=dFdy(shadowCoord.xyz);float dt=dx.x*dy.y-dx.y*dy.x;if(abs(dt)>1e-14)rpG=clamp(vec2(dy.y*dx.z-dx.y*dy.z,dx.x*dy.z-dy.x*dx.z)/dt,-3.,3.);}`)}
export const LAYERS=['steel','iron','gold','leather','cloth','gambeson','mail','fur','bone','wood','stone','rock','mud','turf','bark','crystal','goblin','orc','skinA','skinB','skinC','eye','glow','coal','hair'];
// outfits carry their own baked relief: normal xy + occlusion, and an albedo gain (seams, wear, dirt)
export const MACRO=['peasant','gambeson','leather','plate','robe','gear','weapon'];
// hand painted faces, one array layer each; aMac 40 marks the geometry that wears one
export const FACES=16,FACE_ID=40;
export const LI=Object.fromEntries(LAYERS.map((n,i)=>[n,i]));
const METAL={steel:1,iron:.92,gold:1,mail:.9};
export const PRESETS={
  low:{scale:1,up:2,aa:'fxaa',shadow:1024,shadowDist:1,ao:0,gi:0,vol:0,bloom:1,dof:0,grass:.18,tex:512,lod:1,particles:.5,refl:64,grain:1,ca:0,cloth:0},
  medium:{scale:1,up:1,aa:'fxaa',shadow:2048,shadowDist:1,ao:1,gi:0,vol:1,bloom:1,dof:0,grass:.4,tex:512,lod:1,particles:.8,refl:128,grain:1,ca:0,cloth:1},
  high:{scale:1,up:0,aa:'smaa',shadow:3072,shadowDist:1,ao:1,gi:1,vol:1,bloom:1,dof:1,grass:.7,tex:1024,lod:0,particles:1,refl:256,grain:1,ca:1,cloth:1},
  ultra:{scale:1.25,up:0,aa:'msaa',shadow:4096,shadowDist:1,ao:2,gi:2,vol:2,bloom:1,dof:1,grass:1,tex:1024,lod:0,particles:1.3,refl:256,grain:1,ca:1,cloth:1}
};
export const U={time:{value:0},wind:{value:1},giScale:{value:1},frame:{value:0},hour:{value:0}};
export let renderer,S={...PRESETS.high};
export const caps={float:true,maxTex:4096,name:''};
const FSV='out vec2 vUv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);vUv=p;gl_Position=vec4(p*2.-1.,0.,1.);}';
const triGeo=new THREE.BufferGeometry();triGeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(9),3));triGeo.setDrawRange(0,3);
const fsCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),fsScene=new THREE.Scene(),fsMesh=new THREE.Mesh(triGeo);fsMesh.frustumCulled=false;fsScene.add(fsMesh);
export function fsMat(frag,uniforms,defines={}){return new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:FSV,fragmentShader:'precision highp float;precision highp int;in vec2 vUv;layout(location=0) out vec4 o;\n'+frag,uniforms,defines,depthTest:false,depthWrite:false,blending:THREE.NoBlending})}
export function pass(mat,target){fsMesh.material=mat;renderer.setRenderTarget(target||null);renderer.render(fsScene,fsCam)}
const rt=(w,h,o={})=>new THREE.WebGLRenderTarget(Math.max(1,w|0),Math.max(1,h|0),{type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,...o});

export function initRenderer(canvas){
  renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',stencil:false,preserveDrawingBuffer:false});
  renderer.outputColorSpace=THREE.LinearSRGBColorSpace;renderer.toneMapping=THREE.NoToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=true;renderer.info.autoReset=false;
  const gl=renderer.getContext();caps.maxTex=renderer.capabilities.maxTextureSize;const e=gl.getExtension('WEBGL_debug_renderer_info');caps.name=e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):'';caps.msaa=gl.getParameter(gl.MAX_SAMPLES);
  return renderer}
export function guessPreset(){const n=caps.name.toLowerCase();if(/swiftshader|llvmpipe|software|basic render/.test(n))return'low';if(/mali|adreno|powervr|apple gpu/.test(n)&&/mobi|android|iphone|ipad/i.test(navigator.userAgent))return'low';if(/rtx|radeon rx [6-9]|rx 9|arc|m[2-9] (pro|max|ultra)/.test(n))return'high';if(/intel|uhd|iris|vega|radeon\(tm\) graphics/.test(n))return'medium';return'high'}

// ------------------------------------------------ texture arrays
export const texU={tAlb:{value:null},tNrm:{value:null},tMac:{value:null},tFcA:{value:null},tFcN:{value:null},tFcM:{value:null}};
async function loadMacro(base,size,onOne){
  const n=MACRO.length,D=new Uint8Array(size*size*4*n),cv=document.createElement('canvas');cv.width=cv.height=size;const cx=cv.getContext('2d',{willReadFrequently:true});
  const im=u=>new Promise((res,rej)=>{const m=new Image();m.onload=()=>res(m);m.onerror=()=>rej(new Error('texture '+u));m.src=u});
  for(let i=0;i<n;i++){const[a,b]=await Promise.all(['n','g'].map(s=>im(`${base}m_${MACRO[i]}_${s}.jpg`)));cx.drawImage(a,0,0,size,size);const p=cx.getImageData(0,0,size,size).data;cx.drawImage(b,0,0,size,size);const q=cx.getImageData(0,0,size,size).data;for(let k=3;k<q.length;k+=4)p[k]=q[k-1];D.set(p,i*size*size*4);onOne&&onOne();await new Promise(r=>setTimeout(r))}
  const t=new THREE.DataArrayTexture(D,size,size,n);t.format=THREE.RGBAFormat;t.type=THREE.UnsignedByteType;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());t.needsUpdate=true;texU.tMac.value?.dispose();texU.tMac.value=t}
async function loadFaces(base,sz,onOne){
  const cv=document.createElement('canvas');const cx=cv.getContext('2d',{willReadFrequently:true});const im=u=>new Promise((res,rej)=>{const m=new Image();m.onload=()=>res(m);m.onerror=()=>rej(new Error('texture '+u));m.src=u});
  for(const[key,suf]of[['tFcA','_a'],['tFcN','_n'],['tFcM','_m']]){const size=suf==='_m'?Math.min(768,sz):sz;cv.width=cv.height=size;const D=new Uint8Array(size*size*4*FACES);for(let i=0;i<FACES;i+=4){const L=await Promise.all([0,1,2,3].filter(k=>i+k<FACES).map(k=>im(`${base}face${i+k}${suf}.jpg`)));L.forEach((m,k)=>{cx.drawImage(m,0,0,size,size);D.set(cx.getImageData(0,0,size,size).data,(i+k)*size*size*4);onOne&&onOne()});await new Promise(r=>setTimeout(r))}
    const t=new THREE.DataArrayTexture(D,size,size,FACES);t.format=THREE.RGBAFormat;t.type=THREE.UnsignedByteType;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());t.needsUpdate=true;texU[key].value?.dispose();texU[key].value=t}}
export async function loadLayers(base,size,onProg){
  const n=LAYERS.length,cv=document.createElement('canvas');cv.width=cv.height=size;const cx=cv.getContext('2d',{willReadFrequently:true});
  const A=new Uint8Array(size*size*4*n),N=new Uint8Array(size*size*4*n);let done=0;const tot=n*2+MACRO.length+FACES*3;
  const one=async(name,i,suf,dst)=>{let img=null;if(!['eye','glow','coal'].includes(name)){img=await new Promise((res,rej)=>{const m=new Image();m.onload=()=>res(m);m.onerror=()=>rej(new Error('texture '+name));m.src=base+name+suf+'.jpg'})}
    else if(name==='coal'){img=await new Promise(res=>{const m=new Image();m.onload=()=>res(m);m.onerror=()=>res(null);m.src=base+'rock'+suf+'.jpg'})}
    if(img){cx.drawImage(img,0,0,size,size);dst.set(cx.getImageData(0,0,size,size).data,i*size*size*4)}
    else{const v=suf==='_a'?[255,255,255,255]:[128,128,name==='eye'?26:200,255];const o=i*size*size*4;for(let k=0;k<size*size*4;k+=4){dst[o+k]=v[0];dst[o+k+1]=v[1];dst[o+k+2]=v[2];dst[o+k+3]=255}}
    onProg&&onProg(++done/tot)};
  const jobs=[];LAYERS.forEach((nm,i)=>jobs.push([nm,i,'_a',A],[nm,i,'_n',N]));
  for(let k=0;k<jobs.length;k+=6)await Promise.all(jobs.slice(k,k+6).map(j=>one(...j)));await loadMacro(base,size*2,()=>onProg&&onProg(++done/tot));await loadFaces(base,size,()=>onProg&&onProg(++done/tot));
  const mk=d=>{const t=new THREE.DataArrayTexture(d,size,size,n);t.format=THREE.RGBAFormat;t.type=THREE.UnsignedByteType;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());t.needsUpdate=true;t.onUpdate=()=>{t.image.data=null;t.source.data={width:size,height:size,depth:n,data:null}};return t};
  texU.tAlb.value?.dispose();texU.tNrm.value?.dispose();texU.tAlb.value=mk(A);texU.tNrm.value=mk(N);texU.tAlb.value.onUpdate=null;texU.tNrm.value.onUpdate=null}

// ------------------------------------------------ uber material
const metalGLSL='float metalOf(int l){'+LAYERS.map((n,i)=>METAL[n]?`if(l==${i})return ${METAL[n].toFixed(2)};`:'').join('')+'return 0.;}';
export function uber(o={}){
  const m=new THREE.MeshStandardMaterial({roughness:1,metalness:1,side:o.double?THREE.DoubleSide:THREE.FrontSide});
  m.userData.u={uFlash:{value:new THREE.Color(0,0,0)},uDis:{value:0},uTint:{value:new THREE.Color(1,1,1)},uSkin:{value:-1},uGlow:{value:1},uRim:{value:new THREE.Color(0,0,0)},uSway:{value:o.sway??1},uDye:{value:new THREE.Vector4(1,1,1,0)},uVest:{value:new THREE.Vector3(1,1,1)},uFace:{value:0},uTone:{value:new THREE.Vector3(1,1,1)},uIce:{value:0},uHem:{value:new THREE.Vector4(0,0,0,0)},uDq:{value:new THREE.Vector2(1,0)},uFem:{value:0},uHose:{value:new THREE.Vector3(1,1,1)}};
  m.defines={...(m.defines||{}),...(o.gi?{USE_BGI:''}:{})};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,texU,{uTime:U.time,uWind:U.wind,uGIS:U.giScale},m.userData.u);
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
attribute float aLayer;attribute float aMac;attribute vec2 uv2;attribute vec2 uv1;attribute vec4 color;varying vec2 vT2;varying float vMac;
#ifdef USE_BGI
attribute vec4 color_1;varying vec3 vGI;
#endif
varying vec2 vT;varying vec2 vDat;varying vec4 vTin;varying float vLay;varying vec3 vWP,vBp;uniform float uTime,uWind,uSway;uniform vec2 uDq;uniform float uFem;`)
    .replace('#include <begin_vertex>',`#include <begin_vertex>
// a woman's build, shaped in the rest pose before the bones move it: waist, ribs, shoulders, chest, hips
if(uFem>0.){vec3 b=transformed*uDq.x+vec3(0.,uDq.y,0.);float ax=abs(b.x),in_=smoothstep(.27,.17,ax);float ws=exp(-pow((b.y-1.17)/.115,2.)),rb=exp(-pow((b.y-1.345)/.11,2.)),hp=exp(-pow((b.y-.985)/.10,2.));float sx=1.-in_*(.125*ws+.085*rb-.035*hp),sz=1.-in_*(.07*ws+.10*rb*step(b.z,.0));b.x*=sx;b.z*=sz;b.x-=sign(b.x)*.016*smoothstep(1.30,1.44,b.y)*smoothstep(.10,.18,ax);vec2 q=vec2(ax-.076,b.y-1.325);b.z+=.030*exp(-dot(q,q)/.0042)*smoothstep(.02,.09,b.z);transformed=mix(transformed,(b-vec3(0.,uDq.y,0.))/uDq.x,uFem);}`)
    .replace('#include <project_vertex>',`vT=uv;vBp=position*uDq.x+vec3(0.,uDq.y,0.);vT2=uv2;vMac=aMac;vDat=uv1;vLay=aLayer;vec3 tq=color.rgb;vTin=vec4(tq*tq*3.,color.a);
#ifdef USE_BGI
vGI=color_1.rgb*color_1.rgb*2.;
#endif
if(uv1.y>.001&&aLayer<14.5&&uSway>0.){vec3 wp=(modelMatrix*vec4(transformed,1.)).xyz;float g=sin(uTime*1.7+wp.x*.9+wp.z*.7)*.6+sin(uTime*3.9+wp.x*2.3+wp.y*2.1)*.4;transformed+=(vec4(.035+.05*g,.012*g,.045*sin(uTime*2.6+wp.y*3.+wp.x),0.)*modelMatrix).xyz*uv1.y*uWind*uSway;}
#include <project_vertex>
vWP=(modelMatrix*vec4(transformed,1.)).xyz;`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
precision highp sampler2DArray;uniform sampler2DArray tAlb,tNrm,tMac,tFcA,tFcN;varying vec2 vT;varying vec2 vT2;varying float vMac;varying vec2 vDat;varying vec4 vTin;varying float vLay;varying vec3 vWP;uniform vec3 uFlash,uTint,uRim,uVest;uniform vec4 uDye;uniform float uDis,uSkin,uGlow,uTime,uGIS,uFace,uIce;uniform vec3 uTone;uniform vec4 uHem;uniform vec3 uHose;varying vec3 vBp;
#ifdef USE_BGI
varying vec3 vGI;
#endif
${metalGLSL}
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 gEmis;float gAO,gMk,gFw;vec4 gMac,gFn;
vec3 pn(vec3 N,vec2 uv,vec2 nm,float fd){vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 s0=dFdx(uv),s1=dFdy(uv);vec3 q1p=cross(q1,N),q0p=cross(N,q0);vec3 T=q1p*s0.x+q0p*s1.x,B=q1p*s0.y+q0p*s1.y;float dt=max(dot(T,T),dot(B,B));float sc=dt==0.?0.:inversesqrt(dt);return normalize((T*nm.x-B*nm.y)*sc*fd+N*sqrt(max(.05,1.-dot(nm,nm))));}`)
    .replace('#include <map_fragment>',`int lay=int(vLay+.5);if(uSkin>=0.&&lay>=18&&lay<=20)lay=int(uSkin+.5);vec3 uvl=vec3(vT,float(lay));vec4 tA=texture(tAlb,uvl),tN=texture(tNrm,uvl);gMk=vMac>-.5&&vMac<30.?1.:0.;gMac=gMk>.5?texture(tMac,vec3(vT2,vMac+.0)):vec4(.5,.5,1.,.5);gFw=0.;if(lay==24){float cv=max(tA.r,max(tA.g,tA.b));vec2 dx=dFdx(vT)*float(textureSize(tAlb,0).x),dy=dFdy(vT)*float(textureSize(tAlb,0).x);float ld=.5*log2(max(max(dot(dx,dx),dot(dy,dy)),1.));cv*=1.+ld*.55;if(cv<.20)discard;}vec3 alb=pow(tA.rgb,vec3(2.2))*vTin.rgb;if(lay==24)alb=mix(vec3(.55),pow(tA.rgb,vec3(1.3)),.65)*vTin.rgb*.62;if(lay>=18&&lay<=20){alb*=uTone;if(vMac>30.){gFw=smoothstep(.05,.20,vT2.x)*smoothstep(.95,.80,vT2.x)*smoothstep(.02,.12,vT2.y)*smoothstep(1.,.93,vT2.y);vec3 fu=vec3(vT2,uFace);gFn=texture(tFcN,fu);alb=mix(alb,pow(texture(tFcA,fu).rgb,vec3(2.2))*vTin.rgb,gFw);tN.b=mix(tN.b,.16+gFn.b*.86,gFw);}alb*=.80;}if(uDye.a>0.&&lay==4){float ld=dot(alb,vec3(.3,.59,.11));alb=mix(alb,uDye.rgb*ld,uDye.a);}if(uDye.a>0.&&lay==3){float lv=dot(alb,vec3(.3,.59,.11));alb=mix(alb,uVest*lv,.72);}if(lay==5)alb*=uHose;alb*=gMac.a*2.;gAO=vTin.a*gMac.b;float wear=vDat.x*(gMk>.5?.35:1.);float met=metalOf(lay);
float dirt=smoothstep(.75,.15,gAO)*(1.-.3*met);alb*=mix(vec3(1.),vec3(.42,.36,.30),dirt*.75);alb=mix(alb,min(alb*2.1+.03,vec3(.9)),wear*.55*(met>.5?1.:lay==9||lay==3?.6:.25));
gEmis=vec3(0.);if(lay==22){gEmis=vTin.rgb*7.*uGlow;alb=vec3(0.);}else if(lay==15){gEmis=alb*vDat.y*3.2*uGlow;}else if(lay==23){float k=vDat.y;float fl=.65+.35*sin(uTime*(2.+k*3.)+vWP.x*19.+vWP.z*23.);alb=vec3(.02);gEmis=mix(vec3(1.6,.09,.0),vec3(6.,1.9,.30),k)*k*k*fl*2.2*uGlow;}
if(uHem.y>0.&&vDat.y>=uHem.w){float ha=atan(vBp.x,vBp.z);vec2 hc=vec2(cos(ha),sin(ha));float h1=n3(vec3(hc*2.6,uHem.z)),h2=n3(vec3(hc*11.,uHem.z+3.7)),h3=n3(vec3(hc*34.,uHem.z+9.1));float hy=uHem.x+uHem.y*(h1*1.0-.35+pow(h2,3.)*1.5+h3*.12);if(vBp.y<hy)discard;alb*=mix(.55,1.,smoothstep(0.,.03,vBp.y-hy));}
if(uDis>0.){float dn=n3(vWP*9.)*.65+n3(vWP*27.)*.35;if(dn<uDis)discard;gEmis+=vec3(4.,1.1,.2)*smoothstep(.07,.0,dn-uDis);}
if(uIce>0.){float fn=n3(vWP*14.)*.6+n3(vWP*41.)*.4,ic=smoothstep(1.-uIce,1.35-uIce*.9,fn+.25*max(0.,normalize(cross(dFdx(vWP),dFdy(vWP))).y));alb=mix(alb,vec3(.13,.27,.40)*(.45+.8*fn),ic*.62);gEmis+=vec3(.004,.020,.036)*ic*uIce;}
diffuseColor.rgb=alb*uTint;`)
    .replace('#include <roughnessmap_fragment>',`float roughnessFactor=clamp(tN.b*(1.+dirt*.35)-wear*.10*met-(gMac.a-.5)*.22*(1.-met),.07,1.);`)
    .replace('#include <metalnessmap_fragment>',`float metalnessFactor=met*(1.-dirt*.45);`)
    .replace('#include <normal_fragment_maps>',`{if(int(vLay+.5)==24){normal*=faceDirection;}vec3 N0=normal;if(gMk>.5)N0=pn(N0,vT2,(gMac.rg*2.-1.)*1.12,faceDirection);else if(gFw>0.)N0=pn(N0,vT2,(gFn.rg*2.-1.)*1.25*gFw,faceDirection);normal=pn(N0,vT,(tN.rg*2.-1.)*(gMk>.5?.85:1.15*(1.-.75*gFw)),faceDirection);}`)
    .replace('#include <emissivemap_fragment>',`totalEmissiveRadiance+=gEmis+uFlash;`)
    .replace('#include <aomap_fragment>',`float gA=mix(1.,gAO,.92);
#ifdef USE_BGI
reflectedLight.indirectDiffuse+=vGI*BRDF_Lambert(material.diffuseColor)*3.14159*uGIS;
#endif
reflectedLight.indirectDiffuse*=gA;float dNV=saturate(dot(normal,geometryViewDir));reflectedLight.indirectSpecular*=saturate(pow(dNV+gA,exp2(-16.*material.roughness-1.))-1.+gA);reflectedLight.directDiffuse*=mix(1.,gA,.35);reflectedLight.directSpecular*=mix(1.,gA,.6);
float fr=pow(1.-dNV,3.);totalEmissiveRadiance+=uRim*fr;`)};
  m.customProgramCacheKey=()=>'uber'+(o.gi?'g':'')+(o.double?'d':'');return m}
export const depthMatFor=()=>null;

// ------------------------------------------------ post
const P={};let RTs={},W=0,H=0,smaa=null;
export const grade={exposure:1,lift:new THREE.Vector3(0,0,0),gain:new THREE.Vector3(1,1,1),sat:1,contrast:1,vig:.35,bloom:.16,fogCol:new THREE.Color(.4,.5,.52),fogDen:.012,fogH:.18,fogBase:0,sunCol:new THREE.Color(1,.8,.6),volStr:.6,focus:16,aperture:.0,maxD:120,fade:0,redness:0,aspectBars:0,mask:false};
const NOISE=`float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}`;
const DEPTH=`uniform highp sampler2D tDepth;uniform mat4 iP;uniform vec2 nf;float lin(float d){float z=d*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));}vec3 vpos(vec2 uv,float d){vec4 p=iP*vec4(uv*2.-1.,d*2.-1.,1.);return p.xyz/p.w;}`;
export function buildPost(){
  const v2=()=>new THREE.Vector2();
  P.ao=fsMat(`${DEPTH}${NOISE}uniform sampler2D tCol;uniform vec2 px;uniform mat4 mP;uniform float uR,uGI;
void main(){float d=textureLod(tDepth,vUv,0.).r;if(d>=.99999){o=vec4(0,0,0,1);return;}vec3 p=vpos(vUv,d);vec2 e=px;vec3 pr=vpos(vUv+vec2(e.x,0),textureLod(tDepth,vUv+vec2(e.x,0),0.).r),pl=vpos(vUv-vec2(e.x,0),textureLod(tDepth,vUv-vec2(e.x,0),0.).r),pu=vpos(vUv+vec2(0,e.y),textureLod(tDepth,vUv+vec2(0,e.y),0.).r),pd=vpos(vUv-vec2(0,e.y),textureLod(tDepth,vUv-vec2(0,e.y),0.).r);
vec3 dx=abs(pr.z-p.z)<abs(p.z-pl.z)?pr-p:p-pl,dy=abs(pu.z-p.z)<abs(p.z-pd.z)?pu-p:p-pd;vec3 n=normalize(cross(dx,dy));vec3 V=normalize(-p);float rad=uR*mP[1][1]*.5/-p.z;rad=min(rad,.28);float a0=ign(gl_FragCoord.xy)*6.2831853,j=fract(ign(gl_FragCoord.yx+17.)*1.7);float occ=0.;vec3 gi=vec3(0);float asp=px.x/px.y;
for(int i=0;i<DIRS;i++){float a=a0+float(i)*3.14159265/float(DIRS);vec2 dir=vec2(cos(a)*asp,sin(a));
 for(int s=-1;s<=1;s+=2){float hz=.08;for(int k=0;k<STEPS;k++){float t=(float(k)+j*.9+.1)/float(STEPS);vec2 uv=vUv+dir*float(s)*rad*t*t;if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)break;vec3 q=vpos(uv,textureLod(tDepth,uv,0.).r)-p;float l=length(q);float c=dot(q,n)/max(l,1e-4);float f=clamp(1.-l/uR,0.,1.);if(c>hz&&f>0.){float dc=(c-hz)*f;occ+=dc;hz=mix(hz,c,f);
  if(uGI>0.){vec3 cc=min(textureLod(tCol,uv,2.).rgb,vec3(6.));gi+=cc*dc;}}}}}
float N=float(DIRS*2);float ao=clamp(1.-occ/N*1.25,0.,1.);o=vec4(gi/N*uGI,ao);}`,{tDepth:{value:null},tCol:{value:null},iP:{value:new THREE.Matrix4()},mP:{value:new THREE.Matrix4()},nf:{value:v2()},px:{value:v2()},uR:{value:1.1},uGI:{value:1}},{DIRS:3,STEPS:5});
  P.blur=fsMat(`uniform sampler2D tIn;${DEPTH}uniform vec2 dir;void main(){float d0=lin(textureLod(tDepth,vUv,0.).r);vec4 s=textureLod(tIn,vUv,0.)*.22;float w=.22;for(int i=1;i<=4;i++){float g=exp(-float(i*i)*.09)*.2;for(int k=-1;k<=1;k+=2){vec2 u=vUv+dir*float(i*k);float d=lin(textureLod(tDepth,u,0.).r);float q=g*exp(-abs(d-d0)/(d0*.012+.02));s+=textureLod(tIn,u,0.)*q;w+=q;}}o=s/w;}`,{tIn:{value:null},tDepth:{value:null},iP:{value:new THREE.Matrix4()},nf:{value:v2()},dir:{value:v2()}});
  P.vol=fsMat(`${DEPTH}${NOISE}uniform sampler2D tSh;uniform mat4 mSh,iV;uniform vec3 cam,sunD,sunC,fogC;uniform float den,hF,hB,str,uTime,maxD;uniform int hasSh;
#include <packing>
#define unp unpackRGBAToDepth
float hs(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}
float shd(vec3 w){vec4 c=mSh*vec4(w,1.);vec3 q=c.xyz/c.w;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.||q.z>1.)return 1.;return step(q.z-.002,unp(textureLod(tSh,q.xy,0.)));}
void main(){float d=textureLod(tDepth,vUv,0.).r;vec3 vp=vpos(vUv,min(d,.99995));vec3 wp=(iV*vec4(vp,1.)).xyz;vec3 rd=wp-cam;float L=length(rd);rd/=L;float M=min(L,maxD);float st=M/float(STEPS),t=st*ign(gl_FragCoord.xy);float T=1.;vec3 S=vec3(0);float mu=dot(rd,sunD);float ph=.25+.9*pow(max(0.,.5+.5*mu),6.);
for(int i=0;i<STEPS;i++){vec3 p=cam+rd*t;float h=exp(-max(0.,p.y-hB)*hF);float nz=.45+1.1*vn(p*vec3(.22,.5,.22)+vec3(uTime*.18,0,uTime*.05));float dn=den*h*nz;float sh=hasSh==1?shd(p):1.;vec3 Li=fogC+sunC*(ph*sh*str);float a=exp(-dn*st);S+=T*(1.-a)*Li;T*=a;t+=st;}
if(L>M){float a=exp(-den*.35*(min(L,900.)-M)*exp(-max(0.,(cam+rd*M).y-hB)*hF*.35));S+=T*(1.-a)*(fogC+sunC*ph*str*.6);T*=a;}o=vec4(S,T);}`,{tDepth:{value:null},iP:{value:new THREE.Matrix4()},nf:{value:v2()},iV:{value:new THREE.Matrix4()},mSh:{value:new THREE.Matrix4()},tSh:{value:null},cam:{value:new THREE.Vector3()},sunD:{value:new THREE.Vector3()},sunC:{value:new THREE.Color()},fogC:{value:grade.fogCol},den:{value:.01},hF:{value:.2},hB:{value:0},str:{value:1},uTime:U.time,maxD:{value:60},hasSh:{value:0}},{STEPS:20});
  P.comp=fsMat(`uniform sampler2D tCol,tAO,tVol;${DEPTH}uniform float useAO,useVol;uniform vec2 hp;
vec4 ups(sampler2D t,float d0){vec4 s=vec4(0);float w=0.;for(int i=0;i<4;i++){vec2 u=vUv+(vec2(float(i&1),float(i>>1))-.5)*hp;float d=lin(textureLod(tDepth,u,0.).r);float q=1./(.02+abs(d-d0)/d0*20.);s+=textureLod(t,u,0.)*q;w+=q;}return s/w;}
void main(){float d=textureLod(tDepth,vUv,0.).r;float d0=lin(d);vec3 c=textureLod(tCol,vUv,0.).rgb;if(useAO>0.&&d<.99999){vec4 a=ups(tAO,d0);vec3 al=c/(1.+max(c.r,max(c.g,c.b)));vec3 ma=mix(vec3(a.a),max(vec3(a.a),((a.a*(2.04*al-.33)+(-4.795*al+.64))*a.a+(2.755*al+.69))*a.a),.8);c=c*ma+a.rgb*(.25+al*1.8)*1.6;}if(useVol>0.){vec4 v=ups(tVol,d0);c=c*v.a+v.rgb;}o=vec4(min(c,vec3(60.)),d0);}`,{tCol:{value:null},tAO:{value:null},tVol:{value:null},tDepth:{value:null},iP:{value:new THREE.Matrix4()},nf:{value:v2()},hp:{value:v2()},useAO:{value:1},useVol:{value:1}});
  P.dof=fsMat(`uniform sampler2D tIn;uniform float foc,ap,asp;${NOISE}float coc(float z){return clamp((z-foc)/z*ap,-1.,1.);}void main(){vec4 c=textureLod(tIn,vUv,0.);float c0=coc(c.a);vec3 s=c.rgb;float w=1.;float a=ign(gl_FragCoord.xy)*6.283;for(int i=1;i<TAPS;i++){float r=sqrt(float(i)/float(TAPS));float t=a+float(i)*2.399963;vec2 of=vec2(cos(t)*asp,sin(t))*r*MAXR;vec4 q=textureLod(tIn,vUv+of,0.);float cq=abs(coc(q.a));float cc=q.a>c.a?min(cq,abs(c0)):cq;float k=smoothstep(r-.12,r+.02,cc);float lum=1.+2.*max(0.,max(q.r,max(q.g,q.b))-1.);s+=min(q.rgb,vec3(12.))*k*lum;w+=k*lum;}o=vec4(s/w,1.);}`,{tIn:{value:null},foc:{value:16},ap:{value:1},asp:{value:1}},{TAPS:34,MAXR:'.012'});
  P.down=fsMat(`uniform sampler2D tIn;uniform vec2 px;uniform float thr;void main(){vec3 a=vec3(0);vec3 c=textureLod(tIn,vUv,0.).rgb;a+=c*.125;for(int i=0;i<4;i++){vec2 q=vec2(i<2?-1.:1.,(i&1)==0?-1.:1.);a+=textureLod(tIn,vUv+q*px,0.).rgb*.125;a+=textureLod(tIn,vUv+q*px*2.,0.).rgb*.03125;}for(int i=0;i<4;i++){vec2 q=i==0?vec2(2,0):i==1?vec2(-2,0):i==2?vec2(0,2):vec2(0,-2);a+=textureLod(tIn,vUv+q*px,0.).rgb*.0625;}if(thr>0.){float l=max(a.r,max(a.g,a.b));a*=smoothstep(thr*.45,thr*1.6,l);a=min(a,vec3(18.));}o=vec4(a,1.);}`,{tIn:{value:null},px:{value:v2()},thr:{value:0}});
  P.up=fsMat(`uniform sampler2D tIn,tB;uniform vec2 px;void main(){vec3 s=textureLod(tIn,vUv,0.).rgb*4.;for(int i=0;i<4;i++){vec2 q=vec2(i<2?-1.:1.,(i&1)==0?-1.:1.);s+=textureLod(tIn,vUv+q*px,0.).rgb;}for(int i=0;i<4;i++){vec2 q=i==0?vec2(1,0):i==1?vec2(-1,0):i==2?vec2(0,1):vec2(0,-1);s+=textureLod(tIn,vUv+q*px,0.).rgb*2.;}o=vec4(s/16.*.72+textureLod(tB,vUv,0.).rgb,1.);}`,{tIn:{value:null},tB:{value:null},px:{value:v2()}});
  P.final=fsMat(`uniform sampler2D tIn,tBl;uniform vec2 px;uniform float ex,bl,sat,con,vig,ca,gr,uTime,fade,red,bars;uniform vec3 lift,gain;uniform sampler2D tMk;uniform float useMk;${NOISE}
vec3 agx(vec3 c){c=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104)*c;c=clamp((log2(max(c,1e-10))+12.47393)/16.5,0.,1.);vec3 x2=c*c,x4=x2*x2;c=15.5*x4*x2-40.14*x4*c+31.96*x4-6.868*x2*c+.4298*x2+.1191*c-.00232;return c;}
vec3 agxo(vec3 c){c=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116)*c;return c;}
void main(){vec2 q=vUv-.5;vec3 c;if(ca>0.){vec2 k=q*dot(q,q)*.0045*ca;c=vec3(textureLod(tIn,vUv-k,0.).r,textureLod(tIn,vUv,0.).g,textureLod(tIn,vUv+k,0.).b);}else c=textureLod(tIn,vUv,0.).rgb;if(useMk>0.){vec2 m0=textureLod(tMk,vUv,0.).rg;vec2 mx=vec2(0.);for(int i=0;i<12;i++){float a=float(i)*.5236;vec2 dd=vec2(cos(a),sin(a));mx=max(mx,textureLod(tMk,vUv+dd*px*useMk,0.).rg);mx=max(mx,textureLod(tMk,vUv+dd*px*useMk*.5,0.).rg);}c*=1.+m0.r*.55+m0.g*.22;vec2 ed=clamp(mx-max(m0.r,m0.g),0.,1.);c=mix(c,vec3(1.25,.26,.07)/ex*1.9,ed.r*.74);c=mix(c,vec3(.24,.95,.86)/ex*.9,ed.g*.34*(1.-ed.r));}c+=textureLod(tBl,vUv,0.).rgb*bl;c*=ex;float r=dot(q*vec2(1.05,1.),q*vec2(1.05,1.));c*=mix(1.,smoothstep(.85,.10,r),vig);c=agx(c);c=pow(max(c,0.),vec3(con));c=mix(c,c*c*(3.-2.*c),.28);c=c*gain+lift*(1.-c);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat);c=agxo(c);c=mix(c,c*vec3(1.05,.35,.30),red*smoothstep(.08,.5,r));if(gr>0.){float n=fract(sin(dot(gl_FragCoord.xy+fract(uTime)*91.7,vec2(12.9898,78.233)))*43758.5453)-.5;c+=n*.018*gr*(1.-l*.6);}c+=(ign(gl_FragCoord.xy)-.5)/255.;c*=1.-fade;if(abs(q.y)>.5-bars)c=vec3(0);o=vec4(clamp(c,0.,1.),1.);}`,{tMk:{value:null},useMk:{value:0},tIn:{value:null},tBl:{value:null},px:{value:v2()},ex:{value:1},bl:{value:.2},sat:{value:1},con:{value:1},vig:{value:.3},ca:{value:1},gr:{value:1},uTime:U.time,fade:{value:0},red:{value:0},bars:{value:0},lift:{value:grade.lift},gain:{value:grade.gain}});
  // edge-adaptive spatial upsampling and contrast-adaptive sharpening after AMD FidelityFX Super Resolution 1 (MIT)
  P.easu=fsMat(`uniform sampler2D tIn;uniform vec2 iS,oS;
#define CF(p) textureLod(tIn,p,0.).rgb
void tap(inout vec3 aC,inout float aW,vec2 o_,vec2 d,vec2 l,float lb,float cl,vec3 c){vec2 v=vec2(dot(o_,d),dot(o_,vec2(-d.y,d.x)))*l;float d2=min(dot(v,v),cl);float B=.4*d2-1.,A=lb*d2-1.;B*=B;A*=A;B=1.5625*B-.5625;float w=B*A;aC+=c*w;aW+=w;}
void st(inout vec2 d,inout float l,float w,float a,float b,float c,float e,float f){float x=max(abs(e-c),abs(c-b)),dx=e-b;d.x+=dx*w;x=clamp(abs(dx)/max(x,1e-5),0.,1.);l+=x*x*w;float y=max(abs(f-c),abs(c-a)),dy=f-a;d.y+=dy*w;y=clamp(abs(dy)/max(y,1e-5),0.,1.);l+=y*y*w;}
float L(vec3 c){return c.g+.5*(c.r+c.b);}
void main(){vec2 pp=gl_FragCoord.xy*iS/oS-.5,fp=floor(pp);pp-=fp;vec2 q=1./iS;
#define T(x,y) CF((fp+vec2(x,y)+.5)*q)
vec3 b=T(0.,-1.),c=T(1.,-1.),i=T(-1.,1.),j=T(0.,1.),f=T(0.,0.),e=T(-1.,0.),k=T(1.,1.),l=T(2.,1.),h=T(2.,0.),g=T(1.,0.),oo=T(1.,2.),n=T(0.,2.);float bL=L(b),cL=L(c),iL=L(i),jL=L(j),fL=L(f),eL=L(e),kL=L(k),lL=L(l),hL=L(h),gL=L(g),oL=L(oo),nL=L(n);
vec2 d=vec2(0.);float ln=0.;st(d,ln,(1.-pp.x)*(1.-pp.y),bL,eL,fL,gL,jL);st(d,ln,pp.x*(1.-pp.y),cL,fL,gL,hL,kL);st(d,ln,(1.-pp.x)*pp.y,fL,iL,jL,kL,nL);st(d,ln,pp.x*pp.y,gL,jL,kL,lL,oL);
float r=dot(d,d);if(r<3.05e-5)d=vec2(1.,0.);else d/=sqrt(r);ln*=.5;ln*=ln;float s=dot(d,d)/max(abs(d.x),abs(d.y));vec2 l2=vec2(1.+(s-1.)*ln,1.-.5*ln);float lb=.5-.29*ln,cl=1./lb;vec3 mn=min(min(f,g),min(j,k)),mx=max(max(f,g),max(j,k)),aC=vec3(0.);float aW=0.;
tap(aC,aW,vec2(0.,-1.)-pp,d,l2,lb,cl,b);tap(aC,aW,vec2(1.,-1.)-pp,d,l2,lb,cl,c);tap(aC,aW,vec2(-1.,1.)-pp,d,l2,lb,cl,i);tap(aC,aW,vec2(0.,1.)-pp,d,l2,lb,cl,j);tap(aC,aW,-pp,d,l2,lb,cl,f);tap(aC,aW,vec2(-1.,0.)-pp,d,l2,lb,cl,e);tap(aC,aW,vec2(1.,1.)-pp,d,l2,lb,cl,k);tap(aC,aW,vec2(2.,1.)-pp,d,l2,lb,cl,l);tap(aC,aW,vec2(2.,0.)-pp,d,l2,lb,cl,h);tap(aC,aW,vec2(1.,0.)-pp,d,l2,lb,cl,g);tap(aC,aW,vec2(1.,2.)-pp,d,l2,lb,cl,oo);tap(aC,aW,vec2(0.,2.)-pp,d,l2,lb,cl,n);o=vec4(min(mx,max(mn,aC/aW)),1.);}`,{tIn:{value:null},iS:{value:v2()},oS:{value:v2()}});
  P.rcas=fsMat(`uniform sampler2D tIn;uniform float sh;void main(){ivec2 p=ivec2(gl_FragCoord.xy),m=textureSize(tIn,0)-1;
#define F(x,y) texelFetch(tIn,clamp(p+ivec2(x,y),ivec2(0),m),0).rgb
vec3 b=F(0,-1),d=F(-1,0),e=F(0,0),f=F(1,0),h=F(0,1);vec3 mn=min(min(b,d),min(f,h)),mx=max(max(b,d),max(f,h));vec3 a=min(mn,e)/max(4.*mx,1e-4),c=(1.-max(mx,e))/min(4.*mn-4.,-1e-4);vec3 l3=max(-a,c);float l=max(-.1875,min(max(l3.r,max(l3.g,l3.b)),0.))*sh;o=vec4((l*(b+d+h+f)+e)/(4.*l+1.),1.);}`,{tIn:{value:null},sh:{value:.80}});
  P.copy=fsMat('uniform sampler2D tIn;void main(){o=textureLod(tIn,vUv,0.);}',{tIn:{value:null}});
  P.fxaa=new THREE.ShaderMaterial({uniforms:THREE.UniformsUtils.clone(FXAAShader.uniforms),vertexShader:'varying vec2 vUv;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));vUv=p;gl_Position=vec4(p*2.-1.,0.,1.);}',fragmentShader:FXAAShader.fragmentShader,depthTest:false,depthWrite:false});
}
export let viewW=1,viewH=1;let OW=0,OH=0;
export const UP=[1,.77,.67,.5];         // share of the screen that is really rendered: off, quality, balanced, performance
export const dyn={k:1};                 // passing drop in sharpness while the card is busy. Never saved, never part of the player's settings
export function resize(w,h,dpr){
  const s=S.scale*dyn.k*Math.min(dpr,S.aa==='msaa'?1.5:1.25);viewW=w;viewH=h;W=Math.max(2,Math.round(w*s));H=Math.max(2,Math.round(h*s));renderer.setPixelRatio(1);const ur=UP[S.up||0];if(ur<1){OW=W;OH=H;W=Math.max(2,Math.round(W*ur));H=Math.max(2,Math.round(H*ur))}else OW=OH=0;renderer.setSize(OW||W,OH||H,false);
  for(const k in RTs){const r=RTs[k];Array.isArray(r)?r.forEach(x=>x.dispose()):r.dispose?.()}RTs={};
  const dt=new THREE.DepthTexture(W,H,THREE.UnsignedIntType);dt.format=THREE.DepthFormat;dt.minFilter=dt.magFilter=THREE.NearestFilter;
  RTs.scene=rt(W,H,{depthBuffer:true,samples:S.aa==='msaa'?Math.min(4,caps.msaa||4):0,depthTexture:dt,generateMipmaps:false});
  RTs.comp=rt(W,H);const hw=W/2,hh=H/2;if(S.ao||S.gi){RTs.ao=rt(hw,hh);RTs.ao2=rt(hw,hh)}if(S.vol)RTs.vol=rt(hw,hh),RTs.vol2=rt(hw,hh);if(S.dof)RTs.dof=rt(W,H);
  RTs.bd=[];RTs.bu=[];let bw=W/2,bh=H/2;for(let i=0;i<6&&bw>4&&bh>4;i++){RTs.bd.push(rt(bw,bh));RTs.bu.push(rt(bw,bh));bw/=2;bh/=2}
  RTs.mask=rt(W,H,{type:THREE.UnsignedByteType,depthBuffer:false});RTs.ldr=rt(W,H,{type:THREE.UnsignedByteType});if(OW){RTs.aa=rt(W,H,{type:THREE.UnsignedByteType});RTs.up=rt(OW,OH,{type:THREE.UnsignedByteType})}if(S.aa==='smaa'||S.aa==='msaa'){smaa?.dispose?.();smaa=new SMAAPass(W,H);smaa.renderToScreen=!OW}
}
// silhouettes of both armies, used to outline them and lift them off the ground
const maskMats=[[2,new THREE.MeshBasicMaterial({color:0x00ff00,side:THREE.DoubleSide,depthTest:false,depthWrite:false,fog:false})],[1,new THREE.MeshBasicMaterial({color:0xff0000,side:THREE.DoubleSide,depthTest:false,depthWrite:false,fog:false})]];
const sunV=new THREE.Vector3();
export function render(scene,camera,sun){
  renderer.info.reset();renderer.setRenderTarget(RTs.scene);renderer.setClearColor(0,1);renderer.clear();renderer.render(scene,camera);
  const D=RTs.scene.depthTexture,col=RTs.scene.texture;const set=m=>{const u=m.uniforms;u.tDepth.value=D;u.iP.value.copy(camera.projectionMatrixInverse);u.nf.value.set(camera.near,camera.far)};
  const hw=RTs.bd[0]?RTs.bd[0].width:W/2,hh=RTs.bd[0]?RTs.bd[0].height:H/2;let ao=false,vol=false;
  if(RTs.ao){const m=P.ao;const q=Math.max(S.ao,S.gi);if(m.defines.DIRS!==(q>1?4:3)){m.defines.DIRS=q>1?4:3;m.defines.STEPS=q>1?7:5;m.needsUpdate=true}set(m);m.uniforms.tCol.value=col;m.uniforms.mP.value.copy(camera.projectionMatrix);m.uniforms.px.value.set(1/W,1/H);m.uniforms.uGI.value=S.gi?1:0;pass(m,RTs.ao);set(P.blur);P.blur.uniforms.tIn.value=RTs.ao.texture;P.blur.uniforms.dir.value.set(1/hw,0);pass(P.blur,RTs.ao2);P.blur.uniforms.tIn.value=RTs.ao2.texture;P.blur.uniforms.dir.value.set(0,1/hh);pass(P.blur,RTs.ao);ao=true}
  if(RTs.vol){const m=P.vol,u=m.uniforms;const st=S.vol>1?32:18;if(m.defines.STEPS!==st){m.defines.STEPS=st;m.needsUpdate=true}set(m);u.iV.value.copy(camera.matrixWorld);u.cam.value.setFromMatrixPosition(camera.matrixWorld);const sm=sun?.shadow?.map;u.hasSh.value=sun?.castShadow&&sm?1:0;if(sm){u.tSh.value=sm.texture;u.mSh.value.copy(sun.shadow.matrix)}if(sun)u.sunD.value.copy(sunV.copy(sun.position).sub(sun.target.position).normalize());u.sunC.value.copy(grade.sunCol);u.den.value=grade.fogDen;u.hF.value=grade.fogH;u.hB.value=grade.fogBase;u.str.value=grade.volStr;u.maxD.value=grade.maxD;pass(m,RTs.vol);set(P.blur);P.blur.uniforms.tIn.value=RTs.vol.texture;P.blur.uniforms.dir.value.set(1/hw,0);pass(P.blur,RTs.vol2);P.blur.uniforms.tIn.value=RTs.vol2.texture;P.blur.uniforms.dir.value.set(0,1/hh);pass(P.blur,RTs.vol);vol=true}
  if(S.outline!==0&&grade.mask){const am=renderer.shadowMap.autoUpdate,bg=scene.background,ly=camera.layers.mask;renderer.shadowMap.autoUpdate=false;renderer.setRenderTarget(RTs.mask);renderer.setClearColor(0,0);renderer.clear();const ac=renderer.autoClear;renderer.autoClear=false;for(const[k,m]of maskMats){camera.layers.set(k);scene.overrideMaterial=m;renderer.render(scene,camera)}scene.overrideMaterial=null;camera.layers.mask=ly;renderer.autoClear=ac;renderer.shadowMap.autoUpdate=am;renderer.setClearColor(0,1)}
  {const m=P.comp,u=m.uniforms;set(m);u.tCol.value=col;u.useAO.value=ao?1:0;u.useVol.value=vol?1:0;u.tAO.value=ao?RTs.ao.texture:null;u.tVol.value=vol?RTs.vol.texture:null;u.hp.value.set(1/hw,1/hh);pass(m,RTs.comp)}
  let src=RTs.comp;if(RTs.dof&&grade.aperture>.01){const u=P.dof.uniforms;u.tIn.value=src.texture;u.foc.value=grade.focus;u.ap.value=grade.aperture;u.asp.value=H/W;pass(P.dof,RTs.dof);src=RTs.dof}
  let bl=null;if(S.bloom){let i=src.texture,w=W,h=H;RTs.bd.forEach((r,k)=>{const u=P.down.uniforms;u.tIn.value=i;u.px.value.set(1/w,1/h);u.thr.value=k===0?1.15:0;pass(P.down,r);i=r.texture;w=r.width;h=r.height});let up=RTs.bd.at(-1);for(let k=RTs.bd.length-2;k>=0;k--){const u=P.up.uniforms;u.tIn.value=up.texture;u.tB.value=RTs.bd[k].texture;u.px.value.set(1/up.width,1/up.height);pass(P.up,RTs.bu[k]);up=RTs.bu[k]}bl=up.texture}
  {const u=P.final.uniforms;u.tIn.value=src.texture;u.tBl.value=bl;u.px.value.set(1/W,1/H);u.ex.value=grade.exposure;u.bl.value=bl?grade.bloom:0;u.sat.value=grade.sat;u.con.value=grade.contrast;u.vig.value=grade.vig;u.ca.value=S.ca;u.gr.value=S.grain;u.fade.value=grade.fade;u.red.value=grade.redness;u.bars.value=grade.aspectBars;const mk=S.outline!==0&&grade.mask;u.useMk.value=mk?Math.max(1.6,H/1080*1.9):0;u.tMk.value=mk?RTs.mask.texture:null;
    const out=OW?RTs.aa:null;if(S.aa==='off')pass(P.final,out);else{pass(P.final,RTs.ldr);if((S.aa==='smaa'||S.aa==='msaa')&&smaa)smaa.render(renderer,out,RTs.ldr,0,false);else{P.fxaa.uniforms.tDiffuse.value=RTs.ldr.texture;P.fxaa.uniforms.resolution.value.set(1/W,1/H);pass(P.fxaa,out)}}
    if(OW){const e=P.easu.uniforms;e.tIn.value=RTs.aa.texture;e.iS.value.set(W,H);e.oS.value.set(OW,OH);pass(P.easu,RTs.up);P.rcas.uniforms.tIn.value=RTs.up.texture;pass(P.rcas,null)}}
  renderer.setRenderTarget(null)}
export const info=()=>({w:W,h:H,ow:OW,oh:OH,...renderer.info.render});
export const dbg={RTs:()=>RTs,P};
export const mem=()=>({geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,programs:renderer.info.programs.length});
export const compile=(sc,cam)=>renderer.compileAsync(sc,cam);
