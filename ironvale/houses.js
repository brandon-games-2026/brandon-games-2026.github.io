// Name, weapon rig, cost, endurance, speed, damage, distinctive uniform and trim.
const houses=[
 ['Hoplite',1,3,125,45,35,'crest','#d5ae60'],['Peltast',35,3,80,62,32,'band','#f1d8a0'],
 ['Immortal',19,5,143,45,37,'veil','#9573bc'],['Medjay',2,2,72,54,23,'veil','#e4cf94'],
 ['Huscarl',7,4,135,43,53,'mail','#a4becf'],['Fyrd',0,2,99,52,24,'mail','#a18560'],
 ['Longbow',2,3,77,49,31,'hood','#86994c'],['Billman',25,3,100,51,38,'kettle','#a7aeb3'],
 ['Samurai',33,5,139,57,48,'horns','#b24a38'],['Yari levy',1,2,88,56,30,'straw','#bd914d'],
 ['Matchlock',4,3,72,39,54,'straw','#746076'],['Daimyo',24,6,166,44,34,'horns','#28384a'],
 ['Grenadier guard',4,4,112,42,53,'shako','#d74432'],['Fusilier',4,3,87,49,50,'shako','#436695'],
 ['Union infantry',4,3,84,48,51,'cap','#375080'],['Grey infantry',4,3,84,48,51,'cap','#9f9785'],
 ['Trench raider',11,5,112,60,34,'tin','#877452'],['Lewis gun',12,9,99,41,25,'tin','#859271'],
 ['Field nurse',13,4,79,65,14,'medic','#e9dfce'],['Sapper',27,5,124,43,26,'tin','#605b4a'],
 ['Pathfinder',14,6,75,51,87,'leaf','#6f8655'],['Commando',11,6,123,63,37,'beret','#353a4c'],
 ['Sun warden',19,5,179,42,32,'crest','#f2ba4d'],['Storm knight',33,7,161,52,56,'horns','#508fa6']
];
const rigOf=k=>houses[k-48]?.[1]??k;
function enlistHouses(){
 companies.push('Old World','Empires','Frontline');
 for(const [name,k,cost,hp,speed,damage] of houses){
  names.push(name);roles.push(roles[k]);costs.push(cost);stats.push([hp,speed,stats[k][2],damage,stats[k][4]]);
  abilityNames.push(abilityNames[k]);windTime.push(windTime[k]);returnTime.push(returnTime[k])
 }
 rosters.push(['Aegean',[48,48,49,51]],['Imperial Guard',[50,50,51,35]],['North Sea',[52,52,53,1]],
  ['English levy',[53,54,55,55]],['Sengoku',[56,57,58,59]],['Grande Armée',[60,61,61,6,3,1]],
  ['Union',[62,62,39,3,1]],['Confederate line',[63,63,39,3,1]],['Western Front',[64,64,65,66,67,38,1]],
  ['Recon',[68,69,11,12,13,1]],['Sky Court',[70,71,21,2]])
}
function uniform(h,box,x,y,a,b,trim){
 const [,k,,,,,style,c]=h;
 function r(i,j,w,d,col){box(x+i,y+j,w,d,col)}
 box(a-5,b+2,10,7,c);box(a-5,b+6,10,2,trim);
 box(a-1,b+2,2,7,'#e8c57d');
 const bright='#ffe9ab',steel='#bcc4be';
 if(style==='crest'||style==='horns'){
  r(-6,-4,12,6,ink);r(-5,-3,10,4,c);r(-5,2,2,7,c);r(-3,0,9,1,bright);
  if(style==='crest'){
   for(let i=0;i<11;i++){let dy=Math.round(Math.cos(i*.28)*4);
    r(2-i,-6-dy,2,5,ink);r(2-i,-5-dy,1,3,trim)}
  }else for(let j of [-1,1])for(let i=0;i<6;i++){r(j*(2+i),-i-4,2,3,ink);r(j*(2+i),-i-4,1,2,bright)}
 }else if(style==='straw'||style==='kettle'||style==='tin'){
  for(let i=0;i<6;i++){let w=style==='straw'?i+2:Math.min(i+3,6);r(-w,i-5,w*2,2,ink);r(-w+1,i-5,w*2-2,1,c)}
  r(-8,1,17,2,ink);r(-7,1,15,1,style==='straw'?bright:steel)
 }else if(style==='shako'||style==='cap'||style==='beret'){
  const top=style==='shako'?-10:-3;
  r(-6,top,12,2-top,ink);r(-5,top+1,10,-top,c);r(-3,1,11,2,ink);r(-5,top+1,10,1,bright);
  if(style==='shako'){r(-5,-13,2,6,trim);r(-1,-6,3,4,bright)}
  if(style==='beret')r(-8,-2,7,5,c)
 }else{
  r(-6,-3,12,6,ink);r(-5,-2,10,4,c);r(-6,2,3,9,c);
  if(style==='hood'||style==='veil')r(-3,6,9,4,c);
  if(style==='medic'){r(-1,-3,2,6,'#d23833');r(-3,-1,6,2,'#d23833')}
  if(style==='leaf')for(let i=0;i<6;i++)r(i*2-7,-4+i%3,2,5,i%2?'#acaa64':'#3c593d');
  if(style==='mail'){r(3,1,2,5,steel);r(-4,0,10,1,steel)}
  if(style==='band'){r(-6,1,12,2,trim);r(-9,3,4,6,trim)}
 }
}
function issueUniform(u){
 const id=u.veteran?.regiment??u.q.k,h=houses[id-48];
 if(!h)return;
 u.regiment=id;u.k=u.veteran?.carried??rigOf(u.k);if(u.k!==3&&u.k!==38)u.outfit??=id;
 u.pace*=h[4]/stats[h[1]][1];u.shield=u.veteran?.shield??shieldHP(u.k);
 u.professional=u.veteran?.professional??!!rangedKit[u.k];u.rounds=rangedKit[u.k]
}
const titleOf=u=>names[u.regiment??u.k];
chapters.push(
 {historic:'stamford',name:'Stamford Bridge',date:'1066',site:'River Derwent',label:'Cross',armies:['English','Norse'],map:12,art:[53,52],sky:'#e2ac60',landmark:'mill',
  goal:'Cross the Derwent. Control the eastern bank for five seconds or rout the Norse before time expires.',hint:'Split your spears between bridges. Send your shield line straight across.',
  start:[[0,53,20,-152,0],[0,1,16,-214,-74],[0,54,10,-282,27],[0,52,12,-162,184],[1,52,7,36,0,1],[1,1,18,170,0,1],[1,52,14,240,-100]],
  waves:[[8,[1,52,18,302,90]]],zone:[132,0,74],limit:51},
 {historic:'nagashino',name:'Nagashino',date:'1575',site:'Mikawa',label:'Defend',armies:['Oda–Tokugawa','Takeda'],map:6,art:[58,56],sky:'#df8157',landmark:'tent',defense:true,
  goal:'Hold the firing line for 42 seconds. The attack comes in three groups.',hint:'Use the spear levy to protect the matchlocks between volleys.',
  start:[[0,57,19,-93,0,1],[0,58,13,-154,-63,1],[0,58,13,-154,70,1],[0,59,1,-220,0],[1,6,12,220,-50],[1,56,11,210,95]],
  waves:[[9,[1,6,12,345,140],[1,57,16,310,-65]],[19,[1,56,15,320,-75],[1,6,7,369,70]]],limit:42},
 {historic:'antietam',name:'Antietam',date:'1862',site:'Lower Bridge',label:'Cross',armies:['Union','Confederates'],map:12,art:[62,63],sky:'#a1b5c4',landmark:'oak',
  goal:'Take the far bank for five seconds or clear it before the counterattack ends.',hint:'The defenders have height. Send reinforcements across a side crossing.',
  hills:[[226,0,184,319,42]],start:[[0,62,20,-236,0],[0,62,16,-281,-168],[0,62,14,-238,158],[0,39,3,-318,64],[1,63,20,161,-46,1],[1,63,17,189,86,1],[1,3,2,262,0,1]],
  waves:[[8,[1,63,16,283,-74]]],zone:[155,0,95],limit:55},
 {historic:'vimy',name:'Vimy Ridge',date:'1917',site:'Western Front',label:'Assault',armies:['Canadians','Germans'],map:13,art:[64,65],sky:'#c59b77',landmark:'bunker',weather:'snow',
  goal:'Capture the far trench for five seconds or eliminate the defenders in 55 seconds.',hint:'Move through craters while your mortars suppress the ridge.',
  hills:[[196,0,218,370,38]],start:[[0,64,16,-184,0],[0,67,9,-234,82],[0,64,12,-190,-161],[0,66,5,-261,-47],[0,38,2,-306,63],[1,11,14,131,5,1],[1,12,5,128,-120,1],[1,11,13,120,107,1]],
  waves:[[6,[1,11,12,243,52],[1,38,1,253,-24]]],zone:[137,0,94],limit:55}
);
