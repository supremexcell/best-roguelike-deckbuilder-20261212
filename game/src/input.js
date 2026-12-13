// Keyboard aiming state machine (pure, Node-testable): ↑/↓/1–9 select,
// ←/→/Tab aim, Enter/Space play, Esc cancel, E end turn. Forecast open:
// 1–3 top, X discards. Scry open: 1–5 toggle discard, Enter confirms.
import{cardDef}from'./cards.js';
import{canPlay,livingEnemies}from'./combat.js';
export function newUi(){return{selectedIndex:-1,targeting:false,animating:false,focusIndex:0,targetIndex:0};}
const NONE={action:'none',changed:false};
function clampFocus(ui,c){
const n=c.hand.length;
ui.focusIndex=n===0?0:((ui.focusIndex%n)+n)%n;
}
function activate(ui,c,index){
const inst=c.hand[index];
if(!inst||!canPlay(c,inst))return{action:'none',changed:true};
const d=cardDef(inst);ui.focusIndex=index;
if(d.target==='enemy'){
ui.selectedIndex=index;ui.targeting=true;
ui.targetIndex=Math.min(ui.targetIndex||0,Math.max(0,livingEnemies(c).length-1));
return{action:'aim',changed:true};
}
ui.selectedIndex=-1;ui.targeting=false;
return{action:'play',handIndex:index,targetUid:null,changed:true};
}
export function handleCombatKey(ui,c,key){
if(c&&c.phase==='player'&&!ui.animating&&c.scry){
const n=Number(key);
if(n>=1&&n<=5)return c.scry.cards[n-1]?{action:'scryToggle',idx:n-1,changed:true}:NONE;
if(key==='Enter'||key===' ')return{action:'scryResolve',changed:true};
if(key==='Escape')return{action:'scryResolve',keepAll:true,changed:true};
return NONE;
}
if(c&&c.phase==='player'&&!ui.animating&&c.forecast){
if(key==='1'||key==='2'||key==='3'){const idx=Number(key)-1;return c.forecast.cards[idx]?{action:'forecast',idx,discard:false,changed:true}:NONE;}
if(key==='x'||key==='X')return{action:'forecast',idx:0,discard:true,changed:true};
if(key==='Escape')return{action:'forecast',idx:0,discard:false,changed:true};
return NONE;
}
if(key==='Escape'){
const was=ui.targeting||ui.selectedIndex>=0;
ui.targeting=false;ui.selectedIndex=-1;
return{action:'none',changed:was};
}
if(!c||c.phase!=='player'||ui.animating)return NONE;
const foes=livingEnemies(c);
if(key==='e'||key==='E'){ui.targeting=false;ui.selectedIndex=-1;return{action:'endTurn',changed:true};}
if(key==='ArrowDown'||key==='ArrowUp'){
ui.focusIndex+=key==='ArrowDown'?1:-1;clampFocus(ui,c);
return ui.targeting?activate(ui,c,ui.focusIndex):{action:'none',changed:true};
}
if(key==='ArrowLeft'||key==='ArrowRight'||key==='Tab'){
const dir=key==='ArrowLeft'?-1:1;
if(ui.targeting&&foes.length>0){ui.targetIndex=((ui.targetIndex+dir)%foes.length+foes.length)%foes.length;return{action:'aim',changed:true};}
ui.focusIndex+=dir;clampFocus(ui,c);
return{action:'none',changed:true};
}
if(key==='Enter'||key===' '){
if(ui.targeting&&ui.selectedIndex>=0){
const t=foes[Math.min(ui.targetIndex,foes.length-1)];
if(!t)return NONE;
const handIndex=ui.selectedIndex;ui.targeting=false;ui.selectedIndex=-1;
return{action:'play',handIndex,targetUid:t.uid,changed:true};
}
clampFocus(ui,c);
return activate(ui,c,ui.focusIndex);
}
const n=Number(key);
if(n>=1&&n<=9){
if(ui.targeting){
if(!foes[n-1])return NONE;
const handIndex=ui.selectedIndex;ui.targeting=false;ui.selectedIndex=-1;
return{action:'play',handIndex,targetUid:foes[n-1].uid,changed:true};
}
if(c.hand[n-1])return activate(ui,c,n-1);
}
return NONE;
}
