// Run state: rewards, shops, rests, events, ledger, ascension,
// Endless Voyage. DOM-free.
import{Rng}from'./random.js';
import{generateMap,reachableFrom}from'./mapgen.js';
import{starterDeck,makeCard,rollCardRewards,cardPrice,CARDS}from'./cards.js';
import{encounterFor}from'./enemies.js';
import{createCombat,simulateCombat,conservedCards}from'./combat.js';
import{rollRelics,relicHook,relicPrice,RELICS}from'./relics.js';
import{TUNING}from'./config.js';
export function ascensionMods(a){
return{hpMul:a>=10?1.4:a>=5?1.25:a>=1?1.1:1,dmgBonus:a>=10?2:a>=4?1:0,restFrac:a>=8?0.14:a>=3?0.2:TUNING.restHealFraction,eliteMods:a>=6?2:1,curseRewards:a>=7,bossPhaseBonus:a>=9?1:0};
}
export function voyageMods(r){
const m=ascensionMods(r.ascension);const v=r.voyage||1;
m.voyage=v;
if(v>1){m.hpMul*=Math.pow(1.15,v-1);m.dmgBonus+=(v-1)*2;}
return m;
}
export function newRun(seed,ascension=0,classId='sailor'){
const master=new Rng(seed);
const r={seed,ascension,classId,act:1,voyage:1,endless:false,removals:0,rng:master.fork('run'),map:generateMap(master.fork('map'),1),currentId:null,visited:[],deck:starterDeck(classId),hp:TUNING.playerMaxHp,maxHp:TUNING.playerMaxHp,gold:ascension>=5?0:TUNING.startGold,relics:[],combatCount:0,ledger:[],stats:{roomsCleared:0,combatsWon:0,turnsTotal:0,damageDealt:0,damageTaken:0,cardsPlayed:0,biggestHit:0},outcome:null};
if(ascension>=2)r.deck.push(makeCard('soddenledger'));
if(ascension>=10)r.deck.push(makeCard('soddenledger'));
return r;
}
export function advanceAct(r){
r.act+=1;r.map=generateMap(r.rng.fork(`map-v${r.voyage}-act${r.act}`),r.act);
r.currentId=null;r.visited=[];
r.hp=Math.min(r.maxHp,r.hp+Math.round(r.maxHp*0.5));
const up=r.deck.filter((c)=>!c.upgraded);
for(let i=0;i<2&&up.length>0;i+=1){const inst=r.rng.pick(up);inst.upgraded=true;up.splice(up.indexOf(inst),1);}
}
export function startEndless(r){
r.voyage=(r.voyage||1)+1;r.endless=true;r.act=1;r.outcome=null;
r.map=generateMap(r.rng.fork(`map-v${r.voyage}-act1`),1);
r.currentId=null;r.visited=[];
const frac=(0.3+relicHook(r.relics,'voyageHealBonus'))*(r.ascension>=8?0.7:1);
r.hp=Math.min(r.maxHp,r.hp+Math.round(r.maxHp*frac));
return r.voyage;
}
export const nextNodes=(r)=>reachableFrom(r.map,r.currentId);
export function moveTo(r,nodeId){r.currentId=nodeId;r.visited.push(nodeId);return r.map.nodes.get(nodeId);}
export function startNodeCombat(r,node){
r.combatCount+=1;
const rng=r.rng.fork(`combat-v${r.voyage}-a${r.act}-${node.id}-${r.combatCount}`);
const enemyIds=encounterFor(node.type,node.row,rng,r.act);
return createCombat({deck:r.deck,hp:r.hp,maxHp:r.maxHp,relics:r.relics,enemyIds,row:node.row+Math.min(r.act-1,1),rng,mods:voyageMods(r),classId:r.classId});
}
export function recordLedger(r,c,node,result){
r.ledger.push({n:r.ledger.length+1,voyage:r.voyage||1,act:r.act,nodeType:node?node.type:'combat',foe:c.enemies.map((e)=>e.name).join(', '),mod:c.enemies.flatMap((e)=>e.mods&&e.mods.length?e.mods:[e.mod]).filter(Boolean).join(',')||null,damageDealt:c.stats.damageDealt,damageTaken:c.stats.damageTaken,cardsPlayed:c.stats.cardsPlayed,biggestHit:c.stats.biggestHit,turns:c.stats.turnsTaken,result});
}
export function applyCombatVictory(r,c,node){
r.hp=c.player.hp;
r.stats.combatsWon+=1;r.stats.turnsTotal+=c.stats.turnsTaken;
r.stats.damageDealt+=c.stats.damageDealt;r.stats.damageTaken+=c.stats.damageTaken;
r.stats.cardsPlayed+=c.stats.cardsPlayed;r.stats.biggestHit=Math.max(r.stats.biggestHit,c.stats.biggestHit);
recordLedger(r,c,node,'won');
const heal=relicHook(r.relics,'healAfterCombat');
if(heal>0)r.hp=Math.min(r.maxHp,r.hp+heal);
const elite=node.type==='elite'||node.type==='boss';
const baseGold=elite?r.rng.int(TUNING.eliteGoldMin,TUNING.eliteGoldMax):r.rng.int(TUNING.rewardGoldMin,TUNING.rewardGoldMax);
const gold=Math.round(baseGold*relicHook(r.relics,'goldMul',1))+relicHook(r.relics,'goldAfterCombat');
r.gold+=gold;
const reward={gold,cards:node.type==='boss'?[]:rollCardRewards(r.rng,elite||r.act>=2),relic:null,actCleared:node.type==='boss'&&r.act<3};
if(r.ascension>=7&&reward.cards.length>0&&r.rng.chance(0.3))reward.cards[reward.cards.length-1]='soddenledger';
if(node.type==='elite'||reward.actCleared)reward.relic=rollRelics(r.rng,r.relics,1)[0]||null;
return reward;
}
export function gainRelic(r,id){
if(!id||r.relics.includes(id))return;
r.relics.push(id);
const bonus=RELICS[id].hooks.maxHpBonus||0;
if(bonus>0){r.maxHp+=bonus;r.hp=Math.min(r.maxHp,r.hp+bonus);}
}
export function restHeal(r){
const amount=Math.round(r.maxHp*ascensionMods(r.ascension).restFrac);
r.hp=Math.min(r.maxHp,r.hp+amount);return amount;
}
export function restUpgrade(r,uid){
const inst=r.deck.find((c)=>c.uid===uid);
if(inst&&!inst.upgraded)inst.upgraded=true;
return inst;
}
export function shopStock(r){
const cards=rollCardRewards(r.rng,true).map((id)=>({id,price:cardPrice(id),sold:false}));
const offers=rollRelics(r.rng,r.relics,1);
return{cards,relic:offers[0]?{id:offers[0],price:relicPrice(),sold:false}:null,removePrice:TUNING.cardRemovePrice+r.removals*25,removeUsed:false};
}
export const treasureRelic=(r)=>rollRelics(r.rng,r.relics,1)[0]||null;
// Events: choices carry fx tokens the interpreter applies: goldN hurtN
// healN card cardUp cardId:X curse upgrade payUpN payCardN remove
// removeGoldN relic gambleN combatElite maxhpN
const EV=(id,title,body,choices)=>({id,title,body,choices:choices.map(([label,hint,fx])=>({label,hint,fx}))});
export const EVENTS=[
EV('wreck','The Wreck of the Paper Moon','A mail-ship lies split on the reef, her hold still dry. Something glints below, and the tide is turning.',[['Search the hold','Gain 45 Gold. Lose 6 HP.','gold45 hurt6'],['Take the charts','Gain a random card.','card'],['Sail on','Nothing happens.','']]),
EV('shrine','A Shrine of Salt','White pillars rise from a calm lagoon. Offerings crowd the steps, left by sailors who made it home.',[['Rest and pray','Heal 14 HP.','heal14'],['Leave an offering','Pay 30 Gold. Upgrade a random card.','payUp30'],['Take the offerings','Gain 55 Gold. Lose 5 HP.','gold55 hurt5']]),
EV('market','The Gull Market','Gulls have built a bazaar of stolen bright things. One particularly large gull regards you with a merchant\'s eye.',[['Buy a mystery chart','Pay 40 Gold. Gain a random card.','payCard40'],['Sell a spare sail','Remove a card from your deck. Gain 30 Gold.','removeGold30'],['Wave and leave','Nothing happens.','']]),
EV('gamble','The Drowned Casino','A roulette wheel turns in a flooded hall, spun by an endless current. The house is the sea.',[['Wager 50 Gold','Even odds: win 110 Gold or lose the stake.','gamble50'],['Wager your luck','Pay 8 HP. Gain a random card.','hurt8 card'],['Walk away','Nothing happens.','']]),
EV('bloodprice','The Surgeon of Reefs','A gaunt figure in a brass diving suit keeps a clinic of coral and rust. "Everything has a price," it bubbles.',[['Pay in blood','Lose 8 HP. Gain a relic.','hurt8 relic'],['Amputate a memory','Remove a card from your deck, free.','remove'],['Decline treatment','Nothing happens.','']]),
EV('leviathan','A Sleeping Leviathan','An island that breathes. Its flank is armoured with scales the size of doors, each worth a fortune.',[['Slip past quietly','Nothing happens.',''],['Pluck a scale','Gain a relic. Lose 10 HP.','relic hurt10'],['Wake it and fight','Fight an Elite. Win double Gold.','combatElite']]),
EV('observatory','The Star Observatory','A brass dome turns above the waves, tracking stars not in this sky. Its charts predict tides a year ahead.',[['Chart the stars','Gain a random card, upgraded.','cardUp'],['Sell the star charts','Gain 60 Gold.','gold60'],['Rest under the dome','Heal 10 HP.','heal10']]),
EV('kelpforest','The Kelp Forest','Green towers sway in the current, hiding pearl-shells and old harpoons. It feeds those who move slowly.',[['Cut through','Lose 5 HP. Gain a random card.','hurt5 card'],['Harvest the kelp','Heal 12 HP.','heal12'],['Gather pearl-shells','Gain 40 Gold. Lose 3 HP.','gold40 hurt3']]),
EV('bellfoundry','The Bell Foundry','A foundry that casts bells for drowned churches. The bronze sings as it cools; the founder never looks up.',[['Forge a bell-metal edge','Pay 50 Gold. Upgrade a random card.','payUp50'],['Steal the bronze','Gain 70 Gold. Gain a curse.','gold70 curse'],['Work the bellows','Lose 6 HP. Gain a relic.','hurt6 relic']]),
EV('galecliff','The Gale Cliffs','Wind pours off the cliffs in visible rivers. Divers leap and ride the gale down to the sea, laughing.',[['Ride the gale','Gain Gale Dive.','cardId:galedive'],['Dive for pearls','Gain 55 Gold. Lose 7 HP.','gold55 hurt7'],['Rest in the lee','Heal 10 HP.','heal10']]),
];
export const rollEvent=(r)=>r.rng.pick(EVENTS);
export function applyEventChoice(r,event,choiceIndex){
const rng=r.rng;const choice=event.choices[choiceIndex];
if(!choice)return{text:'Nothing happens.'};
const hurt=(n)=>{r.hp=Math.max(1,r.hp-n);};
const randomCard=(up=false)=>{const id=rollCardRewards(rng,false)[0];r.deck.push(makeCard(id,up));return CARDS[id].name;};
const upgradeRandom=()=>{const up=r.deck.filter((c)=>!c.upgraded);if(up.length>0){const inst=rng.pick(up);inst.upgraded=true;return CARDS[inst.id].name;}return null;};
const removeCard=()=>{
let idx=r.deck.findIndex((c)=>c.id==='soddenledger');
if(idx<0)idx=r.deck.findIndex((c)=>c.id==='brace'&&!c.upgraded);
const[gone]=r.deck.splice(idx>=0?idx:rng.int(0,r.deck.length-1),1);
return CARDS[gone.id].name;
};
const gainRelicOrGold=()=>{const relic=treasureRelic(r);if(relic){gainRelic(r,relic);return RELICS[relic].name;}r.gold+=60;return '60 Gold';};
const notes=[];
for(const tok of (choice.fx||'').split(' ').filter(Boolean)){
let m;
if((m=tok.match(/^gold(\d+)$/))){r.gold+=+m[1];notes.push(`+${m[1]} Gold`);}
else if((m=tok.match(/^hurt(\d+)$/))){hurt(+m[1]);notes.push(`-${m[1]} HP`);}
else if((m=tok.match(/^heal(\d+)$/))){r.hp=Math.min(r.maxHp,r.hp+ +m[1]);notes.push(`+${m[1]} HP`);}
else if((m=tok.match(/^maxhp(\d+)$/))){r.maxHp+=+m[1];r.hp+=+m[1];notes.push(`+${m[1]} Max HP`);}
else if(tok==='card')notes.push(`gained ${randomCard()}`);
else if(tok==='cardUp')notes.push(`gained ${randomCard(true)}+`);
else if((m=tok.match(/^cardId:(\w+)$/))){r.deck.push(makeCard(m[1]));notes.push(`gained ${CARDS[m[1]].name}`);}
else if(tok==='curse'){r.deck.push(makeCard('soddenledger'));notes.push('gained a Sodden Ledger curse');}
else if(tok==='upgrade'){const n=upgradeRandom();notes.push(n?`upgraded ${n}`:'all cards already shine');}
else if((m=tok.match(/^payUp(\d+)$/))){
if(r.gold<+m[1])return{text:'Your purse is too light.'};
r.gold-=+m[1];const n=upgradeRandom();notes.push(`-${m[1]} Gold`,n?`upgraded ${n}`:'all cards already shine');
}
else if((m=tok.match(/^payCard(\d+)$/))){
if(r.gold<+m[1])return{text:'Your purse is too light.'};
r.gold-=+m[1];notes.push(`-${m[1]} Gold`,`gained ${randomCard()}`);
}
else if(tok==='remove')notes.push(`removed ${removeCard()}`);
else if((m=tok.match(/^removeGold(\d+)$/))){notes.push(`removed ${removeCard()}`);r.gold+=+m[1];notes.push(`+${m[1]} Gold`);}
else if(tok==='relic')notes.push(`gained ${gainRelicOrGold()}`);
else if((m=tok.match(/^gamble(\d+)$/))){
const stake=+m[1];
if(r.gold<stake)return{text:'The wheel ignores an empty purse.'};
r.gold-=stake;
notes.push(rng.chance(0.5)?(r.gold+=110,'the ball lands on gold: +110 Gold'):'the ball sinks: the sea keeps your stake');
}
else if(tok==='combatElite')return{text:'The island opens one enormous eye.',combat:'elite',goldBonus:2};
}
return{text:notes.length?`Done: ${notes.join(', ')}.`:'You sail on. Nothing changes.'};
}
export function chooseNextNode(r){
const options=nextNodes(r).map((id)=>r.map.nodes.get(id));
if(options.length===0)return null;
const hpFrac=r.hp/r.maxHp;
const score=(node)=>{
let s=r.rng.float()*4;
if(node.type==='rest')s+=hpFrac<0.5?30:4;
else if(node.type==='elite')s+=hpFrac>0.75?14:-22;
else if(node.type==='treasure')s+=14;
else if(node.type==='shop')s+=r.gold>=85?12:2;
else if(node.type==='event')s+=8;
else if(node.type==='boss')s+=100;
return s;
};
return options.slice().sort((a,b)=>score(b)-score(a))[0];
}
const FXSCORE={dmg:(e)=>e.n*(e.hits||1),dmgAll:(e)=>e.n*2,xDmg:(e)=>e.n*2,block:(e)=>e.n*0.6,power:()=>16,forecast:()=>10,scry:()=>10,discount:()=>9,mom:(e)=>8+e.per*2,momBlock:(e)=>8+e.per*2,echo:(e)=>7+e.pct/20,splash:(e)=>e.n+e.s,bank:()=>9,thorns:(e)=>5+e.n,draw:()=>6,energy:()=>6,poison:(e)=>e.n*1.2,poisonAll:(e)=>e.n*1.2,poisonSpread:(e)=>e.n*1.2};
function autoPickReward(r,reward){
if(reward.relic)gainRelic(r,reward.relic);
if(reward.cards.length===0)return;
const score=(id)=>{
const d=CARDS[id];
if(d.unplayable)return-50;
let s={rare:9,uncommon:5,common:2,starter:0}[d.rarity]||0;
for(const e of d.effects)if(FXSCORE[e.k])s+=FXSCORE[e.k](e);
if(d.retain)s+=3;
return s;
};
const best=reward.cards.slice().sort((a,b)=>score(b)-score(a))[0];
if(score(best)<0)return;
if(r.deck.length<14||score(best)>=11)r.deck.push(makeCard(best));
}
function autoEventChoice(r,event){
const hpFrac=r.hp/r.maxHp;
let best=0;let bestScore=-1e9;
event.choices.forEach((c,i)=>{
let s=0;
for(const tok of (c.fx||'').split(' ').filter(Boolean)){
let m;
if((m=tok.match(/^heal(\d+)$/)))s+=hpFrac<0.55?+m[1]*1.6:2;
else if((m=tok.match(/^hurt(\d+)$/)))s-=hpFrac<0.4?+m[1]*2:+m[1]*0.5;
else if(tok==='relic')s+=26;
else if(tok==='card'||tok==='cardUp')s+=14;
else if(tok.startsWith('cardId:'))s+=16;
else if((m=tok.match(/^gold(\d+)$/)))s+=+m[1]*0.12;
else if(tok==='curse')s-=30;
else if(tok==='combatElite')s+=hpFrac>0.7?10:-30;
else if(tok==='remove'||tok.startsWith('removeGold'))s+=r.deck.some((c)=>c.id==='soddenledger')?24:2;
else if(tok.startsWith('payUp')||tok.startsWith('payCard'))s+=r.gold>=80?12:-20;
else if(tok.startsWith('gamble'))s+=r.gold>=130?6:-16;
}
if(s>bestScore){bestScore=s;best=i;}
});
return best;
}
function autoRest(r){
if(r.hp/r.maxHp<0.55){restHeal(r);return;}
const up=r.deck.filter((c)=>!c.upgraded);
if(up.length>0){
const rank=(c)=>(CARDS[c.id].type==='power'?3:CARDS[c.id].type==='attack'?2:1);
restUpgrade(r,up.slice().sort((a,b)=>rank(b)-rank(a))[0].uid);
}else restHeal(r);
}
function autoShop(r){
const stock=shopStock(r);
const weakIdx=r.deck.findIndex((c)=>c.id==='soddenledger'||(c.id==='brace'&&!c.upgraded));
if(weakIdx>=0&&r.gold>=stock.removePrice+120){r.deck.splice(weakIdx,1);r.gold-=stock.removePrice;r.removals+=1;}
for(const item of stock.cards){
if(r.gold>=item.price+20&&CARDS[item.id].rarity!=='common'){r.gold-=item.price;r.deck.push(makeCard(item.id));item.sold=true;}
}
if(stock.relic&&r.gold>=stock.relic.price){r.gold-=stock.relic.price;gainRelic(r,stock.relic.id);}
}
export function simulateRun(seed,maxSteps=600,ascension=0,classId='sailor',opts={}){
const r=newRun(seed,ascension,classId);
const readings={minEnergy:99,conservationOk:true,intentsOk:true,combats:0,act1Cleared:false,act2Cleared:false,act3BossReachable:false,bossReached:false,surges:0,modsSeen:[],mech:{momentum:0,echo:0,splash:0,forecast:0,thorns:0,bank:0,scry:0,retain:0},ledgerLen:0,actsReached:1,voyages:1};
function absorb(c){
readings.surges+=c.stats.surgeTurns.length;
for(const e of c.enemies)for(const m of (e.mods&&e.mods.length?e.mods:[e.mod]))if(m&&!readings.modsSeen.includes(m))readings.modsSeen.push(m);
for(const k of Object.keys(readings.mech))readings.mech[k]+=c.stats.mech[k]||0;
}
function fight(node){
const c=startNodeCombat(r,node);
readings.combats+=1;
if(node.type==='boss')readings.bossReached=true;
if(c.enemies.some((e)=>!e.intent))readings.intentsOk=false;
const phase=simulateCombat(c);
readings.minEnergy=Math.min(readings.minEnergy,c.minEnergySeen);
if(conservedCards(c)!==c.deckSize)readings.conservationOk=false;
absorb(c);
if(phase==='lost'){recordLedger(r,c,node,'lost');r.outcome='defeat';r.hp=0;return false;}
if(phase!=='won'){r.outcome='stuck';return false;}
return applyCombatVictory(r,c,node);
}
for(let step=0;step<maxSteps&&!r.outcome;step+=1){
const node=chooseNextNode(r);
if(!node){r.outcome='stuck';break;}
moveTo(r,node.id);r.stats.roomsCleared+=1;
if(node.type==='battle'||node.type==='elite'||node.type==='boss'){
const reward=fight(node);
if(!reward)break;
if(node.type==='boss'){
if(reward.actCleared){
if(r.act===1)readings.act1Cleared=true;else readings.act2Cleared=true;
autoPickReward(r,reward);advanceAct(r);readings.actsReached=Math.max(readings.actsReached,r.act);
if(r.act===3)readings.act3BossReachable=true;
continue;
}
if(opts.endless&&r.voyage<3){
startEndless(r);readings.voyages=r.voyage;readings.actsReached=1;
continue;
}
r.outcome='victory';break;
}
autoPickReward(r,reward);
}else if(node.type==='rest')autoRest(r);
else if(node.type==='shop')autoShop(r);
else if(node.type==='treasure'){const relic=treasureRelic(r);if(relic)gainRelic(r,relic);}
else if(node.type==='event'){
const event=rollEvent(r);
const result=applyEventChoice(r,event,autoEventChoice(r,event));
if(result.combat==='elite'){
const reward=fight({...node,type:'elite'});
if(!reward)break;
r.gold+=reward.gold;autoPickReward(r,reward);
}
}
}
if(!r.outcome)r.outcome='stuck';
readings.ledgerLen=r.ledger.length;
readings.voyages=r.voyage;
return{run:r,readings};
}
