// Card pool: 80 playable + 1 curse. Rows: id|name|cost|type|rarity|target|
// motif|fx|upFx|flags|extra|upCost. Fx: dN dmg (dNxH multi), DN all, bN
// block, v/w vuln/weak (V/W all), p/P poison, r draw, e energy, h heal,
// s str, XN x-dmg, BN block-dmg, dd discard-draw, pw:name:N power, mN+P
// momentum, mbN+P mom-block, ecP:F echo, spN/S splash, fcN forecast, fdN
// forecast-draw, thN thorns, bkN bank, psN/S poison-spread, scN scry, dcN
// discount. Flags: X exhaust, R retain, E ethereal, x xcost, U unplayable,
// O<fx> on-discard.
const RAW=[
'harpoon|Harpoon Jab|1|a|s|e|harpoon|d6|d9',
'brace|Brace|1|s|s|s|shield|b5|b8',
'riptide|Riptide|1|a|s|e|wave|d6 r1|d9 r1',
'saltward|Salt Ward|1|s|s|s|ward|b7|b11',
'undertow|Undertow|1|a|c|e|spiral|d4x2|d5x2',
'barnacle|Barnacle Skin|0|s|c|s|shell|b4|b7',
'gaffhook|Gaff Hook|1|a|c|e|hook|d7 v1|d9 v2',
'squall|Squall|1|a|c|a|gust|D4|D7',
'netcast|Net Cast|1|s|c|e|net|w2|w3',
'brineflask|Brine Flask|1|s|c|e|flask|p4|p7',
'tailwind|Tailwind|0|s|c|s|feather|r2|r3|X',
'lantern|Storm Lantern|1|s|c|s|lantern|e1 r1|e1 r2',
'keelhauler|Keel Hauler|2|a|u|e|keel|d13|d18',
'breakwater|Breakwater|2|s|u|s|wall|b12|b17',
'secondwind|Second Wind|1|s|u|s|wind|h4|h8|X',
'venomtide|Venom Tide|1|s|u|a|venom|P3|P5',
'crosscurrent|Crosscurrent|1|s|u|s|current|dd1|dd2',
'anchorfall|Anchorfall|2|a|u|e|anchor|b5 B0|b8 B0',
'volley|Harpoon Volley|2|a|u|e|volley|d3x3|d4x3',
'fogbank|Fog Bank|1|s|u|a|fog|b4 W1|b6 W2',
'ripcurrent|Rip Current|0|a|u|e|rip|d3 e1|d6 e1|X',
'glasscalm|Glass Calm|1|s|u|s|glass|r3|r4|X',
'maelstrom|Maelstrom|3|a|r|a|maelstrom|D12 V1|D16 V2',
'leviathan|Leviathan\'s Bite|3|a|r|e|bite|d24|d31',
'stormheart|Stormheart|1|p|r|s|heart|pw:stormheart:1|pw:stormheart:1|||0',
'tidepool|Tidepool Charm|2|p|u|s|pool|pw:tidepool:4|pw:tidepool:7',
'brineheart|Brineheart|2|p|r|s|brineheart|pw:brineheart:2|pw:brineheart:3',
'ballast|Ballast|1|s|c|s|anchor|b6|b9|R',
'paleveil|Pale Veil|1|s|c|s|fog|b9|b13|E',
'stormsurge|Storm Surge|X|a|r|e|rip|X4|X5|x|Combo: banked Energy feeds this X.',
'jetsam|Jetsam|0|s|c|s|wave|r1|r2|Oe1',
'crossharpoons|Cross Harpoons|2|a|u|e|volley|d5x2|d7x2',
'brinebulwark|Brine Bulwark|2|s|u|a|wall|b10 P2|b14 P3',
'lurelight|Lure Light|1|s|c|e|lantern|v2 r1|v3 r1',
'dredge|Dredge|1|s|u|s|keel|b4 r2|b6 r2',
'galeforce|Gale Force|2|a|r|a|gust|D8 W1|D11 W2',
'kelpbind|Kelp Bind|1|s|c|e|net|w2 v1|w3 v2',
'tidecaller|Tidecaller|2|p|u|s|current|pw:tidecaller:1|pw:tidecaller:1|||1',
'ironlung|Iron Lung|2|p|r|s|heart|pw:ironlung:2|pw:ironlung:3',
'reefspike|Reef Spike|2|a|u|e|bite|d9 p3|d12 p4',
'slipstream|Slipstream|1|s|c|s|feather|b5 r1|b7 r1|R',
'moonlitduel|Moonlit Duel|1|a|u|e|harpoon|d11|d15|E',
'gathering|Gathering Squall|1|a|c|e|momentum|m4+2|m6+3||Combo: Forecast, then strike.',
'secondgale|Second Gale|2|a|u|e|momentum|m6+2|m8+3||Momentum grows each card.',
'ridingswell|Riding Swell|1|s|c|s|wave|mb3+2|mb5+2||Play cheap cards first.',
'surgerider|Surge Rider|1|a|u|e|rip|m5+1 r1|m7+2 r1||Ride the turn you built.',
'echostrike|Echo Strike|1|a|u|e|echo|ec60:4|ec80:6||Combo: big attack, then Echo.',
'tideecho|Tide Echo|0|s|c|s|echo|ec50:3 r1|ec70:4 r1|X|Echo your last card.',
'doubletoll|Double Toll|2|a|r|e|echo|ec100:6|ec120:8||Echo at full strength.',
'splashharpoon|Splash Harpoon|1|a|c|e|splash|sp7/3|sp9/4||Splash wounds other foes.',
'breakersplash|Breaker Splash|2|a|u|e|splash|sp10/5|sp13/6||Combo: splash a Vulnerable foe.',
'sprayhooks|Spray of Hooks|1|a|c|e|volley|sp5/2 r1|sp7/3 r1||Splash, then draw.',
'readswell|Read the Swell|0|s|c|s|forecast|fc3|fc3 e1||Reorder or discard one.',
'chartdeep|Chart the Deep|1|s|u|s|forecast|fc3 b5|fc3 b8||Brace for what comes.',
'omensqualls|Omen of Squalls|1|s|u|s|forecast|fc3 fd1|fc3 fd2||Draw into your plan.',
'coralthorns|Coral Thorns|1|s|c|s|thorn|th3|th5||Thorns reflect when hit.',
'bramblereef|Bramble Reef|1|s|c|s|thorn|b6 th2|b9 th3||Block now, Thorns all fight.',
'thornspray|Thorn Spray|1|a|u|e|thorn|d5 th2|d8 th3||Strike, and grow Thorns.',
'storetide|Store the Tide|0|s|c|s|bank|bk2 r1|bk3 r1|X|Combo: feed Storm Surge.',
'tidevault|Tide Vault|1|p|u|s|bank|bk3|bk4||Combo: bank, then Storm Surge.',
'secondbell|Second Bell|1|s|u|s|bank|e1 bk2|e2 bk2||Energy now, Bank the rest.',
'hexbloom|Hexbloom|1|s|u|e|venom|ps4/2|ps6/3||Witch signature.',
'keelbreaker|Keelbreaker|2|a|u|e|anchor|b4 B4|b6 B6||Captain signature.',
'firsttoll|First Toll|2|a|r|a|thorn|D6 th2|D9 th3||The First Bell answers.',
'heldtide|Held Tide|1|s|c|s|wave|b4 r1|b7 r1|R|Retain: keep it for the hard turn.',
'patienthook|Patient Hook|1|a|c|e|hook|d5|d8|R|Retain: strike when it matters.',
'anchorwatch|Anchor Watch|2|s|u|s|anchor|b6 s1|b9 s1|R|Retain: patience becomes Strength.',
'gullseye|Gull\'s Eye|0|s|c|s|forecast|sc3|sc4|X|Scry: discard what you do not need.',
'deepreading|Deep Reading|1|s|u|s|forecast|sc4 r1|sc5 r1||Scry, then draw into the plan.',
'stormomen|Storm Omen|1|s|u|s|forecast|sc3 e1|sc4 e1||Scry for the surge turn.',
'fatesquall|Fate Squall|2|a|u|e|gust|sc3 d8|sc3 d11||Scry, then strike.',
'galedive|Gale Dive|1|s|u|s|feather|r2 dc1|r3 dc1||Diver signature: dive, discount, strike.',
'crosswind|Crosswind|1|s|c|s|wind|r1 dc1|r2 dc1||Your next card costs less.',
'skyhook|Skyhook|1|a|c|e|hook|d5 r1|d7 r1||Hit and keep moving.',
'divingstrike|Diving Strike|2|a|u|e|feather|d9 r1|d13 r1||Combo: discount this, then draw.',
'gustguard|Gust Guard|1|s|c|s|gust|b4 r1|b6 r1||Guard without stopping.',
'tiderunner|Tide Runner|1|a|u|e|wave|d4 r2|d6 r2|X|Run the tide, spend the card.',
'galewind|Gale Ledger|1|p|u|s|bank|pw:galewind:1|pw:galewind:1|||0',
'secondbreath|Second Breath|1|s|r|s|wind|e1 r2|e2 r2|X|A second wind, once.',
'windward|Windward Ward|2|s|u|s|ward|b8 r1|b12 r1||A wall that keeps your hand moving.',
'soddenledger|Sodden Ledger|0|c|x|s|pool|||U|A waterlogged debt that clogs your hand.',
];
const TY={a:'attack',s:'skill',p:'power',c:'curse'};
const RA={s:'starter',c:'common',u:'uncommon',r:'rare',x:'curse'};
const TG={e:'enemy',s:'self',a:'all'};
const PW={stormheart:'gain 1 Strength',tidepool:'gain N Block',brineheart:'apply N Poison to ALL foes',tidecaller:'draw 1 extra card',ironlung:'heal N HP',galewind:'your first card costs N less'};
const FXR=[[/^d(\d+)x(\d+)$/,(m)=>({k:'dmg',n:+m[1],hits:+m[2]})],[/^d(\d+)$/,(m)=>({k:'dmg',n:+m[1]})],[/^D(\d+)$/,(m)=>({k:'dmgAll',n:+m[1]})],[/^b(\d+)$/,(m)=>({k:'block',n:+m[1]})],[/^v(\d+)$/,(m)=>({k:'vuln',n:+m[1]})],[/^w(\d+)$/,(m)=>({k:'weak',n:+m[1]})],[/^V(\d+)$/,(m)=>({k:'vulnAll',n:+m[1]})],[/^W(\d+)$/,(m)=>({k:'weakAll',n:+m[1]})],[/^p(\d+)$/,(m)=>({k:'poison',n:+m[1]})],[/^P(\d+)$/,(m)=>({k:'poisonAll',n:+m[1]})],[/^r(\d+)$/,(m)=>({k:'draw',n:+m[1]})],[/^e(\d+)$/,(m)=>({k:'energy',n:+m[1]})],[/^h(\d+)$/,(m)=>({k:'heal',n:+m[1]})],[/^s(\d+)$/,(m)=>({k:'str',n:+m[1]})],[/^X(\d+)$/,(m)=>({k:'xDmg',n:+m[1]})],[/^B(\d+)$/,(m)=>({k:'blockDmg',n:+m[1]})],[/^dd(\d+)$/,(m)=>({k:'discardDraw',n:+m[1]})],[/^pw:(\w+):(\d+)$/,(m)=>({k:'power',power:m[1],n:+m[2]})],[/^m(\d+)\+(\d+)$/,(m)=>({k:'mom',n:+m[1],per:+m[2]})],[/^mb(\d+)\+(\d+)$/,(m)=>({k:'momBlock',n:+m[1],per:+m[2]})],[/^ec(\d+):(\d+)$/,(m)=>({k:'echo',pct:+m[1],n:+m[2]})],[/^sp(\d+)\/(\d+)$/,(m)=>({k:'splash',n:+m[1],s:+m[2]})],[/^fc(\d+)$/,(m)=>({k:'forecast',n:+m[1]})],[/^fd(\d+)$/,(m)=>({k:'forecastDraw',n:+m[1]})],[/^th(\d+)$/,(m)=>({k:'thorns',n:+m[1]})],[/^bk(\d+)$/,(m)=>({k:'bank',n:+m[1]})],[/^ps(\d+)\/(\d+)$/,(m)=>({k:'poisonSpread',n:+m[1],s:+m[2]})],[/^sc(\d+)$/,(m)=>({k:'scry',n:+m[1]})],[/^dc(\d+)$/,(m)=>({k:'discount',n:+m[1]})]];
function parseFx(s){
if(!s)return[];
return s.split(' ').map((t)=>{
for(const[re,fn]of FXR){const m=t.match(re);if(m)return fn(m);}
return{k:'none',n:0};
});
}
const FXT={
dmg:(e)=>e.hits?`Deal ${e.n} damage ${e.hits} times.`:`Deal ${e.n} damage.`,
dmgAll:(e)=>`Deal ${e.n} damage to ALL foes.`,
block:(e)=>`Gain ${e.n} Block.`,
vuln:(e)=>`Apply ${e.n} Vulnerable.`,
weak:(e)=>`Apply ${e.n} Weak.`,
vulnAll:(e)=>`Apply ${e.n} Vulnerable to ALL foes.`,
weakAll:(e)=>`Apply ${e.n} Weak to ALL foes.`,
poison:(e)=>`Apply ${e.n} Poison.`,
poisonAll:(e)=>`Apply ${e.n} Poison to ALL foes.`,
draw:(e)=>`Draw ${e.n} card${e.n>1?'s':''}.`,
energy:(e)=>`Gain ${e.n} Energy.`,
heal:(e)=>`Heal ${e.n} HP.`,
str:(e)=>`Gain ${e.n} Strength.`,
xDmg:(e)=>`Spend all Energy. Deal ${e.n} damage per Energy spent.`,
blockDmg:(e)=>e.n?`Deal damage equal to your Block +${e.n}.`:'Deal damage equal to your Block.',
discardDraw:(e)=>`Discard your hand. Draw that many cards +${e.n}.`,
power:(e)=>`POWER: at the start of your turn, ${PW[e.power].replace('N',e.n)}.`,
mom:(e)=>`Momentum: deal ${e.n}, +${e.per} per card played.`,
momBlock:(e)=>`Momentum: gain ${e.n} Block, +${e.per} per card played.`,
echo:(e)=>`Echo: repeat previous damage at ${e.pct}% (or ${e.n}).`,
splash:(e)=>`Deal ${e.n}; Splash ${e.s} to other foes.`,
forecast:(e)=>`Forecast ${e.n}: reorder or discard one.`,
forecastDraw:(e)=>`Then draw ${e.n} card${e.n>1?'s':''}.`,
thorns:(e)=>`Gain ${e.n} Thorns.`,
bank:(e)=>`Bank up to ${e.n} Energy each turn.`,
poisonSpread:(e)=>`Apply ${e.n} Poison; spread ${e.s} to others.`,
scry:(e)=>`Scry ${e.n}: look at the top ${e.n}, discard any.`,
discount:(e)=>`Your next card costs ${e.n} less.`,
};
function fxText(e){return FXT[e.k]?FXT[e.k](e):'';}
function buildText(fx,flags,extra,onDiscard){
const parts=fx.map(fxText).filter(Boolean);
if(onDiscard)parts.push(`When discarded, ${onDiscard.map(fxText).join(' ').replace(/^Gain/,'gain')}`);
if(flags.includes('R'))parts.push('Retain.');
if(flags.includes('E'))parts.push('Ethereal.');
if(flags.includes('X'))parts.push('Exhaust.');
if(flags.includes('U'))parts.push('Unplayable.');
if(extra)parts.push(extra);
return parts.join(' ');
}
export const CARDS={};
for(const row of RAW){
const[id,name,cost,ty,ra,tg,motif,fx,upFx,flags='',extra='',upCost='']=row.split('|');
const effects=parseFx(fx);const upEffects=parseFx(upFx||fx);
const onDiscard=flags.includes('O')?parseFx(flags.slice(flags.indexOf('O')+1)):undefined;
const def={name,cost:cost==='X'?'X':+cost,type:TY[ty],rarity:RA[ra],target:TG[tg],motif,effects,text:buildText(effects,flags,extra,onDiscard),up:{effects:upEffects,text:buildText(upEffects,flags,extra,onDiscard)}};
if(upCost!=='')def.up.cost=+upCost;
if(flags.includes('X'))def.exhaust=true;
if(flags.includes('R'))def.retain=true;
if(flags.includes('E'))def.ethereal=true;
if(flags.includes('x'))def.xcost=true;
if(flags.includes('U'))def.unplayable=true;
if(onDiscard)def.onDiscard=onDiscard;
CARDS[id]=def;
}
const rep=(id,n)=>Array(n).fill(id);
export const CLASSES={
sailor:{name:'Storm-Sailor',art:'sailor',hue:'#2ec4b6',passive:'First card each turn costs 1 less.',signature:'riptide',deck:[...rep('harpoon',4),...rep('brace',3),'riptide','saltward','lantern']},
witch:{name:'Reef Witch',art:'witch',hue:'#6fe08a',passive:'Poison ticks deal +1 damage.',signature:'hexbloom',deck:[...rep('harpoon',2),...rep('brace',3),...rep('brineflask',2),'venomtide','saltward','hexbloom']},
captain:{name:'Iron Captain',art:'ironcap',hue:'#ffb35c',passive:'Start each combat with 6 Block.',signature:'keelbreaker',deck:[...rep('harpoon',3),...rep('brace',4),'saltward','ballast','keelbreaker']},
gale:{name:'Gale Diver',art:'diver',hue:'#8fd0ff',passive:'First time you play 3 cards in a turn, draw 1.',signature:'galedive',deck:[...rep('harpoon',2),...rep('brace',3),'tailwind','galedive','skyhook','crosswind','saltward']},
};
let uidCounter=1;
export function makeCard(id,upgraded=false){uidCounter+=1;return{uid:uidCounter,id,upgraded};}
export function cardDef(inst){
const base=CARDS[inst.id];
if(!inst.upgraded)return base;
return{...base,cost:base.up.cost!==undefined?base.up.cost:base.cost,text:base.up.text,effects:base.up.effects};
}
export function effectiveCost(def,energy){return def.xcost?energy:def.cost;}
export function cardName(inst){return CARDS[inst.id].name+(inst.upgraded?'+':'');}
export function starterDeck(classId='sailor'){return(CLASSES[classId]||CLASSES.sailor).deck.map((id)=>makeCard(id));}
export function rollCardRewards(rng,elite=false){
const pool=Object.keys(CARDS).filter((id)=>CARDS[id].rarity!=='starter'&&CARDS[id].rarity!=='curse');
const w=elite?{common:40,uncommon:40,rare:20}:{common:60,uncommon:30,rare:10};
const offers=[];let guard=0;
while(offers.length<3&&guard<60){
guard+=1;
const rarity=rng.weighted([{value:'common',weight:w.common},{value:'uncommon',weight:w.uncommon},{value:'rare',weight:w.rare}]);
const id=rng.pick(pool.filter((c)=>CARDS[c].rarity===rarity));
if(!offers.includes(id))offers.push(id);
}
return offers;
}
export function cardPrice(id){const r=CARDS[id].rarity;return r==='rare'?150:r==='uncommon'?85:50;}
export const PLAYABLE=Object.keys(CARDS).filter((id)=>!CARDS[id].unplayable);
const MECH=[['Retain',(d)=>d.retain],['Scry',(d)=>d.effects.some((e)=>e.k==='scry')],['Forecast',(d)=>d.effects.some((e)=>e.k==='forecast')],['Momentum',(d)=>d.effects.some((e)=>e.k==='mom'||e.k==='momBlock')],['Echo',(d)=>d.effects.some((e)=>e.k==='echo')],['Splash',(d)=>d.effects.some((e)=>e.k==='splash')],['Thorns',(d)=>d.effects.some((e)=>e.k==='thorns')],['Bank',(d)=>d.effects.some((e)=>e.k==='bank')],['Poison',(d)=>d.effects.some((e)=>e.k.startsWith('poison'))],['Power',(d)=>d.type==='power']];
export function cardMechanics(def){return MECH.filter(([,f])=>f(def)).map(([n])=>n);}
export function classCardIds(classId){
const c=CLASSES[classId];if(!c)return[];
return[...new Set([...c.deck,c.signature])];
}
export function compendiumEntries(seen=new Set(),filter='All'){
const byClass=CLASSES[filter]?new Set(classCardIds(filter)):null;
return PLAYABLE.filter((id)=>{
if(filter==='All')return true;
if(byClass)return byClass.has(id);
return cardMechanics(CARDS[id]).includes(filter);
}).map((id)=>({id,def:CARDS[id],seen:seen.has(id),mechanics:cardMechanics(CARDS[id])}));
}
