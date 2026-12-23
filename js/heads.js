// Heads: faces with layered skin shading, wet eyes, strand hair. Geometry and maps are made in sov/hero (heads.py, sculpt_t.py)
import * as THREE from 'three';
import {texU,S} from './gfx.js';
// tangent-space perturbation straight from uv derivatives; both axes are normalised on their own so uneven unwraps keep their relief
const PN=`vec3 pnH(vec3 N,vec2 uv,vec2 nm){vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 s0=dFdx(uv),s1=dFdy(uv);vec3 a=cross(q1,N),b=cross(N,q0);vec3 T=a*s0.x+b*s1.x,B=a*s0.y+b*s1.y;float lt=dot(T,T),lb=dot(B,B);if(!(lt>1e-34)||!(lb>1e-34))return N;return normalize(T*inversesqrt(lt)*nm.x+B*inversesqrt(lb)*nm.y+N*sqrt(max(.04,1.-dot(nm,nm))));}`;
// one broken pixel would be smeared into a white glow by the bloom
const SAFE='outgoingLight=clamp(outgoingLight,vec3(0.),vec3(12.));\n#include <opaque_fragment>';
// a shadow edge on skin is not grey: red light has travelled under it
const SPOT=THREE.ShaderChunk.lights_fragment_begin;
const redShadow=SPOT.replace(/directLight\.color \*= \( directLight\.visible && receiveShadow \) \? (getShadow\([^;]*\)|getPointShadow\([^;]*\)) : 1\.0;/g,(m,g)=>`{float sh=(directLight.visible&&receiveShadow)?${g}:1.;directLight.color*=mix(vec3(sh),vec3(pow(sh,.62),pow(sh,.93),sh),SSS_BLEED*.8);}`);
const FXH=`uniform vec3 uFlash,uRim;uniform float uDis,uIce;varying vec3 vWP;float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z);}vec3 gFx;`,DIS=`gFx=uFlash;if(uDis>0.){float dn=n3(vWP*9.)*.65+n3(vWP*27.)*.35;if(dn<uDis)discard;gFx+=vec3(4.,1.1,.2)*smoothstep(.07,.0,dn-uDis);}if(uIce>0.){float fn=n3(vWP*14.)*.6+n3(vWP*41.)*.4,ic=smoothstep(1.-uIce,1.35-uIce*.9,fn+.15);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.27,.40)*(.45+.8*fn),ic*.62);gFx+=vec3(.004,.020,.036)*ic*uIce;}`,VW=`#include <project_vertex>
vWP=(modelMatrix*vec4(transformed,1.)).xyz;`,RIM=`{float fr=pow(1.-saturate(dot(normal,geometryViewDir)),3.);totalEmissiveRadiance+=uRim*fr*RIMK;}`;
export function skinMat(fx){
  const m=new THREE.MeshStandardMaterial({roughness:1,metalness:0});m.userData.u={tFcA:texU.tFcA,tFcN:texU.tFcN,tFcM:texU.tFcM,uDet:{value:1.15},uLay:{value:0},uTone:{value:new THREE.Vector3(1,1,1)},uStub:{value:0},uBrow:{value:.5},uScalp:{value:1},uTop:{value:9},uHair:{value:new THREE.Color(.03,.02,.015)},...fx};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,m.userData.u);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aC;varying vec4 vC_;varying vec2 vT;varying vec3 vWP;varying float vBY;').replace('#include <begin_vertex>','#include <begin_vertex>\nvC_=aC;vT=uv;vBY=position.y;').replace('#include <project_vertex>',VW);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
#define SSS_BLEED 1.
precision highp sampler2DArray;varying vec4 vC_;
#define vC saturate(vC_)
varying vec2 vT;varying float vBY;uniform sampler2DArray tFcA,tFcN,tFcM;uniform float uDet,uLay,uStub,uBrow,uScalp,uTop;uniform vec3 uTone,uHair;vec3 gNg,gNd,gM;${FXH}${PN}`)
    .replace('#include <map_fragment>',`vec3 fu=vec3(vT.x,1.-vT.y,uLay);gM=texture(tFcM,fu).rgb;vec3 al=pow(texture(tFcA,fu).rgb,vec3(2.2))*uTone;float bk=gM.b;float isB=uLay<13.5?step(.735,vT.y):0.;if(uStub>1.2&&isB<.5)bk=max(bk,.86*smoothstep(.10,.40,texture(tFcM,fu,4.).b));float sb=uLay<13.5?bk*mix(uStub,uBrow,isB):0.;al=mix(al,uHair*.8+al*.10,clamp(sb,0.,.9));float sc=vC.w*uScalp*smoothstep(uTop,uTop-.03,vBY);al=mix(al,uHair*.55+al*.05,sc*.88);diffuseColor.rgb=al;${DIS}`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(gM.r,.2,1.);')
    .replace('#include <normal_fragment_maps>',`gNg=normal;{vec2 nm=texture(tFcN,vec3(vT.x,1.-vT.y,uLay)).rg*2.-1.;gNd=pnH(normal,vT,nm*uDet);normal=normalize(mix(gNg,gNd,.75));}`)
    .replace('#include <lights_physical_pars_fragment>',`#include <lights_physical_pars_fragment>
float lobe(vec3 N,vec3 V_,vec3 L,float a){vec3 H=normalize(L+V_);float nh=saturate(dot(N,H)),nl=saturate(dot(N,L)),nv=saturate(dot(N,V_)),vh=saturate(dot(V_,H));float a2=a*a;float F=.028+.972*pow(1.-vh,5.);float d=nh*nh*(a2-1.)+1.;float D=a2/(3.14159*d*d);float gv=nl*sqrt(a2+(1.-a2)*nv*nv),gl=nv*sqrt(a2+(1.-a2)*nl*nl);return F*D*.5/max(gv+gl,1e-4)*nl;}
void RE_Skin(const in IncidentLight dl,const in vec3 P,const in vec3 N,const in vec3 V_,const in vec3 cN,const in PhysicalMaterial mt,inout ReflectedLight o){
 vec3 L=dl.direction;float cv=.35+vC.y*1.1;vec3 w=vec3(.36,.13,.055)*cv;
 vec3 nl=vec3(dot(normalize(mix(gNd,gNg,.88)),L),dot(normalize(mix(gNd,gNg,.55)),L),dot(normalize(mix(gNd,gNg,.28)),L));
 vec3 d=saturate((nl+w)/(1.+w));d*=mix(vec3(1.),d,w*1.6);
 o.directDiffuse+=dl.color*d*BRDF_Lambert(mt.diffuseColor);
 float thin=vC.z;if(thin>.01){float tr=pow(saturate(dot(V_,-normalize(L+N*.35))*.6+.4),2.)*thin;o.directDiffuse+=dl.color*tr*vec3(.36,.060,.022);}
 float r=mt.roughness,occ=mix(.35,1.,gM.g);float s=lobe(gNd,V_,L,pow(r*.80,2.))*.55+lobe(N,V_,L,pow(min(1.,r*1.35),2.))*.60;
 o.directSpecular+=dl.color*s*occ;
 float nv=saturate(dot(gNg,V_));o.directSpecular+=dl.color*pow(1.-nv,4.)*saturate(dot(gNg,L)*.7+.3)*.030;}
#undef RE_Direct
#define RE_Direct RE_Skin`)
    .replace('#include <lights_fragment_begin>',redShadow)
    .replace('#include <aomap_fragment>',`float gA=vC.x;vec3 ga=pow(vec3(gA),vec3(.72,1.,1.08));reflectedLight.indirectDiffuse*=ga*mix(.8,1.,gM.g);reflectedLight.indirectSpecular*=saturate(pow(saturate(dot(gNd,geometryViewDir))+gA,2.)-1.+gA)*mix(.35,1.,gM.g);reflectedLight.directDiffuse*=mix(vec3(1.),ga,.35);reflectedLight.directSpecular*=mix(.4,1.,smoothstep(.15,.7,gA));${RIM.replace('RIMK','.8')}`).replace('#include <opaque_fragment>',SAFE).replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=gFx;')};
  m.defines={...m.defines,SKIN_SH:1};m.customProgramCacheKey=()=>'skinT';return m}
export function eyeMat(o={},fx){const m=new THREE.MeshStandardMaterial({roughness:1,metalness:0});m.userData.u={uIris:{value:new THREE.Color(o.iris||0x5b6a5a)},uInv:{value:new THREE.Matrix3()},uPup:{value:.34},uSeed:{value:o.seed||0},...fx};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,m.userData.u);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vL,vEL,vWP;').replace('#include <project_vertex>','#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;vL=position;vEL=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
#define SSS_BLEED .6
${FXH}varying vec3 vL,vEL;uniform vec3 uIris;uniform float uPup,uSeed;uniform mat3 normalMatrix;float gW,gLid,gIr;vec3 gIN;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21)+uSeed);p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`)
    .replace('#include <map_fragment>',`vec3 p=normalize(vL);float th=length(p.xy);const float RI=.395;
vec3 vv=normalize(vL-vEL);vec3 nn=normalize(vec3(p.xy*1.55,p.z));float inC=smoothstep(RI*1.10,RI*.93,th)*step(0.,p.z);
vec3 rf=refract(vv,nn,1./1.336);float zI=.90;vec2 q=p.xy+rf.xy*((zI-p.z)/min(rf.z,-.05));float r=length(q)/RI,a=atan(q.y,q.x);
float f1=vn2(vec2(a*22.,r*3.)),f2=vn2(vec2(a*52.+3.,r*5.)),f3=vn2(vec2(a*8.,r*7.+9.));float fib=pow(f1*.55+f2*.45,1.3);
vec3 ic=uIris*(.30+1.55*fib)*(1.+.35*(f3-.5));ic=mix(ic,vec3(.36,.20,.085)*(.45+1.2*fib),smoothstep(.64,.40,r)*.70);ic*=mix(1.,.22,smoothstep(.80,1.0,r));float pup=smoothstep(uPup+.045,uPup-.02,r+.02*(f2-.5));ic*=1.-.985*pup;
float vein=pow(saturate(1.-abs(vn2(vec2(p.y*17.+p.x*3.,abs(p.x)*5.))*2.-1.)),14.)*smoothstep(.46,.95,abs(p.x));float ve2=pow(saturate(1.-abs(vn2(vec2(p.y*39.+p.x*7.,abs(p.x)*11.+4.))*2.-1.)),10.)*smoothstep(.55,1.,abs(p.x));
vec3 sc=vec3(.60,.545,.49)*(.92+.12*vn2(p.xy*9.));sc=mix(sc,vec3(.52,.21,.16),clamp(vein*.42+ve2*.25,0.,.6));sc=mix(sc,vec3(.50,.28,.22),smoothstep(.55,1.,abs(p.x))*.38);sc*=mix(vec3(.42,.46,.52),vec3(1.),smoothstep(RI*.98,RI*1.22,th));
gIr=inC;diffuseColor.rgb=mix(sc,ic,inC);${DIS}gIN=normalize(vec3(-q*.75/RI*.8,1.));`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.17,.075,gIr);')
    .replace('#include <normal_fragment_maps>',`gLid=1.;vec3 gEn=normal;gEn=normalize(gEn+(vec3(vn2(p.xy*31.),vn2(p.xy*31.+7.),0.)-.5)*.045*(1.-gIr));vec3 gIv=normalize(normalMatrix*gIN);normal=gEn;`)
    .replace('#include <lights_physical_pars_fragment>',`#include <lights_physical_pars_fragment>
vec3 gIv2;void RE_Eye(const in IncidentLight dl,const in vec3 P,const in vec3 N,const in vec3 V_,const in vec3 cN,const in PhysicalMaterial mt,inout ReflectedLight o){vec3 L=dl.direction;float n1=saturate((dot(N,L)+.22)/1.22),n2=saturate(dot(gIv2,L));o.directDiffuse+=dl.color*mix(n1,pow(n2,1.3)*1.35,gIr)*BRDF_Lambert(mt.diffuseColor);vec3 H=normalize(L+V_);float a=mt.roughness*mt.roughness,a2=a*a,nh=saturate(dot(N,H)),d=nh*nh*(a2-1.)+1.;float F=.045+.955*pow(1.-saturate(dot(V_,H)),5.);o.directSpecular+=min(dl.color*F*a2/(3.14159*d*d)*.25*saturate(dot(N,L)),vec3(9.));}
#undef RE_Direct
#define RE_Direct RE_Eye`)
    .replace('#include <lights_fragment_begin>','gIv2=gIv;\n'+redShadow)
    .replace('#include <aomap_fragment>',`float up=smoothstep(.40,.02,p.y+abs(p.x)*.10),dn=smoothstep(-.52,-.16,p.y);float oc=mix(.16,1.,up)*mix(.45,1.,dn)*mix(1.,.55,smoothstep(.55,.95,abs(p.x)));reflectedLight.directDiffuse*=oc;reflectedLight.indirectDiffuse*=oc*.9;reflectedLight.indirectSpecular*=mix(.15,1.25,oc*oc);reflectedLight.directSpecular*=smoothstep(.12,.45,oc);`).replace('#include <opaque_fragment>',SAFE).replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=gFx;')};
  m.customProgramCacheKey=()=>'eyeT';return m}
// hair: two shifted highlights along the strand, light bleeding through, dark between the layers
export function hairMats(t,o={},fx){const mk=(blend)=>{const m=new THREE.MeshStandardMaterial({roughness:1,metalness:0,side:THREE.DoubleSide,transparent:blend,depthWrite:!blend});m.userData.u={tH:{value:t},uRoot:{value:new THREE.Color(...(o.root||[.030,.019,.012]))},uTip:{value:new THREE.Color(...(o.tip||[.115,.070,.040]))},uGrey:{value:o.grey??.10},uCut:{value:o.cut??.42},uFat:{value:o.fat??.34},uSoft:{value:o.soft??.16},uGain:{value:o.gain??1.7},...fx};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,m.userData.u);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aC;attribute vec3 aT;varying vec2 vC_,vH;varying vec3 vTg,vWP;varying float vR;').replace('#include <begin_vertex>','#include <begin_vertex>\nvC_=aC.xy;vH=uv;vR=aC.z;\n#ifdef USE_SKINNING\nvTg=normalize(normalMatrix*(skinMatrix*vec4(aT,0.)).xyz);\n#else\nvTg=normalize(normalMatrix*aT);\n#endif\n').replace('#include <project_vertex>',VW);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
#define SSS_BLEED .35
${FXH}varying vec2 vC_,vH;
#define vC saturate(vC_)
varying vec3 vTg;varying float vR;uniform sampler2D tH;uniform vec3 uRoot,uTip;uniform float uGrey,uCut,uFat,uSoft,uGain;vec4 gH;vec3 gT;`)
    .replace('#include <map_fragment>',`gH=texture2D(tH,vH);float al=gH.g;vec2 dx=dFdx(vH*vec2(2048.,1024.)),dy=dFdy(vH*vec2(2048.,1024.));float ld=.5*log2(max(max(dot(dx,dx),dot(dy,dy)),1.));al=min(1.,al*(1.+ld*uFat));al*=smoothstep(1.02,.86,vR)*smoothstep(0.,uSoft,vR+(gH.r-.5)*uSoft);
${blend?'if(al<.02)discard;diffuseColor.a=min(1.,al*uGain);':'if(al<uCut)discard;'}
float id=fract(gH.r+vC.y*7.13);vec3 hc=mix(uRoot,uTip,smoothstep(.05,.95,vR)*.75+.25*id);hc*=.62+.76*id;hc=mix(hc,vec3(.23,.215,.20)*(.6+.6*id),smoothstep(1.-uGrey*1.6,1.,fract(vC.y*13.7)*.6+gH.r*.4)*.7);diffuseColor.rgb=hc*mix(.42,1.,gH.b)*mix(.35,1.,vC.x);${DIS}`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=.55;')
    .replace('#include <normal_fragment_maps>','if(!gl_FrontFacing)normal=-normal;gT=normalize(vTg+normal*(gH.r-.5)*.28);')
    .replace('#include <lights_physical_pars_fragment>',`#include <lights_physical_pars_fragment>
float kk(vec3 T,vec3 H,float e){float d=dot(T,H);return pow(sqrt(max(0.,1.-d*d)),e)*smoothstep(-1.,0.,d);}
void RE_Hair(const in IncidentLight dl,const in vec3 P,const in vec3 N,const in vec3 V_,const in vec3 cN,const in PhysicalMaterial mt,inout ReflectedLight o){vec3 L=dl.direction,H=normalize(L+V_);float nl=dot(N,L),tl=dot(gT,L);float df=mix(saturate(nl*.62+.38),sqrt(max(0.,1.-tl*tl)),.35)*saturate(nl*1.6+.95);
o.directDiffuse+=dl.color*df*mt.diffuseColor*RECIPROCAL_PI*1.25;vec3 T1=normalize(gT-N*.10),T2=normalize(gT+N*.17);float vis=saturate(nl*2.+.55)*vC.x*mix(.35,1.,gH.b);float s1=kk(T1,H,80.)*.020,s2=kk(T2,H,22.)*.42;o.directSpecular+=dl.color*vis*(vec3(s1)+mt.diffuseColor*s2);
float bk=pow(saturate(dot(-V_,L)),5.);o.directDiffuse+=dl.color*bk*sqrt(max(0.,1.-tl*tl))*mt.diffuseColor*1.1*vC.x;}
#undef RE_Direct
#define RE_Direct RE_Hair`)
    .replace('#include <lights_fragment_begin>',redShadow)
    .replace('#include <aomap_fragment>',`reflectedLight.indirectDiffuse*=vC.x*.85;reflectedLight.indirectSpecular*=vC.x*vC.x*.16*gH.b;${RIM.replace('RIMK','.45')}`).replace('#include <opaque_fragment>',SAFE).replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=gFx*.6;')};
  m.customProgramCacheKey=()=>'hairT'+(blend?1:0);return m};return[mk(false),mk(true)]}

// ------------------------------------------------ the packed meshes
let H=null,strand=null;const geos=new Map();
export function setHeads(buf){const n=new DataView(buf).getUint32(0,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n)));H={j,buf,o:4+n}}
export async function loadStrands(url){strand=await new Promise((ok,no)=>new THREE.TextureLoader().load(url,t=>{t.colorSpace=THREE.NoColorSpace;t.anisotropy=8;t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;ok(t)},undefined,no))}
export const has=n=>!!H?.j.parts[n];
export function headGeo(n){let g=geos.get(n);if(g)return g;const p=H.j.parts[n],b=H.buf,o=H.o;if(!p){console.warn('no head part',n);return null}g=new THREE.BufferGeometry();const P=new Float32Array(p.n*3),st=p.rib?2:1;
  // stored as differences, one component after the other
  const un=(k,T,s)=>{const a=new T(b.slice(o+p[k][0],o+p[k][0]+p[k][1]*T.BYTES_PER_ELEMENT)),r=new T(p.n*s),n=p.n,c=a.length/n;for(let q=0;q<c;q++)for(let i=0,f=q*n;i<n;i++)r[i*s+q]=i<st?a[f+i]:a[f+i]+r[(i-st)*s+q];return r};
  const q=un('p',Int16Array,3);for(let i=0;i<p.n;i++)for(let k=0;k<3;k++)P[i*3+k]=p.o[k]+q[i*3+k]*p.s[k];
  const A=(nm,k,T,s,nz,mul)=>{if(!p[k])return;const a=un(k,T,s);if(mul)for(let i=0;i<a.length;i++)a[i]*=mul;g.setAttribute(nm,new THREE.BufferAttribute(a,s,nz))};g.setAttribute('position',new THREE.BufferAttribute(P,3));A('normal','nr',Int8Array,4,true,4);A('aT','t',Int8Array,4,true,4);A('uv','uv',Uint16Array,2,true,p.rib?16:0);A('aC','c',Uint8Array,4,true);A('skinIndex','ji',Uint8Array,4);A('skinWeight','jw',Uint8Array,4,true);{const w=g.attributes.skinWeight.array;for(let i=0;i<w.length;i+=4)w[i]=255-w[i+1]-w[i+2]-w[i+3]}
  if(p.i){const T=p.ix===4?Uint32Array:Uint16Array;g.setIndex(new THREE.BufferAttribute(new T(b.slice(o+p.i[0],o+p.i[0]+p.i[1]*p.ix)),1))}
  else{let t=0;for(const[m,s]of p.rib)t+=m*(s-1)*6;const I=p.n>65535?new Uint32Array(t):new Uint16Array(t);let k=0,v=0;for(const[m,s]of p.rib)for(let a=0;a<m;a++,v+=s*2)for(let c=0;c<s-1;c++){const q=v+c*2;I[k++]=q;I[k++]=q+1;I[k++]=q+2;I[k++]=q+1;I[k++]=q+3;I[k++]=q+2}g.setIndex(new THREE.BufferAttribute(I,1))}
  g.computeBoundingSphere();geos.set(n,g);return g}
const HC={black:[[.0055,.0045,.004],[.021,.017,.015]],brown:[[.020,.012,.008],[.088,.051,.028]],dark:[[.012,.0085,.0065],[.046,.031,.021]],chest:[[.022,.0095,.0055],[.115,.044,.021]],ginger:[[.036,.0115,.004],[.20,.064,.017]],blond:[[.060,.036,.017],[.27,.180,.086]],ash:[[.036,.030,.024],[.145,.121,.094]],grey:[[.055,.053,.050],[.20,.195,.185]],white:[[.12,.117,.112],[.36,.352,.335]]};
const lin=c=>c.map(v=>v**2.2);const NEU=lin([0.702,0.573,0.514]);
const eyeG=(()=>{const mk=(a,b)=>{const g=new THREE.SphereGeometry(1,a,b,0,Math.PI*2,0,Math.PI*.62);g.rotateX(Math.PI/2);const p=g.attributes.position,v=new THREE.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const t=Math.hypot(v.x,v.y);if(v.z>0){v.multiplyScalar(1+.142*Math.pow(Math.max(0,1-(t/.74)**2),1.7));p.setXYZ(i,v.x,v.y,v.z)}}g.computeVertexNormals();return g};let a,b;return hi=>hi?(a=a||mk(40,26)):(b=b||mk(14,9))})();
const IR={hazel:0x6a5a34,blue:0x57748c,grey:0x6d7a7c,brown:0x3e2413,green:0x55683f,dark:0x24140b};
let depthM=null;const hairDepth=()=>depthM=depthM||new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide,alphaTest:.45,alphaMap:strand});
// everything above the collar for one soldier. fx = the uniforms he shares with his clothes (flash, dissolve, rim, frost)
export class Head{
  constructor(ch){this.c=ch;this.m={};const fx=this.fx={uFlash:ch.u.uFlash,uDis:ch.u.uDis,uRim:ch.u.uRim,uIce:ch.u.uIce};this.skin=skinMat(fx);this.nk=skinMat(fx);const L=ch.lib;if(!L.rest){L.rest={};L.rig.updateMatrixWorld(true);const r0=new THREE.Matrix4().copy(L.rig.matrixWorld).multiply(new THREE.Matrix4().copy(L.rig.matrix).invert()).invert();L.rig.traverse(b=>{L.rest[b.name]=new THREE.Matrix4().multiplyMatrices(r0,b.matrixWorld).invert()})}const ix=H.j.bones.map(n=>n.replace('.',''));this.sk=new THREE.Skeleton(ix.map(n=>ch.bones[n]),ix.map(n=>L.rest[n]));this.bind=new THREE.Matrix4();this.headInv=L.rest.head;this.eyes=[0,1].map(i=>{const e=new THREE.Mesh(eyeG(ch.hi),eyeMat({seed:i*3.7},fx));e.matrixAutoUpdate=false;e.frustumCulled=false;e.receiveShadow=true;ch.bones.head.add(e);return e})}
  put(slot,name,mat,o={}){const k='h_'+slot,P=this.c.parts,old=P[k];if(old){if(old.userData.nm===name&&!o.force){return old}this.c.g.remove(old);delete P[k]}if(!name)return null;const g=headGeo(name+(this.c.hi?'':'_l'))||headGeo(name);if(!g)return null;const m=new THREE.SkinnedMesh(g,mat);m.bind(this.sk,this.bind);m.castShadow=!!o.cast;m.receiveShadow=o.rec??true;m.frustumCulled=false;m.userData.nm=name;m.userData.head=1;if(o.ro)m.renderOrder=o.ro;if(o.depth)m.customDepthMaterial=hairDepth();if(this.c.side)m.layers.enable(this.c.side);this.c.g.add(m);P[k]=m;return m}
  // L: {face, hair, beard, hc, tone, iris, stub, fem}; cover: helmet that hides the hair, mask: one that hides the jaw as well
  dress(L,cover,mask){const f=L.face,hi=this.c.hi,[rt,tp]=HC[L.hc]||HC.dark;const hs=k=>{const w=lin(L.tone);return w.map((v,i)=>v/NEU[i])};for(const m of[this.skin,this.nk]){const u=m.userData.u;u.uTone.value.set(...hs().map(v=>v*.64));u.uHair.value.setRGB(...rt.map((v,i)=>v*.55+tp[i]*.30));u.uScalp.value=L.hair==='ring'||L.hair==='mohawk'?.55:1;u.uTop.value=L.hair==='ring'?1.785:9}this.skin.userData.u.uLay.value=f;this.nk.userData.u.uLay.value=14+L.fem;this.skin.userData.u.uStub.value=L.stub;this.skin.userData.u.uBrow.value=L.fem?0:.6;
    const key=[L.hc,L.grey].join();if(this.key!==key){this.key=key;for(const k in this.m)this.m[k].dispose();const o={root:rt,tip:tp,grey:L.grey||0};const[a,b]=hairMats(strand,{...o,cut:hi?.46:.34,fat:.30,soft:.20,gain:1.5},this.fx),[,t]=hairMats(strand,{...o,root:rt.map(v=>v*1.05),tip:tp.map(v=>v*.7),fat:.12,soft:.05,gain:hi?1.9:2.2},this.fx),[,w]=hairMats(strand,{...o,grey:(L.grey||0)*.6,root:rt.map(v=>v*.85),tip:tp.map(v=>v*.55),fat:.05,soft:.08,gain:hi?(L.fem?1.05:1.5):1.9},this.fx);const[c]=hairMats(strand,{...o,root:rt.map(v=>v*1.0),tip:tp.map(v=>v*.62),cut:hi?.28:.26,fat:.34,soft:.05},this.fx);this.m={a,b,t,w,c};this.re=1}
    const F={force:this.re};this.re=0;this.put('face','face'+f,this.skin,{cast:1});this.put('neck','neck'+L.fem,this.nk,{cast:1});this.put('brow','brow'+f,this.m.w,{...F,ro:3});if(!this.lm)this.lm=new THREE.MeshStandardMaterial({color:0x040302,roughness:1,envMapIntensity:0,side:THREE.DoubleSide,transparent:true,opacity:.75,depthWrite:false});this.put('lash',hi?'lash'+f:null,this.lm);
    const hn=cover===2?`hair${L.fem}_${L.fem?'tied':L.hair==='ring'?'ring':'crop'}`:cover?null:`hair${L.fem}_${L.hair}`;this.put('hair',hn,this.m.a,{...F,cast:1,depth:1});this.put('hairB',hi&&hn?hn:null,this.m.b,{...F,ro:3});const bn=L.beard&&!mask?`beard${f}_${L.beard}`:null;this.put('beard',bn,L.beard==='short'?this.m.t:this.m.c,{...F,ro:L.beard==='short'?3:0,cast:L.beard!=='short',depth:1});this.put('beardB',bn&&hi&&L.beard!=='short'?bn:null,this.m.b,{...F,ro:3});
    const E=H.j.eyes[f];this.eyes.forEach((e,i)=>{const[x,y,z,r]=E[i];e.matrix.copy(this.headInv).multiply(new THREE.Matrix4().makeTranslation(x,y,z)).multiply(new THREE.Matrix4().makeScale(r*.985,r*.985,r*.985));e.matrixWorldNeedsUpdate=true;e.material.userData.u.uIris.value.setHex(IR[L.iris]||IR.brown)})}
  mark(side){for(const e of this.eyes){e.layers.disable(1);e.layers.disable(2);if(side)e.layers.enable(side)}}
  dispose(){this.skin.dispose();this.nk.dispose();for(const k in this.m)this.m[k].dispose();this.lm?.dispose();for(const e of this.eyes)e.material.dispose();this.sk.dispose()}
}
