// Horrors: stats and intent patterns (attack, attackMulti, block, buff,
// debuff, summon, charge, slam). Elites roll one modifier (ELITE_MODS).
export const ELITE_MODS={
armored:{name:'ARMORED',desc:'takes 2 less damage from every hit'},
frenzied:{name:'FRENZIED',desc:'deals +2 damage'},
thorny:{name:'THORNY',desc:'reflects 3 damage when hit'},
regenerating:{name:'REGENERATING',desc:'heals 4 HP each turn'},
swift:{name:'SWIFT',desc:'acts first, starts with 3 Block'},
};
export const ENEMIES={
minnow:{name:'Grave Minnow',hp:11,art:'minnow',hue:'#7fd4c1',pattern:[{kind:'attack',n:4},{kind:'attack',n:5}]},
gullfiend:{name:'Gullfiend',hp:23,art:'gull',hue:'#e8f4ff',pattern:[{kind:'attack',n:6},{kind:'attackMulti',n:3,hits:2},{kind:'block',n:6}]},
barnaclebrute:{name:'Barnacle Brute',hp:40,art:'brute',hue:'#c9a86a',pattern:[{kind:'block',n:9},{kind:'attack',n:13},{kind:'attack',n:8}]},
siren:{name:'Drowned Siren',hp:27,art:'siren',hue:'#7ec8e3',pattern:[{kind:'debuff',weak:1},{kind:'attack',n:7},{kind:'debuff',vuln:1},{kind:'attack',n:9}]},
eelhound:{name:'Eel Hound',hp:21,art:'eel',hue:'#a8e063',pattern:[{kind:'attackMulti',n:2,hits:3},{kind:'buff',str:1},{kind:'attack',n:6}]},
tidewraith:{name:'Tide Wraith',hp:31,art:'wraith',hue:'#b8a9e8',pattern:[{kind:'attack',n:9},{kind:'block',n:7},{kind:'attack',n:12}]},
crabrevenant:{name:'Crab Revenant',hp:46,art:'crab',hue:'#ff8c69',pattern:[{kind:'attack',n:10},{kind:'block',n:10},{kind:'attackMulti',n:4,hits:2}]},
lanternlurker:{name:'Lantern Lurker',hp:25,art:'lurker',hue:'#ffd93d',pattern:[{kind:'summon',id:'minnow'},{kind:'attack',n:8},{kind:'attack',n:6}]},
stormcaptain:{name:'The Storm Captain',hp:60,art:'captain',hue:'#ff6b5e',elite:true,pattern:[{kind:'attack',n:14},{kind:'buff',str:2},{kind:'attackMulti',n:5,hits:3},{kind:'block',n:12}]},
reefmother:{name:'Reef Mother',hp:52,art:'mother',hue:'#e86a92',elite:true,pattern:[{kind:'summon',id:'minnow'},{kind:'attack',n:11},{kind:'debuff',vuln:2},{kind:'attack',n:16}]},
drownedbell:{name:'The Drowned Bell',hp:118,art:'bell',hue:'#d4af37',boss:true,pattern:[]},
glassjelly:{name:'Glass Jelly',hp:26,art:'jelly',hue:'#a5e8ff',pattern:[{kind:'attack',n:8},{kind:'debuff',vuln:1},{kind:'attackMulti',n:3,hits:3}]},
rustknight:{name:'Rust Knight',hp:46,art:'knight',hue:'#e07a4a',pattern:[{kind:'block',n:12},{kind:'attack',n:12},{kind:'buff',str:2}]},
echoeater:{name:'Echo Eater',hp:34,art:'wraith',hue:'#8fd0ff',pattern:[{kind:'debuff',weak:1,vuln:1},{kind:'attack',n:9},{kind:'summon',id:'glassjelly'}]},
stormroc:{name:'Storm Roc',hp:40,art:'gull',hue:'#c9b8ff',pattern:[{kind:'attackMulti',n:3,hits:2},{kind:'attack',n:11},{kind:'block',n:8}]},
abyssalherald:{name:'The Abyssal Herald',hp:72,art:'captain',hue:'#7ec8e3',elite:true,pattern:[{kind:'summon',id:'glassjelly'},{kind:'attack',n:15},{kind:'debuff',weak:1,vuln:1},{kind:'attackMulti',n:5,hits:3}]},
sunkencoir:{name:'The Sunken Choir',hp:94,art:'choir',hue:'#b8a9e8',boss:true,boss2:true,pattern:[]},
bellwraith:{name:'Bellwraith',hp:38,art:'bellwraith',hue:'#ffd93d',pattern:[{kind:'attack',n:10},{kind:'debuff',vuln:1},{kind:'attackMulti',n:4,hits:2}]},
stormhound:{name:'Storm Hound',hp:30,art:'stormhound',hue:'#8fd0ff',pattern:[{kind:'attackMulti',n:3,hits:3},{kind:'buff',str:1},{kind:'attack',n:9}]},
gildedknight:{name:'Gilded Knight',hp:50,art:'gilded',hue:'#ffc53d',pattern:[{kind:'block',n:14},{kind:'attack',n:14},{kind:'buff',str:2}]},
hexsiren:{name:'Hex Siren',hp:34,art:'hexsiren',hue:'#6fe08a',pattern:[{kind:'debuff',weak:1,vuln:1},{kind:'attack',n:10},{kind:'summon',id:'bellwraith'}]},
bellkeeper:{name:'The Bellkeeper',hp:84,art:'captain',hue:'#ffc53d',elite:true,pattern:[{kind:'summon',id:'bellwraith'},{kind:'attack',n:16},{kind:'debuff',weak:1,vuln:1},{kind:'attackMulti',n:5,hits:3}]},
firstbell:{name:'The First Bell',hp:110,art:'firstbell',hue:'#ffe9a3',boss:true,boss3:true,pattern:[]},
};
export function scaleHp(b,row){return Math.round(b*(1+row*0.03));}
export function scaleDmg(n,row){return n+Math.floor(row/6);}
export function nextIntent(def,step,enemy,rng){
if(def.boss3)return firstBellIntent(enemy);
if(def.boss2)return choirIntent(enemy);
if(def.boss)return bossIntent(enemy);
return{...def.pattern[step%def.pattern.length]};
}
function bossIntent(e){
const f=e.hp/e.maxHp;
if(e.charged)return{kind:'slam',n:28};
if(f<=0.34)return[{kind:'charge'},{kind:'attack',n:16},{kind:'debuff',weak:1,vuln:1}][e.step%3];
if(f<=0.67)return[{kind:'summon',id:'minnow'},{kind:'attack',n:15},{kind:'debuff',vuln:1},{kind:'attackMulti',n:4,hits:3}][e.step%4];
return[{kind:'debuff',weak:1,vuln:1},{kind:'attack',n:12},{kind:'block',n:10},{kind:'attack',n:14}][e.step%4];
}
function choirIntent(e){
const f=e.hp/e.maxHp;
if(e.charged)return{kind:'slam',n:26};
if(f<=0.34)return[{kind:'charge'},{kind:'attack',n:17},{kind:'debuff',weak:2,vuln:1}][e.step%3];
if(f<=0.67)return[{kind:'charge'},{kind:'attack',n:17},{kind:'buff',str:2},{kind:'attackMulti',n:5,hits:3}][e.step%4];
return[{kind:'summon',id:'glassjelly'},{kind:'attack',n:14},{kind:'debuff',weak:1,vuln:1},{kind:'attackMulti',n:4,hits:3}][e.step%4];
}
// The First Bell: tolling, storm rising, the final peal.
function firstBellIntent(e){
const f=e.hp/e.maxHp;
if(e.charged)return{kind:'slam',n:30};
if(f<=0.34)return[{kind:'charge'},{kind:'attack',n:18},{kind:'debuff',weak:2,vuln:1},{kind:'attackMulti',n:5,hits:3}][e.step%4];
if(f<=0.67)return[{kind:'summon',id:'bellwraith'},{kind:'charge'},{kind:'attack',n:16},{kind:'attackMulti',n:5,hits:3}][e.step%4];
return[{kind:'debuff',weak:1,vuln:1},{kind:'attack',n:13},{kind:'block',n:12},{kind:'attack',n:15}][e.step%4];
}
export function bossPhase(e){
if(!e.boss)return'';
const f=e.hp/e.maxHp;
if(e.id==='firstbell')return f>0.67?'Phase I — Tolling':f>0.34?'Phase II — Storm Rising':'Phase III — The Final Peal';
if(e.id==='sunkencoir')return f>0.67?'Movement I — Harmony':f>0.34?'Movement II — Dissonance':'Movement III — Final Chorus';
return f>0.67?'Phase I — Tolling':f>0.34?'Phase II — Summoning':'Phase III — The Great Slam';
}
export function intentLabel(it,s=0){
switch(it.kind){
case'attack':return`ATTACK ${it.n+s}`;
case'attackMulti':return`ATTACK ${it.n+s}×${it.hits}`;
case'block':return`BLOCK ${it.n}`;
case'buff':return`STRENGTH +${it.str}`;
case'debuff':{const p=[];if(it.weak)p.push(`WEAK ${it.weak}`);if(it.vuln)p.push(`VULN ${it.vuln}`);return p.join(' · ')||'CURSE';}
case'summon':return'SUMMON';
case'charge':return'CHARGING SLAM';
case'slam':return`SLAM ${it.n+s}`;
default:return'UNKNOWN';
}
}
export function intentIcon(it){
switch(it.kind){
case'attack':case'attackMulti':return'⚔';
case'block':return'⛨';
case'buff':return'⬆';
case'debuff':return'☠';
case'summon':return'✦';
case'charge':return'⚠';
case'slam':return'💥';
default:return'?';
}
}
export function intentDamage(it,s=0){
if(!it)return 0;
if(it.kind==='attack'||it.kind==='slam')return it.n+s;
if(it.kind==='attackMulti')return(it.n+s)*it.hits;
return 0;
}
export function encounterFor(type,row,rng,act=1){
if(type==='boss')return[act>=3?'firstbell':act>=2?'sunkencoir':'drownedbell'];
if(type==='elite'){
const el=act>=3?rng.pick(['bellkeeper','abyssalherald','stormcaptain']):act>=2?rng.pick(['abyssalherald','stormcaptain','reefmother']):rng.pick(['stormcaptain','reefmother']);
return row>=8&&rng.chance(0.5)?[el,act>=3?'bellwraith':act>=2?'glassjelly':'minnow']:[el];
}
const pool=act>=3?['bellwraith','stormhound','gildedknight','hexsiren','echoeater','stormroc']:act>=2?['glassjelly','rustknight','echoeater','stormroc','crabrevenant','tidewraith']:row<=3?['gullfiend','eelhound','siren']:row<=7?['gullfiend','barnaclebrute','tidewraith','lanternlurker','siren']:['crabrevenant','tidewraith','barnaclebrute','lanternlurker','eelhound'];
const count=row<=1?1:act>=2?rng.weighted([{value:1,weight:4},{value:2,weight:4}]):rng.weighted([{value:1,weight:3},{value:2,weight:4},{value:3,weight:1}]);
const foes=[];
for(let i=0;i<count;i+=1)foes.push(rng.pick(pool));
return foes;
}
