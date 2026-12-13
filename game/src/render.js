// Rendering: DOM for every screen; all art is inline SVG drawn here.
import{cardDef,cardName,CARDS,CLASSES,PLAYABLE,compendiumEntries}from'./cards.js';
import{intentLabel,intentIcon,bossPhase,ELITE_MODS}from'./enemies.js';
import{NODE_TYPES,reachableFrom}from'./mapgen.js';
import{RELICS}from'./relics.js';
import{TUNING}from'./config.js';
import{costOf}from'./combat.js';
const P=(d,f,o='')=>`<path d="${d}" fill="${f}"${o}/>`;
const C=(x,y,r,f,o='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"${o}/>`;
const EL=(x,y,rx,ry,f,o='')=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"${o}/>`;
const S=(d,st,w,o='')=>`<path d="${d}" stroke="${st}" stroke-width="${w}" fill="none"${o}/>`;
const R=(x,y,w,h,f,o='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"${o}/>`;
function portraitSvg(art,hue){
const d='#0a1626';
const B={
sailor:P('M80 14L124 60L112 142L48 142L36 60Z',hue)+P('M48 142L112 142L104 118L56 118Z',d,' opacity=".35"')+C(80,50,18,'#f2d492')+P('M48 42Q80 16 112 42L102 26Q80 10 58 26Z',d)+P('M62 70L98 70L92 84L68 84Z','#ff6b5e')+C(122,98,17,'#ffc53d',' opacity=".3"')+R(114,86,17,24,'#ffc53d',' rx="3"')+C(122,98,5,'#fff3c4')+S('M112 92L100 84',hue,9,' stroke-linecap="round"'),
witch:P('M80 8L118 58L104 142L56 142L42 58Z',hue)+P('M38 58L80 16L122 58Q80 44 38 58Z',d)+C(80,66,16,'#d9f0c9')+C(74,64,3,d)+C(86,64,3,d)+S('M74 76Q80 80 86 76',d,3)+C(80,40,6,'#6fe08a')+P('M56 142L104 142L98 116L62 116Z',d,' opacity=".35"')+S('M104 100L124 84',hue,8,' stroke-linecap="round"')+C(128,80,7,'#6fe08a'),
ironcap:P('M44 142L52 86L108 86L116 142Z','#7a4a21')+C(80,58,19,'#e8c39a')+P('M48 48Q80 22 112 48L104 32Q80 20 56 32Z','#5a6b7a')+C(80,32,6,'#ffc53d')+C(73,56,3.5,d)+C(87,56,3.5,d)+S('M72 70L88 70',d,3)+S('M52 98L108 98','#ffc53d',5)+S('M110 96L128 78','#5a6b7a',8,' stroke-linecap="round"'),
diver:P('M52 142L62 88L98 88L108 142Z',hue)+P('M62 88L24 66Q44 52 66 66Z','#dff4ff')+P('M98 88L136 66Q116 52 94 66Z','#dff4ff')+C(80,58,18,'#f2d492')+P('M56 52Q80 34 104 52L100 62Q80 50 60 62Z',d)+R(62,52,15,11,'#8fd0ff',' rx="4"')+R(83,52,15,11,'#8fd0ff',' rx="4"')+S('M72 74Q80 79 88 74',d,3)+P('M64 84L96 84L92 96L68 96Z','#ff6b5e')+S('M104 104L126 88',hue,8,' stroke-linecap="round"')+S('M126 88L134 78M126 88L118 76','#dff4ff',4,' stroke-linecap="round"'),
gull:EL(80,92,42,34,hue)+P('M40 84Q10 58 6 34Q34 40 52 66Z',hue)+P('M120 84Q150 58 154 34Q126 40 108 66Z',hue)+C(80,52,20,hue)+P('M80 62L66 86L94 86Z','#ff9f43')+C(72,48,4,d)+C(88,48,4,d),
brute:P('M30 140L36 70Q80 30 124 70L130 140Z',hue)+C(58,66,10,'#8a6d3b')+C(100,58,8,'#8a6d3b')+C(82,84,7,'#8a6d3b')+C(66,102,5,d)+C(94,102,5,d)+S('M62 122Q80 112 98 122',d,5)+S('M28 96L8 118M132 96L152 118',hue,12,' stroke-linecap="round"'),
siren:P('M80 24Q116 44 110 92Q128 120 104 142Q92 118 80 128Q68 118 56 142Q32 120 50 92Q44 44 80 24Z',hue)+C(80,56,16,'#eaf7ff')+P('M62 40Q80 26 98 40Q90 30 80 32Q70 30 62 40Z',d)+C(74,54,3,d)+C(86,54,3,d)+S('M72 68Q80 74 88 68',d,3),
eel:S('M30 130Q30 70 80 66Q130 62 126 34',hue,26,' stroke-linecap="round"')+C(126,32,17,hue)+C(121,28,4,d)+S('M116 42L124 50L132 42','#fff',3)+S('M44 96L30 84M58 76L46 62',hue,7,' stroke-linecap="round"'),
wraith:P('M80 16Q122 30 118 84L126 140L104 124L88 142L72 124L56 142L40 124L34 140L42 84Q38 30 80 16Z',hue,' opacity=".92"')+EL(66,66,7,11,d)+EL(94,66,7,11,d)+EL(80,92,8,13,d),
crab:EL(80,98,46,30,hue)+C(34,58,19,hue)+C(126,58,19,hue)+S('M34 44L26 28M126 44L134 28',hue,9,' stroke-linecap="round"')+S('M48 78L62 60M112 78L98 60',d,5)+C(68,92,5,d)+C(92,92,5,d)+S('M40 122L22 138M60 128L50 144M120 122L138 138M100 128L110 144',hue,7,' stroke-linecap="round"'),
lurker:EL(76,96,48,36,hue)+P('M116 96L148 70L148 122Z',hue)+S('M66 62Q60 30 92 22',d,5)+C(96,22,16,'#ffc53d',' opacity=".35"')+C(96,22,10,'#fff3c4')+S('M34 104L46 96L52 106L60 96L66 106','#fff',3)+C(58,84,5,d),
captain:P('M44 140L52 84L108 84L116 140Z','#3a2b4f')+C(80,58,20,'#e8dcc3')+P('M46 46Q80 20 114 46L106 34Q80 22 54 34Z',d)+C(80,30,7,hue)+C(72,56,4,d)+C(88,56,4,d)+S('M68 72L92 72M74 72L74 80M82 72L82 80M90 72L90 80',d,3)+S('M52 96L108 96',hue,6),
mother:EL(80,78,44,38,hue)+S('M44 106Q30 130 18 126M62 112Q56 138 44 140M98 112Q104 138 116 140M116 106Q130 130 142 126',hue,10,' stroke-linecap="round"')+C(64,70,6,d)+C(96,70,6,d)+S('M64 92Q80 102 96 92',d,4)+C(80,52,7,'#ffd93d'),
bell:P('M80 14L80 30M58 30Q80 20 102 30L108 96Q112 116 128 122L32 122Q48 116 52 96Z',hue)+R(28,122,104,10,'#9a7b24',' rx="4"')+C(80,140,9,'#9a7b24')+S('M66 44L76 66L68 84M96 50L88 72',d,3,' opacity=".55"')+C(80,78,11,d)+C(80,78,5,'#ff4757'),
minnow:P('M20 80Q60 44 108 80Q60 116 20 80Z',hue)+P('M108 80L140 56L140 104Z',hue)+C(44,74,5,d)+S('M30 90L42 84L48 92','#fff',3),
jelly:P('M36 78Q36 30 80 28Q124 30 124 78Q108 66 96 78Q84 90 72 78Q58 66 44 78Q40 84 36 78Z',hue,' opacity=".85"')+S('M52 84Q48 112 54 134M80 88Q80 116 76 140M108 84Q112 112 106 134',hue,7,' stroke-linecap="round"')+C(66,56,5,d)+C(94,56,5,d)+C(80,44,6,'#fff',' opacity=".6"'),
knight:P('M52 142L56 84L104 84L108 142Z','#5a4632')+P('M58 84L58 44Q80 26 102 44L102 84Z',hue)+S('M58 62L102 62',d,6)+C(70,52,4,d)+C(90,52,4,d)+S('M80 26L80 12M68 16Q80 6 92 16',hue,6)+S('M118 60L128 118M112 74L134 74','#c9d6df',7,' stroke-linecap="round"')+C(80,106,9,'#8a6d3b'),
choir:P('M30 108Q30 62 52 54Q74 62 74 108ZM86 108Q86 62 108 54Q130 62 130 108ZM58 92Q58 40 80 32Q102 40 102 92Z',hue)+R(24,108,112,9,'#5a4a8a',' rx="4"')+C(52,84,5,d)+C(108,84,5,d)+C(80,64,7,d)+C(80,64,3,'#ff4757')+S('M40 126Q52 118 64 126M96 126Q108 118 120 126','#fff',3,' opacity=".7"'),
bellwraith:P('M80 14Q120 28 116 80L124 138L102 122L88 140L72 122L56 140L42 122L36 138L44 80Q40 28 80 14Z',hue,' opacity=".92"')+EL(66,62,6,10,d)+EL(94,62,6,10,d)+P('M58 36Q80 26 102 36L100 48Q80 40 60 48Z','#9a7b24')+C(80,88,7,d),
stormhound:P('M36 110Q44 64 84 58Q120 54 126 82L142 90L130 104Q104 118 76 112Q48 120 36 110Z',hue)+C(112,82,4.5,d)+S('M64 60L56 34M92 56L92 30',hue,8,' stroke-linecap="round"')+S('M52 118L46 140M104 116L110 140',hue,8,' stroke-linecap="round"')+S('M120 96L128 104L120 108','#fff',3),
gilded:P('M52 142L56 84L104 84L108 142Z','#8a6d1f')+P('M58 84L58 44Q80 26 102 44L102 84Z',hue)+S('M58 62L102 62',d,6)+C(70,52,4,d)+C(90,52,4,d)+S('M80 26L80 10M66 14Q80 4 94 14',hue,6)+C(80,104,10,'#ffe9a3')+S('M118 58L130 120M110 72L136 72','#ffe9a3',7,' stroke-linecap="round"'),
hexsiren:P('M80 24Q116 44 110 92Q128 120 104 142Q92 118 80 128Q68 118 56 142Q32 120 50 92Q44 44 80 24Z',hue)+C(80,56,16,'#eaffea')+P('M58 38Q80 22 102 38Q92 28 80 30Q68 28 58 38Z',d)+C(74,54,3,d)+C(86,54,3,d)+EL(80,68,5,7,d)+C(60,96,5,'#6fe08a')+C(100,104,4,'#6fe08a'),
firstbell:P('M80 8L80 26M52 26Q80 14 108 26L116 98Q120 120 138 128L22 128Q40 120 44 98Z',hue)+R(18,128,124,11,'#9a7b24',' rx="4"')+C(80,146,10,'#9a7b24')+C(80,14,8,'#d4af37')+S('M62 46L74 70L64 90M100 52L90 76',d,3,' opacity=".5"')+C(68,64,4,d)+C(92,64,4,d)+C(80,96,12,d)+C(80,96,5,'#ff4757')+S('M28 70Q16 88 24 106M132 70Q144 88 136 106',hue,5),
};
return`<svg viewBox="0 0 160 160" class="por" aria-hidden="true">${B[art]||B.minnow}</svg>`;
}
const M={
harpoon:'<path d="M14 44L42 12M42 12L34 14M42 12L40 20M14 44L20 38"/>',
shield:'<path d="M28 8L46 14L46 30Q46 44 28 50Q10 44 10 30L10 14Z"/>',
wave:'<path d="M6 36Q18 22 30 36Q42 50 54 36M6 22Q18 8 30 22"/>',
ward:'<circle cx="28" cy="28" r="16"/><path d="M28 6L28 14M28 42L28 50M6 28L14 28M42 28L50 28"/>',
spiral:'<path d="M28 28m-4 0a4 4 0 1 1 8 0a9 9 0 1 1-18 0a15 15 0 1 1 30 0"/>',
shell:'<path d="M28 10Q48 22 44 42L12 42Q8 22 28 10ZM28 14L28 42M18 20L22 42M38 20L34 42" stroke-width="3.5"/>',
hook:'<path d="M36 6L36 34Q36 48 24 48Q12 48 12 36M36 6L28 14"/>',
gust:'<path d="M8 22H38Q48 22 46 14M6 34H44Q54 34 50 44M10 46H30"/>',
net:'<path d="M10 10L46 10L40 46L16 46ZM18 10L22 46M28 10L28 46M38 10L34 46M12 22L44 22M14 34L42 34" stroke-width="3"/>',
flask:'<path d="M24 6H32M26 6L26 18L14 40Q12 48 20 48L36 48Q44 48 42 40L30 18L30 6M18 34H38" stroke-width="3.5"/>',
feather:'<path d="M44 8Q16 14 12 44M44 8Q46 30 24 40M12 44L20 36" stroke-width="3.5"/>',
lantern:'<rect x="18" y="16" width="20" height="26" rx="3" stroke-width="3.5"/><path d="M24 16Q28 8 32 16M28 24L28 34" stroke-width="3.5"/><circle cx="28" cy="30" r="4" fill="currentColor"/>',
keel:'<path d="M8 16L48 16L40 34L16 34ZM28 34L28 48"/>',
wall:'<path d="M8 48L8 20L18 20L18 12L28 12L28 20L38 20L38 12L48 12L48 48" stroke-width="3.5"/>',
wind:'<path d="M6 20H34Q44 20 42 12M4 32H46M8 44H30Q38 44 36 50"/>',
venom:'<circle cx="20" cy="36" r="8" stroke-width="3.5"/><circle cx="38" cy="24" r="6" stroke-width="3.5"/><circle cx="34" cy="42" r="5" stroke-width="3.5"/>',
current:'<path d="M8 18Q20 10 30 18Q40 26 50 16M8 34Q20 26 30 34Q40 42 50 32"/>',
anchor:'<circle cx="28" cy="12" r="5" stroke-width="3.5"/><path d="M28 17L28 44M14 26H42M12 36Q14 48 28 48Q42 48 44 36M12 36L8 42M44 36L48 42" stroke-width="3.5"/>',
volley:'<path d="M10 48L26 10M22 48L34 12M34 48L44 16" stroke-width="3.5"/>',
fog:'<path d="M8 20H48M14 30H42M8 40H48" stroke-linecap="round"/>',
rip:'<path d="M28 6L16 28H26L20 50L42 24H30Z" stroke-width="3.5"/>',
glass:'<path d="M10 44Q28 20 46 44M14 44H42M28 14L28 22" stroke-width="3.5"/>',
maelstrom:'<path d="M28 8Q48 16 44 32Q40 46 24 46Q10 46 12 32Q14 20 28 22Q38 24 36 32"/>',
bite:'<path d="M8 18Q28 6 48 18L42 30L34 20L26 30L18 20L12 30ZM12 40Q28 48 44 40" stroke-width="3.5"/>',
heart:'<path d="M28 46Q8 30 12 16Q16 6 28 14Q40 6 44 16Q48 30 28 46Z" stroke-width="3.5"/>',
pool:'<ellipse cx="28" cy="36" rx="20" ry="9" stroke-width="3.5"/><path d="M16 30Q20 16 28 14Q36 16 40 30" stroke-width="3.5"/>',
brineheart:'<path d="M28 46Q8 30 12 16Q16 6 28 14Q40 6 44 16Q48 30 28 46ZM20 30Q24 26 28 30Q32 34 36 30" stroke-width="3.5"/>',
momentum:'<path d="M8 40Q20 16 36 24Q46 29 50 14M50 14L40 16M50 14L48 24"/><circle cx="10" cy="44" r="3" fill="currentColor"/>',
echo:'<circle cx="20" cy="28" r="6" stroke-width="3.5"/><path d="M32 16Q42 28 32 40M42 10Q56 28 42 46" stroke-width="3.5"/>',
splash:'<path d="M28 46Q14 34 22 22Q26 16 28 8Q30 16 34 22Q42 34 28 46Z" stroke-width="3.5"/><circle cx="12" cy="20" r="3" fill="currentColor"/><circle cx="46" cy="16" r="3" fill="currentColor"/>',
forecast:'<circle cx="28" cy="28" r="9" stroke-width="3.5"/><path d="M28 6L28 14M28 42L28 50M6 28L14 28M42 28L50 28" stroke-width="3.5"/><circle cx="28" cy="28" r="2.5" fill="currentColor"/>',
thorn:'<path d="M28 50L28 14M28 30L16 20M28 38L42 28M28 22L38 14" stroke-width="3.5"/><path d="M16 20L12 12L22 14M42 28L50 24L44 34M38 14L44 6L46 16" stroke-width="3"/>',
bank:'<path d="M28 6L50 18L6 18ZM12 24L12 42M28 24L28 42M44 24L44 42M6 48L50 48" stroke-width="3.5"/>',
};
const motifSvg=(m)=>`<svg viewBox="0 0 56 56" class="mot" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${M[m]||M.wave}</svg>`;
const KW=['Vulnerable','Weak','Poison','Block','Strength','Exhaust','Energy','POWER','ALL','Retain','Ethereal','Unplayable','Momentum','Echo','Splash','Forecast','Thorns','Bank','Scry'];
function highlight(t){let o=t;for(const k of KW)o=o.split(k).join(`<b>${k}</b>`);return o;}
const TYCLS={attack:'tatk',skill:'tskl',power:'tpwr',curse:'tcrs'};
const RARCLS={starter:'rs',common:'rc',uncommon:'ru',rare:'rr',curse:'rc'};
export function cardHtml(inst,o={}){
const d=cardDef(inst);
const cls=['card',TYCLS[d.type],RARCLS[d.rarity],o.playable===false?'unp':'',o.selected?'sel':'',o.focused?'kbf':'',o.mini?'mini':'',o.extraClass||''].join(' ');
const data=o.data||'';
const cost=o.cost!==undefined?o.cost:d.cost;
const label=`${cardName(inst)}, cost ${cost}, ${d.type}. ${d.text}`;
return`<div class="${cls}" ${data} role="button" tabindex="${data?0:-1}" aria-label="${label}" aria-pressed="${o.selected?'true':'false'}"><div class="cco">${cost}</div>${d.retain?'<div class="rb">RETAIN</div>':''}<div class="cn">${cardName(inst)}</div><div class="ca">${motifSvg(d.motif)}</div><div class="cty">${d.type.toUpperCase()}</div><div class="ctx">${highlight(d.text)}</div><div class="crg"></div></div>`;
}
function hpBar(hp,max,cls=''){
const pct=Math.max(0,Math.min(100,(hp/max)*100));
return`<div class="hb ${cls}"><div class="hf ${pct>50?'hg':pct>25?'hm':'hl'}" style="width:${pct}%"></div><span class="ht">${hp} / ${max}</span></div>`;
}
function chips(u){
const c=[];
if(u.block>0)c.push(`<span class="chip cb">⛨ BLOCK ${u.block}</span>`);
if(u.str>0)c.push(`<span class="chip cs">STR +${u.str}</span>`);
if(u.vuln>0)c.push(`<span class="chip cv">VULN ${u.vuln}</span>`);
if(u.weak>0)c.push(`<span class="chip cw">WEAK ${u.weak}</span>`);
if(u.poison>0)c.push(`<span class="chip cp">POISON ${u.poison}</span>`);
if(u.thorns>0)c.push(`<span class="chip ct">THORNS ${u.thorns}</span>`);
return c.length?`<div class="chps">${c.join('')}</div>`:'';
}
export function topBarHtml(run){
const rowNow=run.currentId&&run.map.nodes.get(run.currentId)?run.map.nodes.get(run.currentId).row+1:0;
const cls=CLASSES[run.classId]||CLASSES.sailor;
const relics=run.relics.map((id)=>`<span class="ri" title="${RELICS[id].name}: ${RELICS[id].text}">${RELICS[id].icon}</span>`).join('');
return`<div class="tb"><div class="logo">TIDEBOUND</div><span class="clch" title="${cls.passive}"><span class="clca">${portraitSvg(cls.art,cls.hue)}</span>${cls.name}</span><div class="thp">${hpBar(run.hp,run.maxHp,'top')}</div><div class="ts gs" title="Gold">◉ ${run.gold}</div><button class="ts db" id="deck-btn" title="View deck (M)" aria-label="View deck, ${run.deck.length} cards">DECK ${run.deck.length}</button><button class="ts db" id="ledger-btn" title="Voyage ledger (L)" aria-label="Open voyage ledger">LEDGER</button><div class="ts" title="Chart progress">${run.voyage>1?`VOYAGE ${run.voyage} · `:''}ACT ${run.act||1} · ISLE ${rowNow} / ${TUNING.mapRows+1}${run.ascension?` · A${run.ascension}`:''}</div><div class="trl">${relics||'<span class="rn">no relics yet</span>'}</div><div class="tsd">seed ${run.seed}</div></div>`;
}
const ASC_DESC=['A0: the chart as charted','A1: foes +10% HP','A2: + curse card','A3: rest heals less','A4: foes +1 damage','A5: tougher foes, no gold','A6: elites roll 2 modifiers','A7: curses haunt rewards','A8: healing reduced','A9: bosses gain a 4th phase','A10: extra curse, foes +40% HP +2 dmg'];
export function titleHtml(st){
const{seed,ascension,settings,history}=st;
const classId=st.classId||'sailor';
const ascBtns=[0,1,2,3,4,5,6,7,8,9,10].map((a)=>`<button class="ab ${a===ascension?'aon':''}" data-asc="${a}" aria-pressed="${a===ascension}" aria-label="Ascension ${a}: ${ASC_DESC[a]}">A${a}</button>`).join('');
const classes=Object.entries(CLASSES).map(([id,c])=>`<button type="button" class="clsc ${id===classId?'clon':''}" data-class="${id}" aria-pressed="${id===classId}" aria-label="${c.name}. ${c.passive} Signature: ${CARDS[c.signature].name}."><span class="clsp">${portraitSvg(c.art,c.hue)}</span><span class="clsn">${c.name}</span><span class="clsv">${c.passive}</span><span class="clsg">Signature: ${CARDS[c.signature].name}</span></button>`).join('');
const hist=history.length?history.map((h)=>`<span class="he">${h.result==='victory'?'★':'✝'} seed ${h.seed} · Act ${h.act} · A${h.asc}</span>`).join(''):'<span class="he">No voyages logged yet.</span>';
return`<div class="tscr"><div class="moon"></div><h1 class="gt">TIDEBOUND</h1><p class="gsub">Endless Voyage. 4 classes. ${PLAYABLE.length} cards. Keyboard-aimed combat.<br>Silence the First Bell — then Sail On into harder voyages.</p><div class="clsr" role="group" aria-label="Choose your class">${classes}</div><div class="ta"><button class="bb pri" id="start-btn">SET SAIL</button><button class="bb" id="daily-btn">Daily seed</button><button class="bb" id="seed-btn">Seed ${seed}</button><span class="scu"><input id="seed-input" type="number" min="0" placeholder="custom seed" aria-label="Custom seed"><button class="bb small" id="seed-use-btn">Use</button></span><button class="bb" id="compendium-btn">Compendium (C)</button></div><div class="tr"><span class="tlab">ASCENSION</span>${ascBtns}<span class="ad">${ASC_DESC[ascension]}</span></div><div class="tr"><button class="ab ${settings.reduced?'aon':''}" id="motion-toggle" aria-pressed="${settings.reduced}">Reduced motion ${settings.reduced?'ON':'OFF'}</button><button class="ab ${settings.bigText?'aon':''}" id="text-toggle" aria-pressed="${settings.bigText}">Larger text ${settings.bigText?'ON':'OFF'}</button></div><div class="how"><div><b>Keyboard:</b> Up/Down or 1–9 select · Left/Right or Tab aim · Enter/Space play · Esc cancel · E end turn · M deck · L ledger · C compendium. Mouse works too.</div><div>Read the <b>intent</b> above every horror. Every third turn a <b>tide surge</b> hits. Combos: <b>Scry</b> away dead draws, <b>Retain</b> answers, <b>Forecast</b> into <b>Momentum</b>, <b>Bank</b> into Storm Surge. Elites carry ◆ modifiers. Beat the First Bell to unlock <b>Endless Voyage</b> (+15% foe HP, +2 damage per voyage).</div></div><div class="hr"><span class="tlab">VOYAGES</span>${hist}</div></div>`;
}
export function mapHtml(run){
const reachable=new Set(reachableFrom(run.map,run.currentId));
const visited=new Set(run.visited);
const pos=(n)=>({x:80+n.x*1120,y:594-n.y*468});
let lines='';
for(const n of run.map.nodes.values()){
for(const nextId of n.next){
const m=run.map.nodes.get(nextId);const a=pos(n);const b=pos(m);
lines+=`<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="ml ${visited.has(n.id)&&visited.has(nextId)?'walked':''}"/>`;
}
}
let nodes='';
const NCLS={elite:'ne',rest:'nr',shop:'ns',event:'nv',treasure:'nt',boss:'nb',battle:''};
for(const n of run.map.nodes.values()){
const p=pos(n);const t=NODE_TYPES[n.type];
const cls=['mn',NCLS[n.type],n.id===run.currentId?'cur':'',visited.has(n.id)?'vis':'',reachable.has(n.id)?'rch':''].join(' ');
const showLabel=n.type==='boss'||n.id===run.currentId||reachable.has(n.id);
const labelText=n.type==='boss'?run.map.bossName:n.id===run.currentId?`${n.name} · ${t.label}`:t.label;
nodes+=`<div class="${cls}" data-node="${n.id}" style="left:${p.x}px;top:${p.y}px" title="${n.name} · ${t.label}" role="button" tabindex="${reachable.has(n.id)?0:-1}" aria-label="${n.name}, ${t.label}${reachable.has(n.id)?', reachable':''}"><span class="ni">${t.icon}</span>${showLabel?`<span class="nl">${labelText}</span>`:''}</div>`;
}
const legend=Object.entries(NODE_TYPES).map(([k,v])=>`<span class="li"><span class="lic">${v.icon}</span> ${k==='boss'?run.map.bossName:v.label}</span>`).join('');
return`${topBarHtml(run)}<div class="ms"><h2 class="st">${run.map.chartName} — Act ${run.act}</h2><p class="sh">${run.currentId===null?'Choose your first isle.':`Choose the next isle. ${run.map.bossName} waits at the top.`}</p><svg class="mls" viewBox="0 0 1280 720">${lines}</svg>${nodes}<div class="mlg">${legend}</div></div>`;
}
const ICLS={attack:'ia',attackMulti:'im',slam:'isl',charge:'ich',block:'ib',buff:'iu',debuff:'idb',summon:'isu'};
function intentHtml(e){
const it=e.intent;
if(!it)return'';
return`<div class="int ${ICLS[it.kind]||''} ${it.kind==='charge'||it.kind==='slam'?'idg':''}"><span class="ii">${intentIcon(it)}</span><span class="il">${intentLabel(it,e.str)}</span></div>`;
}
function enemyHtml(e,ui,aimed=false){
if(!e.alive)return`<div class="eu dead" data-uid="${e.uid}"><div class="eg">✝</div><div class="en">${e.name}</div></div>`;
const mods=(e.mods&&e.mods.length?e.mods:[e.mod]).filter(Boolean).map((m)=>ELITE_MODS[m]);
const modText=mods.length?`, modifiers ${mods.map((m)=>`${m.name}: ${m.desc}`).join('; ')}`:'';
const label=`${e.name}, ${e.hp} of ${e.maxHp} HP${e.elite?', elite':''}${modText}, intent ${e.intent?intentLabel(e.intent,e.str):'none'}${aimed?', aimed':''}`;
return`<div class="eu ${ui.targeting?'tgt':''} ${aimed?'aim':''} ${e.boss?'bu':''}" data-uid="${e.uid}" role="button" tabindex="0" aria-label="${label}">${intentHtml(e)}${mods.map((m)=>`<div class="mb" title="${m.desc}">◆ ${m.name}</div>`).join('')}<div class="ep" style="--hue:${e.hue}">${portraitSvg(e.art,e.hue)}${aimed?'<div class="ret" aria-hidden="true">⌖</div>':''}</div><div class="en">${e.name}${e.elite?' <span class="et">ELITE</span>':''}${aimed?' <span class="at">AIMED</span>':''}</div>${e.boss?`<div class="bp">${bossPhase(e)}</div>`:''}${hpBar(e.hp,e.maxHp)}${chips(e)}</div>`;
}
function tideHtml(c){
const inner=c.surge?`<span class="tot">${c.surge.kind==='high'?'HIGH TIDE — you +1 STR, foes +2 dmg':'LOW TIDE — +1 draw, foes WEAK 1'}</span>`:`<span class="tl">TIDE</span>${[0,1,2].map((i)=>`<span class="td ${i<(c.turn-1)%3?'tf':''}"></span>`).join('')}`;
return`<div class="tm ${c.surge?'ton':''}" title="Every 3rd turn a tide surge hits: HIGH TIDE boosts damage, LOW TIDE draws and weakens">${inner}</div>`;
}
function forecastHtml(c){
if(!c.forecast)return'';
const cards=c.forecast.cards.map((inst,i)=>`<div class="fs">${cardHtml(inst,{mini:true,data:`data-fc-top="${i}"`})}<div class="fb"><button type="button" class="ab" data-fc-top="${i}">Top</button><button type="button" class="ab" data-fc-drop="${i}">Discard</button></div></div>`).join('');
return`<div class="fp" role="group" aria-label="Forecast: choose a card to put on top, or discard one"><div class="ft">FORECAST — top of your deck (keys 1–3: top · X: discard)</div><div class="fr">${cards}</div></div>`;
}
function scryHtml(c){
if(!c.scry)return'';
const cards=c.scry.cards.map((inst,i)=>{
const picked=c.scry.picked.includes(inst.uid);
return`<div class="fs">${cardHtml(inst,{mini:true,extraClass:picked?'spk':'',data:`data-scry-toggle="${i}"`})}<div class="fb"><button type="button" class="ab ${picked?'aon':''}" data-scry-toggle="${i}" aria-pressed="${picked}">${picked?'DISCARD':'Keep'}</button></div></div>`;
}).join('');
return`<div class="fp scp" role="group" aria-label="Scry: choose cards to discard, keep the rest on top in shown order"><div class="ft">SCRY — top of your deck, left first (keys 1–5: toggle discard · Enter: confirm)</div><div class="fr">${cards}</div><button type="button" class="bb pri scf" id="scry-confirm-btn">Confirm Scry</button></div>`;
}
export function combatHtml(run,c,ui){
const p=c.player;
const living=c.enemies.filter((e)=>e.alive);
const aimedUid=ui.targeting&&living.length?living[Math.min(ui.targetIndex||0,living.length-1)].uid:null;
const foes=c.enemies.map((e)=>enemyHtml(e,ui,e.uid===aimedUid)).join('');
const orbs=[];const orbMax=Math.max(c.maxEnergy+c.banked,c.energy);
for(let i=0;i<orbMax;i+=1)orbs.push(`<div class="orb ${i<c.energy?(i>=c.energy-Math.min(c.banked,c.energy)&&c.banked>0?'ob':'of'):'oe'}"></div>`);
const handCards=c.hand.map((inst,i)=>{
const d=cardDef(inst);
const playable=d.xcost?c.energy>=1:costOf(c,inst)<=c.energy;
const mid=(c.hand.length-1)/2;const rot=(i-mid)*4;const lift=Math.abs(i-mid)*5;
return`<div class="hs" style="transform: rotate(${rot}deg) translateY(${lift}px); z-index:${10+i}">${cardHtml(inst,{playable:playable&&c.phase==='player',selected:ui.selectedIndex===i,focused:ui.focusIndex===i,cost:costOf(c,inst),data:`data-hand="${i}"`})}</div>`;
}).join('');
const powerNames={stormheart:'♥ Stormheart',tidepool:'◍ Tidepool',brineheart:'❖ Brineheart',tidecaller:'≋ Tidecaller',ironlung:'✚ Iron Lung',galewind:'≋ Gale Ledger'};
const powers=c.powers.map((pw)=>`<span class="pc">${powerNames[pw.power]||pw.power} ${pw.n}</span>`).join('')+(c.discount>0?`<span class="pc dc">NEXT CARD −${c.discount}</span>`:'')+(c.classId==='gale'?`<span class="pc">CARDS THIS TURN ${c.turnPlays}/3${c.galeDrawn?' ✓':''}</span>`:'');
const node=run.map.nodes.get(run.currentId);
const where=node?(node.type==='boss'?run.map.bossName:`${run.voyage>1?`Voyage ${run.voyage} · `:''}Act ${run.act} · ${node.name} — ${NODE_TYPES[node.type].label}`):'';
const cls=CLASSES[c.classId]||CLASSES.sailor;
return`${topBarHtml({...run,hp:p.hp,maxHp:p.maxHp})}<div class="cscr"><div class="cwhr">${where} · Turn ${c.turn}${c.surge?` · ${c.surge.kind.toUpperCase()} TIDE`:''}</div><div class="bf"><div class="pu" data-uid="player"><div class="pp">${portraitSvg(cls.art,cls.hue)}</div><div class="en">${cls.name}</div>${hpBar(p.hp,p.maxHp)}${chips(p)}${powers?`<div class="pr">${powers}</div>`:''}</div><div class="er">${foes}</div></div>${tideHtml(c)}<div class="gl"></div><div class="pile pd" title="Draw pile"><div class="plc">≋</div><span>${c.drawPile.length}</span></div><div class="pile pdi" title="Discard pile"><div class="plc dim">≋</div><span>${c.discardPile.length}</span></div><div class="ez"><div class="orbs">${orbs.join('')}</div><div class="el">${c.energy} / ${c.maxEnergy} ENERGY${c.bankCap?` · BANK ${c.bankCap}`:''}</div></div><div class="hz">${handCards}</div>${forecastHtml(c)}${scryHtml(c)}<button class="etb" id="end-turn-btn" aria-label="End turn" ${c.phase!=='player'||ui.animating?'disabled':''}>END TURN ▸</button>${ui.targeting?`<div class="thint">⌖ Aiming at ${living[Math.min(ui.targetIndex||0,living.length-1)].name} — ←/→ aim · Enter play · Esc cancel</div>`:''}<div class="tbn" id="turn-banner"></div></div>`;
}
export function rewardHtml(run,reward){
const cards=reward.cards.map((id,i)=>`<div class="rwc">${cardHtml({uid:0,id,upgraded:false},{data:`data-reward="${i}"`})}</div>`).join('');
const relicPanel=reward.relic?`<div class="ro"><div class="roi">${RELICS[reward.relic].icon}</div><div><b>${RELICS[reward.relic].name}</b><br>${RELICS[reward.relic].text}</div><button class="bb pri" id="claim-relic-btn">CLAIM RELIC</button></div>`:'';
const title=reward.actCleared?`ACT ${run.act} CLEARED — ${run.map.bossName} FALLS SILENT`:'Victory on the isle!';
const hint=reward.actCleared?`+${reward.gold} Gold plundered. ${run.act===1?'The Sunken Deep opens below.':'The First Storm gathers above.'} Claim your relic, then descend.`:`+${reward.gold} Gold plundered. Choose a card for your deck, or sail on.`;
return`${topBarHtml(run)}<div class="ps"><h2 class="st">${title}</h2><p class="sh gh">${hint}</p>${relicPanel}<div class="rwr">${cards}</div><button class="bb" id="skip-reward-btn">${reward.actCleared?`Descend to Act ${run.act+1}`:'Skip — sail on'}</button><div class="dsl">YOUR DECK — ${run.deck.length} CARDS</div><div class="ds">${run.deck.map((inst)=>`<div class="stc">${cardHtml(inst,{mini:true})}</div>`).join('')}</div></div>`;
}
export function restHtml(run,upgrading){
if(upgrading){
const cards=run.deck.map((inst)=>`<div class="gc">${cardHtml(inst,{mini:true,playable:!inst.upgraded,data:`data-upgrade="${inst.uid}"`})}</div>`).join('');
return`${topBarHtml(run)}<div class="ps"><h2 class="st">Sharpen a card</h2><p class="sh">Choose a card to upgrade (+). Upgraded cards hit harder and guard better.</p><div class="cg">${cards}</div><button class="bb" id="rest-back-btn">Back</button></div>`;
}
const healAmt=Math.round(run.maxHp*TUNING.restHealFraction);
return`${topBarHtml(run)}<div class="ps"><h2 class="st">A calm shore</h2><p class="sh">The tide is gentle here. Mend your wounds, or sharpen a card for the road ahead.</p><div class="cr"><button class="cc" id="rest-heal-btn"><span class="ci">✚</span><b>Rest</b><span>Heal ${healAmt} HP (${run.hp} → ${Math.min(run.maxHp,run.hp+healAmt)})</span></button><button class="cc" id="rest-upgrade-btn"><span class="ci">⬆</span><b>Upgrade</b><span>Improve one card permanently</span></button></div></div>`;
}
export function shopHtml(run,stock,removing){
if(removing){
const cards=run.deck.map((inst)=>`<div class="gc">${cardHtml(inst,{mini:true,data:`data-remove="${inst.uid}"`})}</div>`).join('');
return`${topBarHtml(run)}<div class="ps"><h2 class="st">Remove a card — ${stock.removePrice} Gold</h2><p class="sh">A leaner deck draws its best cards more often. Each removal raises the price by 25 Gold (this run: ${run.removals} so far).</p><div class="cg">${cards}</div><button class="bb" id="shop-back-btn">Back</button></div>`;
}
const items=stock.cards.map((item,i)=>`<div class="shi">${cardHtml({uid:0,id:item.id,upgraded:false},{playable:!item.sold&&run.gold>=item.price,data:`data-buy="${i}"`})}<div class="prc ${item.sold?'sold':run.gold<item.price?'cant':''}">${item.sold?'SOLD':`◉ ${item.price}`}</div></div>`).join('');
const relicItem=stock.relic?`<div class="shi rli"><div class="rsi">${RELICS[stock.relic.id].icon}</div><b>${RELICS[stock.relic.id].name}</b><span>${RELICS[stock.relic.id].text}</span><button class="bb ${stock.relic.sold||run.gold<stock.relic.price?'':'pri'}" id="buy-relic-btn" ${stock.relic.sold||run.gold<stock.relic.price?'disabled':''}>${stock.relic.sold?'SOLD':`Buy ◉ ${stock.relic.price}`}</button></div>`:'';
return`${topBarHtml(run)}<div class="ps"><h2 class="st">The Gull Market</h2><p class="sh">You carry <b class="gh">◉ ${run.gold} Gold</b>. Spend it before the Bell does.</p><div class="shr">${items}${relicItem}</div><div class="cr"><button class="bb" id="shop-remove-btn" ${run.gold<stock.removePrice?'disabled':''}>Remove a card — ◉ ${stock.removePrice}${run.removals?` (removal #${run.removals+1})`:''}</button><button class="bb pri" id="shop-leave-btn">Sail on</button></div></div>`;
}
export function eventHtml(run,event,result){
if(result)return`${topBarHtml(run)}<div class="ps"><h2 class="st">${event.title}</h2><p class="eb">${result.text}</p><button class="bb pri" id="event-continue-btn">Sail on</button></div>`;
const choices=event.choices.map((c,i)=>`<button class="cc wide" data-event-choice="${i}"><b>${c.label}</b><span>${c.hint}</span></button>`).join('');
return`${topBarHtml(run)}<div class="ps"><h2 class="st">${event.title}</h2><p class="eb">${event.body}</p><div class="cl">${choices}</div></div>`;
}
export function treasureHtml(run,relicId){
const body=relicId?`<div class="ro big"><div class="roi">${RELICS[relicId].icon}</div><div><b>${RELICS[relicId].name}</b><br>${RELICS[relicId].text}</div></div>`:'<p class="eb">The chest holds only salt and 60 Gold. You take the gold.</p>';
return`${topBarHtml(run)}<div class="ps"><h2 class="st">Sunken treasure</h2>${body}<button class="bb pri" id="treasure-claim-btn">${relicId?'Claim relic':'Take the gold'}</button></div>`;
}
export function ledgerRowsHtml(run){
if(run.ledger.length===0)return'<p class="sh">No combats yet. The sea is waiting.</p>';
const rows=run.ledger.map((l)=>`<tr><td>${l.n}</td><td>V${l.voyage||1}·A${l.act}</td><td>${l.foe}${l.mod?` <span class="mb">◆ ${l.mod.toUpperCase()}</span>`:''}</td><td>${l.damageDealt}</td><td>${l.damageTaken}</td><td>${l.cardsPlayed}</td><td>${l.biggestHit}</td><td>${l.turns}</td><td>${l.result==='won'?'WON':'LOST'}</td></tr>`).join('');
return`<table class="lt"><thead><tr><th>#</th><th>Voyage·Act</th><th>Combat</th><th>Dealt</th><th>Taken</th><th>Cards</th><th>Biggest</th><th>Turns</th><th>Result</th></tr></thead><tbody>${rows}</tbody></table>`;
}
export function ledgerOverlayHtml(run){
const totals=run.ledger.reduce((a,l)=>({dealt:a.dealt+l.damageDealt,taken:a.taken+l.damageTaken,cards:a.cards+l.cardsPlayed,biggest:Math.max(a.biggest,l.biggestHit)}),{dealt:0,taken:0,cards:0,biggest:0});
const relics=run.relics.length?run.relics.map((id)=>`<span class="de">${RELICS[id].icon} ${RELICS[id].name}</span>`).join(''):'<span class="de">none yet</span>';
return`<div class="ov" id="ledger-overlay"><div class="ovp"><h2>Voyage ledger — seed ${run.seed} · A${run.ascension} · Voyage ${run.voyage||1} · Act ${run.act}</h2><p class="sh">${run.ledger.length} combats · dealt ${totals.dealt} · taken ${totals.taken} · cards ${totals.cards} · biggest hit ${totals.biggest}</p>${ledgerRowsHtml(run)}<h3>Relics</h3><div class="dl">${relics}</div><button class="bb pri" id="ledger-close-btn">Close (L)</button></div></div>`;
}
export function summaryHtml(run,elapsedSec){
const won=run.outcome==='victory';
const mins=Math.floor(elapsedSec/60);const secs=String(elapsedSec%60).padStart(2,'0');
const counts=new Map();
for(const c of run.deck)counts.set(cardName(c),(counts.get(cardName(c))||0)+1);
const deckList=[...counts.entries()].sort().map(([n,k])=>`<span class="de">${n}${k>1?` ×${k}`:''}</span>`).join('');
const relicList=run.relics.length?run.relics.map((id)=>`<span class="de">${RELICS[id].icon} ${RELICS[id].name}</span>`).join(''):'<span class="de">none</span>';
const stat=(b,s)=>`<div><b>${b}</b><span>${s}</span></div>`;
return`${topBarHtml(run)}<div class="ps sum"><h2 class="st ${won?'vt':'dt'}">${won?'THE FIRST BELL FALLS SILENT':'THE TIDE TAKES ANOTHER'}</h2><p class="sh">${won?`Voyage ${run.voyage||1} complete. End the run here, or Sail On into Voyage ${(run.voyage||1)+1}: foes +15% HP and +2 damage, your deck and relics kept, healed 30%.`:`Your run ended in Voyage ${run.voyage||1}, Act ${run.act} at isle ${run.stats.roomsCleared}. The sea keeps what it catches.`}</p><div class="sg">${stat(`Voyage ${run.voyage||1}`,`voyage reached · A${run.ascension}`)}${stat(run.stats.roomsCleared,'isles cleared')}${stat(run.stats.combatsWon,'combats won')}${stat(run.stats.turnsTotal,'turns taken')}${stat(run.stats.damageDealt,'damage dealt')}${stat(run.stats.damageTaken,'damage taken')}${stat(run.stats.biggestHit,'biggest hit')}${stat(run.stats.cardsPlayed,'cards played')}${stat(run.ledger.length,'ledger entries')}${stat(`${mins}:${secs}`,'time at sea')}${stat(run.deck.length,'cards in deck')}${stat(run.gold,'gold held')}</div><h3>Voyage ledger</h3>${ledgerRowsHtml(run)}<h3>Final deck</h3><div class="dl">${deckList}</div><h3>Relics</h3><div class="dl">${relicList}</div><div class="cr">${won?`<button class="bb pri" id="sail-on-btn">Sail On (Endless) — Voyage ${(run.voyage||1)+1}</button><button class="bb" id="new-run-btn">End Run</button>`:`<button class="bb pri" id="new-run-btn">New run — new seed</button>`}<button class="bb" id="retry-btn">Retry seed ${run.seed}</button></div></div>`;
}
export function deckOverlayHtml(run){
const cards=run.deck.map((inst)=>`<div class="gc">${cardHtml(inst,{mini:true})}</div>`).join('');
return`<div class="ov" id="deck-overlay"><div class="ovp"><h2>Your deck — ${run.deck.length} cards</h2><div class="cg">${cards}</div><button class="bb pri" id="deck-close-btn">Close (M)</button></div></div>`;
}
export const COMP_FILTERS=['All','sailor','witch','captain','gale','Retain','Scry','Forecast','Momentum','Echo','Splash','Thorns','Bank','Poison','Power'];
export function compendiumHtml(seen,filter='All'){
const entries=compendiumEntries(seen,filter);
const seenCount=PLAYABLE.filter((id)=>seen.has(id)).length;
const filters=COMP_FILTERS.map((f)=>{
const label=CLASSES[f]?CLASSES[f].name:f;
return`<button type="button" class="ab ${f===filter?'aon':''}" data-comp-filter="${f}" aria-pressed="${f===filter}">${label}</button>`;
}).join('');
const cards=entries.map((e)=>{
if(!e.seen)return`<div class="gc"><div class="card mini tskl lkc" aria-label="Locked card, not yet encountered"><div class="cco">?</div><div class="cn">???</div><div class="ca">${motifSvg('fog')}</div><div class="cty">LOCKED</div><div class="ctx">Not yet encountered. Find it in a reward, shop, or event.</div></div></div>`;
return`<div class="gc">${cardHtml({uid:0,id:e.id,upgraded:false},{mini:true})}</div>`;
}).join('');
return`<div class="ov" id="compendium-overlay"><div class="ovp cpp"><h2>Card compendium — ${PLAYABLE.length} cards · ${seenCount} seen</h2><p class="sh">Every playable card, from the card table. Filter by class or mechanic; unseen cards stay locked.</p><div class="cpf" role="group" aria-label="Compendium filters">${filters}</div><div class="cg cpg">${cards}</div><button class="bb pri" id="compendium-close-btn">Close (C)</button></div></div>`;
}
