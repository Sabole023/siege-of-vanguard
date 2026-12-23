// Deterministic rules engine. No rendering, no DOM. Fixed step, emits events for the view.
import * as D from './data.js';
export const DT=1/30;
export function rng(seed){let a=seed>>>0;const f=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};f.state=()=>a;f.set=v=>{a=v|0};return f}
export const pick=(r,w)=>{const e=Object.entries(w);let s=0;for(const[,v]of e)s+=v;let x=r()*s;for(const[k,v]of e){x-=v;if(x<0)return k}return e[e.length-1][0]};
let UID=1; export const uid=()=>UID++; export const setUid=v=>{UID=Math.max(UID,v)};
export const item=(id,rank)=>({uid:uid(),id,rank});
// a look is only cosmetic and never touches the campaign's random stream, so older saves get one too
export const LOOKS=28;
// look traits, same order as LOOK in chars.js: hair tone, dye family, bearded, hair style, face, sex
const TR=['drbs0m','wbbr1m','gy0c4m','dgbc5m','dbbmcm','dybs2m','lp0l0m','wgbc1m','gwbr4m','drbc3m','dgbsdm','dr0rcm','wybl1m','gbbc4m','dbbl2m','dybm3m','dr0t6f','db0t7f','ww0u8f','dy0u9f','dy0oaf','dp0fbf','gg0f6f','wb0l8f','lt0o7f','dr0t9f','lw0taf','dg0tbf'];
const near=(a,b)=>{let c=0;const x=TR[a],y=TR[b],w=[2,2,1,1,4,2];for(let i=0;i<6;i++)if(x[i]===y[i])c+=w[i];return c*c};
export const isF=l=>TR[l]?.[5]==='f';
const hsh=n=>{let k=7;for(const c of n)k=(k*31+c.charCodeAt(0))>>>0;return k};
// known soldiers from older saves keep their names, so they only ever get a man's face here
export function giveLooks(roster,old){const used=roster.map(u=>u.look).filter(x=>x!==undefined);for(const u of roster)if(u.look===undefined){const k=hsh(u.name);let best=0,bc=1e9;for(let i=0;i<LOOKS;i++){const l=(k+i*11)%LOOKS;let c=(used.includes(l)?900:0)+(old&&isF(l)&&!D.NAMES_F.includes(u.name)?1e6:0);for(const o of used)c+=near(l,o);if(c<bc){bc=c;best=l}}u.look=best;used.push(best);if(isF(best)&&!D.NAMES_F.includes(u.name)){const nm=D.NAMES_F.filter(n=>!roster.some(o=>o.name===n));u.name=nm[k%nm.length]||u.name}}return roster}
export function recruit(r,used=[]){const t=Object.keys(D.TRAITS);const n=D.NAMES.filter(x=>!used.includes(x));return{uid:uid(),name:n[Math.floor(r()*n.length)]||'Rook',trait:t[Math.floor(r()*t.length)],face:Math.floor(r()*3),hands:[null,null],armor:null,helm:null,bonus:{atk:0,hp:0,def:0},wound:0}}
export function stats(u){
  const h=u.hands, key=D.comboKey(h), c=D.COMBOS[key], T=D.TRAITS[u.trait]||{}, s={hp:100+u.bonus.hp,atk:0,def:2+u.bonus.def,spd:.8,rng:1.05,type:'fist',combo:c.id,key,crit:.05+(T.crit||0),shots:0};
  const w=h.filter(Boolean); let atk=0,sp=0,rg=0,main=null,best=-1;
  for(const it of w){const d=D.ITEMS[it.id],m=D.RM[it.rank];let a=d.atk*m*(T[it.id]||1); if(it.id==='shield'){s.hp+=d.hp*D.AM[it.rank]*(T.shield||1);s.def+=d.def*D.AM[it.rank]*(T.shield||1)} if(a>best&&it.id!=='shield'||!main){best=a;main=d;s.main=it.id} }
  if(!w.length){atk=6;s.spd=.8}else if(w.length===1){const d=D.ITEMS[w[0].id];atk=d.atk*D.RM[w[0].rank]*(T[w[0].id]||1);sp=d.spd;rg=d.rng;s.type=d.type}
  else{ // main hand full, off hand 45% (shield adds nothing)
    const v=w.map(it=>({it,d:D.ITEMS[it.id],a:D.ITEMS[it.id].atk*D.RM[it.rank]*(T[it.id]||1)})).sort((a,b)=>b.a-a.a),A=v.find(x=>x.it.id!=='shield')||v[0],B=v.find(x=>x!==A);
    atk=A.a+(B.it.id==='shield'?0:B.a*.45); sp=(B.it.id==='shield')?A.d.spd*.95:(A.d.spd+B.d.spd)/2; rg=A.d.rng; s.type=A.d.type; s.main=A.it.id; s.type2=B.it.id==='shield'?null:B.d.type}
  if(w.length){s.spd=sp;s.rng=c.rng||rg}
  atk=(atk+u.bonus.atk)*(c.atk||1)*(T.atk||1);
  for(const it of [u.armor,u.helm]) if(it){const d=D.ITEMS[it.id],m=D.AM[it.rank];s.hp+=d.hp*m;s.def+=d.def*m;
    if(d.perk==='leather'){s.spd*=1.08;if(key==='bow')atk*=1.18+.05*it.rank}
    if(d.perk==='plate')s.spd*=.94;
    if(d.perk==='robe'&&key==='staff')atk*=1.25+.08*it.rank;
    if(d.perk==='kettle')s.arrowRes=.5;
    if(d.perk==='hood')s.crit+=.10+.03*it.rank;
    if(d.perk==='magehood'){s.aura=1.6+.7*it.rank;if(key==='staff')atk*=1.12}}
  s.hp+=(c.hp||0);s.def+=(c.def||0)+(T.def||0);s.spd*=(c.spd||1)*(T.spd||1);s.hp*=(T.hp||1);
  for(const k of['riposte','brace','stun','noatk','taunt','thorns','pierceAll','lanes','slow','execute','shred'])if(c[k])s[k]=c[k];
  if(T.low)s.low=T.low; if(s.noatk)atk*=.6;
  if(u.wound)s.hp*=.75;
  s.hp=Math.round(s.hp);s.atk=Math.round(atk*10)/10;s.def=Math.round(s.def);s.spd=Math.round(s.spd*100)/100;
  const ranks=[...w,u.armor,u.helm].filter(Boolean).reduce((a,i)=>a+i.rank,0); s.cost=Math.min(7,2+(w.length>1||key==='bow'||key==='staff'?1:0)+(u.armor?.id==='plate'?1:0)+Math.floor(ranks/3));
  s.power=Math.round(s.atk*s.spd*(s.pierceAll||s.lanes||s.type==='magic'?1.35:1)*3+s.hp*(60+s.def)/60*.35); return s}
export function makeWaves(stage,seed,mul=1){
  const r=rng(seed),W=stage.waves,out=[],sc=stage.scale||1; const ti=D.STAGES.indexOf(stage); const theme=ti===0?null:pick(r,{swarm:3,rage:ti>1||ti<0?3:1.5,iron:ti>1||ti<0?3:0,volley:1.6}); const mix={...stage.mix}; if(theme)for(const k in mix)mix[k]*=D.THEMES[theme][k]; const focus=[Math.floor(r()*5),Math.floor(r()*5)]; const sh=W===4?[.17,.22,.27,.34]:[.25,.33,.42];
  for(let w=0;w<W;w++){let b=stage.budget*mul*sh[w],t=0,lanes=[0,1,2,3,4].sort(()=>r()-.5),li=0; const wave=[];
    while(b>.8){let type=pick(r,mix);let c=D.FOES[type].cost;if(c>b+.8){type='creep';c=1}
      const pack=type==='creep'||type==='slinger'?1+(+pick(r,{0:D.PACK[0],1:D.PACK[1],2:D.PACK[2]})):1; const lane=r()<.34?focus[w%2]:lanes[li++%5]; if(li%5===0)lanes.sort(()=>r()-.5);
      for(let i=0;i<pack&&b>.5;i++){wave.push({t:t+i*.55,lane,type});b-=c} t+=1.7-Math.min(.9,stage.budget*.012)+r()*1.0}
    if(stage.boss&&w===W-1)wave.push({t:2.5,lane:2,type:stage.boss});
    wave.sort((a,b)=>a.t-b.t); out.push(wave)}
  // cells of the 5x8 scouting map: wave groups spread left to right in arrival order
  const cells=[]; const per=D.COLS/W; out.forEach((wv,w)=>{const T=Math.max(1,...wv.map(s=>s.t));const m={};for(const s of wv){const col=Math.min(D.COLS-1,Math.floor(w*per+Math.min(.999,s.t/(T+.01))*per));const k=s.lane+'_'+col+'_'+s.type;(m[k]=m[k]||{lane:s.lane,col,type:s.type,n:0,wave:w}).n++}cells.push(...Object.values(m))});
  return{waves:out,cells,scale:sc,theme}}
// each weapon gives its bearer one battle skill, charged by fighting
export const skillOf=s=>s.key==='none'?null:s.key==='bow'?'barrage':s.key==='staff'?'frost':s.noatk||s.main==='shield'?'guard':{sword:'whirl',spear:'lunge',mace:'crush'}[s.main]||null;
// anything that can hit a soldier can be hit back: longer enemy arms never make a melee soldier helpless
const reach=(s,f)=>f.F.ranged?s.rng:Math.max(s.rng,f.F.rng+.08);
export class Battle{
  constructor(stage,plan,opt={}){this.stage=stage;this.plan=plan;this.r=rng(opt.seed||1);this.t=0;this.units=[];this.foes=[];this.ev=[];this.shots=[];this.gate=opt.gateMax||100;this.gateMax=this.gate;this.cmd=D.CMD.start;this.free=D.CMD.free;this.wave=-1;this.waveT=0;this.queue=[];this.state='setup';this.kills=0;this.gold=0;this.cool={volley:0,rally:0};this.rallyT=0;this.redeploy={};this.down=new Set();this.dealt={};this.nextIn=0;this.heat=1}
  emit(k,o){this.ev.push(Object.assign({k},o))}
  start(){if(this.state==='setup'){this.state='run';this.nextWave()}}
  nextWave(){this.wave++;this.waveT=0;this.queue=this.plan.waves[this.wave].slice();this.emit('wave',{n:this.wave})}
  // next arrival in a lane: seconds left, who comes, how many more behind it, and a key that changes with every arrival
  incoming(row){const live=this.state==='run',w=Math.max(0,this.wave);let q=live?this.queue.filter(s=>s.lane===row):[],wait=0,wv=w;
    if(!q.length){wv=live?w+1:0;const W=this.plan.waves[wv];if(!W)return null;q=W.filter(s=>s.lane===row);if(!q.length)return null;if(live){const any=this.foes.some(f=>f.alive);wait=this.queue.length||any?Math.max(0,(this.lastQ??this.plan.waves[w].at(-1).t)+16-this.waveT):Math.max(0,this.gap??2.2);return{key:wv+'_'+q.length,eta:wait+q[0].t,type:q[0].type,n:q.length}}return{key:'0_'+q.length,eta:q[0].t,type:q[0].type,n:q.length}}
    return{key:wv+'_'+q.length,eta:Math.max(0,q[0].t-this.waveT),type:q[0].type,n:q.length}}
  at(row,col){return this.units.find(u=>u.alive&&u.row===row&&u.col===col)}
  canPlace(npc,row,col){const s=stats(npc);if(row<0||row>=D.ROWS||col<0||col>=D.ALLY_COLS)return'cell';if(this.at(row,col))return'busy';if(this.units.some(u=>u.alive&&u.npc===npc))return'used';if(this.down.has(npc.uid))return'down';if((this.redeploy[npc.uid]||0)>this.t)return'cool';if(!this.free&&this.cmd+1e-6<s.cost)return'cmd';return null}
  place(npc,row,col){if(this.canPlace(npc,row,col))return null;const s=stats(npc),fr=this.free>0;if(fr)this.free--;else this.cmd-=s.cost;const u={fr,id:uid(),side:0,npc,s,row,col,x:col,hp:s.hp,max:s.hp,alive:true,cd:.35,atkT:-1,stun:0,slowT:0,combo:0,tgt:null,cost:s.cost,hitT:0,sk:skillOf(s),en:.35,guardT:0,shiftAt:0,arrive:this.state==='run'?.7:0};this.units.push(u);this.emit('place',{u});return u}
  retreat(u){if(!u.alive)return;u.alive=false;u.left=true;const f=u.hp/u.max;if(u.fr){if(this.state==='setup')this.free++}else this.cmd=Math.min(D.CMD.max,this.cmd+Math.floor(u.cost*(this.state==='setup'?1:D.CMD.refund*(.4+.6*f))+.001));if(this.state!=='setup')this.redeploy[u.npc.uid]=this.t+D.CMD.redeploy;this.emit('retreat',{u});this.units=this.units.filter(x=>x!==u)}
  move(u,row,col){if(this.state!=='setup'||row<0||row>=D.ROWS||col<0||col>=D.ALLY_COLS)return false;const o=this.at(row,col);if(o&&o!==u){o.row=u.row;o.col=u.col;o.x=o.col;this.emit('move',{u:o})}u.row=row;u.col=col;u.x=col;this.emit('move',{u});return true}
  // mid-battle orders: walk a soldier to another cell (or trade places), or fire his weapon skill
  canShift(u,row,col){if(this.state!=='run'||!u.alive)return'cell';if(row<0||row>=D.ROWS||col<0||col>=D.ALLY_COLS||(row===u.row&&col===u.col))return'cell';const o=this.at(row,col);if(u.shiftAt>this.t||u.arrive>0||(o&&o.arrive>0))return'cool';if(this.cmd<D.CMD.shift)return'cmd';return null}
  shift(u,row,col){if(this.canShift(u,row,col))return false;this.cmd-=D.CMD.shift;const o=this.at(row,col),go=(q,r,c)=>{const d=Math.hypot(r-q.row,c-q.col),fx=q.x,fr=q.row;q.row=r;q.col=c;q.x=c;q.arrive=.35+.17*d;q.atkT=-1;q.tgt=null;q.shiftAt=this.t+D.CMD.shiftCd;this.emit('shift',{u:q,fx,fr,T:q.arrive})};const r0=u.row,c0=u.col;if(o)go(o,r0,c0);go(u,row,col);return true}
  use(u){if(this.state!=='run'||!u.alive||!u.sk||u.en<1||u.arrive>0)return false;u.en=0;u.atkT=-1;u.cd=.7;const T=.38;this.emit('use',{u,sk:u.sk,T});this.shots.push({kind:'use',t:T,u,k:u.sk});return true}
  useHits(u){const s=u.s,K=D.USK[u.sk];if(!K||!K.r)return[];return this.foes.filter(f=>f.alive&&Math.abs(f.row-u.row)<=K.rows&&f.x-u.x>-.6&&f.x-u.x<=K.r&&f.x<D.COLS+.1)}
  useHit(s){const u=s.u;if(!u.alive)return;const K=D.USK[s.k],A=u.s.atk;const H=this.useHits(u);this.emit('used',{u,sk:s.k,n:H.length});
    if(s.k==='guard'){for(const o of this.units)if(o.alive&&Math.abs(o.row-u.row)<=1&&Math.abs(o.col-u.col)<=1){o.guardT=K.dur;o.hp=Math.min(o.max,o.hp+o.max*K.heal);this.emit('heal',{u:o})}return}
    if(s.k==='barrage'){const L=H.sort((a,b)=>(a.row!==u.row)-(b.row!==u.row)||a.x-b.x);if(!L.length){u.en=.8;return}for(let i=0;i<K.n;i++){const f=L[i%Math.min(L.length,3)];const T=Math.max(.12,(f.x-u.x)*.07)+i*.09;this.shots.push({kind:'arrow',t:T,f,u,dmg:A*K.m});this.emit('shot',{u,f,T,quiet:i>0})}return}
    if(!H.length){u.en=.8;return}
    for(const f of H){const boss=f.F.boss;if(s.k==='crush'&&!boss){f.stun=Math.max(f.stun,K.stun);this.emit('stun',{f})}if(s.k==='frost'){f.slow=Math.max(f.slow||0,boss?.3:K.slow);f.slowT=K.dur}if(s.k==='lunge'&&!boss){f.x=Math.min(D.COLS,f.x+K.push);f.charge=0;f.atkT=-1;f.cd=.3}this.dmgTo(f,A*K.m*(f.row===u.row?1:K.side||1),u.s.type,u,{big:1})}}
  skill(k,row,col){const S=D.SKILLS[k];if(this.state!=='run'||this.cmd<S.cost||this.cool[k]>0)return false;this.cmd-=S.cost;this.cool[k]=S.cd;if(k==='rally'){this.rallyT=S.dur;for(const u of this.units)if(u.alive){u.hp=Math.min(u.max,u.hp+u.max*S.heal);this.emit('heal',{u})}this.emit('rally',{})}else{this.emit('volley',{row,col});for(let i=0;i<4;i++)this.shots.push({kind:'volley',t:.85+i*.28,row,col,dmg:S.dmg/4*(1+.05*(this.stage.budget/10))})}return true}
  spawn(q){const F=D.FOES[q.type],m=this.plan.scale||1;const f={id:uid(),side:1,type:q.type,F,row:q.lane,x:D.COLS+.2+(q.dx||0),hp:F.hp*m,max:F.hp*m,atk:F.atk*(1+(m-1)*.6),def:F.def,alive:true,cd:.2,atkT:-1,stun:0,slowT:0,slow:0,charge:F.charge?1:0,hitT:0,born:this.t,phase:0};this.foes.push(f);this.emit('spawn',{f});return f}
  dmgTo(f,raw,type,src,o={}){if(!f.alive)return 0;const def=Math.max(0,f.def-(f.shred||0))*(1-(D.PEN[type]||0));let d=raw*this.heat*(D.TYPE_MULT[type]?.[f.F.cls]??1)*60/(60+def);if(type==='pierce'&&f.charge&&o.brace!==0)d*=1.35;const crit=src&&this.r()<(src.s?.crit||0);if(crit)d*=1.8;f.hp-=d;f.hitT=.25;if(src?.npc)this.dealt[src.npc.uid]=(this.dealt[src.npc.uid]||0)+d;this.emit('hurt',{f,d,crit,type,src,big:o.big||0,kill:f.hp<=0,weak:(D.TYPE_MULT[type]?.[f.F.cls]??1)>1.3,resist:(D.TYPE_MULT[type]?.[f.F.cls]??1)<.7});if(f.hp<=0)this.killF(f);return d}
  killF(f){f.alive=false;this.kills++;this.gold+=f.F.gold;this.emit('die',{e:f})}
  dmgU(u,raw,src,ranged){if(!u.alive)return;let d=raw*this.heat*60/(60+u.s.def)*(u.guardT>0?D.USK.guard.cut:1);if(ranged&&u.s.arrowRes)d*=u.s.arrowRes;u.hp-=d;u.hitT=.25;this.emit('hurtU',{u,d,src});if(!ranged&&src?.alive){if(u.s.riposte&&this.r()<u.s.riposte)this.dmgTo(src,u.s.atk*.7,u.s.type,u);if(u.s.thorns)this.dmgTo(src,d*u.s.thorns+4,'blunt',u)}if(u.hp<=0){u.alive=false;this.down.add(u.npc.uid);this.emit('die',{e:u});this.units=this.units.filter(x=>x!==u)}}
  target(u){let b=null;const s=u.s;for(const f of this.foes){if(!f.alive||f.x>D.COLS+.1)continue;const dx=f.x-u.x;const same=f.row===u.row;if(!same)continue;if(dx<-.45||dx>reach(s,f))continue;if(!b||f.x<b.x)b=f}return b}
  step(){const dt=DT;this.t+=dt;if(this.state!=='run')return;this.heat=1+Math.max(0,this.t-170)*.02;
    this.cmd=Math.min(D.CMD.max,this.cmd+D.CMD.regen*dt);for(const k in this.cool)this.cool[k]=Math.max(0,this.cool[k]-dt);this.rallyT=Math.max(0,this.rallyT-dt);
    this.waveT+=dt;while(this.queue.length&&this.queue[0].t<=this.waveT)this.spawn(this.queue.shift());
    const aliveF=this.foes.filter(f=>f.alive);
    if(!this.queue.length&&this.wave<this.plan.waves.length-1){this.nextIn=Math.max(0,(aliveF.length?this.lastQ+16:0)-this.waveT);if(!aliveF.length||this.nextIn<=0){if(this.gap===undefined)this.gap=aliveF.length?0:2.2;this.gap-=dt;if(this.gap<=0){this.gap=undefined;this.nextWave();this.lastQ=this.queue[this.queue.length-1].t}}}
    if(this.wave===0&&this.lastQ===undefined)this.lastQ=this.plan.waves[0].at(-1).t;
    // allies
    for(const u of this.units){if(!u.alive)continue;u.hitT=Math.max(0,u.hitT-dt);if(u.arrive>0){u.arrive-=dt;continue}if(u.stun>0){u.stun-=dt;u.atkT=-1;continue}
      u.guardT=Math.max(0,u.guardT-dt);if(u.sk&&u.en<1)u.en=Math.min(1,u.en+dt*(u.atkT>=0||u.tgt?.alive?D.USK.gain:D.USK.idle));if(u.s.aura)for(const o of this.units)if(o.alive&&Math.abs(o.row-u.row)<=1&&Math.abs(o.col-u.col)<=1)o.hp=Math.min(o.max,o.hp+u.s.aura*dt);
      const sp=u.s.spd*(this.rallyT>0?D.SKILLS.rally.spd:1);u.cd-=dt*sp;
      if(u.atkT>=0){u.atkT+=dt*sp;if(!u.done&&u.atkT>=.42){u.done=true;this.strike(u)}if(u.atkT>=1)u.atkT=-1}
      else if(u.cd<=0){const f=this.target(u);if(f){u.cd=1;u.atkT=0;u.done=false;u.tgt=f;u.combo++;this.emit('atk',{e:u,spd:sp,tgt:f})}}}
    // foes
    for(const f of aliveF){f.hitT=Math.max(0,f.hitT-dt);if(f.slowT>0)f.slowT-=dt;else f.slow=0;if(f.stun>0){f.stun-=dt;if(!f.F.boss){f.atkT=-1;continue}}
      const slow=1-(f.slow||0),F=f.F;let u=null;for(const o of this.units){if(!o.alive||o.row!==f.row)continue;const dx=f.x-o.x;if(dx>-.3&&dx<=(F.ranged?Math.max(1,F.rng-(f.shotN||0)*.18):F.rng)&&(!u||o.x>u.x))u=o}
      if(F.boss&&!u)for(const o of this.units)if(o.alive&&Math.abs(o.row-f.row)===1&&f.x-o.x>-.3&&f.x-o.x<=(F.ranged?Math.max(1,F.rng-(f.shotN||0)*.18):F.rng)&&(!u||o.x>u.x))u=o;
      const rage=F.charge&&f.hp<f.max*.4?1.4:1;
      if(F.boss){const ph=f.hp<f.max*.33?2:f.hp<f.max*.66?1:0;if(ph>f.phase){f.phase=ph;f.roar=1.8;f.atkT=-1;this.emit('roar',{f});for(let i=0;i<3+ph;i++)this.queue.push({t:this.waveT+.6+i*.5,lane:(i*2+ph)%5,type:i%3===2?'berserker':'creep'});this.queue.sort((a,b)=>a.t-b.t)}if(f.roar>0){f.roar-=dt;continue}}
      if(f.atkT>=0){f.atkT+=dt*F.spd*slow;if(!f.done&&f.atkT>=.45){f.done=true;this.strikeF(f,rage)}if(f.atkT>=1)f.atkT=-1;continue}
      f.cd-=dt*F.spd*slow;
      if(u){if(f.charge===1){if(u.s.brace){f.charge=0;f.stun=.9;this.emit('brace',{f,u});this.dmgTo(f,u.s.atk*1.2,'pierce',u);continue}f.cd=0}if(f.cd<=0){f.cd=1;f.atkT=0;f.done=false;f.tgt=u;this.emit('atk',{e:f,spd:F.spd*slow,tgt:u})}f.moving=false;continue}
      let v=F.move*slow*(f.charge===1?(f.x<D.COLS-.6?2.1:1):1);
      for(const o of aliveF)if(o!==f&&o.alive&&o.row===f.row&&(!o.F.ranged||F.ranged)&&o.x<f.x&&f.x-o.x<(F.boss||o.F.boss?.75:.40)){v=Math.min(v,o.moving===false?0:o.F.move*.9);break}
      f.moving=v>.01;f.x-=v*dt;
      if(f.x<-.75){f.alive=false;f.leak=true;this.gate=Math.max(0,this.gate-F.gate);this.emit('leak',{f});if(this.gate<=0){this.state='lose';this.emit('end',{win:false});return}}}
    // timed effects
    for(const s of this.shots){s.t-=dt;if(s.t<=0){s.dead=1;if(s.kind==='volley'){for(const f of this.foes)if(f.alive&&Math.abs(f.row-s.row)<=1&&Math.abs(f.x-s.col)<=1.35)this.dmgTo(f,s.dmg,'arrow',null)}else if(s.kind==='arrow'){if(s.f.alive)this.dmgTo(s.f,s.dmg,'arrow',s.u)}else if(s.kind==='use')this.useHit(s);else if(s.kind==='orb')this.boom(s);else if(s.kind==='earrow'){if(s.u.alive)this.dmgU(s.u,s.dmg,s.f,true)}}}
    this.shots=this.shots.filter(s=>!s.dead);
    if(this.wave===this.plan.waves.length-1&&!this.queue.length&&!this.foes.some(f=>f.alive)){this.state='win';this.emit('end',{win:true})}
    if(this.foes.length>60)this.foes=this.foes.filter(f=>f.alive)}
  boom(s){this.emit('boom',{row:s.f.row,x:s.f.x,rank:s.rank});const R=1.15;for(const f of this.foes)if(f.alive){const dr=Math.abs(f.row-s.f.row),dx=Math.abs(f.x-s.f.x);if(dr<=1&&dx<=R){this.dmgTo(f,s.dmg*(f===s.f?1:dr?D.BLAST[1]:D.BLAST[0]),'magic',s.u);f.slow=Math.max(f.slow||0,.32);f.slowT=2.2}}}
  strike(u){const s=u.s,f=u.tgt;let atk=s.atk*(s.low&&u.hp<u.max*.5?s.low:1);
    if(s.key==='bow'){if(!f.alive){const g=this.target(u);if(!g)return;u.tgt=g}const g=u.tgt;const T=Math.max(.12,(g.x-u.x)*.075);this.shots.push({kind:'arrow',t:T,f:g,u,dmg:atk});this.emit('shot',{u,f:g,T});return}
    if(s.key==='staff'){const g=f.alive?f:this.target(u);if(!g)return;const T=.25+(g.x-u.x)*.09;this.shots.push({kind:'orb',t:T,f:g,u,dmg:atk,rank:u.npc.hands[0].rank});this.emit('orb',{u,f:g,T});return}
    const inR=this.foes.filter(g=>g.alive&&g.row===u.row&&g.x-u.x>-.45&&g.x-u.x<=reach(s,g)+.18).sort((a,b)=>a.x-b.x);if(!inR.length)return;const g=inR.includes(f)?f:inR[0];
    const type=s.type2&&u.combo%2?s.type2:s.type; let a=atk;if(s.execute&&g.hp<g.max*s.execute)a*=2.1;if(s.shred)g.shred=Math.min(45,(g.shred||0)+s.shred);
    this.dmgTo(g,a,type,u);if(s.stun&&this.r()<s.stun&&!g.F.boss){g.stun=1.1;this.emit('stun',{f:g})}
    if(s.pierceAll)for(const o of inR)if(o!==g)this.dmgTo(o,atk*s.pierceAll,type,u);
    if(type==='slash'&&!s.pierceAll)for(const o of inR)if(o!==g)this.dmgTo(o,atk*.42,'slash',u);
    if(s.lanes){this.emit('quake',{u});for(const o of this.foes)if(o.alive&&o!==g&&Math.abs(o.row-u.row)<=1&&Math.abs(o.x-u.x-.6)<1){this.dmgTo(o,atk*s.lanes,'blunt',u);o.slow=Math.max(o.slow||0,s.slow);o.slowT=1.6}}}
  strikeF(f,rage){const F=f.F,u=f.tgt;if(F.ranged){f.shotN=(f.shotN||0)+1;if(u?.alive){const T=.12+(f.x-u.x)*.08;this.shots.push({kind:'earrow',t:T,u,f,dmg:f.atk});this.emit('eshot',{f,u,T})}return}
    let a=f.atk*rage;if(f.charge===1){a*=2;f.charge=0;this.emit('crash',{f,u})}
    if(F.boss){this.emit('slam',{f});for(const o of this.units.slice())if(o.alive&&Math.abs(o.row-f.row)<=1&&f.x-o.x>-.5&&f.x-o.x<=(F.ranged?Math.max(1,F.rng-(f.shotN||0)*.18):F.rng)+.5)this.dmgU(o,a*(o.row===f.row?1:.55),f);return}
    if(u?.alive&&u.row===f.row)this.dmgU(u,a,f)}
}
// ------------------------------------------------------------------ campaign / shop
export class Run{
  constructor(seed,diff='normal'){this.seed=seed;this.diff=diff;this.r=rng(seed);this.stageI=0;this.endless=0;this.gold=D.ECON.start;this.lives=D.ECON.lives;this.rep=0;this.slots=D.ECON.slots0;this.roster=[];this.bag=[];this.shop=[];this.pity=0;this.freeRoll=1;this.consoled={};this.stars={};this.stat={kills:0,forged:0,best:0};while(this.roster.length<this.slots)this.roster.push(recruit(this.r,this.roster.map(u=>u.name)));this.roster.forEach((u,i)=>u.hands[0]=item(D.ECON.kit[i%D.ECON.kit.length],0));giveLooks(this.roster);this.newStage()}
  get stage(){return this.endless?D.endlessStage(this.endless-1):D.STAGES[this.stageI]}
  mkPlan(){const d=D.DIFF[this.diff]||D.DIFF.normal;const p=makeWaves(this.stage,(this.seed*31+this.stageI*977+this.endless*7919)>>>0,this.endless?1:d.n[this.stageI]);p.scale*=d.s;return p}
  newStage(){this.plan=this.mkPlan();this.freeRoll=1;this.roll(true)}
  get repLv(){let l=0;D.REP_LEVELS.forEach((v,i)=>{if(this.rep>=v)l=i});return l}
  odds(){const o=D.ODDS[this.repLv].slice();const k=1+this.pity*.12;o[3]*=k;o[4]*=k;const s=o.reduce((a,b)=>a+b);return o.map(v=>v/s*100)}
  genItem(){const r=this.r;if(r()<.10){const p=Object.keys(D.POTIONS);return{uid:uid(),pot:p[Math.floor(r()*3)],price:D.POTION_PRICE}}const o=this.odds();const rank=+pick(r,Object.fromEntries(o.map((v,i)=>[i,v])));const id=pick(r,D.SHOP_WEIGHT);return{...item(id,rank),price:Math.round(D.PRICE[rank]*(D.ITEMS[id].slot==='hand'?1:.85))}}
  rollCost(){return this.freeRoll>0?0:D.ECON.reroll}
  roll(force){if(!force){const c=this.rollCost();if(this.gold<c)return false;this.gold-=c;if(c===0)this.freeRoll--}const old=this.shop;this.shop=[];for(let i=0;i<5;i++){this.shop.push(old[i]&&old[i].lock&&!old[i].sold?old[i]:this.genItem())}if(this.shop.some(s=>s.rank>=3))this.pity=0;else this.pity++;return true}
  buy(i){const s=this.shop[i];if(!s||s.sold||this.gold<s.price)return null;if(!s.pot&&this.bag.length>=8)return null;this.gold-=s.price;s.sold=true;s.lock=false;if(s.pot)return{pot:s.pot};const it={uid:s.uid,id:s.id,rank:s.rank};this.bag.push(it);return it}
  drink(pot,u){for(const k in D.POTIONS[pot])u.bonus[k]+=D.POTIONS[pot][k]}
  sellPrice(it){return Math.floor(D.PRICE[it.rank]*.5)}
  sell(it){this.gold+=this.sellPrice(it);this.take(it)}
  take(it){let i=this.bag.indexOf(it);if(i>=0){this.bag.splice(i,1);return}for(const u of this.roster){for(const h of[0,1])if(u.hands[h]===it)u.hands[h]=null;if(u.armor===it)u.armor=null;if(u.helm===it)u.helm=null}}
  canForge(a,b){return a&&b&&a!==b&&a.id===b.id&&a.rank===b.rank&&a.rank<4}
  forge(a,b){if(!this.canForge(a,b))return null;this.take(b);a.rank++;this.stat.forged++;return a}
  equip(u,it,hand){const d=D.ITEMS[it.id];const back=[];
    if(d.slot==='hand'){
      const same=u.hands.find(h=>this.canForge(h,it)); if(same&&hand===undefined){this.forge(same,it);return{forged:same}}
      this.take(it);
      if(d.hands===2){for(const h of[0,1])if(u.hands[h])back.push(u.hands[h]);u.hands=[it,null]}
      else{if(u.hands[0]&&D.ITEMS[u.hands[0].id].hands===2){back.push(u.hands[0]);u.hands=[null,null]}let k=hand;if(k===undefined)k=!u.hands[0]?0:!u.hands[1]?1:(u.hands[0].rank<=u.hands[1].rank?0:1);if(u.hands[k])back.push(u.hands[k]);u.hands[k]=it}
      if(u.hands[0]?.id==='shield'&&u.hands[1]&&u.hands[1].id!=='shield')u.hands.reverse();
      if(!u.hands[0]&&u.hands[1])u.hands.reverse()}
    else{const s=d.slot;if(this.canForge(u[s],it)){this.forge(u[s],it);return{forged:u[s]}}this.take(it);if(u[s])back.push(u[s]);u[s]=it}
    this.bag.push(...back);return{back}}
  unequip(u,it){if(this.bag.length>=10)return false;this.take(it);this.bag.push(it);return true}
  slotCost(){return D.ECON.slotCost[this.slots-D.ECON.slots0]}
  addSlot(){const c=this.slotCost();if(c===undefined||this.gold<c)return null;this.gold-=c;this.slots++;const n=recruit(this.r,this.roster.map(u=>u.name));this.roster.push(n);giveLooks(this.roster);return n}
  rerollRecruit(u){if(this.gold<12)return null;this.gold-=12;const n=recruit(this.r,this.roster.map(x=>x.name));n.hands=u.hands;n.armor=u.armor;n.helm=u.helm;this.roster[this.roster.indexOf(u)]=n;giveLooks(this.roster);return n}
  merc(){const n=recruit(this.r,this.roster.map(u=>u.name));n.merc=1;const L=[['sword','shield'],['spear','shield'],['bow'],['mace'],['sword','sword'],['staff'],['spear','sword'],['mace','shield']][Math.floor(this.r()*8)];const rk=()=>Math.min(4,Math.max(this.stageI>3?1:0,+pick(this.r,Object.fromEntries(this.odds().map((v,i)=>[i,v])))));n.hands=[item(L[0],rk()),L[1]?item(L[1],rk()):null];if(n.hands[0].id==='shield')n.hands.reverse();if(this.r()<.6)n.armor=item(L[0]==='bow'?'leather':L[0]==='staff'?'robe':'gambeson',rk());giveLooks([...this.roster,n]);return n}
  finish(b,win){const S=this.stage,res={win,kills:b.kills,gate:b.gate,gold:0,rep:0,stars:0,parts:[]};this.stat.kills+=b.kills;const add=(k,v)=>{v=Math.round(v);if(v>0){res.parts.push([k,v]);res.gold+=v}};
    for(const u of this.roster){u.wound=b.down.has(u.uid)?1:0}
    if(win){const n=this.stageI+this.endless;add('win',D.ECON.win+D.ECON.winStep*Math.min(n,9));add('kills',b.gold);add('gate',D.ECON.gateBonus*b.gate/b.gateMax);const q=b.gate/b.gateMax*100;res.stars=q>=D.STAR[1]?3:q>=D.STAR[0]?2:1;res.rep=6+res.stars*4+n*2;this.stars[S.id]=res.stars}
    else{this.lives--;if(!this.consoled[S.id]){this.consoled[S.id]=1;add('consolation',(D.ECON.win+D.ECON.winStep*this.stageI)*D.ECON.lose+b.gold*.5)}res.rep=3}
    this.gold+=res.gold;this.rep+=res.rep;res.over=!win&&this.lives<=0;return res}
  advance(){if(this.endless){this.endless++}else if(this.stageI<D.STAGES.length-1)this.stageI++;else return false;this.newStage();return true}
  goEndless(){this.endless=1;this.newStage()}
  save(){return JSON.stringify({v:2,seed:this.seed,diff:this.diff,rs:this.r.state(),stageI:this.stageI,endless:this.endless,gold:this.gold,lives:this.lives,rep:this.rep,slots:this.slots,roster:this.roster,bag:this.bag,shop:this.shop,pity:this.pity,freeRoll:this.freeRoll,consoled:this.consoled,stars:this.stars,stat:this.stat,uid:UID,lk:2,m5:1})}
  static load(s){const o=JSON.parse(s);if(o.v!==2)return null;const r=Object.create(Run.prototype);Object.assign(r,o);r.r=rng(1);r.r.set(o.rs);setUid(o.uid);if(o.lk!==2)for(const u of r.roster)delete u.look;delete r.lk;// campaigns begun with a four-man line get their fifth soldier, armed
if(!o.m5)while(r.slots<D.ECON.slots0){r.slots++;const n=recruit(rng((o.seed^0x5a5a)+r.slots),r.roster.map(u=>u.name));n.hands[0]=item(D.ECON.kit[(r.slots-1)%5],0);r.roster.push(n)}delete r.m5;giveLooks(r.roster,1);r.plan=r.mkPlan();return r}
}
