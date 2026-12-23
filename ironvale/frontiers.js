// New actions live after the historical entries to preserve local medal IDs.
chapters.push(
 {front:'foundry',name:'Copperworks',label:'Seize',map:4,art:[0,12],sky:'#ca6544',landmark:'boiler',weather:'ash',
  goal:'Take the foundry switch. Keep more Tide fighters than Ember inside the ring for 17 seconds in total before the 50-second shift ends.',
  hint:'There are rifles on the tracks. Send your guards through the middle to arm them. Hold a finger on an enemy to focus your selected squad.',
  hills:[[-272,139,192,181,22],[300,-118,201,144,28]],palette:[[42,48,56],[109,109,108],[76,66,63]],
  point:[0,0,85],limit:50,need:17,
  walls:[[-72,-78,65],[-72,78,65],[72,78,65],[72,-78,65]],
  cache:[[-149,-26,11],[-142,32,11],[-131,-9,12],[-156,12,14]],
  start:[[0,0,16,-209,0],[0,33,6,-211,-100],[0,27,2,-235,106],[0,35,8,-268,93],[0,24,1,-236,4],
   [1,1,14,157,30],[1,18,7,195,-73],[1,12,3,222,78],[1,4,6,218,-34]],
  waves:[[8,[1,33,8,288,-95],[1,11,4,346,75]],[16,[1,40,3,291,112],[1,35,6,282,-128]]]},
 {front:'breakwater',name:'Breakwater',label:'Land',map:1,art:[27,38],sky:'#ecab70',landmark:'bunker',
  goal:'Capture the signal bunker on the eastern bluff. Outnumber its guards inside the ring for 8 seconds in total within 55 seconds.',
  hint:'The center is exposed. Split your forces between the rows of sandbags and send a squad around the mortar.',
  hills:[[183,0,199,223,54],[-73,-162,154,105,21],[-25,137,184,125,19]],
  point:[159,0,93],limit:55,need:8,
  walls:[[-171,85,86],[-152,-79,86],[-25,54,72],[-17,-58,72],[105,115,64],[105,-115,64]],
  start:[[0,11,9,-316,85],[0,11,9,-325,-74],[0,10,5,-275,-7],[0,27,3,-373,36],[0,13,3,-368,-76],[0,12,3,-397,124],
    [1,38,2,239,-95,1],[1,4,10,114,99,1],[1,12,3,116,-108,1],[1,11,9,187,0,1]],
  waves:[[10,[1,11,6,345,139],[1,0,7,365,-90]],[14,[0,11,7,-345,-109],[0,14,2,-342,83]]]},
 {front:'midnight',name:'Lantern Watch',label:'Siege',map:8,art:[12,42],sky:'#445589',landmark:'watchfire',weather:'rain',
  goal:'Keep the lantern burning for 60 seconds. Lose the watch if the horde outnumbers you in the ring for 7 seconds in total.',
  hint:'Watch the flares. They mark the next attack. Cover the rear with a rifle squad before the crawlers arrive.',
  hills:[[-47,0,179,164,31],[310,-159,200,166,23],[-294,148,185,142,16]],palette:[[19,29,50],[63,91,92],[65,61,74]],
  point:[-47,0,93],limit:60,need:7,
  walls:[[-115,47,74],[-115,-47,74],[22,46,74],[22,-46,74]],
  start:[[0,11,8,-36,0,1],[0,12,3,-6,0,1],[0,12,2,-86,0,1],[0,13,2,-62,38,1],[0,27,1,-55,-55,1],[0,38,1,-75,-22,1],
   [1,17,15,346,0],[1,42,9,330,-108]],
  waves:[[10,[1,17,16,392,118],[1,16,6,366,-120]],[21,[1,42,10,-392,70],[1,17,12,-387,-64],[1,17,15,357,45]],
   [33,[1,17,17,390,-140],[1,44,5,383,110],[1,42,10,-437,21]],[45,[1,17,15,-391,-103],[1,17,20,382,96],[1,40,3,368,-49]],[53,[1,16,9,-334,124],[1,42,13,301,-104]]]}
);
function frontierField(c,{rect,oval,add,grove,R,N}){
 const yard=c.front==='foundry',sea=c.front==='breakwater';
 const [cx,cy]=c.point;
 if(yard){
  for(let i=-15;i<=15;i++)for(let j=-8;j<=8;j++){
   const x=52*i,y=48*j;
   rect(x,y,51,47,['#586067bc','#41484fb6','#50555bbe','#677074ac'][N(4)]);
   rect(x,y,51,1,'#a7afb047');rect(x,y+46,51,2,'#121e2487');
   for(let s of [3,46])rect(x+s,y+4,2,2,'#1d2428a8')
  }
  for(let s of [-1,1]){
   for(let x=-724;x<724;x+=15)rect(x,s*29-16,6,32,'#372f31');
   for(let y of [-10,10]){
    rect(-724,s*29+y,1448,5,'#242330');rect(-724,s*29+y,1448,2,'#b2a290')
   }
   for(let i=-13;i<=13;i++)rect(i*32,s*126,19,4,'#edb550cc');
   for(let x of [-326,-87,104,328]){
    add('boiler',x,s*186,1.04);add('boiler',x+45,s*201,.75);
    rect(x-3,s*185-(s>0?46:0),6,46,'#c78046')
   }
  }
 }else if(sea){
  for(let i=-3;i<=3;i++){
   add('launch',coast(i*68)-68,i*68,.9);
   for(let x of [-205,-83,56])add('hedgehog',x+R(23),i*67+N(25)-10,.8+R(.26))
  }
  add('bunker',191,-80,1.22);add('bunker',244,119,.94);
  for(let s of [-1,1])grove('pine',292,197*s,11,129,.76)
 }else{
  for(let i=0;i<65;i++){
   const a=R(6.28),x=cx+Math.cos(a)*(243+N(267)),y=Math.sin(a)*(169+N(143));
   add(i%5?'pine':'ruin',x,y,.57+R(.68))
  }
  for(let i=0;i<24;i++){
   const a=i*Math.PI/12;
   add(i%3?'grave':'stone',cx+183*Math.cos(a),139*Math.sin(a),.63+R(.33))
  }
  add('watchfire',cx,0,.9);
  for(let s of [-1,1])add('flame',cx+s*77,-88,.92)
 }
 for(let j=0;j<65;j++){
  const x=N(sea?554:881)-(sea?219:444),y=N(456)-228,r=6+N(14);
  oval(x,y,r,r*.61,'#17131f47');oval(x-1,y-2,r*.72,r*.38,'#18141958');
  for(let i=0;i<7;i++)rect(x+N(2*r)-r,y+N(r)-r/2,2+N(4),2,i%3?'#161c2473':'#dec69372')
 }
}
function frontierProp(k,v,box,poly){
 const edge='#181c25',darkSteel='#354050',steel='#606e77',light='#a3b4b5',copper='#d38a46';
 if(k==='boiler'){
  box(-25,-83,50,84,edge);box(-22,-80,44,77,darkSteel);box(-20,-80,30,76,steel);box(-14,-80,6,75,'#849395');
  for(let y of [-77,-49,-11]){
   box(-26,y,52,8,edge);box(-25,y+1,50,5,'#88472c');box(-20,y+1,30,3,copper);
   for(let x=-21;x<24;x+=9)box(x,y+3,2,2,light)
  }
  box(-15,-90,32,7,edge);box(-10,-97,13,10,darkSteel);box(-10,-97,13,2,light);
  box(18,-59,13,44,edge);box(21,-56,6,37,copper);box(-7,-34,12,15,edge);box(-5,-32,8,10,'#ffc973')
 }else if(k==='bunker'){
  poly(edge,-54,0,-47,-36,26,-36,52,-21,54,0);
  box(-48,-29,77,26,'#686959');box(-42,-25,68,8,edge);box(-40,-24,59,2,'#34302b');
  poly('#43463f',29,-32,49,-19,50,-3,29,-3);
  poly('#aaa987',-51,-29,-39,-43,27,-43,52,-23,31,-29);box(-50,-31,80,4,'#cbc298');
  for(let j=0;j<12;j++)box(j*6-42,-10+(j*7)%5,4,2,'#484f47');
  box(13,-74,3,34,edge);box(16,-73,19,11,'#b14335');box(16,-69,19,2,'#ffcf71')
 }else if(k==='launch'){
  poly(edge,-51,-14,-29,-28,35,-28,52,-17,43,4,-34,4);
  box(-30,-24,65,23,steel);box(-25,-20,59,12,'#303840');box(-31,-7,68,6,darkSteel);box(-30,-8,68,2,light);
  box(-33,-35,16,23,darkSteel);box(-34,-35,18,3,light);box(-30,-30,10,6,edge);
  for(let i=0;i<4;i++)box(35+i*3,-19+i*3,7,15,i%2?light:steel)
 }else if(k==='hedgehog'){
  for(let s of [-1,1])for(let j=0;j<24;j++){box(s*(j-12)-3,-24+j,7,6,edge);box(s*(j-12)-2,-24+j,3,4,steel)}
  box(-18,-12,33,6,edge);box(-17,-12,31,2,light);box(-2,-12,5,5,copper)
 }else if(k==='watchfire'){
  for(let s of [-1,1]){box(s*11-3,-45,7,45,edge);box(s*11-1,-45,3,44,copper)}
  box(-14,-51,29,8,edge);box(-7,-46,15,22,edge);box(-5,-43,11,15,'#ff983d');box(-3,-40,6,11,'#fff8aa');
  poly('#524353',-19,-51,0,-65,19,-51);box(-18,-52,36,2,copper)
 }else return false;
 return true
}
function frontierRoute(u,d,c){
 const [x,y,r]=c.point,dx=x-u.x,dy=y-u.y,len=Math.hypot(dx,dy)||1;
 if(c.front==='midnight'?!u.t:c.front==='breakwater'&&u.t)return null;
 if(len<r*.68||d<stats[u.k][2]&&(!ranged(u)||d<57||u.k===38))return null;
 if(ranged(u)&&d<stats[u.k][2]&&u.t&&c.front==='foundry')return null;
 return [dx/len,dy/len]
}
function frontStep(m,dt){
 const [x,y,r]=m.c.point;
 let edge=0;
 for(const u of units)if(u.hp>0&&!u.crossing&&(u.x-x)**2+(u.y-y)**2<r*r)edge+=u.t?-1:1;
 m.edge=edge;
 if(m.c.front==='midnight'?edge<0:edge>0)m.progress[0]+=dt
}
function frontResult(m,a){
 const defend=m.c.front==='midnight';
 if(!a)return [false,'The last Tide fighter fell.'];
 if(m.progress[0]>=m.c.need)return [!defend,defend?'The lantern went dark.':'Tide secured the position.'];
 if(elapsed>=m.c.limit)return [defend,defend?'The lantern still burns.':'Time ran out before Tide secured the ring.'];
 return []
}
function frontRings(m,segment){
 const [x,y,r]=m.c.point,defend=m.c.front==='midnight';
 const [X,Y,z]=toScreen(x,y),frac=clamp(m.progress[0]/m.c.need,0,1);
 if(defend)glow(X,Y-30*z,(98+6*Math.sin(elapsed*8))*z,'#ffad5680');
 ellipse(X,Y,r*z,r*z*depth(),m.edge>0?'#6fedca1a':m.edge<0?'#ff684620':'#ffbd4715');
 for(let i=0;i<60;i++){
  const a=i*Math.PI/30,b=a+.086;
  segment(x+r*Math.sin(a),y-r*Math.cos(a),x+r*Math.sin(b),y-r*Math.cos(b),i<60*frac?colors[+defend]:'#ffdc8db5',i<60*frac?5:2)
 }
}
// One flare per incoming group, anchored at the actual entry point.
function waveSignals(){
 const wave=mission.c.waves?.[mission.next];
 if(!wave||wave[0]-elapsed>5)return;
 const t=5-wave[0]+elapsed;
 for(const [team,,,x,y] of wave.slice(1)){
  const [X,Y,z]=toScreen(x,y),a=colors[team];
  const lift=Math.min(74,24+t*50)*z;
  line(X,Y,X,Y-lift,a+'95',2*z);
  glow(X,Y-lift,(25+6*Math.sin(t*9))*z,a+'ce');
  ellipse(X,Y-lift,Math.max(2,4*z),Math.max(2,4*z),'#fffbd7');
  ellipse(X,Y,(13+12*(t%1))*z,8*z,a,true)
 }
}
