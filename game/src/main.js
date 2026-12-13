// Boot, routing, input, animation, ?shot= staging. Logic: combat.js/run.js.
import{STAGE_W,STAGE_H}from'./config.js';
import{cardDef,makeCard,CARDS,CLASSES}from'./cards.js';
import{createCombat,playCard,endTurn,autoPlayTurn,simulateCombat,livingEnemies,canPlay,forecastResolve,scryToggle,scryResolve}from'./combat.js';
import{intentDamage}from'./enemies.js';
import{newRun,moveTo,nextNodes,startNodeCombat,applyCombatVictory,gainRelic,restHeal,restUpgrade,shopStock,treasureRelic,rollEvent,applyEventChoice,chooseNextNode,advanceAct,startEndless,recordLedger}from'./run.js';
import{newUi,handleCombatKey}from'./input.js';
import{titleHtml,mapHtml,combatHtml,rewardHtml,restHtml,shopHtml,eventHtml,treasureHtml,summaryHtml,deckOverlayHtml,ledgerOverlayHtml,compendiumHtml}from'./render.js';
import{Juice}from'./juice.js';
import{initAudio,sfx}from'./audio.js';
const params=new URLSearchParams(location.search);
const SHOT=params.get('shot');
const BASE_SEED=Number(params.get('seed')||7)>>>0;
const stageEl=document.getElementById('stage');
const scaleEl=document.getElementById('stage-scale');
const screenEl=document.getElementById('screen');
const juice=new Juice(stageEl,document.getElementById('fx-canvas'),document.getElementById('floater-layer'));
if(SHOT)juice.reduced=true;
const $=(id)=>document.getElementById(id);
const $$=(sel,root=screenEl)=>root.querySelectorAll(sel);
const on=(el,fn)=>{if(el)el.addEventListener('click',fn);};
function loadJson(key,fb){try{const v=localStorage.getItem(key);return v?JSON.parse(v):fb;}catch{return fb;}}
function saveJson(key,value){try{localStorage.setItem(key,JSON.stringify(value));}catch{/* private mode */}}
const settings=loadJson('tidebound-settings',{reduced:typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion: reduce)').matches,bigText:false});
let history=loadJson('tidebound-history',[]);
const seenCards=new Set(loadJson('tidebound-seen',[]));
function markSeen(ids){
let changed=false;
for(const id of ids)if(id&&!seenCards.has(id)){seenCards.add(id);changed=true;}
if(changed)saveJson('tidebound-seen',[...seenCards]);
}
const savedClass=loadJson('tidebound-class','sailor');
const G={seed:BASE_SEED,ascension:loadJson('tidebound-ascension',0),classId:CLASSES[savedClass]?savedClass:'sailor',run:null,combat:null,screen:'title',reward:null,stock:null,event:null,eventResult:null,treasure:null,eventCombat:false,shopRemoving:false,restUpgrading:false,deckOpen:false,ledgerOpen:false,compendiumOpen:false,compFilter:'All',recorded:false,startTime:0,ui:newUi()};
function applySettings(){
document.body.classList.toggle('rm',!!settings.reduced);
document.body.classList.toggle('bt',!!settings.bigText);
juice.reduced=!!settings.reduced||!!SHOT;
saveJson('tidebound-settings',settings);
}
applySettings();
function announce(msg){const el=$('announcer');if(el)el.textContent=msg;}
function intentSummary(){
if(!G.combat)return'';
return livingEnemies(G.combat).map((e)=>`${e.name}: ${e.intent?e.intent.kind:'waiting'}`).join('. ');
}
function fitStage(){
const s=Math.min(window.innerWidth/STAGE_W,window.innerHeight/STAGE_H);
scaleEl.style.transform=`translate(-50%, -50%) scale(${s})`;
scaleEl.dataset.scale=String(s);
}
window.addEventListener('resize',fitStage);
fitStage();
let lastFrame=performance.now();
function frame(now){
const dt=Math.min(0.05,(now-lastFrame)/1000);
lastFrame=now;juice.update(dt);
requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.addEventListener('pointerdown',()=>initAudio(),{once:true});
const sleep=(ms)=>new Promise((r)=>setTimeout(r,ms));
function centerOf(el){
const s=Number(scaleEl.dataset.scale||1);
const sr=stageEl.getBoundingClientRect();const r=el.getBoundingClientRect();
return{x:(r.left+r.width/2-sr.left)/s,y:(r.top+r.height/2-sr.top)/s};
}
const enemyEl=(uid)=>screenEl.querySelector(`.eu[data-uid="${uid}"] .ep`)||screenEl.querySelector(`.eu[data-uid="${uid}"]`);
const playerEl=()=>screenEl.querySelector('.pp');
function mount(html){
screenEl.innerHTML=html;
on($('deck-btn'),()=>toggleDeck(true));
on($('ledger-btn'),()=>toggleLedger(true));
}
function toggleDeck(open){
const ex=$('deck-overlay');if(ex)ex.remove();
G.deckOpen=open&&!!G.run;
if(G.deckOpen){
stageEl.insertAdjacentHTML('beforeend',deckOverlayHtml(G.run));
on($('deck-close-btn'),()=>toggleDeck(false));
}
}
function toggleLedger(open){
const ex=$('ledger-overlay');if(ex)ex.remove();
G.ledgerOpen=open&&!!G.run;
if(G.ledgerOpen){
stageEl.insertAdjacentHTML('beforeend',ledgerOverlayHtml(G.run));
on($('ledger-close-btn'),()=>toggleLedger(false));
announce(`Voyage ledger: ${G.run.ledger.length} combats recorded.`);
}
}
function toggleCompendium(open,filter){
const ex=$('compendium-overlay');if(ex)ex.remove();
if(filter)G.compFilter=filter;
G.compendiumOpen=open;
if(G.compendiumOpen){
stageEl.insertAdjacentHTML('beforeend',compendiumHtml(seenCards,G.compFilter));
on($('compendium-close-btn'),()=>toggleCompendium(false));
$$('[data-comp-filter]',stageEl).forEach((el)=>on(el,()=>toggleCompendium(true,el.dataset.compFilter)));
announce(`Card compendium: ${seenCards.size} cards seen.`);
}
}
function dailySeed(){
const d=new Date();
return Number(`${d.getUTCFullYear()}${String(d.getUTCMonth()+1).padStart(2,'0')}${String(d.getUTCDate()).padStart(2,'0')}`);
}
function showTitle(){
G.screen='title';
mount(titleHtml({seed:G.seed,ascension:G.ascension,settings,history,classId:G.classId}));
on($('start-btn'),()=>startRun(G.seed));
on($('daily-btn'),()=>{G.seed=dailySeed();startRun(G.seed);});
on($('seed-btn'),()=>{G.seed=(G.seed+1)>>>0;showTitle();});
on($('seed-use-btn'),()=>{
const v=Number($('seed-input').value);
if(Number.isFinite(v)&&v>=0){G.seed=v>>>0;showTitle();}
});
$$('[data-class]').forEach((el)=>on(el,()=>{G.classId=el.dataset.class;saveJson('tidebound-class',G.classId);sfx.select();showTitle();}));
$$('[data-asc]').forEach((el)=>on(el,()=>{G.ascension=Number(el.dataset.asc);saveJson('tidebound-ascension',G.ascension);showTitle();}));
on($('compendium-btn'),()=>toggleCompendium(true));
on($('motion-toggle'),()=>{settings.reduced=!settings.reduced;applySettings();showTitle();});
on($('text-toggle'),()=>{settings.bigText=!settings.bigText;applySettings();showTitle();});
}
function startRun(seed){
G.run=newRun(seed,G.ascension,G.classId);
markSeen(G.run.deck.map((c)=>c.id));
G.recorded=false;G.startTime=Date.now();
announce(`Act 1. ${G.run.map.chartName}. ${CLASSES[G.classId].name}. Choose your first isle.`);
showMap();
}
function showMap(){
G.screen='map';G.combat=null;G.ui=newUi();
mount(mapHtml(G.run));
$$('.mn.rch').forEach((el)=>on(el,()=>enterNode(el.dataset.node)));
}
function enterNode(nodeId){
const node=moveTo(G.run,nodeId);
G.run.stats.roomsCleared+=1;
resolveNode(node);
}
function resolveNode(node){
if(node.type==='battle'||node.type==='elite'||node.type==='boss'){G.eventCombat=false;beginCombat(node);}
else if(node.type==='rest'){G.restUpgrading=false;showRest();}
else if(node.type==='shop'){G.stock=shopStock(G.run);G.shopRemoving=false;showShop();}
else if(node.type==='event'){G.event=rollEvent(G.run);G.eventResult=null;showEvent();}
else if(node.type==='treasure'){G.treasure=treasureRelic(G.run);showTreasure();}
}
function beginCombat(node){
G.combat=startNodeCombat(G.run,node);
G.screen='combat';G.ui=newUi();
renderCombat();
if(node.type==='boss')sfx.bell();
showBanner(node.type==='boss'?G.run.map.bossName:'YOUR TURN');
announce(`Combat at ${node.name||'the isle'}. ${intentSummary()}. Your turn.`);
}
function renderCombat(){markSeen(G.combat.hand.map((c)=>c.id));mount(combatHtml(G.run,G.combat,G.ui));bindCombat();}
function bindCombat(){
$$('[data-hand]').forEach((el)=>on(el,()=>onCardClick(Number(el.dataset.hand))));
$$('.eu').forEach((el)=>on(el,()=>{if(G.ui.targeting&&G.ui.selectedIndex>=0)playFlow(G.ui.selectedIndex,Number(el.dataset.uid));}));
$$('[data-fc-top]').forEach((el)=>on(el,()=>{if(forecastResolve(G.combat,Number(el.dataset.fcTop),false)){sfx.select();renderCombat();}}));
$$('[data-fc-drop]').forEach((el)=>on(el,()=>{if(forecastResolve(G.combat,Number(el.dataset.fcDrop),true)){sfx.select();renderCombat();}}));
$$('[data-scry-toggle]').forEach((el)=>on(el,()=>{if(scryToggle(G.combat,Number(el.dataset.scryToggle))){sfx.select();renderCombat();}}));
on($('scry-confirm-btn'),()=>{if(scryResolve(G.combat)){sfx.select();renderCombat();}});
on($('end-turn-btn'),endTurnFlow);
}
function showBanner(text){
const b=$('turn-banner');
if(!b)return;
b.textContent=text;
b.classList.remove('show');
void b.offsetWidth;
b.classList.add('show');
}
function onCardClick(index){
if(G.ui.animating||G.combat.phase!=='player')return;
const inst=G.combat.hand[index];
if(!inst)return;
const d=cardDef(inst);G.ui.focusIndex=index;
if(!canPlay(G.combat,inst)){sfx.select();renderCombat();return;}
sfx.select();
if(d.target==='enemy'&&livingEnemies(G.combat).length>1){
G.ui.selectedIndex=index;G.ui.targeting=true;G.ui.targetIndex=0;
renderCombat();
announce(`${d.name} selected. Aiming at ${livingEnemies(G.combat)[0].name}. Arrow keys change target, Enter plays.`);
return;
}
const t=d.target==='enemy'?livingEnemies(G.combat)[0]:null;
playFlow(index,t?t.uid:null);
}
async function flyCard(fromEl,toEl){
if(!fromEl||!toEl||juice.reduced)return;
const s=Number(scaleEl.dataset.scale||1);
const sr=stageEl.getBoundingClientRect();const r=fromEl.getBoundingClientRect();
const clone=fromEl.cloneNode(true);
clone.classList.add('cfly');
clone.style.left=`${(r.left-sr.left)/s}px`;
clone.style.top=`${(r.top-sr.top)/s}px`;
clone.style.width=`${r.width/s}px`;
stageEl.appendChild(clone);
const from=centerOf(fromEl);const to=centerOf(toEl);
const anim=clone.animate([{transform:'translate(0,0) scale(1)',opacity:1},{transform:`translate(${to.x-from.x}px, ${to.y-from.y}px) scale(0.45)`,opacity:0.2}],{duration:260,easing:'cubic-bezier(.3,.7,.4,1)'});
await anim.finished.catch(()=>{});
clone.remove();
}
function floatAt(el,text,cls,dy=-30){
if(!el)return;
const c=centerOf(el);
juice.floater(c.x,c.y+dy,text,cls);
}
function flashEl(el,cls='hfl',ms=200){
if(!el)return;
el.classList.add(cls);setTimeout(()=>el.classList.remove(cls),ms);
}
async function animateEvents(events,pace=1){
for(const ev of events){
if(ev.t==='hit'){
const foe=G.combat.enemies.find((e)=>e.uid===ev.uid);
announce(ev.hpLoss>0?`${foe?foe.name:'Enemy'} takes ${ev.hpLoss} damage.`:`${foe?foe.name:'Enemy'} blocked the hit.`);
const el=enemyEl(ev.uid);
floatAt(el,ev.hpLoss>0?`-${ev.hpLoss}`:'BLOCKED',ev.hpLoss>=12?'flb':'fld');
if(ev.blocked>0)floatAt(el,`⛨ ${ev.blocked}`,'flk',14);
if(el){const c=centerOf(el);juice.burst(c.x,c.y,'#ff6b5e',ev.hpLoss>=12?22:12);}
flashEl(el);
juice.addTrauma(ev.hpLoss>=12?0.35:0.18);juice.hitstop(ev.hpLoss>=12?0.07:0.03);
if(ev.hpLoss>=12)sfx.bigHit();else sfx.hit();
await sleep(210*pace);
}else if(ev.t==='thorns'){
const foe=G.combat.enemies.find((e)=>e.uid===ev.uid);
announce(`Thorns: ${foe?foe.name:'Enemy'} takes ${ev.hpLoss} damage.`);
const el=enemyEl(ev.uid);
floatAt(el,`-${ev.hpLoss} THORNS`,'fld');
if(el){const c=centerOf(el);juice.burst(c.x,c.y,'#3ddc84',10);}
sfx.hit();await sleep(180*pace);
}else if(ev.t==='playerHit'||ev.t==='thornsPlayer'){
announce(ev.hpLoss>0?`You take ${ev.hpLoss} damage. ${G.combat.player.hp} HP left.`:'Your Block absorbed the hit.');
const el=playerEl();
floatAt(el,ev.hpLoss>0?`-${ev.hpLoss}`:'BLOCKED','flp');
if(ev.blocked>0)floatAt(el,`⛨ ${ev.blocked}`,'flk',14);
flashEl(el);
if(ev.hpLoss>0){stageEl.classList.add('hurt');setTimeout(()=>stageEl.classList.remove('hurt'),260);juice.addTrauma(0.3);sfx.hit();}
else sfx.block();
await sleep(230*pace);
}else if(ev.t==='block'){
if(ev.who==='player')announce(`Block ${G.combat.player.block}.`);
floatAt(ev.who==='player'?playerEl():enemyEl(ev.uid),`⛨ +${ev.amount}`,'flk',-24);
sfx.block();await sleep(120*pace);
}else if(ev.t==='poison'||ev.t==='poisonTick'){
const el=ev.who==='player'?playerEl():enemyEl(ev.uid);
floatAt(el,`☠ ${ev.amount}`,'fls',-24);
if(el){const c=centerOf(el);juice.burst(c.x,c.y,'#3ddc84',8,120);}
sfx.poison();await sleep(140*pace);
}else if(ev.t==='debuff'||ev.t==='playerDebuff'){
floatAt(ev.t==='playerDebuff'?playerEl():enemyEl(ev.uid),`${ev.kind==='vuln'?'VULN':'WEAK'} +${ev.amount}`,'flf',-24);
await sleep(120*pace);
}else if(ev.t==='heal'||ev.t==='regen'){
floatAt(ev.t==='regen'?enemyEl(ev.uid):playerEl(),`+${ev.amount} HP`,'flh',-24);
sfx.heal();await sleep(140*pace);
}else if(ev.t==='death'){
const el=enemyEl(ev.uid);
if(el){const c=centerOf(el);juice.burst(c.x,c.y,'#cfeef5',26,280);}
sfx.death();await sleep(240*pace);
}else if(ev.t==='enemyAct'){
flashEl(enemyEl(ev.uid),'act',240);
await sleep(150*pace);
}else if(ev.t==='charge'){sfx.bell();await sleep(200*pace);}
else if(ev.t==='power'){
const el=playerEl();
if(el){const c=centerOf(el);juice.burst(c.x,c.y,'#9b7ede',18,180);}
floatAt(el,'POWER!','flw');
sfx.heal();await sleep(160*pace);
}else if(ev.t==='surge'){
showBanner(ev.kind==='high'?'HIGH TIDE':'LOW TIDE');
announce(ev.kind==='high'?'High tide: you gain 1 Strength, enemies deal 2 more damage.':'Low tide: draw 1 more card, enemies are Weakened.');
sfx.bell();await sleep(320*pace);
}else if(ev.t==='forecast'){announce('Forecast: choose a card to put on top of your deck, or discard one.');sfx.select();await sleep(120*pace);}
else if(ev.t==='forecastResolve'){sfx.select();await sleep(80*pace);}
else if(ev.t==='scry'){announce('Scry: choose cards to discard. The rest stay on top in shown order.');sfx.select();await sleep(120*pace);}
else if(ev.t==='scryResolve'){announce(`Scry done: ${ev.discarded} discarded, ${ev.kept} kept on top.`);sfx.select();await sleep(80*pace);}
else if(ev.t==='discount'){announce(`Your next card costs ${ev.amount} less.`);await sleep(80*pace);}
else if(ev.t==='galeDraw'){
announce(`Gale Diver: three cards played, draw ${ev.amount}.`);
const el=playerEl();
floatAt(el,'GALE DRAW!','flw');
if(el){const c=centerOf(el);juice.burst(c.x,c.y,'#8fd0ff',12,160);}
sfx.heal();await sleep(140*pace);
}
else if(ev.t==='bank'){announce(`Bank set: unspent Energy up to ${ev.amount} carries over.`);await sleep(80*pace);}
else if(ev.t==='thornsGain'){announce(`Thorns ${G.combat.player.thorns}: attackers take damage.`);await sleep(80*pace);}
else if(ev.t==='summon'){sfx.poison();await sleep(160*pace);}
}
}
async function playFlow(handIndex,targetUid){
if(G.ui.animating)return;
const cardEl=screenEl.querySelector(`[data-hand="${handIndex}"]`);
const targetEl=targetUid?enemyEl(targetUid):playerEl();
G.ui.animating=true;G.ui.targeting=false;G.ui.selectedIndex=-1;
const before=G.combat.events.length;
const ok=playCard(G.combat,handIndex,targetUid);
if(!ok){G.ui.animating=false;renderCombat();return;}
sfx.playCard();
await flyCard(cardEl,targetEl);
renderCombat();
await animateEvents(G.combat.events.slice(before));
G.ui.animating=false;renderCombat();
await afterAction();
}
async function endTurnFlow(){
if(G.ui.animating||G.combat.phase!=='player')return;
G.ui.animating=true;G.ui.targeting=false;G.ui.selectedIndex=-1;
showBanner('ENEMY TURN');sfx.turn();
await sleep(320);
const before=G.combat.events.length;
endTurn(G.combat);
renderCombat();
await animateEvents(G.combat.events.slice(before),1.1);
G.ui.animating=false;renderCombat();
if(G.combat.phase==='player'){showBanner('YOUR TURN');announce(`Your turn. ${intentSummary()}.`);}
await afterAction();
}
async function afterAction(){
if(G.combat.phase==='won'){
sfx.victory();
await sleep(500);
const node=G.run.map.nodes.get(G.run.currentId);
const rewardNode=G.eventCombat?{...node,type:'elite'}:node;
const reward=applyCombatVictory(G.run,G.combat,rewardNode);
if(G.eventCombat){G.run.gold+=reward.gold;G.eventCombat=false;}
if(node.type==='boss'&&!reward.actCleared){G.run.outcome='victory';showSummary();return;}
if(reward.actCleared)announce(`Act ${G.run.act} cleared. ${G.run.map.bossName} falls silent. Descend to Act ${G.run.act+1}.`);
G.reward=reward;showReward();
}else if(G.combat.phase==='lost'){
sfx.defeat();
const node=G.run.map.nodes.get(G.run.currentId);
recordLedger(G.run,G.combat,G.eventCombat?{...node,type:'elite'}:node,'lost');
G.run.hp=0;G.run.outcome='defeat';
await sleep(600);
showSummary();
}
}
function showReward(){
G.screen='reward';
markSeen(G.reward.cards);
mount(rewardHtml(G.run,G.reward));
on($('claim-relic-btn'),()=>{gainRelic(G.run,G.reward.relic);G.reward.relic=null;sfx.coin();showReward();});
const finishReward=()=>{
if(G.reward.actCleared){advanceAct(G.run);announce(`Act ${G.run.act}. ${G.run.map.chartName}. ${G.run.map.bossName} waits.`);}
showMap();
};
$$('[data-reward]').forEach((el)=>on(el,()=>{
const id=G.reward.cards[Number(el.dataset.reward)];
G.run.deck.push(makeCard(id));sfx.coin();finishReward();
}));
on($('skip-reward-btn'),finishReward);
}
function showRest(){
G.screen='rest';
mount(restHtml(G.run,G.restUpgrading));
if(G.restUpgrading){
$$('[data-upgrade]').forEach((el)=>on(el,()=>{restUpgrade(G.run,Number(el.dataset.upgrade));sfx.heal();showMap();}));
on($('rest-back-btn'),()=>{G.restUpgrading=false;showRest();});
}else{
on($('rest-heal-btn'),()=>{restHeal(G.run);sfx.heal();showMap();});
on($('rest-upgrade-btn'),()=>{G.restUpgrading=true;showRest();});
}
}
function showShop(){
G.screen='shop';
markSeen(G.stock.cards.map((c)=>c.id));
mount(shopHtml(G.run,G.stock,G.shopRemoving));
if(G.shopRemoving){
$$('[data-remove]').forEach((el)=>on(el,()=>{
const uid=Number(el.dataset.remove);
const idx=G.run.deck.findIndex((c)=>c.uid===uid);
if(idx>=0&&G.run.gold>=G.stock.removePrice){
G.run.deck.splice(idx,1);G.run.gold-=G.stock.removePrice;G.run.removals+=1;
G.stock.removePrice=75+G.run.removals*25;sfx.coin();
}
G.shopRemoving=false;showShop();
}));
on($('shop-back-btn'),()=>{G.shopRemoving=false;showShop();});
return;
}
$$('[data-buy]').forEach((el)=>on(el,()=>{
const item=G.stock.cards[Number(el.dataset.buy)];
if(!item.sold&&G.run.gold>=item.price){G.run.gold-=item.price;item.sold=true;G.run.deck.push(makeCard(item.id));sfx.coin();showShop();}
}));
on($('buy-relic-btn'),()=>{
if(G.stock.relic&&!G.stock.relic.sold&&G.run.gold>=G.stock.relic.price){G.run.gold-=G.stock.relic.price;G.stock.relic.sold=true;gainRelic(G.run,G.stock.relic.id);sfx.coin();showShop();}
});
on($('shop-remove-btn'),()=>{G.shopRemoving=true;showShop();});
on($('shop-leave-btn'),showMap);
}
function showEvent(){
G.screen='event';
mount(eventHtml(G.run,G.event,G.eventResult));
if(G.eventResult){on($('event-continue-btn'),showMap);return;}
$$('[data-event-choice]').forEach((el)=>on(el,()=>{
const result=applyEventChoice(G.run,G.event,Number(el.dataset.eventChoice));
if(result.combat==='elite'){
G.eventCombat=true;
const node=G.run.map.nodes.get(G.run.currentId);
beginCombat({...node,type:'elite'});
return;
}
G.eventResult=result;showEvent();
}));
}
function showTreasure(){
G.screen='treasure';
mount(treasureHtml(G.run,G.treasure));
on($('treasure-claim-btn'),()=>{
if(G.treasure)gainRelic(G.run,G.treasure);else G.run.gold+=60;
sfx.coin();showMap();
});
}
function showSummary(){
G.screen='summary';
if(!G.recorded&&G.run){
G.recorded=true;
history=[{seed:G.run.seed,act:G.run.act,result:G.run.outcome,asc:G.run.ascension},...history].slice(0,8);
saveJson('tidebound-history',history);
}
const elapsed=Math.max(0,Math.floor((Date.now()-G.startTime)/1000));
mount(summaryHtml(G.run,elapsed));
on($('sail-on-btn'),()=>{
startEndless(G.run);
G.recorded=false;
announce(`Endless Voyage ${G.run.voyage}. Foes are stronger. Your deck and relics sail with you.`);
showMap();
});
on($('new-run-btn'),()=>{G.seed=(Math.random()*0xffffffff)>>>0;startRun(G.seed);});
on($('retry-btn'),()=>startRun(G.run.seed));
}
window.addEventListener('keydown',(e)=>{
if(e.target&&e.target.tagName==='INPUT')return;
if(e.key==='m'||e.key==='M'){toggleDeck(!G.deckOpen);return;}
if(e.key==='l'||e.key==='L'){toggleLedger(!G.ledgerOpen);return;}
if(e.key==='c'||e.key==='C'){toggleCompendium(!G.compendiumOpen);return;}
if(e.key==='Escape'&&G.deckOpen){toggleDeck(false);return;}
if(e.key==='Escape'&&G.ledgerOpen){toggleLedger(false);return;}
if(e.key==='Escape'&&G.compendiumOpen){toggleCompendium(false);return;}
if(G.screen==='map'&&(e.key==='Enter'||e.key===' ')){
const f=document.activeElement;
if(f&&f.dataset&&f.dataset.node){e.preventDefault();enterNode(f.dataset.node);return;}
}
if(G.screen!=='combat')return;
if(['Tab',' ','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))e.preventDefault();
const result=handleCombatKey(G.ui,G.combat,e.key);
if(result.action==='scryToggle'){if(scryToggle(G.combat,result.idx)){sfx.select();renderCombat();}return;}
if(result.action==='scryResolve'){if(result.keepAll&&G.combat.scry)G.combat.scry.picked=[];if(scryResolve(G.combat)){sfx.select();renderCombat();}return;}
if(result.action==='forecast'){if(forecastResolve(G.combat,result.idx,result.discard)){sfx.select();renderCombat();}return;}
if(result.action==='play'){sfx.select();playFlow(result.handIndex,result.targetUid);return;}
if(result.action==='endTurn'){endTurnFlow();return;}
if(result.changed){
renderCombat();
if(G.combat.scry)announce('Scry: keys 1 to 5 toggle discard, Enter confirms.');
else if(G.combat.forecast)announce('Forecast: keys 1 to 3 put a card on top, X discards.');
else if(G.ui.targeting){
const foes=livingEnemies(G.combat);
const aimed=foes[Math.min(G.ui.targetIndex,foes.length-1)];
if(aimed)announce(`Aiming at ${aimed.name}, ${aimed.hp} HP. Enter plays, arrows change target, Escape cancels.`);
}else if(G.combat.hand[G.ui.focusIndex]){
const inst=G.combat.hand[G.ui.focusIndex];
announce(`${cardDef(inst).name} selected. ${cardDef(inst).text}`);
}
}
});
function autoPick(run,reward){
if(reward.relic)gainRelic(run,reward.relic);
if(reward.cards.length===0)return;
const rank={rare:3,uncommon:2,common:1,starter:0};
const best=reward.cards.slice().sort((a,b)=>rank[CARDS[b].rarity]-rank[CARDS[a].rarity])[0];
if(run.deck.length<18||rank[CARDS[best].rarity]>=2)run.deck.push(makeCard(best));
}
function autoAdvance(run,hooks={}){
for(let step=0;step<200;step+=1){
const node=chooseNextNode(run);
if(!node)return'stuck';
moveTo(run,node.id);run.stats.roomsCleared+=1;
if(hooks.onNode&&hooks.onNode(run,node))return'stopped';
if(node.type==='battle'||node.type==='elite'||node.type==='boss'){
const combat=startNodeCombat(run,node);
if(hooks.onCombatStart&&hooks.onCombatStart(run,node,combat)){G.combat=combat;return'combat';}
const phase=simulateCombat(combat);
if(phase!=='won'){recordLedger(run,combat,node,'lost');run.outcome='defeat';return'defeat';}
const reward=applyCombatVictory(run,combat,node);
if(node.type==='boss'){
if(reward.actCleared){autoPick(run,reward);advanceAct(run);if(hooks.onMap&&hooks.onMap(run))return'map';continue;}
run.outcome='victory';return'victory';
}
if(hooks.onReward&&hooks.onReward(run,reward)){G.reward=reward;return'reward';}
autoPick(run,reward);
if(hooks.onMap&&hooks.onMap(run))return'map';
}else if(node.type==='rest'){
if(run.hp/run.maxHp<0.55)restHeal(run);
else{const up=run.deck.filter((c)=>!c.upgraded);if(up.length)restUpgrade(run,run.rng.pick(up).uid);else restHeal(run);}
if(hooks.onMap&&hooks.onMap(run))return'map';
}else if(node.type==='shop'){
if(hooks.onShop&&hooks.onShop(run,node))return'shop';
const stock=shopStock(run);
for(const item of stock.cards)if(run.gold>=item.price+20&&CARDS[item.id].rarity!=='common'){run.gold-=item.price;run.deck.push(makeCard(item.id));}
if(stock.relic&&run.gold>=stock.relic.price){run.gold-=stock.relic.price;gainRelic(run,stock.relic.id);}
if(hooks.onMap&&hooks.onMap(run))return'map';
}else if(node.type==='treasure'){
const relic=treasureRelic(run);
if(relic)gainRelic(run,relic);
if(hooks.onMap&&hooks.onMap(run))return'map';
}else if(node.type==='event'){
const event=rollEvent(run);
const result=applyEventChoice(run,event,run.hp/run.maxHp<0.55?0:Math.min(1,event.choices.length-1));
if(result.combat==='elite'){
const fakeNode={...node,type:'elite'};
const combat=startNodeCombat(run,fakeNode);
const phase=simulateCombat(combat);
if(phase!=='won'){recordLedger(run,combat,fakeNode,'lost');run.outcome='defeat';return'defeat';}
const reward=applyCombatVictory(run,combat,fakeNode);
run.gold+=reward.gold;autoPick(run,reward);
}
if(hooks.onMap&&hooks.onMap(run))return'map';
}
}
return'stuck';
}
const KEY_CARDS=['galedive','divingstrike','gathering','echostrike','doubletoll'];
function aimAt(run,combat,foe,hit){
G.run=run;G.combat=combat;G.screen='combat';G.ui=newUi();
const keyIdx=combat.hand.findIndex((h)=>KEY_CARDS.includes(h.id)&&canPlay(combat,h));
const atkIdx=keyIdx>=0?keyIdx:combat.hand.findIndex((h)=>canPlay(combat,h)&&cardDef(h).type==='attack');
if(atkIdx>=0&&foe){G.ui.focusIndex=atkIdx;G.ui.selectedIndex=atkIdx;G.ui.targeting=true;G.ui.targetIndex=Math.max(0,livingEnemies(combat).indexOf(foe));}
renderCombat();
if(foe&&hit){
const el=enemyEl(foe.uid);
if(el){const c=centerOf(el);juice.floater(c.x+66,c.y-18,`-${hit.hpLoss}`,'flb',true);el.classList.add('sthit');}
}
}
function playOneHit(combat,foe){
const atkIdx=combat.hand.findIndex((h)=>canPlay(combat,h)&&cardDef(h).type==='attack'&&!KEY_CARDS.includes(h.id));
if(atkIdx<0||!foe)return null;
const before=combat.events.length;
playCard(combat,atkIdx,foe.uid);
const hit=combat.events.slice(before).find((e)=>e.t==='hit')||null;
combat.events.length=0;
return hit;
}
function stageCover(){
for(let off=0;off<600;off+=1){
const run=newRun((BASE_SEED+off)>>>0,0,'gale');
for(const id of['galedive','divingstrike','gathering','deepreading','heldtide'])run.deck.push(makeCard(id));
gainRelic(run,'barnaclecharm');gainRelic(run,'galekite');
run.deck[0].upgraded=true;
if(autoAdvance(run,{})!=='victory')continue;
startEndless(run);
let staged=null;
const result=autoAdvance(run,{onCombatStart:(r,node,combat)=>{if(node.type==='elite'){staged=combat;return true;}return false;}});
if(result!=='combat'||!staged)continue;
let ok=false;
for(let guard=0;guard<80&&staged.phase==='player';guard+=1){
const elite=staged.enemies.find((e)=>e.elite&&e.alive);
const hasKey=staged.hand.some((h)=>KEY_CARDS.includes(h.id)&&canPlay(staged,h));
if(staged.surge&&hasKey&&elite&&staged.turn>=3){ok=true;break;}
autoPlayTurn(staged);
}
if(!ok)continue;
const elite=staged.enemies.find((e)=>e.elite&&e.alive);
const hit=playOneHit(staged,elite);
const keyIdx=staged.hand.findIndex((h)=>KEY_CARDS.includes(h.id)&&canPlay(staged,h));
if(keyIdx<0||!elite||!elite.alive)continue;
G.startTime=Date.now()-900000;
aimAt(run,staged,elite,hit);
return;
}
}
function stageClass(){G.classId='gale';G.ascension=10;showTitle();}
function stageScry(){
const run=newRun(BASE_SEED,0,'gale');
for(const id of['deepreading','galedive','divingstrike','heldtide'])run.deck.push(makeCard(id));
gainRelic(run,'seerlens');
const node=[...run.map.nodes.values()].find((n)=>n.row===0);
moveTo(run,node.id);run.stats.roomsCleared+=1;
const combat=startNodeCombat(run,node);
combat.hand=[makeCard('deepreading'),makeCard('galedive'),makeCard('skyhook'),makeCard('heldtide'),makeCard('brace')];
combat.drawPile=[makeCard('brace'),makeCard('harpoon'),makeCard('soddenledger'),makeCard('keelhauler'),makeCard('divingstrike')];
combat.discardPile=[];combat.exhaustPile=[];
combat.deckSize=combat.hand.length+combat.drawPile.length;
combat.energy=3;combat.turn=2;
playCard(combat,0,null);
scryToggle(combat,2);
combat.events.length=0;
G.run=run;G.combat=combat;G.screen='combat';G.ui=newUi();G.startTime=Date.now()-180000;
renderCombat();
}
function stageBoss(){
for(let off=0;off<600;off+=1){
const run=newRun((BASE_SEED+off)>>>0,0,'sailor');
for(const id of['gathering','echostrike','splashharpoon','breakersplash','storetide','coralthorns','omensqualls'])run.deck.push(makeCard(id));
gainRelic(run,'barnaclecharm');gainRelic(run,'bellrope');gainRelic(run,'stormglass');
run.deck[0].upgraded=true;run.deck[4].upgraded=true;
let bossCombat=null;
const result=autoAdvance(run,{onCombatStart:(r,node,combat)=>{if(node.type==='boss'&&r.act===3){bossCombat=combat;return true;}return false;}});
if(result!=='combat'||!bossCombat)continue;
let lastHit=null;let ok=false;
for(let t=0;t<50&&bossCombat.phase==='player';t+=1){
const boss=bossCombat.enemies.find((e)=>e.boss);
const phase3=boss&&boss.hp<=Math.floor(boss.maxHp*0.34);
const dramatic=phase3&&(boss.intent.kind==='charge'||boss.intent.kind==='slam')&&bossCombat.surge;
const fallback=t>38&&phase3&&(boss.intent.kind==='charge'||boss.intent.kind==='slam');
if(dramatic||fallback){ok=true;break;}
const before=bossCombat.events.length;
autoPlayTurn(bossCombat);
const hits=bossCombat.events.slice(before).filter((e)=>e.t==='hit');
if(hits.length)lastHit=hits[hits.length-1];
bossCombat.events.length=0;
}
if(!ok)continue;
G.startTime=Date.now()-720000;
aimAt(run,bossCombat,bossCombat.enemies.find((e)=>e.boss),lastHit);
return;
}
}
if(SHOT==='cover')stageCover();
else if(SHOT==='class')stageClass();
else if(SHOT==='scry')stageScry();
else if(SHOT==='boss')stageBoss();
else showTitle();
