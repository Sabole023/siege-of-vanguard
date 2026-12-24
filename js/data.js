// Siege Of Vanguard - all balance numbers live here. Add a region, item or monster by adding an entry.
export const ROWS=5, COLS=8, ALLY_COLS=4;
export const RANKS=['D','C','B','A','S'];
export const RANK_COLOR=['#9aa0a2','#2fae8c','#4aa3ef','#f0b429','#ff4f6d'];
export const RM=[1,1.3,1.7,2.2,3];        // weapon multiplier per rank
export const AM=[1,1.25,1.55,1.95,2.5];   // armour multiplier per rank
export const PRICE=[18,30,48,76,120];
export const ITEMS={
  sword:{slot:'hand',hands:1,atk:14,spd:.95,rng:1.05,type:'slash',mesh:'sword'},
  spear:{slot:'hand',hands:1,atk:16,spd:.75,rng:2.05,type:'pierce',mesh:'spear'},
  mace:{slot:'hand',hands:1,atk:23,spd:.58,rng:1.05,type:'blunt',mesh:'mace'},
  shield:{slot:'hand',hands:1,atk:5,spd:.6,rng:1.05,type:'blunt',hp:55,def:13,mesh:'shield'},
  bow:{slot:'hand',hands:2,atk:18,spd:.72,rng:8.5,type:'arrow',mesh:'bow'},
  staff:{slot:'hand',hands:2,atk:15,spd:.46,rng:4.6,type:'magic',mesh:'staff'},
  // locked until their region: UNLOCK below says which
  holy:{slot:'hand',hands:2,atk:15,spd:.42,rng:3.4,type:'magic',mesh:'holy',heal:1},
  axe:{slot:'hand',hands:2,atk:36,spd:.56,rng:1.3,type:'slash',mesh:'axe'},
  gambeson:{slot:'armor',hp:38,def:6,mesh:'outfit_gambeson'},
  leather:{slot:'armor',hp:26,def:4,mesh:'outfit_leather',perk:'leather'},
  plate:{slot:'armor',hp:55,def:15,mesh:'outfit_plate',perk:'plate'},
  robe:{slot:'armor',hp:16,def:2,mesh:'outfit_robe',perk:'robe'},
  kettle:{slot:'helm',hp:14,def:5,mesh:'helm_kettle',perk:'kettle'},
  hood:{slot:'helm',hp:8,def:2,mesh:'helm_hood',perk:'hood'},
  barbute:{slot:'helm',hp:26,def:7,mesh:'helm_barbute'},
  magehood:{slot:'helm',hp:8,def:1,mesh:'helm_magehood',perk:'magehood'}
};
export const ITEM_IDS=Object.keys(ITEMS);
// region a class opens in. Region 1 is the grassland, region 2 opens once Gorvak has fallen
export const UNLOCK={holy:2,axe:4};
export const SHOP_WEIGHT={holy:9,axe:9,sword:12,spear:12,mace:12,shield:11,bow:9,staff:8,gambeson:7,leather:6,plate:6,robe:5,kettle:5,hood:4,barbute:5,magehood:4};
export const POTIONS={pot_atk:{atk:4},pot_hp:{hp:32},pot_def:{def:5}}; export const POTION_PRICE=26;
// two-hand combos, key = sorted pair
export const COMBOS={
  'sword+sword':{id:'twin',spd:1.6},
  'shield+sword':{id:'knight',def:6,riposte:.45},
  'shield+spear':{id:'bastion',def:10,hp:20,brace:1},
  'mace+shield':{id:'breaker',def:8,stun:.38},
  'shield+shield':{id:'wall',def:26,hp:110,noatk:1,taunt:1,thorns:.35},
  'spear+spear':{id:'skewer',pierceAll:.8,atk:1.15},
  'mace+mace':{id:'quake',atk:1.1,lanes:.62,slow:.3},
  'spear+sword':{id:'vanguard',rng:2.05,atk:1.12},
  'mace+sword':{id:'executioner',execute:.45},
  'mace+spear':{id:'halberd',shred:9,rng:1.6},
  solo:{id:'grip',atk:1.28}, bow:{id:'archer'}, staff:{id:'mage'}, holy:{id:'healer'}, axe:{id:'reaver',cleave:.7}, none:{id:'fists'}
};
export const comboKey=h=>{const a=h.filter(Boolean).map(x=>x.id); if(!a.length) return 'none'; if(ITEMS[a[0]].hands===2) return a[0]; if(a.length===1) return 'solo'; return a.sort().join('+')};
export const TRAITS={
  hawk:{bow:1.3}, steady:{hp:1.28}, quick:{spd:1.16}, fury:{low:1.55}, iron:{def:8}, scholar:{staff:1.3,holy:1.3}, brute:{mace:1.3}, lancer:{spear:1.28}, duelist:{sword:1.28}, guard:{shield:1.4}, veteran:{atk:1.1,hp:1.1}, lucky:{crit:.14}
};
export const NAMES=['Alden','Bram','Cedric','Doran','Edric','Falk','Garrick','Hale','Ivo','Joren','Kellan','Leoric','Merek','Nolan','Osric','Perrin','Quill','Roderic','Stellan','Tobin','Ulric','Varric','Warin','Yorick'];
export const NAMES_F=['Aelis','Brenna','Cateline','Dagny','Edith','Freya','Gisla','Hilde','Isolde','Joan','Kendra','Liora','Maerwyn','Nessa','Orla','Petra','Rowena','Sigrid','Thyra','Wynn'];
export const TYPE_MULT={slash:{light:1.7,brute:1,heavy:.45,boss:1},pierce:{light:.85,brute:1.9,heavy:.65,boss:1.4},blunt:{light:.75,brute:.9,heavy:2.1,boss:1.1},arrow:{light:1.2,brute:1.1,heavy:.5,boss:0.8},magic:{light:1,brute:.85,heavy:1.1,boss:1.1},fist:{light:.8,brute:.7,heavy:.4,boss:0.5}};
export const PEN={blunt:.6,magic:.5};
export const FOES={
  creep:{cls:'light',hp:64,atk:9,def:2,spd:.95,rng:.95,move:.62,gate:6,gold:3,cost:1,model:'goblin',mesh:'goblin'},
  slinger:{cls:'light',hp:46,atk:10,def:1,spd:.55,rng:3.6,move:.5,gate:5,gold:4,cost:1.4,model:'goblin',mesh:'goblin_archer',ranged:1},
  berserker:{cls:'brute',hp:195,atk:27,def:8,spd:.72,rng:1.05,move:.52,gate:16,gold:9,cost:3.6,model:'berserker',mesh:'berserker',charge:1},
  knight:{cls:'heavy',hp:270,atk:23,def:58,spd:.5,rng:1.1,move:.36,gate:20,gold:12,cost:5,model:'blackknight',mesh:'blackknight'},
  leaper:{cls:'light',hp:58,atk:12,def:2,spd:1.15,rng:.95,move:.80,gate:7,gold:5,cost:1.9,model:'goblin',mesh:'goblin',leap:1},
  bomber:{cls:'light',hp:54,atk:15,def:1,spd:.36,rng:3.3,move:.46,gate:6,gold:6,cost:2.2,model:'goblin',mesh:'goblin',ranged:1,bomb:1},
  drummer:{cls:'light',hp:120,atk:6,def:6,spd:.6,rng:.95,move:.44,gate:8,gold:9,cost:2.8,model:'goblin',mesh:'goblin_drum',drum:1,hold:5.7,holdT:15},
  warlord:{cls:'boss',hp:1500,atk:70,def:22,spd:.36,rng:1.5,move:.27,gate:100,gold:90,cost:30,model:'warlord',mesh:'warlord',boss:1}
};
// region 1: the grassland. mood = lighting preset used by the renderer
export const STAGES=[
  {id:'1-1',map:1,mood:'dawn', budget:16,waves:3,mix:{creep:84,slinger:4,berserker:12,knight:0}},
  {id:'1-2',map:1,mood:'clear', budget:29,waves:3,mix:{creep:70,slinger:10,leaper:7,berserker:10,knight:3}},
  {id:'2-1',map:2,mood:'overcast', budget:49,waves:3,mix:{creep:56,slinger:9,leaper:9,bomber:6,berserker:14,knight:6}},
  {id:'2-2',map:2,mood:'after', budget:68,waves:4,mix:{creep:48,slinger:9,leaper:9,bomber:7,drummer:3,berserker:15,knight:9}},
  {id:'3-1',map:3,mood:'dusk', budget:95,waves:4,mix:{creep:40,slinger:9,leaper:10,bomber:8,drummer:4,berserker:17,knight:12}},
  {id:'3-2',map:3,mood:'night', budget:110,waves:4,mix:{creep:36,slinger:9,leaper:10,bomber:8,drummer:5,berserker:18,knight:14}},
  {id:'3-3',map:3,mood:'nightfall', budget:57,waves:4,mix:{creep:44,slinger:8,leaper:9,bomber:7,drummer:4,berserker:16,knight:12},boss:'warlord'}
];
export const endlessStage=n=>({id:'∞ '+(n+1),map:3,mood:['dawn','clear','overcast','after','dusk','night'][n%6],budget:82+n*15,waves:4,mix:{creep:34,slinger:9,leaper:10,bomber:9,drummer:5,berserker:18,knight:15},boss:n%4===3?'warlord':null,scale:1+n*.10,endless:1});
// every stage from 1-2 on rolls a theme, so scouting changes what is worth buying
export const THEMES={swarm:{creep:2.2,slinger:.6,berserker:.35,knight:.3},rage:{creep:.7,slinger:.6,berserker:3.6,knight:.3},iron:{creep:.7,slinger:.6,berserker:.35,knight:4.2},volley:{creep:.8,slinger:4,berserker:.6,knight:.6}};
// s = enemy health and damage, n = how many come in each stage
export const DIFF={easy:{s:.95,n:[.8,.8,.85,.9,.95,1,1]},normal:{s:1.22,n:[1,1,1,1,1,1,1]},hard:{s:1.55,n:[1.6,1.5,1.25,1.05,1,1,1]}};
export const STAR=[50,80];                         // gate health left for 2 and 3 stars
export const PACK=[80,15,5];                       // how many arrive together: 1, 2, 3
export const ODDS=[[60,20,10,7,3],[50,25,13,8,4],[40,28,17,10,5],[30,30,21,12,7],[20,28,26,16,10]];
export const REP_LEVELS=[0,25,60,105,160];
// swords for hire: fixed kit, no upgrades, paid in gold, gone when the battle they fought in is over
export const MERCS={guard:{hands:['shield','sword'],armor:'gambeson',helm:'kettle',k:1},pike:{hands:['spear'],armor:'gambeson',helm:'kettle',k:.95},ram:{hands:['mace'],armor:'leather',helm:'barbute',k:1},blade:{hands:['sword','sword'],armor:'leather',helm:'hood',k:1.05},archer:{hands:['bow'],armor:'leather',helm:'hood',k:1.15},hedge:{hands:['staff'],armor:'robe',helm:'magehood',k:1.25}};
export const HIRE={offers:4,price:[30,36,44,52,60,68,74],step:.18,rank:[0,1,1,1,2,2,2],mul:[1,.95,1.05,1.15,1.05,1.12,1.15],reserve:4};
// back from the dead: gold per point of command the soldier is worth, and always clearly cheaper than the cheapest sword for hire
export const REVIVE={per:7,cap:.7};
// field promotion: command buys rank for this battle. cost per step, then what each step adds
export const DRILL={cost:[5,6,7],atk:.11,hp:.11,heal:.25,en:.35};
// a melee soldier with nobody in his own lane steps aside to strike at whoever walks past in the next one
export const SIDE={m:.5,r:1.2};
export const ECON={start:110,lives:3,reroll:8,slots0:5,kit:['sword','spear','mace','sword','spear'],win:52,winStep:9,gateBonus:26,lose:.4};
// open = share of a soldier's command price while the lines are being drawn up; from the first wave on the full price is back
export const CMD={open:.4,start:8,max:14,regen:.33,refund:.5,redeploy:7,shift:2,shiftCd:6};
export const SKILLS={volley:{cost:5,cd:15,dmg:62},rally:{cost:4,cd:22,spd:1.38,dur:7,heal:.16}};
// weapon skills: r = reach in cells, rows = lanes above and below, m = damage multiplier
// aim: 'point' = the player picks a spot on the field, 'ally' = picks a comrade
export const USK={gain:.040,idle:.016,leap:2.7,whirl:{r:1.7,rows:1,m:1.35,side:.6},lunge:{r:3.4,rows:0,m:1.5,push:.7},crush:{r:1.6,rows:1,m:1,stun:1.3,side:.6},barrage:{aim:'point',r:8.4,rows:1,rad:1.45,m:.72,n:5},frost:{aim:'point',r:6.6,rows:1,rad:1.35,m:1.05,slow:.5,dur:3.2,side:.75},guard:{dur:4.5,cut:.5,heal:.10},bless:{aim:'point',own:1,r:4,rows:1,rad:1.35,m:4.2},blood:{aim:'ally',take:.38,dur:9,atk:.45,per:.0045,spd:1.25}};
export const BLOCK=.35;                            // share of a blow that gets through a raised tower shield
export const BLAST=[.55,.42];                       // staff blast: neighbours in the same lane, next lane
export const PREP_TIME=[100,85,85,80,80,75,90];
