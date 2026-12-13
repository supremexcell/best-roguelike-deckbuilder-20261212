// Horrors: stats + intent patterns (aN attack, mNxH multi, bN block,
// uN buff, dwNvN debuff, s:id summon). Bosses use phase functions.
export const ELITE_MODS={
armored:{name:'ARMORED',desc:'takes 2 less damage from every hit'},
frenzied:{name:'FRENZIED',desc:'deals +2 damage'},
thorny:{name:'THORNY',desc:'reflects 3 damage when hit'},
regenerating:{name:'REGENERATING',desc:'heals 4 HP each turn'},
swift:{name:'SWIFT',desc:'acts first, starts with 3 Block'},
};
function pat(s){
return s.split(',').map((t)=>{
let m;
if((m=t.match(/^a(\d+)$/)))return{kind:'attack',n:+m[1]};
if((m=t.match(/^m(\d+)x(\d+)$/)))return{kind:'attackMulti',n:+m[1],hits:+m[2]};
if((m=t.match(/^b(\d+)$/)))return{kind:'block',n:+m[1]};
if((m=t.match(/^u(\d+)$/)))return{kind:'buff',str:+m[1]};
if((m=t.match(/^s:(\w+)$/)))return{kind:'summon',id:m[1]};
const d={kind:'debuff'};const w=t.match(/w(\d+)/);const v=t.match(/v(\d+)/);
if(w)d.weak=+w[1];if(v)d.vuln=+v[1];
return d;
});
}
const E=(name,hp,art,hue,p,flags={})=>({name,hp,art,hue,pattern:p?pat(p):[],...flags});
export const ENEMIES={
minnow:E('Grave Minnow',11,'minnow','#7fd4c1','a4,a5'),
gullfiend:E('Gullfiend',23,'gull','#e8f4ff','a6,m3x2,b6'),
barnaclebrute:E('Barnacle Brute',40,'brute','#c9a86a','b9,a13,a8'),
siren:E('Drowned Siren',27,'siren','#7ec8e3','dw1,a7,dv1,a9'),
eelhound:E('Eel Hound',21,'eel','#a8e063','m2x3,u1,a6'),
tidewraith:E('Tide Wraith',31,'wraith','#b8a9e8','a9,b7,a12'),
crabrevenant:E('Crab Revenant',46,'crab','#ff8c69','a10,b10,m4x2'),
lanternlurker:E('Lantern Lurker',25,'lurker','#ffd93d','s:minnow,a8,a6'),
stormcaptain:E('The Storm Captain',60,'captain','#ff6b5e','a14,u2,m5x3,b12',{elite:true}),
reefmother:E('Reef Mother',52,'mother','#e86a92','s:minnow,a11,dv2,a16',{elite:true}),
drownedbell:E('The Drowned Bell',118,'bell','#d4af37','',{boss:true}),
glassjelly:E('Glass Jelly',26,'jelly','#a5e8ff','a8,dv1,m3x3'),
rustknight:E('Rust Knight',46,'knight','#e07a4a','b12,a12,u2'),
echoeater:E('Echo Eater',34,'wraith','#8fd0ff','dw1v1,a9,s:glassjelly'),
stormroc:E('Storm Roc',40,'gull','#c9b8ff','m3x2,a11,b8'),
abyssalherald:E('The Abyssal Herald',72,'captain','#7ec8e3','s:glassjelly,a15,dw1v1,m5x3',{elite:true}),
sunkencoir:E('The Sunken Choir',94,'choir','#b8a9e8','',{boss:true,boss2:true}),
bellwraith:E('Bellwraith',38,'bellwraith','#ffd93d','a10,dv1,m4x2'),
stormhound:E('Storm Hound',30,'stormhound','#8fd0ff','m3x3,u1,a9'),
gildedknight:E('Gilded Knight',50,'gilded','#ffc53d','b14,a14,u2'),
hexsiren:E('Hex Siren',34,'hexsiren','#6fe08a','dw1v1,a10,s:bellwraith'),
bellkeeper:E('The Bellkeeper',84,'captain','#ffc53d','s:bellwraith,a16,dw1v1,m5x3',{elite:true}),
firstbell:E('The First Bell',110,'firstbell','#ffe9a3','',{boss:true,boss3:true}),
};
export function scaleHp(b,row){return Math.round(b*(1+row*0.03));}
export function scaleDmg(n,row){return n+Math.floor(row/6);}
export function nextIntent(def,step,enemy,rng){
if(def.boss3)return firstBellIntent(enemy);
if(def.boss2)return choirIntent(enemy);
if(def.boss)return bossIntent(enemy);
return{...def.pattern[step%def.pattern.length]};
}
const PHASE4=[{kind:'charge'},{kind:'attack',n:20},{kind:'attackMulti',n:6,hits:3}];
function bossIntent(e){
const f=e.hp/e.maxHp;
if(e.charged)return{kind:'slam',n:28};
if(e.phaseBonus&&f<=0.2)return PHASE4[e.step%3];
if(f<=0.34)return[{kind:'charge'},{kind:'attack',n:16},{kind:'debuff',weak:1,vuln:1}][e.step%3];
if(f<=0.67)return[{kind:'summon',id:'minnow'},{kind:'attack',n:15},{kind:'debuff',vuln:1},{kind:'attackMulti',n:4,hits:3}][e.step%4];
return[{kind:'debuff',weak:1,vuln:1},{kind:'attack',n:12},{kind:'block',n:10},{kind:'attack',n:14}][e.step%4];
}
function choirIntent(e){
const f=e.hp/e.maxHp;
if(e.charged)return{kind:'slam',n:26};
if(e.phaseBonus&&f<=0.2)return PHASE4[e.step%3];
if(f<=0.34)return[{kind:'charge'},{kind:'attack',n:17},{kind:'debuff',weak:2,vuln:1}][e.step%3];
if(f<=0.67)return[{kind:'charge'},{kind:'attack',n:17},{kind:'buff',str:2},{kind:'attackMulti',n:5,hits:3}][e.step%4];
return[{kind:'summon',id:'glassjelly'},{kind:'attack',n:14},{kind:'debuff',weak:1,vuln:1},{kind:'attackMulti',n:4,hits:3}][e.step%4];
}
function firstBellIntent(e){
const f=e.hp/e.maxHp;
if(e.charged)return{kind:'slam',n:30};
if(e.phaseBonus&&f<=0.2)return PHASE4[e.step%3];
if(f<=0.34)return[{kind:'charge'},{kind:'attack',n:18},{kind:'debuff',weak:2,vuln:1},{kind:'attackMulti',n:5,hits:3}][e.step%4];
if(f<=0.67)return[{kind:'summon',id:'bellwraith'},{kind:'charge'},{kind:'attack',n:16},{kind:'attackMulti',n:5,hits:3}][e.step%4];
return[{kind:'debuff',weak:1,vuln:1},{kind:'attack',n:13},{kind:'block',n:12},{kind:'attack',n:15}][e.step%4];
}
export function bossPhase(e){
if(!e.boss)return'';
const f=e.hp/e.maxHp;
if(e.phaseBonus&&f<=0.2)return'Phase IV — The Last Peal';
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
const ICONS={attack:'⚔',attackMulti:'⚔',block:'⛨',buff:'⬆',debuff:'☠',summon:'✦',charge:'⚠',slam:'💥'};
export function intentIcon(it){return ICONS[it.kind]||'?';}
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
