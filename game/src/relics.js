// Relics: passive treasures; hooks are read by combat.js and run.js.
export const RELICS={
barnaclecharm:{name:'Barnacle Charm',icon:'◉',text:'Gain 6 Block at the start of combat.',hooks:{combatStartBlock:6}},
brasscompass:{name:'Brass Compass',icon:'✦',text:'Gain 1 extra Energy on your first turn.',hooks:{firstTurnEnergy:1}},
gullfeather:{name:'Gull Feather',icon:'≋',text:'Heal 2 HP after each combat.',hooks:{healAfterCombat:2}},
captainshook:{name:"Captain's Hook",icon:'⚓',text:'Your first Attack each combat deals +4 damage.',hooks:{firstAttackBonus:4}},
saltpouch:{name:'Salt Pouch',icon:'❖',text:'Enemies start combat with 2 Poison.',hooks:{combatStartPoisonAll:2}},
tidechart:{name:'Tide Chart',icon:'≣',text:'Draw 1 extra card on your first turn.',hooks:{firstTurnDraw:1}},
ironkeel:{name:'Iron Keel',icon:'▣',text:'+8 Max HP. Heal 8 HP now.',hooks:{maxHpBonus:8}},
stormglass:{name:'Storm Glass',icon:'◍',text:'Gain 1 Strength at the start of combat.',hooks:{combatStartStr:1}},
merchantscale:{name:"Merchant's Scale",icon:'⚖',text:'Gain 30% more Gold from battles.',hooks:{goldMul:1.3}},
bellrope:{name:'Bell Rope',icon:'♪',text:'Gain 2 Block at the start of each turn.',hooks:{turnStartBlock:2}},
luckydoubloon:{name:'Lucky Doubloon',icon:'◉',text:'Gain 15 Gold after each combat.',hooks:{goldAfterCombat:15}},
glassbuoy:{name:'Glass Buoy',icon:'◎',text:'Gain 4 Block at combat start; draw 1 extra on turn 1.',hooks:{combatStartBlock:4,firstTurnDraw:1}},
emberknot:{name:'Ember Knot',icon:'✸',text:'Your Attacks deal +1 damage.',hooks:{attackBonus:1}},
secondkeel:{name:'Second Keel',icon:'▤',text:'+12 Max HP. Heal 12 HP now.',hooks:{maxHpBonus:12}},
whisperconch:{name:'Whispering Conch',icon:'◠',text:'Enemies start combat with 1 Weak.',hooks:{combatStartWeakAll:1}},
stormseed:{name:'Storm Seed',icon:'✿',text:'Gain 1 Energy whenever you play a Power.',hooks:{powerEnergy:1}},
heldanchor:{name:'Held Anchor',icon:'▣',text:'Retain: gain 2 Block for each card retained at end of turn.',hooks:{retainBlock:2}},
seerlens:{name:"Seer's Lens",icon:'◎',text:'After you Scry, draw 1 card.',hooks:{scryDraw:1}},
galekite:{name:'Gale Kite',icon:'≋',text:'Gale Diver: the 3-card draw draws +1 more. Draw 1 extra card on turn 1.',hooks:{galeDrawBonus:1,firstTurnDraw:1}},
voyagecompass:{name:'Voyage Compass',icon:'✦',text:'Endless Voyage: heal +15% more between voyages.',hooks:{voyageHealBonus:0.15}},
tailwindribbon:{name:'Tailwind Ribbon',icon:'≋',text:'Start combat with your first card costing 1 less.',hooks:{discountStart:1}},
endlessbell:{name:'Endless Bell',icon:'♪',text:'In Endless Voyages, start combat with +1 Strength.',hooks:{voyageStr:1}},
omenward:{name:'Omen Ward',icon:'◍',text:'Scry cards also gain you 3 Block.',hooks:{scryBlock:3}},
patientheart:{name:'Patient Heart',icon:'♥',text:'Gain 1 Strength when you Retain a card (once per turn).',hooks:{retainStr:1}},
};
export function relicHook(relics,key,fallback=0){
let total=fallback;
for(const id of relics){
const h=RELICS[id].hooks[key];
if(h!==undefined)total=key==='goldMul'?total*h:total+h;
}
return total;
}
export function rollRelics(rng,owned,count){
const pool=Object.keys(RELICS).filter((id)=>!owned.includes(id));
const shuffled=rng.shuffled(pool);
return shuffled.slice(0,Math.min(count,shuffled.length));
}
export function relicPrice(){return 140;}
