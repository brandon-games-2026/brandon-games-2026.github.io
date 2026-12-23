// Condensed historical actions using Ironvale troop types. Keep medal IDs stable.
// Terrain references: World History Encyclopedia (Thermopylae), Agincourt battle
// accounts, National Army Museum (Waterloo) and American Battlefield Trust (Gettysburg).
chapters.push(
 {historic:'thermopylae',name:'Thermopylae',date:'480 BC',label:'Last stand',armies:['Greeks','Persians'],site:'The coastal pass',map:0,art:[1,35],landmark:'temple',sky:'#68bfc5',
  goal:'Keep a Greek fighter alive for 35 seconds. Persian troops will take the mountain trail and strike from behind.',
  hint:'Hold the gap between cliff and sea. Keep a reserve to face the attack from the left.',
  hills:[[0,-219,489,165,64],[-359,-89,186,172,34],[359,-140,239,142,46],[-95,14,161,109,14]],
  palette:[[122,113,68],[202,191,111],[215,176,115]],
  start:[[0,0,12,-41,0,1],[0,1,14,-74,0,1],[0,1,12,-124,-8,1],[0,24,1,-98,30,1],[0,2,11,-181,0,1],
   [1,0,12,176,-22],[1,1,12,246,40],[1,35,3,299,-71],[1,2,8,365,8]],
  waves:[[10,[1,7,7,365,-20],[1,1,11,419,52]],[21,[1,0,11,337,29],[1,35,5,405,-50]],[27,[1,7,7,-379,-5],[1,1,6,-430,-60]]],
  limit:35},
 {historic:'agincourt',name:'Agincourt',date:'1415',label:'Rout',armies:['England','France'],site:'The fields of Artois',map:6,art:[2,6],landmark:'chapel',sky:'#a6a36d',
  goal:'Break the French attack within 55 seconds. Reduce their force to six fighters or fewer after the last wave arrives.',
  hint:'Mud slows the horses. Stakes stop their charge. Move the English archers forward if the crossbowmen hang back.',
  hills:[[-249,0,226,354,33],[328,-169,236,186,31],[283,190,266,162,33]],
  palette:[[65,77,45],[161,151,72],[122,83,56]],
  start:[[0,2,14,-203,-99,1],[0,2,14,-203,99,1],[0,25,13,-150,0,1],[0,0,10,-183,0,1],[0,32,1,-211,0,1],
   [1,6,6,148,-99],[1,6,6,148,99],[1,0,15,243,0],[1,33,6,305,64],[1,9,7,367,-20]],
  waves:[[12,[1,0,12,325,-65],[1,25,10,389,44],[1,6,6,251,89]]],limit:55},
 {historic:'waterloo',name:'Waterloo',date:'1815',label:'Defend',armies:['Allies','France'],site:'Hougoumont farm',map:10,art:[4,39],landmark:'manor',sky:'#da9866',
  goal:'Hold Hougoumont for 48 seconds. You lose if the French outnumber you inside the ring for 6 seconds in total.',
  hint:'Your musketeers can fire over the garden walls. Watch the gate and both ends of the wall.',
  hills:[[-345,-101,263,340,41],[248,-165,258,187,34],[303,187,285,215,29]],
  palette:[[48,72,40],[142,164,74],[160,122,80]],
  start:[[0,4,12,-136,-79,1],[0,4,12,-136,79,1],[0,4,13,-208,0,1],[0,39,2,-177,0,1],[0,10,3,-267,0,1],
   [1,4,14,145,0],[1,4,8,240,-107],[1,10,1,296,63],[1,39,2,235,40]],
  waves:[[13,[1,4,10,115,214],[1,4,10,295,0]],[26,[1,4,10,115,-214],[1,10,2,210,-60],[1,4,12,337,60]]],
  zone:[-194,0,76],limit:48},
 {historic:'gettysburg',name:'Gettysburg',date:'1863',label:'Assault',armies:['Confederacy','Union'],site:'Pickett’s Charge',map:11,art:[39,3],landmark:'barn',sky:'#cf8052',
  goal:'Take Cemetery Ridge in 50 seconds. Outnumber the Union inside the ring for 5 seconds in total or eliminate the defenders.',
  hint:'The road fences slow the advance. Send a squad through the center gap while your guns fire on the stone wall.',
  hills:[[213,0,247,441,72],[-397,-127,208,264,49],[-365,224,300,210,29]],
  palette:[[101,96,49],[197,176,79],[179,126,79]],
  start:[[0,4,13,-228,-108],[0,4,13,-228,108],[0,4,15,-210,0],[0,39,3,-277,0],[0,3,2,-330,-42],
   [1,4,15,175,-96,1],[1,4,15,175,96,1],[1,4,11,204,0,1],[1,39,2,236,14,1],[1,3,1,260,-76,1],[1,3,1,260,76,1]],
  waves:[[9,[0,4,15,-370,0],[0,39,2,-414,0]]],zone:[151,0,84],limit:50}
);

function passWidth(x){return 54+Math.min(139,Math.abs(x)*.36)+6*Math.sin(x*.018)}
function woodLine(x){return 151+Math.abs(x+145)*.17+10*Math.sin(x*.014)}
function churned(x,y){return Math.abs(x+.14*y-28)<138&&Math.abs(y)<woodLine(x)}
function turnpike(y){return -33+.29*y}
function historicalPace(c,u){
 if(c.historic==='agincourt'){
  if(riding(u)&&Math.abs(u.x+138)<18&&Math.abs(u.y)>48&&Math.abs(u.y)<157){
   u.momentum=0;return .26
  }
  if(churned(u.x,u.y))return riding(u)?.45:.70
 }
 if(c.historic==='waterloo'&&u.x<gateX&&u.x>-318&&Math.abs(Math.abs(u.y)-193)<11&&Math.abs(u.x+177)>24)return .32;
 if(c.historic==='gettysburg'&&Math.abs(u.y)>33&&Math.abs(Math.abs(u.x-turnpike(u.y))-27)<8)return .42;
 return 1
}
function advanceOnZone(u,d,c){
 // Infantry can shoot on the march. Explicit Hold, Move, Dig and player
 // controls take priority over this route in scenarioMotion.
 if(!c.zone||u.k===3||d<33||u.t!==(c.historic==='waterloo'?1:0))return null;
 const [x,y,r]=c.zone,dx=x-u.x,dy=y-u.y,len=Math.hypot(dx,dy);
 if(len<r*.73)return [0,0];
 if(c.historic==='waterloo'&&u.x>gateX){
  // The flank columns go round the ends. The main column takes the gate.
  const gap=Math.abs(u.lane)>155?Math.sign(u.lane)*224:0;
  const ax=gateX-28-u.x,ay=gap-u.y,n=Math.hypot(ax,ay)||1;
  return [ax/n,ay/n]
 }
 return [dx/len,dy/len]
}
function boundPass(point,kind){
 const width=kind==='thermopylae'?passWidth:kind==='agincourt'?woodLine:null;
 if(width){
  const w=width(point.x);
  point.y=clamp(point.y,-w,w)
 }
}
function historicalStep(m,dt){
 const c=m.c;
 if(c.zone){
  let edge=0;
  const [x,y,r]=c.zone;
  for(const u of units)if(u.hp>0&&(u.x-x)**2+(u.y-y)**2<r*r)edge+=u.t?-1:1;
  if(edge*(c.historic==='waterloo'?-1:1)>0)m.progress[0]+=dt
 }else{
  for(const u of units)if(u.hp>0)boundPass(u,c.historic)
 }
}
function historicalText(m,remain){
 const c=m.c,sec=Math.floor(m.progress[0]);
 if(c.defense)return 'Hold · '+remain(c.limit);
 if(c.zone&&c.historic!=='waterloo'&&c.historic!=='gettysburg')return 'Capture '+sec+'/5s · '+remain(c.limit);
 switch(c.historic){
  case 'thermopylae':return 'Survive '+remain(c.limit);
  case 'agincourt':return 'Leave 6 or fewer · '+remain(c.limit);
  case 'waterloo':return 'Breach '+sec+'/6s · Hold '+remain(c.limit);
  case 'gettysburg':return 'Ridge '+sec+'/5s · '+remain(c.limit)
 }
}
function historicalResult(m,a,b){
 const c=m.c,timeout=elapsed>=c.limit,clear=!b&&!c.waves[m.next];
 if(!a)return [false,'Your last fighter fell.'];
 if(c.defense)return timeout||clear?[true,'Your line held.']:[];
 if(c.zone&&!['gettysburg','waterloo'].includes(c.historic))return m.progress[0]>=5||clear?[true,'The position is yours.']:timeout?[false,'The defenders held.']:[];
 switch(c.historic){
  case 'thermopylae':
   if(timeout||clear)return [true,'The rearguard bought time for the retreat.'];
   break;
  case 'agincourt':
   if(!c.waves[m.next]&&b<=6)return [true,'The French attack broke in the mud.'];
   if(timeout)return [false,'The French line held together.'];
   break;
  case 'waterloo':
   if(m.progress[0]>=6)return [false,'French infantry seized the courtyard.'];
   if(timeout||clear)return [true,'The Allies held Hougoumont.'];
   break;
  case 'gettysburg':
   if(m.progress[0]>=5||clear)return [true,'Your infantry carried Cemetery Ridge.'];
   if(timeout)return [false,'The Union held Cemetery Ridge.']
 }
 return []
}
function drawHistory(m,time,segments){
 const c=m.c;
 if(c.zone){
  const [x,y,r]=c.zone,enemy=c.historic==='waterloo';
  for(let j=0;j<48;j++){
   const a=j*Math.PI/24,b=a+.106;
   const color=j<m.progress[0]*48/(enemy?6:5)?colors[+enemy]:gold;
   segments(x+r*Math.cos(a),y+r*Math.sin(a),x+r*Math.cos(b),y+r*Math.sin(b),color,3)
  }
 }
 if(c.historic==='gettysburg')for(let sign of [-1,1])for(let side of [-27,27]){
  for(let i=0;i<14;i++){
   const y=sign*(33+i*29),Y=y+sign*29;
   const [a,b,z]=toScreen(turnpike(y)+side,y),[d,e,s]=toScreen(turnpike(Y)+side,Y);
   for(const h of [6,14]){
    line(a,b-h*z,d,e-h*s,'#493227',5*z);line(a,b-h*z,d,e-h*s,'#c4a578',2*z)
   }
   line(a,b,a,b-19*z,ink,6*z);line(a,b,a,b-19*z,'#916342',3*z)
  }
 }
 if(c.historic==='thermopylae')for(let i=0;i<83;i++){
  const x=i*23-930+Math.cos(time*.001+i)*7,y=passWidth(x)+17+(i*71%177);
  segments(x,y,x+8+i%14,y+Math.sin(i)*2,'#d0ffff7d',1.6)
 }
}

// Small original sprites drawn at the same pixel scale as the other landmarks.
function paintHistoricProp(k,v,b,poly){
 const ink='#282329',slate='#36404a',cream='#ffe2a7';
 if(k==='pale'){
  for(const x of [-8,2]){
   poly(ink,x-4,1,x,-3,x+22,-30,x+20,-21,x+3,2);
   poly('#a47545',x-2,-1,x+16,-23,x+19,-20,x+2,0);
   poly(cream,x+15,-22,x+22,-30,x+18,-19)
  }
  b(-9,-8,21,4,'#543723');return true
 }
 if(k==='brick'){
  b(-12,-37,24,39,ink);
  for(let y=-33;y<0;y+=6)for(let x=-10;x<10;x+=10){
   b(x,y,9,5,(x+y+v)%4?'#9e4b37':'#b96746');b(x,y,9,1,'#d58457')
  }
  b(5,-35,6,36,'#41242a9f');b(-13,-38,26,5,slate);b(-13,-39,26,2,'#b7b7a3');return true
 }
 if(k==='temple'){
  b(-51,-10,102,11,ink);b(-50,-9,98,4,'#c4a16e');b(-46,-13,92,5,cream);
  b(-40,-65,80,52,'#5f4534');b(-16,-48,32,35,ink);
  for(let x=-40;x<=40;x+=16){
   b(x-6,-67,12,54,'#876143');b(x-5,-64,8,51,'#d6b779');b(x-5,-64,3,51,cream);
   b(x-7,-18,14,5,'#e9cd90');b(x-7,-67,14,7,'#f9da9c')
  }
  poly(ink,-55,-68,0,-100,55,-68);
  poly('#b76038',-52,-69,0,-97,52,-69);
  poly('#f2cc85',-47,-69,0,-92,47,-69);
  poly('#8c5836',-35,-69,0,-87,35,-69);
  b(-51,-70,102,5,cream);b(-47,-65,94,3,'#6b4237');
  for(let x=-45;x<46;x+=7)b(x,-65,4,3,cream);
  return true
 }
 if(k!=='chapel'&&k!=='manor')return false;
 const church=k==='chapel';
 function roof(x,y,w,h){
  for(let j=0;j<h;j++){
   const half=Math.floor(w*(1-j/h*.47));
   b(x-half,y-j,half*2,2,ink);
   if(j>3)b(x-half+3,y-j,half*2-6,2,j%5?'#48505a':'#66717a');
   b(x-half+3,y-j,3,2,'#8e958f')
  }
  b(x-w*.55,y-h,1.1*w,4,ink);b(x-w*.55,y-h,1.1*w,2,'#a5aba2')
 }
 function windowAt(x,y){
  b(x-6,y-2,12,20,'#997250');b(x-5,y,10,16,ink);
  b(x-4,y+1,7,12,'#3f5050');b(x-4,y+1,7,5,'#a5c4be');b(x-1,y,2,15,ink);
  b(x-6,y+15,12,2,cream)
 }
 b(-49,-61,98,62,ink);b(-46,-59,92,57,church?'#c1aa82':'#e6ca95');
 for(let j=0;j<68;j++)b((j*37)%85-45,(j*13)%49-52,6,3,'#86594146');
 b(-47,-8,94,6,'#7f6753');b(37,-58,10,56,'#74513d78');
 for(let x of [-33,-17,17,33]){windowAt(x,-26);if(!church)windowAt(x,-50)}
 b(-9,-30,18,30,ink);b(-7,-27,14,25,'#6c3e29');b(-1,-27,2,25,ink);
 for(const x of [-32,29]){b(x,-103,10,43,ink);b(x+2,-100,6,40,'#a15138');b(x-1,-103,12,4,'#d59966')}
 roof(0,-56,54,33);
 if(church){
  b(-41,-103,29,103,ink);b(-38,-102,23,100,'#d6bc89');b(-23,-100,8,98,'#ac8b63');
  windowAt(-27,-94);b(-34,-25,15,25,'#433533');
  poly(ink,-46,-97,-27,-129,-8,-97);poly(slate,-43,-100,-27,-127,-24,-100);
  b(-28,-135,3,12,ink);b(-32,-132,11,3,ink)
 }else{
  for(let x of [-24,0,24]){
   b(x-8,-76,16,19,'#c6986d');windowAt(x,-74);
   poly(ink,x-10,-74,x,-84,x+10,-74)
  }
  b(-12,-33,24,4,ink);b(-11,-34,22,2,cream)
 }
 return true
}

// All roads, furrows and shoreline detail are baked once, before elevation.
function dressHistory(c,{rect,oval,add,grove,R,N}){
 function rows(x,y,w,h,dy,color){
  for(let i=0;i<h;i+=8){
   for(let j=0;j<w;j+=8){
    const d=y+i+dy*j;
    rect(x+j,d,9,6,color);rect(x+j,d+N(3),8,2,'#38201733');
    rect(x+j,d,5,1,'#ffe8a157');
    if(N(5)===0)rect(x+j,d-2,2,5,'#e3c47785')
   }
  }
 }
 function lane(x,y,w,h){
  rect(x,y,w,h,'#c89b714a');
  for(let i=0;i<w*h/53;i++)rect(x+N(w),y+N(h),N(7)+2,2,i%3?'#f0ce9255':'#573b2a4a')
 }
 function trees(x,y,n,r,s){
  grove('oak',x,y,n,r,s);grove('pine',x,y,Math.floor(n/3),r,.8*s)
 }
 if(c.historic==='thermopylae'){
  for(let x=-1152;x<1152;x+=4){
   const w=passWidth(x),y=w+8+N(4);
   rect(x,y-9,4,12,'#ebce8e');rect(x,y,4,900,'#eee6bf');
   rect(x,y+3,4,900,'#65b9b1');rect(x,y+9+N(8),4,900,'#399b9f');
   rect(x,y+30+N(15),4,900,'#27838e');rect(x,y+70+Math.sin(x*.027)*15+N(18),4,900,'#21677d');
   rect(x,-896,4,888-w,'#705039b5')
  }
  for(let i=0;i<6800;i++){
   const x=N(2170)-1085;
   rect(x,passWidth(x)+18+N(618),4+N(23),1+N(4),i%4?'#97f9eb37':'#153b613a')
  }
  for(let x=-930;x<940;x+=57){
   const w=passWidth(x);
   add('bluff',x,-w-93,1.7+R(.7));add('bluff',x,-w-18,1+R(.45));
   grove('stone',x,-w-8,6,26,.94);
   if(N(3)===0)add('pine',x,-w-28,.68);
   if(N(3)===0)grove('stone',x,w+29,3,18,.55)
  }
  for(let j=-3;j<=3;j++)add('wall',-18,16*j,.63);
  add('temple',-326,-98,1.18);
  for(let x of [-385,-353,-184,203,320])add('ruin',x,-passWidth(x)-11,.77);
  for(let i=0;i<50;i++)add('stone',N(990)-495,R(70)-35,.12+R(.21))
 }
 if(c.historic==='agincourt'){
  for(let x=-116;x<173;x+=12)for(let y=-248;y<248;y+=6){
   const X=x-y*.14;
   if(!churned(X,y))continue;
   rect(X,y,5,7,'#412b2366');rect(X-2,y,2,7,'#dab17c55');
   if(N(17)===0)oval(X,y,4+R(5),2+R(2),'#b4c4ae75')
  }
  rows(-650,-155,323,324,-.13,'#a8823357');
  for(let s of [-1,1]){
   for(let x=-864;x<860;x+=63){
    const w=woodLine(x);
    oval(x,s*(w+82),105,91,'#28392670');
    trees(x,s*(w+87),6,69,1.03);
    if(Math.abs(x+264)>77)add('oak',x,s*(w+47),.59+R(.32))
   }
   for(let i=0;i<8;i++)add('pale',-136+N(7),s*(55+i*14),.84)
  }
  add('chapel',-348,-130,1.15);add('barn',-447,-121,.79);
  add('mill',422,-229,1.05);
  for(let i=0;i<8;i++)add('hay',-413+N(89),46+N(56),.55+R(.32))
 }
 if(c.historic==='waterloo'){
  lane(-335,-153,237,304);
  for(let i=0;i<540;i++){
   const x=-320+N(208),y=N(296)-150;
   rect(x,y,10,5,'#cda5784c');rect(x,y,9,1,'#51332859')
  }
  for(let s of [-1,1]){
   for(let i=0;i<11;i++)add('brick',gateX,s*(49+i*15),1);
   for(let i=0;i<14;i++)if(i<4||i>6)add('brick',gateX-i*16,s*193,.71);
   for(let i=0;i<3;i++)add('brick',gateX,s*(45+i*7),1.24-i*.09);
   add('brick',-315,s*176,1.05);
   rows(201,s*343-85,540,175,-.13,'#b5a24968');
   for(let x=-685;x<840;x+=153)trees(x,s*(379+N(136)),9,109,1.24)
  }
  add('manor',-277,-107,1.27);add('chapel',-402,-80,1.01);add('barn',-147,-156,.85);
  add('manor',-358,86,.83);
  for(let x of [-42,28,98,168])for(let y of [-215,-154,-93])add('oak',x,y+N(9),.55+R(.15));
  trees(-531,-82,12,95,1.11);trees(452,-131,17,142,1.15);
  for(let i=0;i<16;i++)add('hay',-426+N(64),106+N(68),.53+R(.3))
 }
 if(c.historic==='gettysburg'){
  rows(-602,-460,423,305,-.07,'#b593356e');
  rows(94,174,481,231,.16,'#d498387a');
  rows(-442,-75,266,313,-.13,'#c49d4156');
  rows(40,-412,426,206,.15,'#8b942b96');
  for(let y=-540;y<550;y+=3)for(let sign of [-1,1]){
   rect(turnpike(y)+sign*11,y,4,4,'#764f355a');
   if(Math.abs(y)>33)rect(turnpike(y)+sign*27,y,7,4,'#44382271')
  }
  for(let s of [-1,1]){
   for(let y=27;y<196;y+=13)add('wall',143+N(4),s*y,.76+R(.12));
   for(let x=-686;x<686;x+=140)trees(x,s*(381+N(96)),8,87,1.06)
  }
  add('barn',-323,-130,1.16);add('manor',-438,-153,.95);
  for(let i=0;i<8;i++)add('hay',-390+N(57),-108+N(52),.51+R(.28));
  trees(233,-226,9,48,1.06);trees(435,38,12,106,1);
  trees(-448,140,8,73,.9)
 }
}
