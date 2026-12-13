// Rendering: DOM for every screen; all art is inline SVG drawn here.
import{cardDef,cardName,CARDS,CLASSES}from'./cards.js';
import{intentLabel,intentIcon,bossPhase,ELITE_MODS}from'./enemies.js';
import{NODE_TYPES,reachableFrom}from'./mapgen.js';
import{RELICS}from'./relics.js';
import{TUNING}from'./config.js';
import{costOf}from'./combat.js';
function portraitSvg(art,hue){
const dark='#0a1626';
const body={
sailor:`<path d="M80 14 L124 60 L112 142 L48 142 L36 60 Z" fill="${hue}"/><path d="M48 142 L112 142 L104 118 L56 118 Z" fill="${dark}" opacity="0.35"/><circle cx="80" cy="50" r="18" fill="#f2d492"/><path d="M48 42 Q80 16 112 42 L102 26 Q80 10 58 26 Z" fill="${dark}"/><path d="M62 70 L98 70 L92 84 L68 84 Z" fill="#ff6b5e"/><circle cx="122" cy="98" r="17" fill="#ffc53d" opacity="0.3"/><rect x="114" y="86" width="17" height="24" rx="3" fill="#ffc53d"/><circle cx="122" cy="98" r="5" fill="#fff3c4"/><path d="M112 92 L100 84" stroke="${hue}" stroke-width="9" stroke-linecap="round"/>`,
witch:`<path d="M80 8 L118 58 L104 142 L56 142 L42 58 Z" fill="${hue}"/><path d="M38 58 L80 16 L122 58 Q80 44 38 58 Z" fill="${dark}"/><circle cx="80" cy="66" r="16" fill="#d9f0c9"/><circle cx="74" cy="64" r="3" fill="${dark}"/><circle cx="86" cy="64" r="3" fill="${dark}"/><path d="M74 76 Q80 80 86 76" stroke="${dark}" stroke-width="3" fill="none"/><circle cx="80" cy="40" r="6" fill="#6fe08a"/><path d="M56 142 L104 142 L98 116 L62 116 Z" fill="${dark}" opacity="0.35"/><path d="M104 100 L124 84" stroke="${hue}" stroke-width="8" stroke-linecap="round"/><circle cx="128" cy="80" r="7" fill="#6fe08a"/>`,
ironcap:`<path d="M44 142 L52 86 L108 86 L116 142 Z" fill="#7a4a21"/><circle cx="80" cy="58" r="19" fill="#e8c39a"/><path d="M48 48 Q80 22 112 48 L104 32 Q80 20 56 32 Z" fill="#5a6b7a"/><circle cx="80" cy="32" r="6" fill="#ffc53d"/><circle cx="73" cy="56" r="3.5" fill="${dark}"/><circle cx="87" cy="56" r="3.5" fill="${dark}"/><path d="M72 70 L88 70" stroke="${dark}" stroke-width="3"/><path d="M52 98 L108 98" stroke="#ffc53d" stroke-width="5"/><path d="M110 96 L128 78" stroke="#5a6b7a" stroke-width="8" stroke-linecap="round"/>`,
gull:`<ellipse cx="80" cy="92" rx="42" ry="34" fill="${hue}"/><path d="M40 84 Q10 58 6 34 Q34 40 52 66 Z" fill="${hue}"/><path d="M120 84 Q150 58 154 34 Q126 40 108 66 Z" fill="${hue}"/><circle cx="80" cy="52" r="20" fill="${hue}"/><path d="M80 62 L66 86 L94 86 Z" fill="#ff9f43"/><circle cx="72" cy="48" r="4" fill="${dark}"/><circle cx="88" cy="48" r="4" fill="${dark}"/>`,
brute:`<path d="M30 140 L36 70 Q80 30 124 70 L130 140 Z" fill="${hue}"/><circle cx="58" cy="66" r="10" fill="#8a6d3b"/><circle cx="100" cy="58" r="8" fill="#8a6d3b"/><circle cx="82" cy="84" r="7" fill="#8a6d3b"/><circle cx="66" cy="102" r="5" fill="${dark}"/><circle cx="94" cy="102" r="5" fill="${dark}"/><path d="M62 122 Q80 112 98 122" stroke="${dark}" stroke-width="5" fill="none"/><path d="M28 96 L8 118 M132 96 L152 118" stroke="${hue}" stroke-width="12" stroke-linecap="round"/>`,
siren:`<path d="M80 24 Q116 44 110 92 Q128 120 104 142 Q92 118 80 128 Q68 118 56 142 Q32 120 50 92 Q44 44 80 24 Z" fill="${hue}"/><circle cx="80" cy="56" r="16" fill="#eaf7ff"/><path d="M62 40 Q80 26 98 40 Q90 30 80 32 Q70 30 62 40" fill="${dark}"/><circle cx="74" cy="54" r="3" fill="${dark}"/><circle cx="86" cy="54" r="3" fill="${dark}"/><path d="M72 68 Q80 74 88 68" stroke="${dark}" stroke-width="3" fill="none"/>`,
eel:`<path d="M30 130 Q30 70 80 66 Q130 62 126 34" stroke="${hue}" stroke-width="26" fill="none" stroke-linecap="round"/><circle cx="126" cy="32" r="17" fill="${hue}"/><circle cx="121" cy="28" r="4" fill="${dark}"/><path d="M116 42 L124 50 L132 42" stroke="#fff" stroke-width="3" fill="none"/><path d="M44 96 L30 84 M58 76 L46 62" stroke="${hue}" stroke-width="7" stroke-linecap="round"/>`,
wraith:`<path d="M80 16 Q122 30 118 84 L126 140 L104 124 L88 142 L72 124 L56 142 L40 124 L34 140 L42 84 Q38 30 80 16 Z" fill="${hue}" opacity="0.92"/><ellipse cx="66" cy="66" rx="7" ry="11" fill="${dark}"/><ellipse cx="94" cy="66" rx="7" ry="11" fill="${dark}"/><ellipse cx="80" cy="92" rx="8" ry="13" fill="${dark}"/>`,
crab:`<ellipse cx="80" cy="98" rx="46" ry="30" fill="${hue}"/><circle cx="34" cy="58" r="19" fill="${hue}"/><circle cx="126" cy="58" r="19" fill="${hue}"/><path d="M34 44 L26 28 M126 44 L134 28" stroke="${hue}" stroke-width="9" stroke-linecap="round"/><path d="M48 78 L62 60 M112 78 L98 60" stroke="${dark}" stroke-width="5"/><circle cx="68" cy="92" r="5" fill="${dark}"/><circle cx="92" cy="92" r="5" fill="${dark}"/><path d="M40 122 L22 138 M60 128 L50 144 M120 122 L138 138 M100 128 L110 144" stroke="${hue}" stroke-width="7" stroke-linecap="round"/>`,
lurker:`<ellipse cx="76" cy="96" rx="48" ry="36" fill="${hue}"/><path d="M116 96 L148 70 L148 122 Z" fill="${hue}"/><path d="M66 62 Q60 30 92 22" stroke="${dark}" stroke-width="5" fill="none"/><circle cx="96" cy="22" r="10" fill="#fff3c4"/><circle cx="96" cy="22" r="16" fill="#ffc53d" opacity="0.35"/><path d="M34 104 L46 96 L52 106 L60 96 L66 106" stroke="#fff" stroke-width="3" fill="none"/><circle cx="58" cy="84" r="5" fill="${dark}"/>`,
captain:`<path d="M44 140 L52 84 L108 84 L116 140 Z" fill="#3a2b4f"/><circle cx="80" cy="58" r="20" fill="#e8dcc3"/><path d="M46 46 Q80 20 114 46 L106 34 Q80 22 54 34 Z" fill="${dark}"/><circle cx="80" cy="30" r="7" fill="${hue}"/><circle cx="72" cy="56" r="4" fill="${dark}"/><circle cx="88" cy="56" r="4" fill="${dark}"/><path d="M68 72 L92 72 M74 72 L74 80 M82 72 L82 80 M90 72 L90 80" stroke="${dark}" stroke-width="3"/><path d="M52 96 L108 96" stroke="${hue}" stroke-width="6"/>`,
mother:`<ellipse cx="80" cy="78" rx="44" ry="38" fill="${hue}"/><path d="M44 106 Q30 130 18 126 M62 112 Q56 138 44 140 M98 112 Q104 138 116 140 M116 106 Q130 130 142 126" stroke="${hue}" stroke-width="10" fill="none" stroke-linecap="round"/><circle cx="64" cy="70" r="6" fill="${dark}"/><circle cx="96" cy="70" r="6" fill="${dark}"/><path d="M64 92 Q80 102 96 92" stroke="${dark}" stroke-width="4" fill="none"/><circle cx="80" cy="52" r="7" fill="#ffd93d"/>`,
bell:`<path d="M80 14 L80 30 M58 30 Q80 20 102 30 L108 96 Q112 116 128 122 L32 122 Q48 116 52 96 Z" fill="${hue}"/><rect x="28" y="122" width="104" height="10" rx="4" fill="#9a7b24"/><circle cx="80" cy="140" r="9" fill="#9a7b24"/><path d="M66 44 L76 66 L68 84 M96 50 L88 72" stroke="${dark}" stroke-width="3" fill="none" opacity="0.55"/><circle cx="80" cy="78" r="11" fill="${dark}"/><circle cx="80" cy="78" r="5" fill="#ff4757"/>`,
minnow:`<path d="M20 80 Q60 44 108 80 Q60 116 20 80 Z" fill="${hue}"/><path d="M108 80 L140 56 L140 104 Z" fill="${hue}"/><circle cx="44" cy="74" r="5" fill="${dark}"/><path d="M30 90 L42 84 L48 92" stroke="#fff" stroke-width="3" fill="none"/>`,
jelly:`<path d="M36 78 Q36 30 80 28 Q124 30 124 78 Q108 66 96 78 Q84 90 72 78 Q58 66 44 78 Q40 84 36 78 Z" fill="${hue}" opacity="0.85"/><path d="M52 84 Q48 112 54 134 M80 88 Q80 116 76 140 M108 84 Q112 112 106 134" stroke="${hue}" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="66" cy="56" r="5" fill="${dark}"/><circle cx="94" cy="56" r="5" fill="${dark}"/><circle cx="80" cy="44" r="6" fill="#fff" opacity="0.6"/>`,
knight:`<path d="M52 142 L56 84 L104 84 L108 142 Z" fill="#5a4632"/><path d="M58 84 L58 44 Q80 26 102 44 L102 84 Z" fill="${hue}"/><path d="M58 62 L102 62" stroke="${dark}" stroke-width="6"/><circle cx="70" cy="52" r="4" fill="${dark}"/><circle cx="90" cy="52" r="4" fill="${dark}"/><path d="M80 26 L80 12 M68 16 Q80 6 92 16" stroke="${hue}" stroke-width="6" fill="none"/><path d="M118 60 L128 118 M112 74 L134 74" stroke="#c9d6df" stroke-width="7" stroke-linecap="round"/><circle cx="80" cy="106" r="9" fill="#8a6d3b"/>`,
choir:`<path d="M30 108 Q30 62 52 54 Q74 62 74 108 Z M86 108 Q86 62 108 54 Q130 62 130 108 Z M58 92 Q58 40 80 32 Q102 40 102 92 Z" fill="${hue}"/><rect x="24" y="108" width="112" height="9" rx="4" fill="#5a4a8a"/><circle cx="52" cy="84" r="5" fill="${dark}"/><circle cx="108" cy="84" r="5" fill="${dark}"/><circle cx="80" cy="64" r="7" fill="${dark}"/><circle cx="80" cy="64" r="3" fill="#ff4757"/><path d="M40 126 Q52 118 64 126 M96 126 Q108 118 120 126" stroke="#fff" stroke-width="3" fill="none" opacity="0.7"/>`,
bellwraith:`<path d="M80 14 Q120 28 116 80 L124 138 L102 122 L88 140 L72 122 L56 140 L42 122 L36 138 L44 80 Q40 28 80 14 Z" fill="${hue}" opacity="0.92"/><ellipse cx="66" cy="62" rx="6" ry="10" fill="${dark}"/><ellipse cx="94" cy="62" rx="6" ry="10" fill="${dark}"/><path d="M58 36 Q80 26 102 36 L100 48 Q80 40 60 48 Z" fill="#9a7b24"/><circle cx="80" cy="88" r="7" fill="${dark}"/>`,
stormhound:`<path d="M36 110 Q44 64 84 58 Q120 54 126 82 L142 90 L130 104 Q104 118 76 112 Q48 120 36 110 Z" fill="${hue}"/><circle cx="112" cy="82" r="4.5" fill="${dark}"/><path d="M64 60 L56 34 M92 56 L92 30" stroke="${hue}" stroke-width="8" stroke-linecap="round"/><path d="M52 118 L46 140 M104 116 L110 140" stroke="${hue}" stroke-width="8" stroke-linecap="round"/><path d="M120 96 L128 104 L120 108" stroke="#fff" stroke-width="3" fill="none"/>`,
gilded:`<path d="M52 142 L56 84 L104 84 L108 142 Z" fill="#8a6d1f"/><path d="M58 84 L58 44 Q80 26 102 44 L102 84 Z" fill="${hue}"/><path d="M58 62 L102 62" stroke="${dark}" stroke-width="6"/><circle cx="70" cy="52" r="4" fill="${dark}"/><circle cx="90" cy="52" r="4" fill="${dark}"/><path d="M80 26 L80 10 M66 14 Q80 4 94 14" stroke="${hue}" stroke-width="6" fill="none"/><circle cx="80" cy="104" r="10" fill="#ffe9a3"/><path d="M118 58 L130 120 M110 72 L136 72" stroke="#ffe9a3" stroke-width="7" stroke-linecap="round"/>`,
hexsiren:`<path d="M80 24 Q116 44 110 92 Q128 120 104 142 Q92 118 80 128 Q68 118 56 142 Q32 120 50 92 Q44 44 80 24 Z" fill="${hue}"/><circle cx="80" cy="56" r="16" fill="#eaffea"/><path d="M58 38 Q80 22 102 38 Q92 28 80 30 Q68 28 58 38" fill="${dark}"/><circle cx="74" cy="54" r="3" fill="${dark}"/><circle cx="86" cy="54" r="3" fill="${dark}"/><ellipse cx="80" cy="68" rx="5" ry="7" fill="${dark}"/><circle cx="60" cy="96" r="5" fill="#6fe08a"/><circle cx="100" cy="104" r="4" fill="#6fe08a"/>`,
firstbell:`<path d="M80 8 L80 26 M52 26 Q80 14 108 26 L116 98 Q120 120 138 128 L22 128 Q40 120 44 98 Z" fill="${hue}"/><rect x="18" y="128" width="124" height="11" rx="4" fill="#9a7b24"/><circle cx="80" cy="146" r="10" fill="#9a7b24"/><circle cx="80" cy="14" r="8" fill="#d4af37"/><path d="M62 46 L74 70 L64 90 M100 52 L90 76" stroke="${dark}" stroke-width="3" fill="none" opacity="0.5"/><circle cx="68" cy="64" r="4" fill="${dark}"/><circle cx="92" cy="64" r="4" fill="${dark}"/><circle cx="80" cy="96" r="12" fill="${dark}"/><circle cx="80" cy="96" r="5" fill="#ff4757"/><path d="M28 70 Q16 88 24 106 M132 70 Q144 88 136 106" stroke="${hue}" stroke-width="5" fill="none"/>`,
};
return`<svg viewBox="0 0 160 160" class="portrait" aria-hidden="true">${body[art]||body.minnow}</svg>`;
}
const MOTIFS={
harpoon:'<path d="M14 44 L42 12 M42 12 L34 14 M42 12 L40 20 M14 44 L20 38" stroke-width="4"/>',
shield:'<path d="M28 8 L46 14 L46 30 Q46 44 28 50 Q10 44 10 30 L10 14 Z" stroke-width="4"/>',
wave:'<path d="M6 36 Q18 22 30 36 Q42 50 54 36 M6 22 Q18 8 30 22" stroke-width="4"/>',
ward:'<circle cx="28" cy="28" r="16" stroke-width="4"/><path d="M28 6 L28 14 M28 42 L28 50 M6 28 L14 28 M42 28 L50 28" stroke-width="4"/>',
spiral:'<path d="M28 28 m-4 0 a4 4 0 1 1 8 0 a9 9 0 1 1 -18 0 a15 15 0 1 1 30 0" stroke-width="4"/>',
shell:'<path d="M28 10 Q48 22 44 42 L12 42 Q8 22 28 10 Z M28 14 L28 42 M18 20 L22 42 M38 20 L34 42" stroke-width="3.5"/>',
hook:'<path d="M36 6 L36 34 Q36 48 24 48 Q12 48 12 36 M36 6 L28 14" stroke-width="4"/>',
gust:'<path d="M8 22 H38 Q48 22 46 14 M6 34 H44 Q54 34 50 44 M10 46 H30" stroke-width="4"/>',
net:'<path d="M10 10 L46 10 L40 46 L16 46 Z M18 10 L22 46 M28 10 L28 46 M38 10 L34 46 M12 22 L44 22 M14 34 L42 34" stroke-width="3"/>',
flask:'<path d="M24 6 H32 M26 6 L26 18 L14 40 Q12 48 20 48 L36 48 Q44 48 42 40 L30 18 L30 6 M18 34 H38" stroke-width="3.5"/>',
feather:'<path d="M44 8 Q16 14 12 44 M44 8 Q46 30 24 40 M12 44 L20 36" stroke-width="3.5"/>',
lantern:'<rect x="18" y="16" width="20" height="26" rx="3" stroke-width="3.5"/><path d="M24 16 Q28 8 32 16 M28 24 L28 34" stroke-width="3.5"/><circle cx="28" cy="30" r="4" fill="currentColor"/>',
keel:'<path d="M8 16 L48 16 L40 34 L16 34 Z M28 34 L28 48" stroke-width="4"/>',
wall:'<path d="M8 48 L8 20 L18 20 L18 12 L28 12 L28 20 L38 20 L38 12 L48 12 L48 48" stroke-width="3.5"/>',
wind:'<path d="M6 20 H34 Q44 20 42 12 M4 32 H46 M8 44 H30 Q38 44 36 50" stroke-width="4"/>',
venom:'<circle cx="20" cy="36" r="8" stroke-width="3.5"/><circle cx="38" cy="24" r="6" stroke-width="3.5"/><circle cx="34" cy="42" r="5" stroke-width="3.5"/>',
current:'<path d="M8 18 Q20 10 30 18 Q40 26 50 16 M8 34 Q20 26 30 34 Q40 42 50 32" stroke-width="4"/>',
anchor:'<circle cx="28" cy="12" r="5" stroke-width="3.5"/><path d="M28 17 L28 44 M14 26 H42 M12 36 Q14 48 28 48 Q42 48 44 36 M12 36 L8 42 M44 36 L48 42" stroke-width="3.5"/>',
volley:'<path d="M10 48 L26 10 M22 48 L34 12 M34 48 L44 16" stroke-width="3.5"/>',
fog:'<path d="M8 20 H48 M14 30 H42 M8 40 H48" stroke-width="4" stroke-linecap="round"/>',
rip:'<path d="M28 6 L16 28 H26 L20 50 L42 24 H30 Z" stroke-width="3.5"/>',
glass:'<path d="M10 44 Q28 20 46 44 M14 44 H42 M28 14 L28 22" stroke-width="3.5"/>',
maelstrom:'<path d="M28 8 Q48 16 44 32 Q40 46 24 46 Q10 46 12 32 Q14 20 28 22 Q38 24 36 32" stroke-width="4"/>',
bite:'<path d="M8 18 Q28 6 48 18 L42 30 L34 20 L26 30 L18 20 L12 30 Z M12 40 Q28 48 44 40" stroke-width="3.5"/>',
heart:'<path d="M28 46 Q8 30 12 16 Q16 6 28 14 Q40 6 44 16 Q48 30 28 46 Z" stroke-width="3.5"/>',
pool:'<ellipse cx="28" cy="36" rx="20" ry="9" stroke-width="3.5"/><path d="M16 30 Q20 16 28 14 Q36 16 40 30" stroke-width="3.5"/>',
brineheart:'<path d="M28 46 Q8 30 12 16 Q16 6 28 14 Q40 6 44 16 Q48 30 28 46 Z M20 30 Q24 26 28 30 Q32 34 36 30" stroke-width="3.5"/>',
momentum:'<path d="M8 40 Q20 16 36 24 Q46 29 50 14 M50 14 L40 16 M50 14 L48 24" stroke-width="4"/><circle cx="10" cy="44" r="3" fill="currentColor"/>',
echo:'<circle cx="20" cy="28" r="6" stroke-width="3.5"/><path d="M32 16 Q42 28 32 40 M42 10 Q56 28 42 46" stroke-width="3.5"/>',
splash:'<path d="M28 46 Q14 34 22 22 Q26 16 28 8 Q30 16 34 22 Q42 34 28 46 Z" stroke-width="3.5"/><circle cx="12" cy="20" r="3" fill="currentColor"/><circle cx="46" cy="16" r="3" fill="currentColor"/>',
forecast:'<circle cx="28" cy="28" r="9" stroke-width="3.5"/><path d="M28 6 L28 14 M28 42 L28 50 M6 28 L14 28 M42 28 L50 28" stroke-width="3.5"/><circle cx="28" cy="28" r="2.5" fill="currentColor"/>',
thorn:'<path d="M28 50 L28 14 M28 30 L16 20 M28 38 L42 28 M28 22 L38 14" stroke-width="3.5"/><path d="M16 20 L12 12 L22 14 M42 28 L50 24 L44 34 M38 14 L44 6 L46 16" stroke-width="3"/>',
bank:'<path d="M28 6 L50 18 L6 18 Z M12 24 L12 42 M28 24 L28 42 M44 24 L44 42 M6 48 L50 48" stroke-width="3.5"/>',
};
function motifSvg(motif){return`<svg viewBox="0 0 56 56" class="motif" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${MOTIFS[motif]||MOTIFS.wave}</svg>`;}
const KEYWORDS=['Vulnerable','Weak','Poison','Block','Strength','Exhaust','Energy','POWER','ALL','Retain','Ethereal','Unplayable','Momentum','Echo','Splash','Forecast','Thorns','Bank'];
function highlight(text){let out=text;for(const kw of KEYWORDS)out=out.split(kw).join(`<b>${kw}</b>`);return out;}
export function cardHtml(inst,opts={}){
const def=cardDef(inst);
const cls=['card',`type-${def.type}`,`rarity-${def.rarity}`,opts.playable===false?'unplayable':'',opts.selected?'selected':'',opts.focused?'kb-focus':'',opts.mini?'mini':'',opts.extraClass||''].join(' ');
const data=opts.data||'';
const cost=opts.cost!==undefined?opts.cost:def.cost;
const label=`${cardName(inst)}, cost ${cost}, ${def.type}. ${def.text}`;
return`<div class="${cls}" ${data} role="button" tabindex="${data?0:-1}" aria-label="${label}" aria-pressed="${opts.selected?'true':'false'}"><div class="card-cost">${cost}</div><div class="card-name">${cardName(inst)}</div><div class="card-art">${motifSvg(def.motif)}</div><div class="card-type">${def.type.toUpperCase()}</div><div class="card-text">${highlight(def.text)}</div><div class="card-rarity-gem"></div></div>`;
}
function hpBar(hp,maxHp,cls=''){
const pct=Math.max(0,Math.min(100,(hp/maxHp)*100));
const tone=pct>50?'hp-good':pct>25?'hp-mid':'hp-low';
return`<div class="hpbar ${cls}"><div class="hpfill ${tone}" style="width:${pct}%"></div><span class="hptext">${hp} / ${maxHp}</span></div>`;
}
function statusChips(u){
const chips=[];
if(u.block>0)chips.push(`<span class="chip chip-block">⛨ BLOCK ${u.block}</span>`);
if(u.str>0)chips.push(`<span class="chip chip-str">STR +${u.str}</span>`);
if(u.vuln>0)chips.push(`<span class="chip chip-vuln">VULN ${u.vuln}</span>`);
if(u.weak>0)chips.push(`<span class="chip chip-weak">WEAK ${u.weak}</span>`);
if(u.poison>0)chips.push(`<span class="chip chip-poison">POISON ${u.poison}</span>`);
if(u.thorns>0)chips.push(`<span class="chip chip-thorns">THORNS ${u.thorns}</span>`);
return chips.length?`<div class="chips">${chips.join('')}</div>`:'';
}
export function topBarHtml(run,opts={}){
const rowNow=run.currentId&&run.map.nodes.get(run.currentId)?run.map.nodes.get(run.currentId).row+1:0;
const cls=CLASSES[run.classId]||CLASSES.sailor;
const relics=run.relics.map((id)=>`<span class="relic-icon" title="${RELICS[id].name}: ${RELICS[id].text}">${RELICS[id].icon}</span>`).join('');
return`<div class="topbar"><div class="logo">TIDEBOUND</div><span class="class-chip" title="${cls.passive}"><span class="class-chip-art">${portraitSvg(cls.art,cls.hue)}</span>${cls.name}</span><div class="top-hp">${hpBar(run.hp,run.maxHp,'top')}</div><div class="top-stat gold-stat" title="Gold">◉ ${run.gold}</div><button class="top-stat deck-btn" id="deck-btn" title="View deck (M)" aria-label="View deck, ${run.deck.length} cards">DECK ${run.deck.length}</button><button class="top-stat deck-btn" id="ledger-btn" title="Voyage ledger (L)" aria-label="Open voyage ledger">LEDGER</button><div class="top-stat" title="Chart progress">ACT ${run.act||1} · ISLE ${rowNow} / ${TUNING.mapRows+1}${run.ascension?` · A${run.ascension}`:''}</div><div class="top-relics">${relics||'<span class="relic-none">no relics yet</span>'}</div><div class="top-seed">seed ${run.seed}</div></div>`;
}
export function titleHtml(state){
const{seed,ascension,settings,history}=state;
const classId=state.classId||'sailor';
const ascBtns=[0,1,2,3,4,5].map((a)=>`<button class="asc-btn ${a===ascension?'asc-on':''}" data-asc="${a}" aria-pressed="${a===ascension}" aria-label="Ascension ${a}">${a===0?'A0':`A${a}`}</button>`).join('');
const classes=Object.entries(CLASSES).map(([id,c])=>`<button type="button" class="class-card ${id===classId?'class-on':''}" data-class="${id}" aria-pressed="${id===classId}" aria-label="${c.name}. ${c.passive} Signature: ${CARDS[c.signature].name}."><span class="class-portrait">${portraitSvg(c.art,c.hue)}</span><span class="class-name">${c.name}</span><span class="class-passive">${c.passive}</span><span class="class-sig">Signature: ${CARDS[c.signature].name}</span></button>`).join('');
const hist=history.length?history.map((h)=>`<span class="hist-entry">${h.result==='victory'?'★':'✝'} seed ${h.seed} · Act ${h.act} · A${h.asc}</span>`).join(''):'<span class="hist-entry">No voyages logged yet.</span>';
return`<div class="title-screen"><div class="moon"></div><h1 class="game-title">TIDEBOUND</h1><p class="game-sub">Three acts. 3 classes. 64 cards. Keyboard-aimed combat.<br>Silence the Drowned Bell and the Sunken Choir — then face the First Bell.</p><div class="class-row" role="group" aria-label="Choose your class">${classes}</div><div class="title-actions"><button class="big-btn primary" id="start-btn">SET SAIL</button><button class="big-btn" id="daily-btn">Daily seed</button><button class="big-btn" id="seed-btn">Seed ${seed}</button><span class="seed-custom"><input id="seed-input" type="number" min="0" placeholder="custom seed" aria-label="Custom seed"><button class="big-btn small" id="seed-use-btn">Use</button></span></div><div class="title-row"><span class="title-row-label">ASCENSION</span>${ascBtns}<span class="asc-desc">${['A0: the chart as charted','A1: foes +10% HP','A2: + curse card','A3: rest heals less','A4: foes +1 damage','A5: tougher foes, no gold'][ascension]}</span></div><div class="title-row"><button class="asc-btn ${settings.reduced?'asc-on':''}" id="motion-toggle" aria-pressed="${settings.reduced}">Reduced motion ${settings.reduced?'ON':'OFF'}</button><button class="asc-btn ${settings.bigText?'asc-on':''}" id="text-toggle" aria-pressed="${settings.bigText}">Larger text ${settings.bigText?'ON':'OFF'}</button></div><div class="howto"><div><b>Keyboard:</b> Up/Down or 1–9 select a card · Left/Right or Tab aim the reticle · Enter/Space play · Esc cancel · E end turn · M deck · L ledger. Mouse works too.</div><div>Read the <b>intent</b> above every horror. Every third turn a <b>tide surge</b> hits: HIGH TIDE boosts damage both ways, LOW TIDE draws and weakens foes. Build combos: <b>Forecast</b> into <b>Momentum</b>, big attacks into <b>Echo</b>, <b>Bank</b> into Storm Surge. Elites carry a ◆ modifier — Armored, Frenzied, Thorny, Regenerating or Swift.</div></div><div class="history-row"><span class="title-row-label">VOYAGES</span>${hist}</div></div>`;
}
export function mapHtml(run){
const reachable=new Set(reachableFrom(run.map,run.currentId));
const visited=new Set(run.visited);
const pos=(n)=>({x:80+n.x*1120,y:594-n.y*468});
let lines='';
for(const n of run.map.nodes.values()){
for(const nextId of n.next){
const m=run.map.nodes.get(nextId);const a=pos(n);const b=pos(m);
const walked=visited.has(n.id)&&visited.has(nextId);
lines+=`<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="map-line ${walked?'walked':''}"/>`;
}
}
let nodes='';
for(const n of run.map.nodes.values()){
const p=pos(n);const t=NODE_TYPES[n.type];
const cls=['map-node',`node-${n.type}`,n.id===run.currentId?'current':'',visited.has(n.id)?'visited':'',reachable.has(n.id)?'reachable':''].join(' ');
const showLabel=n.type==='boss'||n.id===run.currentId||reachable.has(n.id);
const labelText=n.type==='boss'?run.map.bossName:n.id===run.currentId?`${n.name} · ${t.label}`:t.label;
nodes+=`<div class="${cls}" data-node="${n.id}" style="left:${p.x}px;top:${p.y}px" title="${n.name} · ${t.label}" role="button" tabindex="${reachable.has(n.id)?0:-1}" aria-label="${n.name}, ${t.label}${reachable.has(n.id)?', reachable':''}"><span class="node-icon">${t.icon}</span>${showLabel?`<span class="node-label">${labelText}</span>`:''}</div>`;
}
const legend=Object.entries(NODE_TYPES).map(([k,v])=>`<span class="legend-item node-${k}"><span class="legend-icon">${v.icon}</span> ${k==='boss'?run.map.bossName:v.label}</span>`).join('');
return`${topBarHtml(run)}<div class="map-screen"><h2 class="screen-title">${run.map.chartName} — Act ${run.act}</h2><p class="screen-hint">${run.currentId===null?'Choose your first isle.':`Choose the next isle. ${run.map.bossName} waits at the top.`}</p><svg class="map-lines" viewBox="0 0 1280 720">${lines}</svg>${nodes}<div class="map-legend">${legend}</div></div>`;
}
function intentHtml(enemy){
const intent=enemy.intent;
if(!intent)return'';
const danger=intent.kind==='charge'||intent.kind==='slam'?'intent-danger':'';
return`<div class="intent intent-${intent.kind} ${danger}"><span class="intent-icon">${intentIcon(intent)}</span><span class="intent-label">${intentLabel(intent,enemy.str)}</span></div>`;
}
function enemyHtml(enemy,ui,aimed=false){
if(!enemy.alive)return`<div class="enemy-unit dead" data-uid="${enemy.uid}"><div class="enemy-grave">✝</div><div class="enemy-name">${enemy.name}</div></div>`;
const targetable=ui.targeting?'targetable':'';
const mod=enemy.mod?ELITE_MODS[enemy.mod]:null;
const label=`${enemy.name}, ${enemy.hp} of ${enemy.maxHp} HP${enemy.elite?', elite':''}${mod?`, modifier ${mod.name}: ${mod.desc}`:''}, intent ${enemy.intent?intentLabel(enemy.intent,enemy.str):'none'}${aimed?', aimed':''}`;
return`<div class="enemy-unit ${targetable} ${aimed?'aimed':''} ${enemy.boss?'boss-unit':''}" data-uid="${enemy.uid}" role="button" tabindex="0" aria-label="${label}">${intentHtml(enemy)}${mod?`<div class="mod-badge" title="${mod.desc}">◆ ${mod.name}</div>`:''}<div class="enemy-portrait" style="--hue:${enemy.hue}">${portraitSvg(enemy.art,enemy.hue)}${aimed?'<div class="reticle" aria-hidden="true">⌖</div>':''}</div><div class="enemy-name">${enemy.name}${enemy.elite?' <span class="elite-tag">ELITE</span>':''}${aimed?' <span class="aim-tag">AIMED</span>':''}</div>${enemy.boss?`<div class="boss-phase">${bossPhase(enemy)}</div>`:''}${hpBar(enemy.hp,enemy.maxHp)}${statusChips(enemy)}</div>`;
}
function tideMeterHtml(combat){
const inner=combat.surge?`<span class="tide-on-text">${combat.surge.kind==='high'?'HIGH TIDE — you +1 STR, foes +2 dmg':'LOW TIDE — +1 draw, foes WEAK 1'}</span>`:`<span class="tide-label">TIDE</span>${[0,1,2].map((i)=>`<span class="tide-dot ${i<(combat.turn-1)%3?'tide-filled':''}"></span>`).join('')}`;
return`<div class="tide-meter ${combat.surge?'tide-on':''}" title="Every 3rd turn a tide surge hits: HIGH TIDE boosts damage, LOW TIDE draws and weakens">${inner}</div>`;
}
function forecastHtml(combat){
if(!combat.forecast)return'';
const cards=combat.forecast.cards.map((inst,i)=>`<div class="forecast-slot">${cardHtml(inst,{mini:true,data:`data-fc-top="${i}"`})}<div class="forecast-btns"><button type="button" class="asc-btn" data-fc-top="${i}">Top</button><button type="button" class="asc-btn" data-fc-drop="${i}">Discard</button></div></div>`).join('');
return`<div class="forecast-panel" role="group" aria-label="Forecast: choose a card to put on top, or discard one"><div class="forecast-title">FORECAST — top of your deck (keys 1–3: top · X: discard)</div><div class="forecast-row">${cards}</div></div>`;
}
export function combatHtml(run,combat,ui){
const p=combat.player;
const living=combat.enemies.filter((e)=>e.alive);
const aimedUid=ui.targeting&&living.length?living[Math.min(ui.targetIndex||0,living.length-1)].uid:null;
const foes=combat.enemies.map((e)=>enemyHtml(e,ui,e.uid===aimedUid)).join('');
const orbs=[];const orbMax=Math.max(combat.maxEnergy+combat.banked,combat.energy);
for(let i=0;i<orbMax;i+=1)orbs.push(`<div class="orb ${i<combat.energy?(i>=combat.energy-Math.min(combat.banked,combat.energy)&&combat.banked>0?'orb-banked':'orb-full'):'orb-empty'}"></div>`);
const handCards=combat.hand.map((inst,i)=>{
const def=cardDef(inst);
const playable=def.xcost?combat.energy>=1:costOf(combat,inst)<=combat.energy;
const mid=(combat.hand.length-1)/2;const rot=(i-mid)*4;const lift=Math.abs(i-mid)*5;
return`<div class="hand-slot" style="transform: rotate(${rot}deg) translateY(${lift}px); z-index:${10+i}">${cardHtml(inst,{playable:playable&&combat.phase==='player',selected:ui.selectedIndex===i,focused:ui.focusIndex===i,cost:costOf(combat,inst),data:`data-hand="${i}"`})}</div>`;
}).join('');
const powerNames={stormheart:'♥ Stormheart',tidepool:'◍ Tidepool',brineheart:'❖ Brineheart',tidecaller:'≋ Tidecaller',ironlung:'✚ Iron Lung'};
const powers=combat.powers.map((pw)=>`<span class="power-chip">${powerNames[pw.power]||pw.power} ${pw.n}</span>`).join('');
const node=run.map.nodes.get(run.currentId);
const boss=combat.enemies.find((e)=>e.boss&&e.alive);
const where=node?(node.type==='boss'?run.map.bossName:`Act ${run.act} · ${node.name} — ${NODE_TYPES[node.type].label}`):'';
const cls=CLASSES[combat.classId]||CLASSES.sailor;
return`${topBarHtml({...run,hp:p.hp,maxHp:p.maxHp})}<div class="combat-screen"><div class="combat-where">${where} · Turn ${combat.turn}${combat.surge?` · ${combat.surge.kind.toUpperCase()} TIDE`:''}</div><div class="battlefield"><div class="player-unit" data-uid="player"><div class="player-portrait">${portraitSvg(cls.art,cls.hue)}</div><div class="enemy-name">${cls.name}</div>${hpBar(p.hp,p.maxHp)}${statusChips(p)}${powers?`<div class="powers-row">${powers}</div>`:''}</div><div class="enemy-row">${foes}</div></div>${tideMeterHtml(combat)}<div class="ground-line"></div><div class="pile pile-draw" title="Draw pile"><div class="pile-card">≋</div><span>${combat.drawPile.length}</span></div><div class="pile pile-discard" title="Discard pile"><div class="pile-card dim">≋</div><span>${combat.discardPile.length}</span></div><div class="energy-zone"><div class="orbs">${orbs.join('')}</div><div class="energy-label">${combat.energy} / ${combat.maxEnergy} ENERGY${combat.bankCap?` · BANK ${combat.bankCap}`:''}</div></div><div class="hand-zone">${handCards}</div>${forecastHtml(combat)}<button class="end-turn-btn" id="end-turn-btn" aria-label="End turn" ${combat.phase!=='player'||ui.animating?'disabled':''}>END TURN ▸</button>${ui.targeting?`<div class="target-hint">⌖ Aiming at ${living[Math.min(ui.targetIndex||0,living.length-1)].name} — ←/→ aim · Enter play · Esc cancel</div>`:''}<div class="turn-banner" id="turn-banner"></div></div>`;
}
export function rewardHtml(run,reward){
const cards=reward.cards.map((id,i)=>`<div class="reward-card">${cardHtml({uid:0,id,upgraded:false},{data:`data-reward="${i}"`})}</div>`).join('');
const relicPanel=reward.relic?`<div class="relic-offer"><div class="relic-offer-icon">${RELICS[reward.relic].icon}</div><div><b>${RELICS[reward.relic].name}</b><br>${RELICS[reward.relic].text}</div><button class="big-btn primary" id="claim-relic-btn">CLAIM RELIC</button></div>`:'';
const title=reward.actCleared?`ACT ${run.act} CLEARED — ${run.map.bossName} FALLS SILENT`:'Victory on the isle!';
const hint=reward.actCleared?`+${reward.gold} Gold plundered. ${run.act===1?'The Sunken Deep opens below.':'The First Storm gathers above.'} Claim your relic, then descend.`:`+${reward.gold} Gold plundered. Choose a card for your deck, or sail on.`;
return`${topBarHtml(run)}<div class="panel-screen"><h2 class="screen-title">${title}</h2><p class="screen-hint gold-hint">${hint}</p>${relicPanel}<div class="reward-row">${cards}</div><button class="big-btn" id="skip-reward-btn">${reward.actCleared?`Descend to Act ${run.act+1}`:'Skip — sail on'}</button><div class="deck-strip-label">YOUR DECK — ${run.deck.length} CARDS</div><div class="deck-strip">${run.deck.map((inst)=>`<div class="strip-card">${cardHtml(inst,{mini:true})}</div>`).join('')}</div></div>`;
}
export function restHtml(run,upgrading){
if(upgrading){
const cards=run.deck.map((inst)=>`<div class="grid-card">${cardHtml(inst,{mini:true,playable:!inst.upgraded,data:`data-upgrade="${inst.uid}"`})}</div>`).join('');
return`${topBarHtml(run)}<div class="panel-screen"><h2 class="screen-title">Sharpen a card</h2><p class="screen-hint">Choose a card to upgrade (+). Upgraded cards hit harder and guard better.</p><div class="card-grid">${cards}</div><button class="big-btn" id="rest-back-btn">Back</button></div>`;
}
const healAmt=Math.round(run.maxHp*TUNING.restHealFraction);
return`${topBarHtml(run)}<div class="panel-screen"><h2 class="screen-title">A calm shore</h2><p class="screen-hint">The tide is gentle here. Mend your wounds, or sharpen a card for the road ahead.</p><div class="choice-row"><button class="choice-card" id="rest-heal-btn"><span class="choice-icon">✚</span><b>Rest</b><span>Heal ${healAmt} HP (${run.hp} → ${Math.min(run.maxHp,run.hp+healAmt)})</span></button><button class="choice-card" id="rest-upgrade-btn"><span class="choice-icon">⬆</span><b>Upgrade</b><span>Improve one card permanently</span></button></div></div>`;
}
export function shopHtml(run,stock,removing){
if(removing){
const cards=run.deck.map((inst)=>`<div class="grid-card">${cardHtml(inst,{mini:true,data:`data-remove="${inst.uid}"`})}</div>`).join('');
return`${topBarHtml(run)}<div class="panel-screen"><h2 class="screen-title">Remove a card — ${stock.removePrice} Gold</h2><p class="screen-hint">A leaner deck draws its best cards more often. Each removal raises the price by 25 Gold (this run: ${run.removals} so far).</p><div class="card-grid">${cards}</div><button class="big-btn" id="shop-back-btn">Back</button></div>`;
}
const items=stock.cards.map((item,i)=>`<div class="shop-item">${cardHtml({uid:0,id:item.id,upgraded:false},{playable:!item.sold&&run.gold>=item.price,data:`data-buy="${i}"`})}<div class="price ${item.sold?'sold':run.gold<item.price?'cant':''}">${item.sold?'SOLD':`◉ ${item.price}`}</div></div>`).join('');
const relicItem=stock.relic?`<div class="shop-item relic-item"><div class="relic-shop-icon">${RELICS[stock.relic.id].icon}</div><b>${RELICS[stock.relic.id].name}</b><span>${RELICS[stock.relic.id].text}</span><button class="big-btn ${stock.relic.sold||run.gold<stock.relic.price?'':'primary'}" id="buy-relic-btn" ${stock.relic.sold||run.gold<stock.relic.price?'disabled':''}>${stock.relic.sold?'SOLD':`Buy ◉ ${stock.relic.price}`}</button></div>`:'';
return`${topBarHtml(run)}<div class="panel-screen"><h2 class="screen-title">The Gull Market</h2><p class="screen-hint">You carry <b class="gold-hint">◉ ${run.gold} Gold</b>. Spend it before the Bell does.</p><div class="shop-row">${items}${relicItem}</div><div class="choice-row"><button class="big-btn" id="shop-remove-btn" ${run.gold<stock.removePrice?'disabled':''}>Remove a card — ◉ ${stock.removePrice}${run.removals?` (removal #${run.removals+1})`:''}</button><button class="big-btn primary" id="shop-leave-btn">Sail on</button></div></div>`;
}
export function eventHtml(run,event,result){
if(result)return`${topBarHtml(run)}<div class="panel-screen"><h2 class="screen-title">${event.title}</h2><p class="event-body">${result.text}</p><button class="big-btn primary" id="event-continue-btn">Sail on</button></div>`;
const choices=event.choices.map((c,i)=>`<button class="choice-card wide" data-event-choice="${i}"><b>${c.label}</b><span>${c.hint}</span></button>`).join('');
return`${topBarHtml(run)}<div class="panel-screen"><h2 class="screen-title">${event.title}</h2><p class="event-body">${event.body}</p><div class="choice-col">${choices}</div></div>`;
}
export function treasureHtml(run,relicId){
const body=relicId?`<div class="relic-offer big"><div class="relic-offer-icon">${RELICS[relicId].icon}</div><div><b>${RELICS[relicId].name}</b><br>${RELICS[relicId].text}</div></div>`:'<p class="event-body">The chest holds only salt and 60 Gold. You take the gold.</p>';
return`${topBarHtml(run)}<div class="panel-screen"><h2 class="screen-title">Sunken treasure</h2>${body}<button class="big-btn primary" id="treasure-claim-btn">${relicId?'Claim relic':'Take the gold'}</button></div>`;
}
export function ledgerRowsHtml(run){
if(run.ledger.length===0)return'<p class="screen-hint">No combats yet. The sea is waiting.</p>';
const rows=run.ledger.map((l)=>`<tr><td>${l.n}</td><td>${l.act}</td><td>${l.foe}${l.mod?` <span class="mod-badge">◆ ${l.mod.toUpperCase()}</span>`:''}</td><td>${l.damageDealt}</td><td>${l.damageTaken}</td><td>${l.cardsPlayed}</td><td>${l.biggestHit}</td><td>${l.turns}</td><td>${l.result==='won'?'WON':'LOST'}</td></tr>`).join('');
return`<table class="ledger-table"><thead><tr><th>#</th><th>Act</th><th>Combat</th><th>Dealt</th><th>Taken</th><th>Cards</th><th>Biggest</th><th>Turns</th><th>Result</th></tr></thead><tbody>${rows}</tbody></table>`;
}
export function ledgerOverlayHtml(run){
const totals=run.ledger.reduce((a,l)=>({dealt:a.dealt+l.damageDealt,taken:a.taken+l.damageTaken,cards:a.cards+l.cardsPlayed,biggest:Math.max(a.biggest,l.biggestHit)}),{dealt:0,taken:0,cards:0,biggest:0});
const relics=run.relics.length?run.relics.map((id)=>`<span class="deck-entry">${RELICS[id].icon} ${RELICS[id].name}</span>`).join(''):'<span class="deck-entry">none yet</span>';
return`<div class="overlay" id="ledger-overlay"><div class="overlay-panel"><h2>Voyage ledger — seed ${run.seed} · A${run.ascension} · Act ${run.act}</h2><p class="screen-hint">${run.ledger.length} combats · dealt ${totals.dealt} · taken ${totals.taken} · cards ${totals.cards} · biggest hit ${totals.biggest}</p>${ledgerRowsHtml(run)}<h3>Relics</h3><div class="deck-list">${relics}</div><button class="big-btn primary" id="ledger-close-btn">Close (L)</button></div></div>`;
}
export function summaryHtml(run,elapsedSec){
const won=run.outcome==='victory';
const mins=Math.floor(elapsedSec/60);const secs=String(elapsedSec%60).padStart(2,'0');
const counts=new Map();
for(const c of run.deck)counts.set(cardName(c),(counts.get(cardName(c))||0)+1);
const deckList=[...counts.entries()].sort().map(([n,k])=>`<span class="deck-entry">${n}${k>1?` ×${k}`:''}</span>`).join('');
const relicList=run.relics.length?run.relics.map((id)=>`<span class="deck-entry">${RELICS[id].icon} ${RELICS[id].name}</span>`).join(''):'<span class="deck-entry">none</span>';
return`${topBarHtml(run)}<div class="panel-screen summary"><h2 class="screen-title ${won?'victory-title':'defeat-title'}">${won?'THE FIRST BELL FALLS SILENT':'THE TIDE TAKES ANOTHER'}</h2><p class="screen-hint">${won?'Dawn breaks over a quiet sea. All three charts are yours.':`Your run ended in Act ${run.act} at isle ${run.stats.roomsCleared}. The sea keeps what it catches.`}</p><div class="stats-grid"><div><b>Act ${run.act}</b><span>act reached · A${run.ascension}</span></div><div><b>${run.stats.roomsCleared}</b><span>isles cleared</span></div><div><b>${run.stats.combatsWon}</b><span>combats won</span></div><div><b>${run.stats.turnsTotal}</b><span>turns taken</span></div><div><b>${run.stats.damageDealt}</b><span>damage dealt</span></div><div><b>${run.stats.damageTaken}</b><span>damage taken</span></div><div><b>${run.stats.biggestHit}</b><span>biggest hit</span></div><div><b>${run.stats.cardsPlayed}</b><span>cards played</span></div><div><b>${run.ledger.length}</b><span>ledger entries</span></div><div><b>${mins}:${secs}</b><span>time at sea</span></div><div><b>${run.deck.length}</b><span>cards in deck</span></div><div><b>${run.gold}</b><span>gold held</span></div></div><h3>Voyage ledger</h3>${ledgerRowsHtml(run)}<h3>Final deck</h3><div class="deck-list">${deckList}</div><h3>Relics</h3><div class="deck-list">${relicList}</div><div class="choice-row"><button class="big-btn primary" id="new-run-btn">New run — new seed</button><button class="big-btn" id="retry-btn">Retry seed ${run.seed}</button></div></div>`;
}
export function deckOverlayHtml(run){
const cards=run.deck.map((inst)=>`<div class="grid-card">${cardHtml(inst,{mini:true})}</div>`).join('');
return`<div class="overlay" id="deck-overlay"><div class="overlay-panel"><h2>Your deck — ${run.deck.length} cards</h2><div class="card-grid">${cards}</div><button class="big-btn primary" id="deck-close-btn">Close (M)</button></div></div>`;
}
