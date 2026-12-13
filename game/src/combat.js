// Combat: pure turn-based state machine, no DOM. Actions append to
// s.events; the greedy auto-player drives playtests and staging.
// Systems: Momentum, Echo, Splash, Forecast, Thorns, Bank, Retain,
// Scry, discounts, elite modifiers, tide surges, classes.
import{cardDef}from'./cards.js';
import{ENEMIES,ELITE_MODS,nextIntent,intentDamage,scaleHp,scaleDmg}from'./enemies.js';
import{relicHook}from'./relics.js';
import{TUNING}from'./config.js';
let enemyUid=1;
export function makeEnemy(id,row,hpMul=1){
const d=ENEMIES[id];enemyUid+=1;const hp=Math.round(scaleHp(d.hp,row)*hpMul);
return{uid:enemyUid,id,name:d.name,art:d.art,hue:d.hue,elite:!!d.elite,boss:!!d.boss,hp,maxHp:hp,block:0,str:0,weak:0,vuln:0,poison:0,thorns:0,mod:null,mods:[],phaseBonus:0,step:0,charged:false,intent:null,alive:true};
}
export function hasMod(e,m){return e.mod===m||(e.mods||[]).includes(m);}
export function createCombat({deck,hp,maxHp,relics,enemyIds,row,rng,mods={},classId='sailor'}){
const s={rng,row,relics:relics.slice(),mods,classId,player:{hp,maxHp,block:0,str:0,weak:0,vuln:0,poison:0,thorns:0},enemies:enemyIds.map((id)=>makeEnemy(id,row,mods.hpMul||1)),drawPile:rng.shuffled(deck),hand:[],discardPile:[],exhaustPile:[],energy:0,maxEnergy:TUNING.baseEnergy,bankCap:0,banked:0,discount:relicHook(relics,'discountStart'),turn:0,turnPlays:0,galeDrawn:false,phase:'player',powers:[],firstAttackUsed:false,lastPlayed:null,forecast:null,forecastDraw:0,scry:null,scryDraw:0,surge:null,surgeFirst:rng.chance(0.5)?'high':'low',surgeCount:0,surgeStr:0,surgeDmg:0,events:[],minEnergySeen:99,deckSize:deck.length,stats:{damageDealt:0,damageTaken:0,cardsPlayed:0,turnsTaken:0,biggestHit:0,surgeTurns:[],bankedTotal:0,mech:{momentum:0,echo:0,splash:0,forecast:0,thorns:0,bank:0,scry:0,retain:0}}};
s.player.str+=relicHook(relics,'combatStartStr');
if((mods.voyage||1)>1)s.player.str+=relicHook(relics,'voyageStr');
const sp=relicHook(relics,'combatStartPoisonAll');const sw=relicHook(relics,'combatStartWeakAll');
for(const e of s.enemies){
e.poison+=sp;e.weak+=sw;e.phaseBonus=mods.bossPhaseBonus||0;
if(e.elite){
e.mods=rng.shuffled(Object.keys(ELITE_MODS)).slice(0,mods.eliteMods||1);e.mod=e.mods[0];
if(hasMod(e,'swift'))e.block+=3;
if(hasMod(e,'thorny'))e.thorns=3;
}
e.intent=pickIntent(s,e);
}
beginPlayerTurn(s,true);return s;
}
function pickIntent(s,e){
const it=nextIntent(ENEMIES[e.id],e.step,e,s.rng);
if(it.kind==='attack'||it.kind==='attackMulti'||it.kind==='slam')it.n=scaleDmg(it.n,s.row)+(s.mods.dmgBonus||0)+(hasMod(e,'frenzied')?2:0);
return it;
}
export function refreshIntent(s,e){e.intent=pickIntent(s,e);return e.intent;}
const emit=(s,ev)=>s.events.push(ev);
export function livingEnemies(s){return s.enemies.filter((e)=>e.alive);}
function reshuffle(s){
if(s.discardPile.length===0)return false;
s.drawPile=s.rng.shuffled(s.discardPile);s.discardPile=[];emit(s,{t:'reshuffle'});return true;
}
function drawCards(s,n){
for(let i=0;i<n&&s.hand.length<10;i+=1){
if(s.drawPile.length===0&&!reshuffle(s))return;
s.hand.push(s.drawPile.pop());emit(s,{t:'draw'});
}
}
function beginPlayerTurn(s,first=false){
const p=s.player;s.turn+=1;s.turnPlays=0;s.galeDrawn=false;s.stats.turnsTaken=s.turn;
if(p.poison>0){
p.hp-=p.poison;s.stats.damageTaken+=p.poison;emit(s,{t:'poisonTick',who:'player',amount:p.poison});p.poison-=1;
if(p.hp<=0){p.hp=0;s.phase='lost';emit(s,{t:'defeat'});return;}
}
p.block=(first?relicHook(s.relics,'combatStartBlock')+(s.classId==='captain'?6:0):0)+relicHook(s.relics,'turnStartBlock');
if(s.surgeStr){p.str-=s.surgeStr;s.surgeStr=0;}
s.surgeDmg=0;s.surge=null;let surgeDraw=0;
if(s.turn%3===0){
const kind=s.surgeCount%2===0?s.surgeFirst:s.surgeFirst==='high'?'low':'high';
s.surgeCount+=1;s.surge={kind,turn:s.turn};s.stats.surgeTurns.push(s.turn);emit(s,{t:'surge',kind});
if(kind==='high'){p.str+=1;s.surgeStr=1;s.surgeDmg=2;}
else{surgeDraw=1;for(const e of livingEnemies(s)){e.weak+=1;emit(s,{t:'debuff',uid:e.uid,kind:'weak',amount:1});}}
}
s.energy=s.maxEnergy+s.banked+(first?relicHook(s.relics,'firstTurnEnergy'):0);
s.minEnergySeen=Math.min(s.minEnergySeen,s.energy);
if(!first)s.discount=0;
let powerDraw=0;
for(const pw of s.powers){
if(pw.power==='stormheart'){p.str+=pw.n;emit(s,{t:'powerTick',power:pw.power});}
else if(pw.power==='tidepool'){p.block+=pw.n;emit(s,{t:'block',who:'player',amount:pw.n});}
else if(pw.power==='tidecaller')powerDraw+=pw.n;
else if(pw.power==='galewind'){s.discount+=pw.n;emit(s,{t:'discount',amount:s.discount});}
else if(pw.power==='ironlung'){const h=Math.min(pw.n,p.maxHp-p.hp);p.hp+=h;emit(s,{t:'heal',amount:h});}
else if(pw.power==='brineheart')for(const e of livingEnemies(s)){e.poison+=pw.n;emit(s,{t:'poison',uid:e.uid,amount:pw.n});}
}
drawCards(s,TUNING.handSize+powerDraw+surgeDraw+(first?relicHook(s.relics,'firstTurnDraw'):0));
s.phase='player';emit(s,{t:'turn',who:'player',turn:s.turn});
}
function strike(a,t,base){
let dmg=base+(a?a.str:0);
if(a&&a.weak>0)dmg=Math.floor(dmg*0.75);
if(t.vuln>0)dmg=Math.floor(dmg*1.5);
dmg=Math.max(0,dmg);const blocked=Math.min(t.block,dmg);t.block-=blocked;
const hpLoss=dmg-blocked;t.hp-=hpLoss;return{dmg,blocked,hpLoss};
}
function killCheck(s,e){if(e.hp<=0&&e.alive){e.hp=0;e.alive=false;emit(s,{t:'death',uid:e.uid});}}
function reflectToPlayer(s,amount){
const p=s.player;const blocked=Math.min(p.block,amount);p.block-=blocked;
const hpLoss=amount-blocked;p.hp-=hpLoss;s.stats.damageTaken+=hpLoss;emit(s,{t:'thornsPlayer',amount,hpLoss});
if(p.hp<=0){p.hp=0;s.phase='lost';emit(s,{t:'defeat'});}
}
function damageEnemy(s,e,base,isAtk){
if(!e.alive)return;
let bonus=isAtk?relicHook(s.relics,'attackBonus'):0;
if(isAtk&&!s.firstAttackUsed){bonus+=relicHook(s.relics,'firstAttackBonus');s.firstAttackUsed=true;}
let b=base+bonus;if(hasMod(e,'armored'))b=Math.max(0,b-2);
const r=strike(s.player,e,b);
s.stats.damageDealt+=r.hpLoss;s.stats.biggestHit=Math.max(s.stats.biggestHit,r.hpLoss);
emit(s,{t:'hit',uid:e.uid,amount:r.dmg,blocked:r.blocked,hpLoss:r.hpLoss});
killCheck(s,e);
if(e.thorns>0&&r.hpLoss>0&&s.phase==='player')reflectToPlayer(s,e.thorns);
}
function damagePlayer(s,e,base){
const r=strike(e,s.player,base+s.surgeDmg);
s.stats.damageTaken+=r.hpLoss;emit(s,{t:'playerHit',amount:r.dmg,blocked:r.blocked,hpLoss:r.hpLoss});
if(s.player.hp<=0){s.player.hp=0;s.phase='lost';emit(s,{t:'defeat'});return;}
if(e&&s.player.thorns>0&&r.dmg>0&&e.alive){
const t=s.player.thorns;const blocked=Math.min(e.block,t);e.block-=blocked;
const hpLoss=t-blocked;e.hp-=hpLoss;s.stats.damageDealt+=hpLoss;s.stats.mech.thorns+=1;
emit(s,{t:'thorns',uid:e.uid,amount:t,hpLoss});killCheck(s,e);
}
}
function discardOne(s,inst){
const d=cardDef(inst);
if(d.onDiscard)for(const eff of d.onDiscard)applyEffect(s,eff,null,false,0);
s.discardPile.push(inst);
}
const debuff=(s,e,kind,n)=>{e[kind]+=n;emit(s,{t:'debuff',uid:e.uid,kind,amount:n});};
const poison=(s,e,n)=>{e.poison+=n;emit(s,{t:'poison',uid:e.uid,amount:n});};
const gainBlock=(s,n)=>{s.player.block+=n;emit(s,{t:'block',who:'player',amount:n});};
function applyEffect(s,eff,t,isAtk,plays){
const p=s.player;
switch(eff.k){
case'dmg':for(let i=0;i<(eff.hits||1)&&t.alive;i+=1)damageEnemy(s,t,eff.n,isAtk);break;
case'dmgAll':for(const e of livingEnemies(s))damageEnemy(s,e,eff.n,isAtk);break;
case'xDmg':for(let i=0;i<(s.xSpent||0)&&t.alive;i+=1)damageEnemy(s,t,eff.n,isAtk);break;
case'blockDmg':if(t.alive)damageEnemy(s,t,p.block+(eff.n||0),isAtk);break;
case'mom':s.stats.mech.momentum+=1;if(t.alive)damageEnemy(s,t,eff.n+eff.per*plays,isAtk);break;
case'momBlock':s.stats.mech.momentum+=1;gainBlock(s,eff.n+eff.per*plays);break;
case'splash':s.stats.mech.splash+=1;if(t.alive)damageEnemy(s,t,eff.n,isAtk);for(const e of livingEnemies(s))if(e!==t)damageEnemy(s,e,eff.s,isAtk);break;
case'echo':{
s.stats.mech.echo+=1;
const last=s.lastPlayed;const foe=t&&t.alive?t:livingEnemies(s)[0];
if(last&&last.dmgDealt>0&&foe)damageEnemy(s,foe,Math.max(1,Math.floor(last.dmgDealt*eff.pct/100)),isAtk);
else if(last&&last.blockGained>0)gainBlock(s,Math.max(1,Math.floor(last.blockGained*eff.pct/100)));
else if(foe)damageEnemy(s,foe,eff.n,isAtk);
break;
}
case'forecast':if(s.drawPile.length===0)reshuffle(s);s.forecast={cards:s.drawPile.slice(-eff.n).reverse()};s.stats.mech.forecast+=1;emit(s,{t:'forecast',count:s.forecast.cards.length});break;
case'forecastDraw':if(s.forecast)s.forecastDraw+=eff.n;else drawCards(s,eff.n);break;
case'scry':{
if(s.drawPile.length===0)reshuffle(s);
s.scry={cards:s.drawPile.slice(-eff.n).reverse(),picked:[]};s.stats.mech.scry+=1;
const sb=relicHook(s.relics,'scryBlock');if(sb>0)gainBlock(s,sb);
emit(s,{t:'scry',count:s.scry.cards.length});break;
}
case'discount':s.discount+=eff.n;emit(s,{t:'discount',amount:s.discount});break;
case'thorns':p.thorns+=eff.n;emit(s,{t:'thornsGain',amount:eff.n});break;
case'bank':s.bankCap=Math.max(s.bankCap,eff.n);emit(s,{t:'bank',amount:s.bankCap});break;
case'poisonSpread':if(t.alive)poison(s,t,eff.n);for(const e of livingEnemies(s))if(e!==t)poison(s,e,eff.s);break;
case'block':gainBlock(s,eff.n);break;
case'vuln':debuff(s,t,'vuln',eff.n);break;
case'weak':debuff(s,t,'weak',eff.n);break;
case'vulnAll':for(const e of livingEnemies(s))debuff(s,e,'vuln',eff.n);break;
case'weakAll':for(const e of livingEnemies(s))debuff(s,e,'weak',eff.n);break;
case'str':p.str+=eff.n;emit(s,{t:'buff',who:'player',amount:eff.n});break;
case'poison':poison(s,t,eff.n);break;
case'poisonAll':for(const e of livingEnemies(s))poison(s,e,eff.n);break;
case'draw':if(s.scry)s.scryDraw+=eff.n;else drawCards(s,eff.n);break;
case'energy':s.energy+=eff.n;emit(s,{t:'energy',amount:eff.n});break;
case'heal':{const h=Math.min(eff.n,p.maxHp-p.hp);p.hp+=h;emit(s,{t:'heal',amount:h});break;}
case'discardDraw':{const held=s.hand;s.hand=[];for(const c of held)discardOne(s,c);emit(s,{t:'discardAll',count:held.length});drawCards(s,held.length+eff.n);break;}
case'power':{
s.powers.push({power:eff.power,n:eff.n});emit(s,{t:'power',power:eff.power});
const bonus=relicHook(s.relics,'powerEnergy');
if(bonus>0){s.energy+=bonus;emit(s,{t:'energy',amount:bonus});}
break;
}
default:break;
}
}
export function forecastResolve(s,idx,discard=false){
if(!s.forecast)return false;
const inst=s.forecast.cards[idx];if(!inst)return false;
const at=s.drawPile.findIndex((c)=>c.uid===inst.uid);
if(at>=0){s.drawPile.splice(at,1);if(discard)discardOne(s,inst);else s.drawPile.push(inst);}
s.forecast=null;emit(s,{t:'forecastResolve',discard});
if(s.forecastDraw>0){const n=s.forecastDraw;s.forecastDraw=0;drawCards(s,n);}
return true;
}
export function scryToggle(s,idx){
if(!s.scry||!s.scry.cards[idx])return false;
const uid=s.scry.cards[idx].uid;const at=s.scry.picked.indexOf(uid);
if(at>=0)s.scry.picked.splice(at,1);else s.scry.picked.push(uid);
emit(s,{t:'scryToggle',uid,picked:at<0});return true;
}
export function scryResolve(s){
if(!s.scry)return false;
const{cards,picked}=s.scry;const present=[];
for(const inst of cards){
const at=s.drawPile.findIndex((c)=>c.uid===inst.uid);
if(at>=0){s.drawPile.splice(at,1);present.push(inst);}
}
const kept=present.filter((c)=>!picked.includes(c.uid));
for(const inst of present)if(picked.includes(inst.uid))discardOne(s,inst);
for(let i=kept.length-1;i>=0;i-=1)s.drawPile.push(kept[i]);
s.scry=null;emit(s,{t:'scryResolve',discarded:picked.length,kept:kept.length});
const extra=relicHook(s.relics,'scryDraw')+s.scryDraw;s.scryDraw=0;
if(extra>0)drawCards(s,extra);
return true;
}
export function costOf(s,inst){
const d=cardDef(inst);
if(d.xcost)return s.energy;
return Math.max(0,d.cost-(s.classId==='sailor'&&s.turnPlays===0?1:0)-(s.discount||0));
}
export function canPlay(s,inst){
const d=cardDef(inst);
if(s.phase!=='player'||d.unplayable)return false;
return d.xcost?s.energy>=1:costOf(s,inst)<=s.energy;
}
export function playCard(s,handIndex,targetUid){
if(s.phase!=='player')return false;
const inst=s.hand[handIndex];if(!inst||!canPlay(s,inst))return false;
const d=cardDef(inst);let t=null;
if(d.target==='enemy'){
t=livingEnemies(s).find((e)=>e.uid===targetUid)||livingEnemies(s)[0];
if(!t)return false;
}
const plays=s.turnPlays;const dmg0=s.stats.damageDealt;const blk0=s.player.block;
s.xSpent=costOf(s,inst);s.energy-=s.xSpent;
if(!d.xcost)s.discount=0;
s.minEnergySeen=Math.min(s.minEnergySeen,s.energy);
s.hand.splice(handIndex,1);s.stats.cardsPlayed+=1;s.turnPlays+=1;
emit(s,{t:'play',cardUid:inst.uid,cardId:inst.id,targetUid:t?t.uid:null});
for(const eff of d.effects)applyEffect(s,eff,t,d.type==='attack',plays);
if(!d.effects.some((e)=>e.k==='echo'))s.lastPlayed={dmgDealt:s.stats.damageDealt-dmg0,blockGained:Math.max(0,s.player.block-blk0),targetUid:t?t.uid:null};
if(d.type==='power'||d.exhaust)s.exhaustPile.push(inst);else s.discardPile.push(inst);
if(s.classId==='gale'&&s.turnPlays===3&&!s.galeDrawn&&s.phase==='player'){
s.galeDrawn=true;const n=1+relicHook(s.relics,'galeDrawBonus');
if(s.scry)s.scryDraw+=n;else if(s.forecast)s.forecastDraw+=n;else drawCards(s,n);
emit(s,{t:'galeDraw',amount:n});
}
if(livingEnemies(s).length===0&&s.phase==='player'){s.phase='won';emit(s,{t:'victory'});}
return true;
}
function resolveIntent(s,e){
const it=e.intent;const p=s.player;
emit(s,{t:'enemyAct',uid:e.uid,kind:it.kind});
switch(it.kind){
case'attack':damagePlayer(s,e,it.n);break;
case'attackMulti':for(let i=0;i<it.hits&&s.phase!=='lost';i+=1)damagePlayer(s,e,it.n);break;
case'slam':damagePlayer(s,e,it.n);e.charged=false;break;
case'charge':e.charged=true;emit(s,{t:'charge',uid:e.uid});break;
case'block':e.block+=it.n;emit(s,{t:'block',uid:e.uid,amount:it.n});break;
case'buff':e.str+=it.str;emit(s,{t:'buff',uid:e.uid,amount:it.str});break;
case'debuff':
if(it.weak){p.weak+=it.weak;emit(s,{t:'playerDebuff',kind:'weak',amount:it.weak});}
if(it.vuln){p.vuln+=it.vuln;emit(s,{t:'playerDebuff',kind:'vuln',amount:it.vuln});}
break;
case'summon':{
if(livingEnemies(s).length<4){
const add=makeEnemy(it.id,s.row,s.mods.hpMul||1);
add.phaseBonus=s.mods.bossPhaseBonus||0;
add.intent=pickIntent(s,add);s.enemies.push(add);emit(s,{t:'summon',uid:add.uid});
}
break;
}
default:break;
}
}
export function endTurn(s){
if(s.phase!=='player')return;
s.banked=Math.min(s.energy,s.bankCap);
if(s.banked>0){s.stats.mech.bank+=1;s.stats.bankedTotal+=s.banked;}
s.forecast=null;s.forecastDraw=0;s.scry=null;s.scryDraw=0;
const kept=[];
for(const inst of s.hand){
const d=cardDef(inst);
if(d.retain)kept.push(inst);
else if(d.ethereal){s.exhaustPile.push(inst);emit(s,{t:'ethereal',cardUid:inst.uid});}
else discardOne(s,inst);
}
s.hand=kept;
if(kept.length>0){
s.stats.mech.retain+=kept.length;
const rb=relicHook(s.relics,'retainBlock')*kept.length;
if(rb>0)gainBlock(s,rb);
const rs=relicHook(s.relics,'retainStr');
if(rs>0){s.player.str+=rs;emit(s,{t:'buff',who:'player',amount:rs});}
}
emit(s,{t:'turn',who:'enemy',turn:s.turn});
const actors=livingEnemies(s).slice().sort((a,b)=>(hasMod(b,'swift')?1:0)-(hasMod(a,'swift')?1:0));
for(const e of actors){
if(s.phase==='lost')break;
if(!e.alive)continue;
e.block=0;
if(hasMod(e,'regenerating')&&e.hp<e.maxHp){
const h=Math.min(4,e.maxHp-e.hp);e.hp+=h;emit(s,{t:'regen',uid:e.uid,amount:h});
}
if(e.poison>0){
const tick=e.poison+(s.classId==='witch'?1:0);
e.hp-=tick;emit(s,{t:'poisonTick',uid:e.uid,amount:tick});e.poison-=1;
if(e.hp<=0){e.hp=0;e.alive=false;emit(s,{t:'death',uid:e.uid});continue;}
}
resolveIntent(s,e);e.step+=1;
if(e.alive)e.intent=pickIntent(s,e);
}
const p=s.player;
if(p.weak>0)p.weak-=1;
if(p.vuln>0)p.vuln-=1;
for(const e of s.enemies){if(e.weak>0)e.weak-=1;if(e.vuln>0)e.vuln-=1;}
if(s.phase==='lost')return;
if(livingEnemies(s).length===0){s.phase='won';emit(s,{t:'victory'});return;}
beginPlayerTurn(s);
}
export function conservedCards(s){return s.drawPile.length+s.hand.length+s.discardPile.length+s.exhaustPile.length;}
// greedy auto-player (playtests + staging)
function expectedDamage(s,d,t){
let total=0;
const adj=(n)=>{let per=n+s.player.str;if(s.player.weak>0)per=Math.floor(per*0.75);if(t&&t.vuln>0)per=Math.floor(per*1.5);if(t&&hasMod(t,'armored'))per=Math.max(0,per-2);return per;};
for(const eff of d.effects){
if(eff.k==='dmg')total+=adj(eff.n)*(eff.hits||1);
else if(eff.k==='dmgAll')total+=eff.n*livingEnemies(s).length;
else if(eff.k==='mom')total+=eff.n+eff.per*s.turnPlays;
else if(eff.k==='splash')total+=eff.n+eff.s*Math.max(0,livingEnemies(s).length-1);
else if(eff.k==='echo')total+=s.lastPlayed?Math.floor(s.lastPlayed.dmgDealt*eff.pct/100):eff.n;
else if(eff.k==='xDmg')total+=adj(eff.n)*s.energy;
else if(eff.k==='blockDmg')total+=s.player.block+(eff.n||0);
}
return total;
}
function scoreCard(s,d,t){
const incoming=livingEnemies(s).reduce((sum,e)=>sum+intentDamage(e.intent,e.str),0)+(s.surgeDmg?livingEnemies(s).length*s.surgeDmg:0);
const afterBlk=Math.max(0,incoming-s.player.block);
let score=0;
for(const eff of d.effects){
switch(eff.k){
case'power':score+=55;break;
case'forecast':score+=46;break;
case'forecastDraw':score+=20;break;
case'scry':score+=44;break;
case'discount':score+=s.hand.some((h)=>cardDef(h).cost>=2)?40:26;break;
case'bank':score+=s.bankCap>=eff.n?4:34;break;
case'thorns':score+=incoming>0?24+eff.n*2:10;break;
case'draw':score+=42;break;
case'energy':score+=38;break;
case'discardDraw':score+=20;break;
case'momBlock':score+=afterBlk>0?30+eff.per*s.turnPlays:6;break;
case'dmg':case'dmgAll':case'blockDmg':case'xDmg':case'mom':case'splash':case'echo':{
const dmg=expectedDamage(s,d,t);score+=26+dmg;
if(eff.k==='mom'&&s.turnPlays===0)score-=10;
if(eff.k==='echo'&&(!s.lastPlayed||s.lastPlayed.dmgDealt===0))score-=16;
if(t&&dmg>=t.hp+t.block)score+=120;
else if(eff.k==='xDmg')score-=14;
break;
}
case'block':score+=afterBlk>0?40+Math.min(eff.n,afterBlk)*1.5:4;if(s.player.hp<=afterBlk+6)score+=90;break;
case'vuln':case'vulnAll':score+=24;break;
case'weak':case'weakAll':score+=incoming>6?26:12;break;
case'poison':case'poisonAll':case'poisonSpread':score+=22+eff.n;break;
case'str':score+=30;break;
case'heal':score+=s.player.hp<s.player.maxHp*0.6?36:3;break;
default:break;
}
}
if(d.retain&&afterBlk<=0)score-=8;
return score;
}
function bestTarget(s,d){
const foes=livingEnemies(s);
if(foes.length===0)return null;
if(d.target!=='enemy')return foes[0];
return foes.slice().sort((a,b)=>(a.hp+a.block-(a.vuln>0?6:0))-(b.hp+b.block-(b.vuln>0?6:0)))[0];
}
function autoForecast(s){
if(!s.forecast)return;
const cards=s.forecast.cards;
const bad=cards.findIndex((c)=>cardDef(c).unplayable);
if(bad>=0){forecastResolve(s,bad,true);return;}
let bestIdx=0;let bestScore=-1;
cards.forEach((c,i)=>{
const d=cardDef(c);const sc=scoreCard(s,d,bestTarget(s,d));
if(sc>bestScore){bestScore=sc;bestIdx=i;}
});
forecastResolve(s,bestIdx,false);
}
function autoScry(s){
if(!s.scry)return;
s.scry.cards.forEach((c,i)=>{
const d=cardDef(c);
if(d.unplayable||scoreCard(s,d,bestTarget(s,d))<12)scryToggle(s,i);
});
scryResolve(s);
}
export function autoPlayTurn(s){
let played=0;
for(let guard=0;guard<40&&s.phase==='player';guard+=1){
if(s.forecast){autoForecast(s);continue;}
if(s.scry){autoScry(s);continue;}
let best=null;
for(let i=0;i<s.hand.length;i+=1){
const inst=s.hand[i];
if(!canPlay(s,inst))continue;
const d=cardDef(inst);const t=bestTarget(s,d);const sc=scoreCard(s,d,t);
if(!best||sc>best.score)best={i,score:sc,t};
}
if(!best||best.score<6)break;
if(!playCard(s,best.i,best.t?best.t.uid:null))break;
played+=1;
}
if(s.forecast)autoForecast(s);
if(s.scry)autoScry(s);
if(s.phase==='player')endTurn(s);
return played;
}
export function simulateCombat(s,maxTurns=120){
let guard=0;
while(s.phase==='player'&&guard<maxTurns){autoPlayTurn(s);guard+=1;s.events.length=0;}
return s.phase;
}
