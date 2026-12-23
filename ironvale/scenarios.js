// Each scenario owns a temporary deployment. The sandbox is restored on exit.
const chapters=[
 {name:'Banner Hill',label:'Capture',map:0,art:[0,18],sky:'#859956',
  goal:'Outnumber Ember inside the gold ring for 12 seconds in total, or defeat them. Both armies can capture it.',
  hint:'Advance your shields into the ring. Keep the archers outside.',
  start:[[0,0,12,-143,0],[0,8,6,-188,-85],[0,1,8,-180,73],[0,2,8,-244,0],
         [1,18,8,142,-45],[1,7,8,138,58],[1,9,6,242,0],[1,16,10,214,-111]]},
 {name:'Hollowstead',label:'Survive',map:7,art:[12,17],sky:'#52678c',weather:'rain',
  goal:'Keep at least one defender alive for 50 seconds until dawn. The Risen return once. Fallen defenders join them.',
  hint:'Keep the medic close. The third wave comes from behind the barn.',
  start:[[0,12,2,-56,-36,1],[0,11,7,-65,51,1],[0,13,1,-113,9,1],[0,10,1,-142,59,1],[1,17,16,260,0]],
  waves:[[11,[1,17,19,368,-111],[1,16,8,323,95]],[23,[1,17,14,-401,12],[1,17,11,392,85]],[37,[1,17,19,330,-57],[1,16,6,-368,90]]]},
 {name:'Glass Pass',label:'Protect',map:3,art:[20,6],sky:'#90afc5',weather:'snow',
  goal:'Guard the marked frost mage for 40 seconds as riders cross the ice. The mage must survive.',
  hint:'Spearmen brace when holding. Brace again behind the first line if it breaks.',
  start:[[0,20,1,-210,0,1],[0,1,12,-100,0,1],[0,19,6,-150,0,1],[0,9,6,-234,15,1],[1,6,8,224,0],[1,7,7,310,0]],
  waves:[[12,[1,6,6,360,-55],[1,6,6,360,55],[1,2,6,411,0]],[27,[1,18,10,310,0],[1,6,6,393,-28],[1,9,5,411,52]]]},
 {name:'Saltwind',label:'Assault',map:1,art:[10,3],sky:'#c89962',
  goal:'Silence both shore cannons within 42 seconds. The surf slows your landing party.',
  hint:'Move a squad along the edge while the main force draws fire. Stay out of deep water.',
  start:[[0,10,4,-340,-46],[0,8,12,-292,40],[0,11,9,-391,38],[0,13,2,-371,-125],[0,14,3,-294,-108],
  [1,3,1,249,-87,1],[1,3,1,249,87,1],[1,4,10,139,-76,1],[1,0,8,80,70],[1,2,7,159,65,1]],
  waves:[[22,[1,6,5,382,-57],[1,8,8,360,97]]]},
 {name:'Ash Road',label:'Escort',map:4,art:[15,14],sky:'#a4513f',weather:'ash',
  goal:'Escort the tank across the striped line within 45 seconds. It keeps rolling and firing unless you take command.',
  hint:'Shield the tank from grenades. Charge restores its route after a Hold order.',
  start:[[0,15,1,-324,0],[0,11,7,-278,-83],[0,0,9,-227,72],[0,13,2,-293,21],[0,12,2,-308,112],
  [1,10,5,39,-157],[1,14,3,260,115],[1,4,8,211,16]],
  waves:[[10,[1,18,9,247,165],[1,10,3,348,-107]],[20,[1,3,1,420,-28,1],[1,11,5,398,93]]]},
 {name:'Starfall',label:'Hunt',map:2,art:[21,23],sky:'#7b538a',weather:'stars',
  goal:'Destroy the marked Colossus within 65 seconds and before it reaches the western seal. Drakes will join the fight.',
  hint:'The Colossus resists light weapons. Use the Titan and the lightning casters to break the escort.',
  start:[[0,5,1,-151,0],[0,21,2,-256,-81],[0,19,7,-113,-70],[0,7,7,-143,78],[0,9,4,-271,96],
    [1,23,1,311,0],[1,18,10,203,-60],[1,19,7,194,67],[1,20,3,299,-97]],
  waves:[[8,[1,22,2,376,91],[1,16,7,330,-120]]]},
 {name:'Fox Run',label:'Breakthrough',map:6,art:[26,25],sky:'#ce8c5e',
  goal:'Get four of your eight dragoons across the striped line within 32 seconds. Each rider counts once.',
  hint:'The riders head right automatically. Tap a squad and send it around the halberds. Charge puts them back on course.',
  start:[[0,26,4,-330,-95],[0,26,4,-330,95],[0,6,4,-240,0],[0,24,2,-263,41],
   [1,25,4,31,-56,1],[1,25,4,31,56,1],[1,9,2,167,0,1],[1,28,2,244,-102,1],[1,8,5,78,27]],
  waves:[[5,[1,16,6,350,86]]]},
 {name:'Bone Orchard',label:'Bounty',map:8,art:[29,30],sky:'#6c769b',weather:'stars',
  goal:'Defeat both marked gravebinders within 42 seconds. Fresh Risen emerge at the edges of the orchard.',
  hint:'The dead can join the enemy. Lead a berserker around the horde or bring a priest forward to heal the line.',
  start:[[0,24,2,-145,0],[0,31,5,-132,71],[0,19,6,-152,-70],[0,28,3,-226,0],[0,29,2,-245,82],
   [1,30,1,178,-105,1],[1,30,1,178,105,1],[1,17,14,89,-64],[1,17,10,108,70],[1,18,7,151,18]],
  waves:[[9,[1,17,7,307,-80],[1,16,8,-365,-92]],[21,[1,17,10,331,78],[1,30,1,333,0]]]},
 {name:'Twin Fires',label:'Signal',map:3,art:[27,31],sky:'#a0bad2',weather:'snow',
  goal:'Light both beacons in 38 seconds. Outnumber Ember in each circle for 10 seconds in total to light it.',
  hint:'Each flame stays lit. Move troops from a secured beacon to help the other wing. Engineers can build cover.',
  start:[[0,25,7,-143,-105],[0,0,7,-129,105],[0,27,3,-214,-125],[0,27,3,-214,125],[0,24,3,-184,0],[0,11,4,-266,50],
   [1,31,4,166,-106],[1,18,4,155,112],[1,28,3,250,-99],[1,28,3,252,95],[1,26,2,173,0]],
  waves:[[9,[1,6,4,340,-119],[1,8,6,327,100]],[23,[1,16,9,344,-75]]]}
];
let mission=null,cleared=[];
try{const record=JSON.parse(localStorage.getItem('ironvale-medals'));if(Array.isArray(record))cleared=record}catch{}
function squadList(list){
 return list.map(([t,k,n,x,y,defend])=>({t,k,n,x,y,defend,s:1}))
}
function gallery(historical=false){
 const fronts=historical==='fronts';
 historical=historical===true;
 modal('Scenarios','<div id="chapters" class="'+(historical?'historical':fronts?'fronts':'')+'"></div>',[['Back']]);
 const picker=document.createElement('div');picker.id='period';
 for(const past of [false,true,'fronts']){
  const tab=document.createElement('button');
  tab.textContent=past==='fronts'?'Frontiers':past?'History':'Original';
  tab.setAttribute('aria-pressed',past===(fronts?'fronts':historical));
  tab.onclick=()=>gallery(past);picker.append(tab)
 }
 $('title').append(picker);
 $('veil').firstElementChild.scrollTop=0;
 for(const [i,c] of chapters.entries()){
  if(!!c.front!==fronts||!!c.historic!==historical)continue;
  const button=document.createElement('button');button.dataset.id=i;
  button.innerHTML='<canvas width="178" height="67"></canvas><span>'+c.name+(c.date?' <em>'+c.date+'</em>':'')+'</span><small>'+(cleared.includes(i)?'★ ':'')+c.label+'</small>';
  $('chapters').append(button);
  paintCard(button.firstChild,c,i);button.onclick=()=>brief(i)
 }
}
function paintCard(card,c,i){
 const p=card.getContext('2d');p.imageSmoothingEnabled=false;
 let sky=p.createLinearGradient(0,0,0,66);sky.addColorStop(0,'#192735');sky.addColorStop(.67,c.sky);sky.addColorStop(1,'#1b191d');
 p.fillStyle=sky;p.fillRect(0,0,178,67);
 p.fillStyle=i===1||i===5?'#cce8e8':'#ffdfa6';p.beginPath();p.arc(91,22,13,0,7);p.fill();
 for(let j=0;j<2;j++)for(let x=0;x<178;x+=2){
  const y=35+10*j+Math.round(6*Math.sin(x*.067+i+j)+4*Math.cos(x*.16+i*6));
  p.fillStyle=j?'#18242b':'#20223398';p.fillRect(x,y,2,67-y)
 }
 for(let n=0;n<12;n++){
  const x=(n*49+i*12)%178;
  p.fillStyle='#172329';
  for(let j=0;j<4;j++)p.fillRect(x-j,27+j*4+n%3,2*j+1,5)
 }
 p.fillStyle='#101819';p.fillRect(0,57,178,10);
 p.drawImage(propSprite(c.landmark||mapIcons[c.map],1),59,-7,62,74);
 for(const t of [0,1]){
  const k=c.art[t],z=mount(k)?.85:huge(k)||k===20||k===21?.95:1.11;
  p.save();if(t){p.translate(178,0);p.scale(-1,1)}
  p.drawImage(sprite(k,t,-1,pose.rest,i%3),(card.closest('#presets')?55:41)-36*z,61-71*z,100*z,74*z);p.restore()
 }
 if(c.weather)for(let n=0;n<29;n++){
  p.fillStyle=i===4?'#ffb54e':'#d7faff98';p.fillRect(n*47%178,n*29%63,1,i===1?5:2)
 }
}
function brief(id){
 const c=chapters[id];
 const heading=c.historic?c.site+' · '+c.date:c.label+' · Play as Tide';
 const sides=c.historic?'<strong><b>'+c.armies[0]+' (you)</b> vs '+c.armies[1]+'</strong>':'';
 modal(c.name,'<div id="briefing"><canvas width="178" height="67"></canvas><div><small>'+heading+'</small>'+sides+'<p>'+c.goal+'</p></div></div><p class="hint"><b>Tip</b> &nbsp;'+c.hint+'</p>',[['Back',()=>gallery(c.front?'fronts':!!c.historic)],['Start battle',()=>launch(id)]]);
 paintCard($('briefing').firstChild,c,id);
 $('veil').firstElementChild.scrollTop=0
}
function launch(id){
 leaveTitle();
 const c=chapters[id];
 mission={id,c,saved:squads,map:biome};
 squads=squadList(c.start);
 if(c.historic||c.front||biome!==c.map)terrain(c.map);
 start()
}
function newMission(){
 const m=mission;
 m.next=0;m.edge=0;m.progress=[0,0];m.infected=[];m.vip=[];
 paused=true;
}
function setDefenses(u){
 if(!mission)return;
 let id=mission.id;
 if(mission.c.historic)boundPass(u,mission.c.historic);
 if(u.q.defend){u.command='hold';u.goal={x:u.x,y:u.y}}
 if((id===6&&u.k===26)||(id===7&&u.k===30&&mission.next===0)||(id===2&&u.k===20)||(id===3&&u.k===3)||(id===4&&u.k===15)||(id===5&&u.k===23)){
  mission.vip.push(u);
  if(id===5){u.hp=u.maxHp=1520;u.pace=.83}
  if(id===4){u.pace=1;u.hp=u.maxHp=725}
  if(id===2)u.hp=u.maxHp=146
 }
}
function scenarioMotion(u,d){
 if(!mission||u===hero||(u.command&&u.command!=='charge'))return null;
 const id=mission.id;
 if(mission.c.front)return frontierRoute(u,d,mission.c);
 if(mission.c.zone)return advanceOnZone(u,d,mission.c);
 if((id===4&&u.k===15)||(id===5&&u.k===23)){
  return [id===4?1:-1,clamp(-u.y/38,-1,1)]
 }
 if(id===6&&u.k===26&&!u.crossed)return [1,clamp((u.lane-u.y)/82,-1,1)];
 if(id===8&&!ranged(u)&&d>30){
  const side=u.lane<0?0:1,goal=mission.progress[side]<10?side:1-side;
  const x=-u.x,y=(goal?105:-105)-u.y,len=Math.hypot(x,y);
  if(len>43)return [x/len,y/len];
  if(!u.t&&mission.progress[goal]<10)return [0,0]
 }
 if(id===0&&!ranged(u)&&Math.hypot(u.x,u.y)>79&&d>32){
  let x=-u.x,y=-u.y,len=Math.hypot(x,y);
  return [x/len,y/len]
 }
 return null
}
function objectiveText(){
 const {id,progress,c,next,vip}=mission;
 const remain=t=>Math.max(0,Math.ceil(t-elapsed))+'s';
 const hp=()=>Math.max(0,Math.ceil(vip[0].hp))+' HP';
 let text;
 if(c.front)text=(c.front==='midnight'?'Breach ':'Capture ')+Math.min(100,Math.floor(100*progress[0]/c.need))+'% · '+remain(c.limit);
 if(c.historic)text=historicalText(mission,remain);
 if(!id)text='Tide '+Math.floor(progress[0])+'s · Hill 12s · Ember '+Math.floor(progress[1])+'s';
 if(id===1)text='Dawn in '+remain(50);
 if(id===2)text='Mage '+hp()+' · '+remain(40);
 if(id===3)text=vip.filter(u=>u.hp>0).length+' guns left · '+remain(42);
 if(id===4)text='Tank '+hp()+' · '+remain(45);
 if(id===5)text='Colossus '+hp()+' · '+remain(65);
 if(id===6)text=vip.filter(u=>u.crossed).length+'/4 across · '+remain(32);
 if(id===7)text=vip.filter(u=>u.hp>0).length+' marked · '+remain(42);
 if(id===8)text='Fires '+progress.map(n=>Math.min(100,Math.floor(n*100/10))+'%').join(' / ')+' · '+remain(38);
 const n=c.waves?.[next];
 return text+(n?' · '+(n[1][0]?'Wave':'Help')+' in '+remain(n[0]):'')
}
function scenarioStep(dt){
 const m=mission;
 if(!m)return;
 const n=m.c.waves?.[m.next];
 if(n&&elapsed>=n[0]){
  m.next++;spawn(squadList(n.slice(1)));message('Reinforcements · Wave '+(m.next+1));beep(173,.4,.055)
 }
 if(m.c.front)return frontStep(m,dt);
 if(m.c.historic)return historicalStep(m,dt);
 for(let i=m.infected.length-1;i>=0;i--){
  const a=m.infected[i];if(elapsed<a.at)continue;
  spawn(squadList([[1,17,1,a.x,a.y]]));m.infected.splice(i,1)
 }
 if(m.id===6)for(const u of m.vip)if(u.hp>0&&!u.crossed&&u.x>=311){
  u.crossed=true;logEvent('Dragoon #'+u.id+' broke through',0);pulse(u,40,gold);beep(660,.24)
 }
 if(m.id===8)for(let i=0;i<2;i++){
  if(m.progress[i]>=10)continue;
  let edge=0;
  for(const u of units)if(u.hp>0&&Math.hypot(u.x,u.y-(i?105:-105))<78)edge+=u.t?-1:1;
  if(edge>0)m.progress[i]+=dt;
  if(m.progress[i]>=10){beep(717,.4);logEvent((i?'South':'North')+' beacon lit',0);message('Beacon lit!')}
 }
 if(!m.id){
  let count=[0,0];
  for(const u of units)if(u.hp>0&&Math.hypot(u.x,u.y)<90)count[u.t]++;
  if(count[0]!==count[1])m.progress[+(count[1]>count[0])]+=dt
 }
}
function checkScenario(a,b){
 const {id,c,progress,vip}=mission;
 let win,why;
 if(c.front)[win,why]=frontResult(mission,a);
 else if(c.historic)[win,why]=historicalResult(mission,a,b);
 else if(id===0){
  if(!a||!b||Math.max(...progress)>=12){
   win=(!a||!b)?a>b:progress[0]>progress[1];why=(!a||!b)?'One army fell.':'The hill was held for 12 seconds.'
  }
 }else if(id===1&&elapsed>=50){win=a>0;why='Dawn broke over the farm.'}
 else if(id===2&&(vip[0].hp<=0||elapsed>=40)){win=vip[0].hp>0;why=win?'The mage escaped the pass.':'The frost mage fell.'}
 else if(id===3&&(vip.every(u=>u.hp<=0)||elapsed>=42)){win=vip.every(u=>u.hp<=0);why=win?'Both batteries fell silent.':'The guns held the shore.'}
 else if(id===4&&(vip[0].x>=311||vip[0].hp<=0||elapsed>=45)){win=vip[0].x>=311&&vip[0].hp>0;why=win?'The tank broke through.':vip[0].hp<=0?'The tank was destroyed.':'The convoy ran out of time.'}
 else if(id===5&&(vip[0].hp<=0||vip[0].x<=-317||elapsed>=65)){win=vip[0].hp<=0;why=win?'The Colossus shattered.':elapsed>=65?'The seal expired.':'The western seal broke.'}
 else if(id===6){
  const count=vip.filter(u=>u.crossed).length;
  if(count>=4||elapsed>=32||vip.filter(u=>u.crossed||u.hp>0).length<4){
   win=count>=4;why=count+' dragoons crossed the line.'
  }
 }
 else if(id===7&&(elapsed>=42||vip.every(u=>u.hp<=0))){win=vip.every(u=>u.hp<=0);why=win?'The marked pair fell.':'The gravebinders held the orchard.'}
 else if(id===8&&(elapsed>=38||progress.every(n=>n>=10))){win=progress.every(n=>n>=10);why=win?'Both beacons are burning.':'The pass went dark.'}
 if(win===undefined&&!a){win=false;why='No defenders remain.'}
 if(win===undefined)return;
 ended=true;
 if(win&&!cleared.includes(id)){cleared.push(id);try{localStorage.setItem('ironvale-medals',JSON.stringify(cleared))}catch{}}
 let best=units.filter(u=>!u.t).sort((x,y)=>y.kills-x.kills)[0];
 const [left,right]=c.armies||['Tide','Ember'];
 const summary=()=>modal(win?'★ Victory':'Defeat','<p><b>'+c.name+'</b> · '+elapsed.toFixed(1)+'s</p><p>'+why+'</p><p>'+left+' survivors · '+a+' &nbsp; '+right+' survivors · '+b+'</p><p>Top fighter · '+names[best.k]+' #'+best.id+' · '+best.kills+' kills</p>',
 [['Sandbox',deploy],['Report',()=>showReport(summary)],['Retry',start],[win&&id<chapters.length-1?'Next':'Scenarios',()=>{deploy();if(win&&id<chapters.length-1)brief(id+1);else gallery(c.front?'fronts':!!c.historic)}]]);summary()
}
function drawMission(time){
 const id=mission.id;
 function segments(x,y,X,Y,color,width){
  const [a,b,s]=toScreen(x,y),[c,d]=toScreen(X,Y);line(a,b,c,d,color,Math.max(1,width*s))
 }
 function stamp(k,x,y,size=1,v=0){
  let [X,Y,z]=toScreen(x,y);z*=size;
  if(z<0||X<-100*z||X>W+100*z||Y<-60*z||Y>H+160*z)return;
  ellipse(X,Y,z*23,z*5,'#12131d55');
  g.drawImage(propSprite(k,v),X-56*z,Y-137*z,112*z,144*z)
 }
 if(mission.c.front)return frontRings(mission,segments);
 if(mission.c.historic)return drawHistory(mission,time,segments);
 if(id===0){
  let [a,b,s]=toScreen(0,0);
  ellipse(a,b,90*s,79*s,'#ffd56c25');
  for(let i=0;i<48;i++){
   const a=i*Math.PI/24,b=a+.101;
   const col=i<mission.progress[0]*2?colors[0]:47-i<mission.progress[1]*2?colors[1]:gold;
   segments(90*Math.cos(a),90*Math.sin(a),90*Math.cos(b),90*Math.sin(b),col,3)
  }
  segments(0,0,0,-1,ink,8);line(a,b,a,b-91*s,ink,5*s);line(a,b,a,b-89*s,gold,2*s);
  for(let j=0;j<38;j+=2){
   g.fillStyle=j<4?'#ffe897':j>24?'#cd793d':'#eea037';
   g.fillRect(a+j*s,b-(86+Math.sin(j*.15-time*.006)*3)*s,2.1*s,(j>26?22-(j-26):22)*s)
  }
 }

 if(id===2){
  for(let sign of [-1,1])for(let j=0;j<18;j++){
   let x=j*22-188,y=sign*(113+Math.abs(x)*.06);
   stamp('stone',x,y+Math.sin(j*2)*10,1.4+Math.sin(j*19)*.63);
   stamp('stone',x+7,y+sign*19+Math.cos(j*4)*7,1.1+Math.sin(j*16)*.61);
   if(j%3===0)stamp('frost',x,y+sign*57,.63,j%2)
  }
 }
 if(id===3)for(let y of [-101,69])for(let i=0;i<6;i++){
  stamp('wall',192+Math.cos(i)*6,y+14*i,.90);
  if(i%2)stamp('stakes',-166,y+23*i,.92)
 }
 if(id===7)for(let side of [-1,1])for(let j=0;j<7;j++){
  const x=-155+j*53,y=side*(168+Math.sin(j*5)*21);
  stamp(j===0||j===6?'ruin':'stone',x,y,1.14);
  if(j%2)drawProp({x,y,k:'flame',size:.79,seed:.22},time)
 }
 if(id===8)for(let i=0;i<2;i++){
  const y=i?105:-105,lit=mission.progress[i]>=10;
  let [a,b,z]=toScreen(0,y);
  ellipse(a,b,z*78,z*65,lit?'#68ffcf48':'#ffcd6026');
  for(let j=0;j<40;j++){
   const angle=j*Math.PI/20;
   segments(78*Math.cos(angle),y+78*Math.sin(angle),78*Math.cos(angle+.129),y+78*Math.sin(angle+.129),j<mission.progress[i]*40/10?colors[0]:gold,4)
  }
  stamp('stone',0,y,1.27);
  if(lit)drawProp({x:0,y,k:'flame',size:1.6,seed:.34},time)
 }
 if(id===4||id===5||id===6){
  const x=id===5?-317:311;
  if(id===4)for(let y of [-41,41])for(let j=-11;j<12;j++)segments(j*35,y,j*35+16,y,'#efc68477',3);
  for(let i=-11;i<=11;i++)segments(x,i*14,x,i*14+14,i%2?gold:ink,9);
  for(let y of [-159,159]){
   stamp('ruin',x,y,1.4);drawProp({x,y,k:'flame',size:1.36,seed:.13},time)
  }
 }
}
function weather(time){
 const effect=mission?.c.weather||ambient[biome];
 if(!effect)return;
 const rain=effect==='rain',snow=effect==='snow';
 if(rain&&mission?.id===1){g.fillStyle='rgba(255,181,95,'+clamp((elapsed-35)/90,0,.19)+')';g.fillRect(0,0,W,H)}
 g.fillStyle=snow?'#e4fbffb0':effect==='ash'?'#f5ab57bb':'#b8caff8c';
 for(let i=0;i<98;i++){
  const x=(i*157.6+time*(rain?.08:.014)+12*Math.cos(i+time*.001))%W,y=(i*41.22+time*(rain?.36:snow?.043:.022))%H;
  if(rain)line(x,y,x+2,y+10,'#bddaff47',1);else g.fillRect(x,effect==='ash'?H-y:y,i%3?1:2,2)
 }
}
