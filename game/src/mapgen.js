// Chart generation: 12-row branching map; paths walked bottom-to-top so
// every isle is reachable and the boss is always reachable.
import{TUNING}from'./config.js';
export const NODE_TYPES={battle:{label:'Battle',icon:'⚔'},elite:{label:'Elite',icon:'☠'},rest:{label:'Rest',icon:'✚'},shop:{label:'Shop',icon:'$'},event:{label:'Event',icon:'?'},treasure:{label:'Treasure',icon:'◆'},boss:{label:'Boss',icon:'🔔'}};
export const ACT_NAMES={
1:{chart:'Chart of Haunted Isles',boss:'THE DROWNED BELL',isles:['Gull Roost','Eel Shallows','Barnacle Reef','Siren Cove','Lantern Deep','Crab Shoals','Wraith Hollow','Bell Approach']},
2:{chart:'Chart of the Sunken Deep',boss:'THE SUNKEN CHOIR',isles:['Glass Shoals','Rust Cathedral','Echo Vaults','Roc Aerie','Abyssal Gate','Choir Trench','Drowned Spire','Silent Deep']},
3:{chart:'Chart of the First Storm',boss:'THE FIRST BELL',isles:['Bellwraith Steps','Stormhound Run','Gilded Causeway','Hexsiren Pools','First Storm Gate','Pealing Trench',"Keeper's Landing",'The Last Calm']},
};
export function generateMap(rng,act=1){
const rows=TUNING.mapRows;const cols=TUNING.mapCols;
const nodes=new Map();const key=(r,c)=>`${r},${c}`;
const ensureNode=(r,c)=>{
const k=key(r,c);
if(!nodes.has(k))nodes.set(k,{id:k,row:r,col:c,x:(c+0.5)/cols+rng.float()*0.04-0.02,y:r/rows,type:'battle',next:[]});
return nodes.get(k);
};
const pathCount=rng.int(4,5);
for(let p=0;p<pathCount;p+=1){
let col=rng.int(0,cols-1);let prev=ensureNode(0,col);
for(let r=1;r<rows;r+=1){
col=Math.max(0,Math.min(cols-1,col+rng.int(-1,1)));
const node=ensureNode(r,col);
if(!prev.next.includes(node.id))prev.next.push(node.id);
prev=node;
}
}
const boss={id:'boss',row:rows,col:2,x:0.5,y:1,type:'boss',next:[]};
nodes.set('boss',boss);
for(const node of nodes.values())if(node.row===rows-1)node.next.push('boss');
assignTypes(nodes,rows,rng,act);
const names=ACT_NAMES[act]||ACT_NAMES[1];
for(const node of nodes.values()){
node.act=act;
node.name=node.type==='boss'?names.boss:names.isles[Math.min(names.isles.length-1,Math.floor(node.row/2))]+(node.col%2?' West':' East');
}
return{nodes,rows,cols,bossId:'boss',act,chartName:names.chart,bossName:names.boss};
}
function assignTypes(nodes,rows,rng,act=1){
const list=[...nodes.values()].filter((n)=>n.type!=='boss');
for(const node of list){
if(node.row===0){node.type='battle';continue;}
if(node.row===rows-1){node.type='rest';continue;}
node.type=rng.weighted([{value:'battle',weight:52},{value:'event',weight:14},{value:'rest',weight:10},{value:'shop',weight:8},{value:'elite',weight:node.row>=3?10:0},{value:'treasure',weight:6}]);
}
const ensure=(type,rowMin,rowMax)=>{
if(list.some((n)=>n.type===type))return;
const candidates=list.filter((n)=>n.row>=rowMin&&n.row<=rowMax&&n.type==='battle');
if(candidates.length>0)rng.pick(candidates).type=type;
};
ensure('shop',2,rows-3);ensure('treasure',3,rows-3);ensure('elite',4,rows-3);ensure('rest',3,rows-3);ensure('event',1,rows-2);
if(act>=2){
const rests=list.filter((n)=>n.type==='rest'&&n.row<rows-1);
if(rests.length<2){
const candidates=list.filter((n)=>n.row>=5&&n.row<=8&&n.type==='battle');
if(candidates.length>0)rng.pick(candidates).type='rest';
}
}
}
export function reachableFrom(map,currentId){
if(currentId===null)return[...map.nodes.values()].filter((n)=>n.row===0).map((n)=>n.id);
const cur=map.nodes.get(currentId);
return cur?cur.next.slice():[];
}
export function bossReachable(map){
const seen=new Set();const queue=reachableFrom(map,null);
while(queue.length>0){
const id=queue.shift();
if(seen.has(id))continue;
seen.add(id);
if(id===map.bossId)return true;
const node=map.nodes.get(id);
if(node)queue.push(...node.next);
}
return false;
}
