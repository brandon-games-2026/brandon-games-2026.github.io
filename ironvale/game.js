'use strict';
const $=id=>document.getElementById(id), C=$('world'), g=C.getContext('2d'), clamp=(x,l,h)=>Math.max(l,Math.min(h,x)), rand=battleRandom;
const colors=['#69e2cd','#fc8266'], cloth=['#226f70','#ae3930'], dark=['#143c47','#6b2224'], ink='#110f10', gold='#f1bb62';
const names=['Guard','Spearman','Archer','Gunner','Musketeer','Titan','Lancer','Axeman'], roles=['Shield & sword','Long reach','Volley fire','Field cannon','Line infantry','Hammer sweep','Mounted charge','Shield breaker'];
const stats=[[125,48,25,25,.82],[93,52,44,31,1],[65,45,233,22,1.45],[160,23,365,56,4.6],[78,40,262,48,3.6],[1180,34,56,75,2.25],[155,89,49,38,1.24],[106,53,30,49,1.18]];
for(const [name,role,cost,hp,speed,range,damage,cd,wind,recover] of recruits){
 names.push(name);roles.push(role);costs.push(cost);stats.push([hp,speed,range,damage,cd]);windTime.push(wind);returnTime.push(recover)
}
enlistHouses();rosters[4][1]=Array.from(names.keys());
let W,H,scale,dpr,cam={x:0,y:0,z:1},units=[],squads=[],history=[],shots=[],fx=[],playing=false,paused=false,chosen=null,hero=null,kind=0,shape=0,count=8,elapsed=0,rate=1,ended=false;
const size=u=>scaleOf(u.k);
const forms=['Line','Block','Wedge','Loose'],keys={},pad={x:0,y:0},pointers=new Map();

function beep(freq=300,len=.08,vol=.025,type='triangle'){
 if(!sound||!ctx||demo&&freq!==480)return;
 let o=ctx.createOscillator(),a=ctx.createGain();o.type=type;o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(freq*.35,ctx.currentTime+len);a.gain.value=vol;a.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+len);o.connect(a);a.connect(output);o.start();o.stop(ctx.currentTime+len)
}
function controlZoom(){return clamp(Math.min(5,H/(138*size(hero)),W/(174*size(hero)))/scale,.9,5.6)}
let backdropDrawn=false;
function resize(){
 backdropDrawn=false;
 const rotating=W&&H&&(W>H)!==(C.clientWidth>C.clientHeight);
 W=C.clientWidth;H=C.clientHeight;dpr=Math.min(devicePixelRatio,2);C.width=W*dpr;C.height=H*dpr;
 scale=Math.min(W/660,H/395);if(W/H<1)scale=W/606;
 g.setTransform(dpr,0,0,dpr,0,0);if(demo){demo.staticFrame=false;framePreview()}else if(hero)cam.z=controlZoom();else if(rotating&&!tracking)fit()
}
new ResizeObserver(resize).observe(C);resize();
function fit(){
 tracking=false;$('follow').classList.remove('on');
 let w=mission?365:biome===10?395:294,h=mission?.c.historic?201:mission?181:biome===10?198:165;
 for(let u of units)if(u.hp>0){
  w=Math.max(w,Math.abs(u.x)+34);h=Math.max(h,Math.abs(u.y)+18*size(u))
 }
 cam={x:biome===10?-44:0,y:mission?.c.historic?-29:biome===11?-33:-12,z:clamp(Math.min(1.22,W/(w*2.55*scale),H/((h+12)*2.43*scale)),.20,1.22)}
}
function constrain(){cam.x=clamp(cam.x,-800,800);cam.y=clamp(cam.y,-455,455)}
function zoom(z,x=W/2,y=H/2){tracking=false;$('follow').classList.remove('on');let [a,b]=groundPoint(x,y);cam.z=clamp(z,.20,5.6);let [c,d]=groundPoint(x,y);cam.x+=a-c;cam.y+=b-d;constrain()}
$('plus').onclick=()=>zoom(cam.z*1.35);$('minus').onclick=()=>zoom(cam.z/1.35);$('fit').onclick=()=>{
 if(playing)return fit();
 const old=cam;fit();
 if(Math.abs(old.z-cam.z)<.02&&Math.abs(old.x-cam.x)<6&&Math.abs(old.y-cam.y)<6){
  cam={x:0,y:0,z:Math.min(W/2180,H/1080)/scale};
  message('Full field · Tap fit again for armies')
 }
};
let timer;
function loadPreset(list,map=0){
 change();squads=list;if(map!==biome)terrain(map);reset();fit();save()
}
function host(t,k,x,groups,n,spacing){
 return Array.from({length:groups},(_,i)=>({k,t,x:(t?1:-1)*x,y:(i-(groups-1)/2)*spacing,s:1,n}))
}
$('missions').onclick=gallery;
$('campaign').onclick=companyPanel;
$('armies').onclick=armyMenu;
const presets=[
 ['Shieldbreak',()=>loadPreset(shieldbreakArmies(),0)],
 ['Bannerfall',bannerfall],
 ['Ridge Charge',()=>loadPreset([
 ...host(0,6,196,2,4,153),...host(0,7,155,1,7,0),...host(0,2,260,1,6,0),
 ...host(1,1,88,2,9,123).map(q=>({...q,stance:1})),...host(1,0,152,1,6,0),...host(1,4,225,2,4,124)
 ],11)],
 ['Keep Siege',siege],
 ['Shield Lines',()=>loadPreset(defaults())],
 ['Steel vs. Powder',()=>loadPreset([
 ...[0,1,2].flatMap((k,i)=>host(0,k,135+52*i,2,12,124)),
 ...host(1,4,160,2,12,124),...host(1,3,220,1,3,0),...host(1,0,96,1,10,0)],1)],
 ['Titan at Dusk',()=>loadPreset([...host(0,5,146,1,1,0),...host(0,4,223,2,5,100),
 ...host(1,0,100,2,12,116),...host(1,1,186,2,8,104),...host(1,2,238,1,6,0)],2)],
 ['Grand Melee',()=>loadPreset([0,1].flatMap(t=>[0,0,1,2].flatMap((k,i)=>host(t,k,230+108*i,4,10,177))))],
 ['Skirmish',()=>loadPreset([0,1].flatMap(t=>[0,1,2].map((k,i)=>({k,t,x:(t?1:-1)*(85+i*25),y:i*65-65,n:2,s:3}))))],
 ['Arena Brawl',()=>loadPreset([...host(0,19,141,2,8,116),...host(0,8,213,1,6,0),...host(1,31,156,2,9,122),...host(1,18,223,1,6,0)],5)],
 ['Thousand Spears',()=>loadPreset(grandRanks(),0)],
 ['Ring of Steel',()=>loadPreset(ringOfSteel(),0)],
 ['Broken Ranks',()=>loadPreset(brokenRanks(),0)],
 ['Seven Against One',()=>loadPreset(lastGuard(),0)]
];
$('map').onclick=mapGallery;
function message(t){$('msg').textContent=t;$('msg').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('msg').hidden=true,1700)}
function defaults(){
 return [0,1].flatMap(t=>[[2,215,-45,8],[1,156,-45,8],[0,95,-45,8],[2,215,65,8],[1,156,65,8],[0,95,65,8]].map(([k,x,y,n])=>({k,x:x*(2*t-1),y,t,n,s:1})))
}
function save(){try{localStorage.setItem('ironvale1',JSON.stringify(squads));localStorage.setItem('ironvaleMap',biome)}catch{}}
try{squads=JSON.parse(localStorage.getItem('ironvale1'))||defaults()}catch{squads=defaults()}
let mapId=0,drops=[];
try{mapId=Number(localStorage.getItem('ironvaleMap'))}catch{}
terrain(0);
function reset(){
 $('field').classList.toggle('historical',!!mission?.c.historic);
 $('field').classList.toggle('courtyard',mission?.c.historic==='waterloo');
 $('armyA').textContent=mission?.c.armies?.[0]||'Tide';
 $('armyB').textContent=mission?.c.armies?.[1]||'Ember';
 grid.clear();refreshAt=0;resetClash();
 looseHorses=[];effectsPool.length=0;marks=[];clouds=[];drops=[];debris=[];flashes=[];single=false;shake=0;tracking=false;
 clearTimeout(timer);$('msg').hidden=true;
 units=[];fx=[];shots=[];elapsed=0;ended=false;rate=1;paused=false;chosen=hero=null;
 woods=props.filter(p=>['pine','frost','oak','dead'].includes(p.k));initField();fieldSites();selectedLayout=null;
 if(mission)newMission();if(expedition)paused=true;
 spawn(squads);
 // Keep the same visual scale through reinforcements, casualties and zooms.
 rankScale=1-.11*clamp((units.length-200)/650,0,1)-.14*clamp((units.length-24)/78,0,1);
 updateUI()
}
function spawn(list){
 for(let q of list){
 q.volley=null;
 let rows=q.s===0?Math.min(q.n,9):q.s===1?Math.ceil(Math.sqrt(q.n*1.5)):q.s===2?q.n:Math.ceil(Math.sqrt(q.n));
 let spread=huge(q.k)?52:mount(q.k)?48:q.s===3?38:q.k===3||q.k===38?36:23;
 for(let j=0;j<q.n;j++){
 let r=j%rows-(rows-1)/2,col=Math.floor(j/rows)-(Math.ceil(q.n/rows)-1)/2;
 let x=q.x+(r%2)*3+Math.sin(j*87+q.x)*4+(q.s===2?(Math.abs(r)-rows/4)*(q.t?1:-1)*19:col*spread*1.22),y=q.y+r*spread+Math.sin(j*49+q.y)*1.5;
 let veteran=q.veterans?.[j];
 units.push({id:units.length+1,pursuers:0,kills:0,shield:veteran?.shield??shieldHP(q.k),stun:0,special:0,scanLoot:0,variant:(j+list.indexOf(q))%3,
 homeX:x,momentum:0,air:0,action:0,brace:0,retreat:0,mx:0,my:0,command:null,lane:y,swing:0,vx:0,vy:0,q,t:q.t,k:q.k,banner:j===0&&q.n>4&&q.k===0,x:clamp(x,mission?-445:q.t?11:-790,mission?445:q.t?790:-11),y:clamp(y,mission?-268:-440,mission?268:440),hp:veteran?.hp??stats[q.k][0],maxHp:veteran?.maxHp??stats[q.k][0],face:q.t?-1:1,pace:.81+rand()*.34,cd:q.k===4?.28+Math.floor(j/rows)*.32+rand()*.13:rand()*1.3,step:rand()*8,walk:false,hit:0,attack:0,dead:0,target:null,scan:0,say:0,block:false})
 const a=units[units.length-1];
 Object.assign(a,{courage:.72+(a.id*13%17)*.037,outfit:veteran?.outfit,variant:veteran?.variant??a.variant,k:veteran?.k??a.k,veteran,callsign:veteran?.callsign,rank:q.rank||0,runUp:0,strikes:0,style:0,stepBack:0,recoil:0,recoilDir:0,pressure:0,shaken:0,support:.5+rand()*.6,inspired:0,skill:0,damage:0,dug:false,digTime:0});
 kitInit(a,veteran);issueUniform(a);appearance(a);
 if(q.pattern){a.pattern=q.pattern;a.outfit=q.pattern.coat;a.pace*=[1,.88,1,.8][a.pattern.temper];if(a.pattern.temper===3){if(a.shield)a.shield+=40;else a.hp=a.maxHp+=40}}if(a.k===24)a.banner=true;
 if(biome===10)garrison(a);
 setDefenses(a)
 }}
}
function updateUI(){
 if(demo){
  let tide=0,ember=0;
  for(const u of units)if(u.hp>0)u.t?ember++:tide++;
  return previewScore(tide,ember)
 }
 $('campaign').hidden=playing;
 $('objective').hidden=!mission&&!expedition;
 if(expedition)$('objective').textContent=(paused&&!elapsed?'Tap Play · ':'')+expedition.name+' · '+(expedition.stage+1)+'/5';
 $('back').textContent=mission||expedition||wave?'Exit':'Sandbox';
 $('tip').hidden=!!(mission||expedition)&&!hero&&!chosen;
 if(playback||sharedSeed){$('objective').hidden=false;$('objective').textContent=playback?'Replay':'Peer battle'}
 if(mission)$('objective').textContent=(paused&&elapsed===0?'Tap Play · ':'')+objectiveText();
 $('map').textContent=biomes[biome];
 $('cinema').hidden=!!hero;
 if(cinema)$('moviePause').textContent=paused?'Play':'Pause';
 $('follow').hidden=!!hero;$('follow').classList.toggle('on',tracking);
 let a=0,b=0;for(let u of units)if(u.hp>0)u.t?b++:a++;
 $('left').textContent=a;$('right').textContent=b;$('balance').style.width=(a+b?a*100/(a+b):50)+'%';$('total').textContent=a+b+' / 1000'
 $('clock').textContent=playing?String(Math.floor(elapsed/60)).padStart(2,'0')+':'+String(Math.floor(elapsed%60)).padStart(2,'0'):'DEPLOY';
 $('battlebar').hidden=!playing;$('side').hidden=playing;$('pause').textContent=paused?'Play':'Pause';$('speed').textContent=rate+'×';
 $('gear').hidden=$('stick').hidden=$('ctrl').hidden=$('leave').hidden=!hero||!!playback;$('zoom').hidden=!!hero;
 $('cmd').hidden=!chosen||!!hero;
 $('dig').classList.toggle('on',chosen?.command==='dig');
 $('scope').textContent=ordersAll?'Army':single?'Solo':'Squad';
 $('scope').classList.toggle('on',single||ordersAll);
 $('hold').classList.toggle('on',chosen?.command==='hold');$('charge').classList.toggle('on',chosen?.command==='charge');
 if(chosen)$('cmdTitle').textContent=intel(chosen);
 if(hero){
  $('skill').textContent=hero.skill>elapsed?(hero.skill-elapsed).toFixed(1):abilityNames[hero.k];
  $('skill').disabled=hero.skill>elapsed||paused||!!hero.crossing;
  let label=hero.shield?'Bash':hero.k===15?'Ram':huge(hero.k)?'Stomp':hero.k===16||hero.k===22?'Pounce':'Kick';
  $('special').textContent=hero.special>0?hero.special.toFixed(1):label;
  $('special').disabled=hero.special>0||paused||!!hero.crossing;
  $('block').textContent=hero.shield?'Block':'Guard'
 }
 $('tip').textContent=!playing?'Tap to deploy · Press and hold to edit':hero?(hero.callsign||titleOf(hero))+'  '+Math.ceil(hero.hp)+' HP'+(hero.shield?' · '+Math.ceil(hero.shield)+' shield':''):chosen?'Tap to move · Hold a foe to focus':wave?.draft?'Free Blades · Wave '+wave.number:wave?'Wave '+wave.number+' · Defend Tide':'Tap a soldier to command'
 if(lesson){instructor();return}
 if(mission){if(playing&&!ended)checkScenario(a,b);return}
 if(playing&&!ended&&(!a||!b)&&!units.some(u=>u.rise&&!(u.t?b:a))){ended=true;
 if(arena)return trialResult(a>0);
 if(expedition)return roadResult(a>0);
 if(wave)return waveResult(a);
 finishRecord();standardResult(a,b)}
}
function standardResult(a,b){
 const best=units.slice().sort((x,y)=>y.kills-x.kills)[0];
 let tally=[0,1].map(t=>names.map((name,k)=>{let team=units.filter(u=>u.t===t&&u.q.k===k);return team.length?'<div>'+name+' · '+team.reduce((sum,u)=>sum+u.kills,0)+'</div>':''}).join(''));
 modal(a||b?(a?'Tide':'Ember')+' wins':'Draw','<p>'+Math.max(a,b)+(Math.max(a,b)===1?' survivor after ':' survivors after ')+elapsed.toFixed(1)+' seconds of combat.</p><p><b>Top fighter</b> · '+(best.t?'Ember ':'Tide ')+titleOf(best)+' #'+best.id+' · '+best.kills+(best.kills===1?' kill':' kills')+'</p><div class="setup results"><div><b>Tide kills</b>'+tally[0]+'</div><div><b>Ember kills</b>'+tally[1]+'</div></div>',[['Menu',titleScreen],['Report',()=>showReport(()=>standardResult(a,b))],[playback?'Replay again':'Rematch',start],['Sandbox',deploy]])
}
function change(){history.push({list:squads.slice(),map:biome});if(history.length>32)history.shift()}
function place(x,y){
 if(selectedLayout){const q=selectedLayout;return changeSquad(q,{...q,x:clamp(x,-790,790),y:clamp(y,-440,440),t:+(x>0)})}
 let n=quantity();
 if(units.length+n>1000)return message('Limit of 1000 troops')
 if(Math.abs(x)>790||Math.abs(y)>440)return message('Deploy inside the field')
 change();squads.push({k:kind,t:+(x>0),x,y,n,s:shape});reset();save();beep(240)
}
function quantity(){return Math.ceil(count/capOf(kind))}
let previewStart=-Infinity;
function drawIcon(k,canvas,state=pose.rest,frame=-1){
 const p=canvas.getContext('2d');p.imageSmoothingEnabled=false;
 const z=[1.07,.99,1.15,1.1,1.12,.97,.65,1.07,1.04,1.1,1.03,1.13,1,1.14,1,.83,1.02,1.18,1.03,1.04,.94,.94,.84,1,.87,.96,.7,1,.99,.92,.92,.94,.78,.99,1.02,.97,.73,.69,1.1,1.02,.98,1.14,1.2,1.08,1.1,.99,1.04,1.08][rigOf(k)],x=[21,12,23,16,20,21,20,21,22,22,22,20,18,23,17,21,30,21,21,21,23,23,26,23,21,12,25,21,22,21,21,21,30,18,25,23,26,25,19,21,18,22,25,19,22,22,23,23][rigOf(k)];
 p.clearRect(0,0,56,56);
 p.drawImage(sprite(k,0,frame,state),x-36*z,54-71*z,100*z,74*z)
}
function previewTroop(now){
 const t=(now-previewStart)/1000;
 const icon=$('u'+kind).firstChild;
 if(t>=2.1+windTime[kind]+returnTime[kind]){drawIcon(kind,icon);previewStart=-Infinity;return}
 const z=mount(kind)||[5,20,21,25,32,33,40].includes(kind)?.69:.85;
 const p=icon.getContext('2d');
 p.clearRect(0,0,56,56);p.save();p.translate(22,53);p.scale(z,z);
 troopFrame(p,...drill(kind,0,t),z);p.restore()
}
function toolbar(){
 let group=kind>>3;
 $('group').textContent=companies[group];
 for(let i=0;i<names.length;i++){
  $('u'+i).hidden=(i>>3)!==group;
  $('u'+i).classList.toggle('on',kind===i);$('u'+i).setAttribute('aria-pressed',String(kind===i))
 }
 $('amount').textContent=quantity()+(quantity()>1?' units':' unit');
 $('form').innerHTML=formationIcon(shape)+forms[shape];
 $('form').setAttribute('aria-label','Change formation, currently '+forms[shape]);
 $('less').disabled=quantity()<=1;$('more').disabled=count>=16
}
for(let i=0;i<names.length;i++){
 let b=document.createElement('button');b.id='u'+i;b.title=names[i]+' · '+roles[i];b.setAttribute('aria-label',names[i]);
 b.innerHTML='<canvas width="56" height="56"></canvas><div>'+names[i]+'</div>';
 drawIcon(i,b.firstChild);
 b.onclick=()=>{
  drawIcon(kind,$('u'+kind).firstChild);kind=i;previewStart=performance.now();toolbar();message(names[i]+' · '+roles[i])};$('units').append(b)
}
function switchGroup(dir){
 const target=(kind-(kind%8)+dir*8+names.length)%names.length;
 drawIcon(kind,$('u'+kind).firstChild);kind=target;previewStart=performance.now();
 toolbar();$('msg').hidden=true
}
$('prev').onclick=()=>switchGroup(-1);$('next').onclick=()=>switchGroup(1);$('group').onclick=()=>troopPicker(kind>>3,true);
$('form').onclick=()=>{shape=(shape+1)%4;toolbar()}
$('less').onclick=()=>{count=Math.max(1,count-capOf(kind));toolbar()};$('more').onclick=()=>{count=Math.min(16,count+capOf(kind));toolbar()}
$('undo').onclick=()=>{if(history.length){let h=history.pop();squads=h.list;if(biome!==h.map)terrain(h.map)}else if(squads.length)squads.pop();reset();fit();save()}
$('clear').onclick=()=>modal('Reset battlefield?','<p>Clear the field or restore the starting armies? You can undo either choice.</p>',[['Cancel'],['Restore',()=>{loadPreset(defaults())}],['Clear',()=>{change();squads=[];reset();save()}]])
function modal(name,html,buttons){
 $('title').textContent=name;$('copy').innerHTML=html;$('choices').replaceChildren();
 for(let [label,fn] of buttons){let b=document.createElement('button');b.textContent=label;b.onclick=()=>{$('veil').hidden=true;fn?.()};$('choices').append(b)}
 const lastChoice=$('choices').lastChild;
 if(['Dismiss','Retire','Clear','End run','Leave','Remove'].includes(lastChoice.textContent))lastChoice.classList.add('warning');
 else if(!['Cancel','Back','Close','Hall of Fame','Next'].includes(lastChoice.textContent))lastChoice.classList.add('action');
 $('veil').hidden=false;$('copy').scrollTop=0;release()
}
$('gear').onclick=kitPanel;$('help').onclick=guide;
$('skill').onclick=()=>{if(hero&&!playback){logInput('skill',hero.id);ability(hero)}};
$('dig').onclick=()=>orders('dig');
function start(){
 if(![0,1].every(t=>squads.some(q=>q.t===t)))return message('Deploy troops on both sides first')
 beginRecord();playing=true;reset();resize();fit();beep(190,.6,.08,'sawtooth')
}
function deploy(){
 resetTape();arena=lesson=null;
 if(exhibition){squads=exhibition.saved;if(biome!==exhibition.map)terrain(exhibition.map);exhibition=null}
 if(expedition){squads=expedition.saved;if(biome!==expedition.map)terrain(expedition.map);expedition=null}
 if(mission){
  const previous=mission;mission=null;squads=previous.saved;
  if(previous.c.historic||previous.c.front||biome!==previous.map)terrain(previous.map)
 }
 if(wave){squads=wave.saved;if(biome!==wave.map)terrain(wave.map);wave=null}playing=false;reset();resize();fit();release()}
$('start').onclick=start;$('back').onclick=()=>{if(expedition)modal('Return to camp?', '<p>Leave this battle and return to your last checkpoint.</p>',[['Stay'],['Camp',()=>{deploy();routePanel()}]]);else if(mission)modal('Leave scenario?','<p>End the battle and return to your sandbox.</p>',[['Stay'],['Leave',deploy]]);else if(wave?.draft)modal('Return to camp?','<p>Leave the fight and return to your pre-battle roster.</p>',[['Stay'],['Camp',()=>{deploy();openDraft()}]]);else if(wave)modal('End survival run?','<p>Return to the sandbox and lose this run.</p>',[['Stay'],['End run',deploy]]);else deploy()};$('speed').onclick=()=>{rate=rate===1?2:rate===2?3:rate===3?.5:1;updateUI()}
$('pause').onclick=()=>{paused=!paused;updateUI()}
$('deselect').onclick=()=>{chosen=null;updateUI()}
$('scope').onclick=()=>{if(ordersAll){ordersAll=false;single=false}else if(single){ordersAll=true;single=false}else single=true;updateUI()}
$('hold').onclick=()=>orders('hold');
$('charge').onclick=()=>orders('charge');
$('possess').onclick=()=>{if(lesson&&lesson.stage<3)return message(instructions[lesson.stage]);if(!chosen||chosen.hp<=0||ended)return;$('msg').hidden=true;hero=chosen;chosen=null;hero.powerUntil=hero.guardTime=0;hero.heavy=false;$('attack').classList.remove('primed');tracking=false;hero.locked=null;cam={x:hero.x,y:hero.y-heightAt(hero.x,hero.y)-16*size(hero),z:controlZoom()};paused=false;rate=1;$('attack').textContent=huge(hero.k)?'Smash':hero.k===20||hero.k===21?'Cast':ranged(hero)?'Fire':hero.k===16?'Bite':'Strike';updateUI()}
$('cinema').onclick=()=>film(true);
$('movieExit').onclick=()=>film(false);
$('moviePause').onclick=()=>$('pause').click();
$('follow').onclick=()=>{view=null;if(tracking)fit();else{tracking=true;chosen=null}updateUI()}
$('special').onclick=()=>{
 if(!hero||hero.special>0||paused||ended||hero.crossing)return;
 if(playback)return;logInput('bash',hero.id);
 if(!shove(hero))message('Move closer')
 updateUI()
}
function leave(){if(hero)hero.locked=null;hero=null;fit();release();updateUI()}
$('leave').onclick=leave;
function tap(x,y){
 if(demo||cinema)return;
 if(!playing)return place(x,y);
 if(ended||playback||sharedSeed||!$('veil').hidden)return;
 const [px,py]=toScreen(x,y);let near=null,best=Infinity;
 for(let u of units)if(u.hp>0&&(!hero||hero.t!==u.t)){let [X,Y,Z]=toScreen(u.x,u.y),s=Z*size(u),h=chest(u.k),d=Math.hypot(X-px,Y-py-(u.prone?10:h)*s);if(d<Math.max(19,(h+1)*s)&&d<best){near=u;best=d}}
 if(hero){
  hero.locked=near===hero.locked?null:near;
  hero.target=hero.locked||nearest(hero);hero.scan=0;
  message(hero.locked?'Target · '+names[near.k]+' #'+near.id:'Auto aim');return
 }
 if((expedition||arena||lesson||wave?.draft)&&near?.t){message(names[near.k]+' · '+Math.ceil(near.hp)+' HP · '+near.kills+' KO');return}
 if(lesson&&lesson.stage<3&&near===chosen)return;
 if(near&&near===chosen){$('possess').click();return}
 if(near){tracking=false;chosen=near;beep(500)}
 else if(chosen){
 orders('move',x,y)
 }
 updateUI()
}
function pointer(e){let r=C.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}
let dragged=false,longPress;
C.onpointerdown=e=>{if(cinema)return;C.setPointerCapture(e.pointerId);let p=pointer(e);p.start=p.x;p.top=p.y;pointers.set(e.pointerId,p);dragged=pointers.size>1;clearTimeout(longPress);
 if(playing&&chosen&&!dragged&&!hero)longPress=setTimeout(()=>{
  if(!dragged&&pointers.has(e.pointerId))markTarget(p.start,p.top)
 },390);
 if(!playing&&!dragged)longPress=setTimeout(()=>{if(!dragged&&pointers.has(e.pointerId))editPosition(p.start,p.top)},510)
}
C.onpointermove=e=>{
 let p=pointers.get(e.pointerId);if(!p||hero)return;let v=pointer(e),other=[...pointers.values()].find(a=>a!==p)
 if(other){let d=Math.hypot(other.x-p.x,other.y-p.y);if(d>1)zoom(cam.z*Math.hypot(other.x-v.x,other.y-v.y)/d,(v.x+other.x)/2,(v.y+other.y)/2)}
 else if(dragged||Math.hypot(v.x-p.start,v.y-p.top)>6){dragged=true;tracking=false;$('follow').classList.remove('on');cam.x-=(v.x-p.x)/scale/cam.z;cam.y-=(v.y-p.y)/scale/cam.z/depth();constrain()}
 Object.assign(p,v)
}
C.onpointerup=e=>{clearTimeout(longPress);let p=pointers.get(e.pointerId);pointers.delete(e.pointerId);if(!dragged&&p&&!mapJump(p.x,p.y))tap(...project(p.x,p.y))}
C.onpointercancel=e=>pointers.delete(e.pointerId)
C.onwheel=e=>{e.preventDefault();if(cinema)return;let p=pointer(e);zoom(cam.z*Math.exp(-e.deltaY*.001),p.x,p.y)}
function stick(e){let r=$('stick').getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,d=Math.max(34,Math.hypot(x,y));pad.x=x/d;pad.y=y/d;$('nub').style.transform='translate('+pad.x*32+'px,'+pad.y*32+'px)'}
$('stick').onpointerdown=e=>{e.target.setPointerCapture(e.pointerId);stick(e)}
$('stick').onpointermove=e=>{if(e.buttons)stick(e)}
$('stick').onlostpointercapture=()=>{pad.x=pad.y=0;$('nub').style.transform=''}
for(let id of ['attack','block']){$(id).onpointerdown=e=>{e.target.setPointerCapture(e.pointerId);keys[id]=true};$(id).onlostpointercapture=()=>keys[id]=false}
function release(){clearTimeout(longPress);for(let k in keys)keys[k]=false;$('stick').onlostpointercapture();pointers.clear()}
onkeydown=e=>{
 if(!$('veil').hidden){
  if(e.code==='Escape'){
   const back=[...$('choices').children].find(b=>['Back','Cancel','Close','Stay','All troops'].includes(b.textContent));
   back?.click()
  }
  return
 }
 if(playback||sharedSeed)return;if(cinema&&e.code==='Escape')film(false);keys[e.code]=true;if(e.code==='Space')e.preventDefault()};onkeyup=e=>keys[e.code]=false;onblur=release;
toolbar()
const upright=matchMedia('(orientation:portrait) and (max-width:600px), (orientation:portrait) and (pointer:coarse) and (max-width:767px)');
function checkOrientation(){
 const locked=upright.matches;
 $('rotate').hidden=!locked;
 for(const el of document.querySelectorAll('header,main,#home,#veil'))el.inert=locked;
 release();
 if(!locked){resize();return}
 const inBattle=playing&&!ended&&!demo;
 if(inBattle){paused=true;updateUI()}
 $('rotateText').textContent=inBattle?'Battle paused. Turn sideways, then tap Play to resume.':'Turn sideways to play.';
 const p=$('rotate').querySelector('canvas').getContext('2d');
 p.clearRect(0,0,280,130);p.imageSmoothingEnabled=false;
 for(let t=0;t<2;t++){
  p.save();if(t){p.translate(280,0);p.scale(-1,1)}
  p.fillStyle='#0d1714';p.beginPath();p.ellipse(38,110,26,5,0,0,Math.PI*2);p.fill();
  p.drawImage(sprite(t?7:0,t,-1,pose.rest),-34,-32,200,148);p.restore()
 }
 p.strokeStyle=gold;p.lineWidth=4;p.strokeRect(104,58,72,40);
 p.fillStyle=gold;p.fillRect(165,74,4,9);
 p.beginPath();p.arc(140,60,33,-2.81,-.56);p.stroke();
 p.beginPath();p.moveTo(154,42);p.lineTo(169,45);p.lineTo(172,30);p.stroke()
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){release();if(!demo&&playing&&!ended){paused=true;updateUI()}}
});
upright.addEventListener('change',checkOrientation);

let noiseBuffer,quietUntil=0;
function impact(volume,len,frequency){
 if(!sound||ctx?.state!=='running'||ctx.currentTime<quietUntil)return;
 quietUntil=ctx.currentTime+(demo?.22:.045);
 if(!noiseBuffer){
  noiseBuffer=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
  let data=noiseBuffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=2*Math.random()-1
 }
 let src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain(),now=ctx.currentTime;
 src.buffer=noiseBuffer;filter.type='lowpass';filter.frequency.setValueAtTime(frequency,now);
 filter.frequency.exponentialRampToValueAtTime(100,now+len);
 gain.gain.setValueAtTime(volume,now);gain.gain.exponentialRampToValueAtTime(.001,now+len);
 src.connect(filter);filter.connect(gain);gain.connect(demo?farField:output);src.start();src.stop(now+len)
}
function particles(x,y,h,n,col,power=1){
 for(let i=0;i<n&&fx.length<560;i++)fx.push({x,y,h,vx:(rand()-.5)*133*power,vy:(rand()-.5)*65,vh:rand()*86*power,life:.19+rand()*.31,col,size:1+rand()*2.7})
}
function smoke(x,y,h,r,n,color){
 for(let i=0;i<n&&clouds.length<130;i++){
  let a=rand()*6.28;
  clouds.push({x:x+Math.cos(a)*r*.35,y,h:h+Math.sin(a)*r*.34,r:r*(.55+rand()*.65),drift:rand()*22+6,age:0,life:(r>9?1.22:.46)+rand()*.68,color})
 }
}
function mark(x,y,blast=false){
 if(marks.length>450)marks.shift();
 marks.push({x,y,blast,angle:rand()*6.28})
}
function blast(x,y,hammer){
 mark(x,y,true);particles(x,y,2,19,hammer?'#caad78':'#ffb748',1.5);
 smoke(x,y,6,21,6,hammer?'#c3ac89':'#5b5146');
 shake=Math.max(shake,hammer?3:5);impact(.55,.65,1450);beep(90,.36,.085)
}
// Neighbouring grid cells bound the cost of separating dense front ranks.
const grid=new Map();
function separate(dt){
 grid.clear();
 for(const u of units){u.fileAhead=u.leftGuard=u.rightGuard=null;u.lockedRow=false}
 for(let u of units){
  if(u.hp<=0||u.air>7||u.crossing)continue;
  let cell=Math.floor(u.x/52)+64*Math.floor(u.y/52);
  for(let j=-64;j<=64;j+=64)for(let i=-1;i<=1;i++){
   let group=grid.get(cell+i+j);if(!group)continue;
   for(let a of group){
    // Preserve ordered formations and their 23-unit row spacing.
    const ally=u.t===a.t,formed=ally&&u.goal&&a.goal;
    let dx=u.x-a.x,dy=(u.y-a.y)*(formed?.94:ally?.82:.97);
    let dist=dx*dx+dy*dy,min=(formed?9.8:ally?11.45:11)*(size(u)+size(a))+(mount(u.k)?6:0)+(mount(a.k)?6:0);
    // Remember the next friendly in the same file for the next movement tick.
    // Reuse this grid pass even before physical contact, including the second rank.
    if(ally&&Math.abs(u.y-a.y)<18&&Math.abs(dx)<48&&Math.abs(dx)>6){
     const front=(u.t?dx<0:dx>0)?u:a,back=front===u?a:u;
     if(!back.fileAhead||Math.abs(dx)<Math.abs(back.x-back.fileAhead.x))back.fileAhead=front
    }
    if(ally)linkRanks(a,u,dx,dy);
    if(ally&&!formed){
     if(mount(u.k)||mount(a.k))min+=6;
     else if(u.target&&a.target)min+=2.6
    }
    if(dist>=min*min)continue;
    if(!dist){dx=.1;dist=.01}
    let f=(min/Math.sqrt(dist)-1)*Math.min(.48,dt*16);
    let mu=size(u)*(u.command==='hold'||u.dug?7:1),ma=size(a)*(a.command==='hold'||a.dug?7:1);
    let weight=2*ma/(mu+ma);
    u.x+=dx*f*weight;u.y+=dy*f*weight;a.x-=dx*f*(2-weight);a.y-=dy*f*(2-weight)
   }
  }
  if(!grid.has(cell))grid.set(cell,[]);
  grid.get(cell).push(u)
 }
 for(let u of units){u.x=clamp(u.x,-810,810);u.y=clamp(u.y,-460,460)}
}
function ellipse(x,y,w,h,color,outline=false){g.beginPath();g.ellipse(x,y,w,h,0,0,7);if(outline){g.strokeStyle=color;g.stroke()}else{g.fillStyle=color;g.fill()}}
function line(x,y,X,Y,color,width){g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()}
function bubble(text,x,y,col,fill){
 g.font='15px pixel,monospace';g.textAlign='center';let w=g.measureText(text).width+18;g.fillStyle=ink;g.fillRect(x-w/2-1,y-18,w+2,25);g.fillStyle=fill;g.fillRect(x-w/2,y-17,w,23);g.fillStyle=col;g.fillText(text,x,y)
}
function banner(u,time){
 line(-6,-13,-6,-57,ink,2);line(-6,-13,-6,-57,'#94613c',1);
 g.fillStyle=gold;g.fillRect(-7,-58,3,3);
 for(let j=0;j<17;j++){
  let top=-54+Math.round(1.3*Math.sin(j*.25+time*.004));
  let tall=j>11?12-Math.round((j-11)*.8):12;
  g.fillStyle=ink;g.fillRect(-7-j,top-1,1,tall+2);
  g.fillStyle=cloth[u.t];g.fillRect(-7-j,top,1,tall);
  g.fillStyle=gold;g.fillRect(-7-j,top,1,1);
  if(j>3&&j<11)g.fillRect(-7-j,top+3+Math.abs(j-7),1,2)
 }
}
function fighter(u,time){
 const [x,y,z]=toScreen(u.x,u.y),s=z*figureSize(u),alt=u.air*z;
 if(s<=0||x<-64*s||x>W+64*s||y<-50*s||y>H+74*s+alt)return;
 if(u.surrendered){g.save();g.translate(x,y);g.scale(s,s);g.globalAlpha=.68;g.drawImage(sprite(u.k,u.t,-1,pose.duck,u.variant,true),-36,-71);line(-9,-21,-9,-43,ink,2);g.fillStyle="#fff9d6";g.fillRect(-9,-43,13,8);g.restore();return}
 if(units.length>=240&&s<.54&&u!==chosen&&u!==hero&&!u.air&&!u.surrendered){
  // Retain each part of a strike at map scale without constructing limbs.
  // Cache just a few silhouettes for each weapon and animate the landing.
  const state=u.dead?pose.fallen:boundBlade(u)?pose.drive:
   u.swing>0?(u.swing>u.wind*.53?pose.ready:pose.swing):
   u.attack>0?(u.attack>returnTime[u.k]*.62?pose.hit:pose.recover):
   u.hit>.04?pose.flinch:u.lockedRow||u.brace>0?pose.guard:pose.rest;
  const pic=sprite(u.k,u.t,u.walk&&state===pose.rest?Math.floor(u.step)&6:-1,state,0,!!shieldHP(u.k)&&!u.shield,u.outfit,0,0,0,false,false,u.pattern);
  const ws=s*(u.shoulders||1),hs=s*(u.stature||1);
  g.imageSmoothingEnabled=true;
  if(u.dead||u.face<0||u.hit>0){
   g.save();g.translate(Math.round(x),Math.round(y));g.scale(facing(u)*ws,hs);
   if(u.dead)fallPose(u);
   else if(u.hit>0)g.rotate(u.recoilDir*u.face*u.hit*(u.lastBlock?.72:1.48));
   g.drawImage(pic,-36,-71);g.restore()
  }else g.drawImage(pic,Math.round(x-36*ws),Math.round(y-71*hs),100*ws,74*hs);
  g.imageSmoothingEnabled=false;return
 }
 const prepare=!u.dead&&!boundBlade(u)&&anticipateParry(u);
 const state=prepare?pose.drive:!u.dead&&battlePose(u)||stance(u,time);
 const face=facing(u);
 g.save();g.translate(x,y);g.scale(face*s,s);
 if(hero&&hero.target===u&&!u.dead){
  g.lineWidth=1.5;ellipse(0,0,14,5,'#ffad72',true);
  if(hero.locked===u){
   const h=u.prone?10:mount(u.k)?35:22;
   for(const a of [-1,1])for(const b of [-1,1]){
    line(15*a,-h+14*b,15*a,-h+9*b,gold,2);line(15*a,-h+14*b,10*a,-h+14*b,gold,2)
   }
  }
 }
 if(!u.dead&&(hero===u||chosen===u||(ordersAll&&chosen?.t===u.t)||(!single&&chosen?.q===u.q))){
  g.lineWidth=1.4;ellipse(0,0,mount(u.k)?26:15,5,hero===u||chosen===u?'#ffea9c':colors[u.t],true)
 }
 if(!u.dead&&u.command==='dig'&&!u.dug&&u.digTime>0){
  g.fillStyle='#171611';g.fillRect(-10,1,20,4);
  g.fillStyle=gold;g.fillRect(-9,2,18*u.digTime/1.1,2)
 }
 if(!u.dead&&u.dug){
  for(let j=-1;j<2;j++){g.fillStyle=ink;g.fillRect(j*9-5,-5,11,8);g.fillStyle='#a78759';g.fillRect(j*9-4,-4,9,5);g.fillStyle='#f6ce83';g.fillRect(j*9-4,-4,9,1)}
 }
 if(!u.dead&&u.inspired>elapsed){
  g.fillStyle=gold;for(let j=0;j<3;j++)g.fillRect(-10+j*9,-8-((time*.024+j*11)%31),2,3)
 }
 if(u.crossing&&u.hp>0)crossingPose(u);
 if(u.air){
  g.translate(0,-alt/s);
  if(!u.dead){
   const roll=u.vh>0?ease(u.air/14)*.89:.89+.38*(1-ease(u.air/12));
   g.rotate(u.flightDir*face*roll)
  }
 }
 if(!u.dead){
  if(u.banner)banner(u,time);
  if(u.k===46)g.translate(0,-3-2*Math.sin(elapsed*5+u.id));
  if(u.hobbled>elapsed||u.snared>elapsed)ellipse(0,-3,10,3,"#ffe193",true);
  if(u.venomUntil>elapsed)ellipse(0,-34,2,2,"#bdff47");
  if(u.frozen>elapsed){ellipse(0,0,16,5,'#90eaff99');glow(0,-16,29,'#62daff9b')}
  if(u.k===18&&u.hp<76)glow(0,-22,31,'#ff5c2aac');
  if(u.k===22)g.translate(0,-6-3*Math.sin(time*.006+u.id));
  if(mission?.vip.includes(u)&&!u.crossed&&u!==hero){
   const h=mount(u.k)?56:51;
   g.fillStyle=ink;g.fillRect(-6,-h-6,13,12);
   g.fillStyle=gold;g.fillRect(-4,-h,9,4);for(let i=-4;i<=4;i+=4)g.fillRect(i-1,-h-3,2,5)
  }
  if(u===hero){g.fillStyle='#ffe380';for(let i=0;i<5;i++)g.fillRect(-5+i,-(u.prone?34:u.k===32?75:u.k===15?50:mount(u.k)?69:u.k===20||u.k===21?65:54)+i,10-2*i,1)}
  if(!prepare)duelBody(u);crewMotion(u,state);bodyMotion(u,state);

 }else fallPose(u);
 const point=boundBlade(u)?bladePoint(u,x,y,s,face):strikePose(u,state)||riggedShot(u,state)?localContact(u,x,y,s,face):null;
 if(!u.dead&&(u.k===3||u.k===38))loader(u);
 if(u.prone&&!u.dead&&!u.air&&!u.close)proneArt(u);
 else troopFrame(g,u,time,state,point,s,prepare&&{
  ...prepare,point:bladePoint(u,x,y,s,face,prepare)
 });
 g.restore();
 if(u.hp>0&&(u===hero||u===chosen)){
  let h=(u.prone?27:u.k===32?67:u.k===15?43:mount(u.k)?62:u.k===20||u.k===21?58:47)*s+alt;
  g.fillStyle=ink;g.fillRect(x-12*s,y-h,24*s,4*s);g.fillStyle=colors[u.t];g.fillRect(x-11*s,y-h+s,22*s*clamp(u.hp/u.maxHp,0,1),2*s)
 }
}
function drawEquipment(airborne){
 for(let p of debris){
  if((p.h>0)!==airborne)continue;
  let [x,y,s]=toScreen(p.x,p.y);y-=s*p.h;
  if(x<-24*s||x>W+24*s||y<-24*s||y>H+24*s)continue;
  g.save();g.translate(x,y);g.scale(s,s*(airborne?1:.65));g.rotate(p.angle);
  if(p.what==='case'){g.fillStyle='#ffcf78';g.fillRect(-2,-1,4,2)}
  else if(p.what==='helm'){
   g.fillStyle=ink;g.fillRect(-6,-4,12,8);
   g.fillStyle='#9faeba';g.fillRect(-5,-3,10,5);g.fillStyle=cloth[p.t];g.fillRect(-5,1,10,2);
   g.fillStyle='#ffe39b';g.fillRect(-4,-3,6,1)
  }else if(p.what==='shield'){
   g.fillStyle=ink;g.fillRect(-7,-8,14,17);g.fillStyle='#c79852';g.fillRect(-6,-7,12,15);
   g.fillStyle=dark[p.t];g.fillRect(-5,-6,10,13);g.fillStyle=colors[p.t];g.fillRect(-2,-2,4,4)
  }else if(p.what==='arrow'){
   line(0,-11,0,1,'#4c301b',1);g.fillStyle='#e5e3d5';g.fillRect(-1,-12,2,3)
  }else{
   const len=p.what==='spear'?17:8;
   line(-len,0,len,0,ink,3);line(-len,0,len,0,len>10?'#ae804c':'#a8b3b9',1.5);
   if(len>10)line(len-3,0,len+3,0,'#dedacf',2);else line(-4,-3,-4,3,gold,1)
  }
  g.restore()
 }
}
function drawBursts(){
 for(let b of flashes){
  let [x,y,s]=toScreen(b.x,b.y);y-=b.h*s;
  let t=b.age/.19,r=b.r*s;
  g.globalAlpha=1-t;
  glow(x,y,r*(.8+t),b.color+'e8');
  if(t<.55){
   g.fillStyle='#fff4b4';g.beginPath();
   for(let j=0;j<14;j++){
    let a=j*Math.PI/7+t,L=r*(j%2?.125:.48);
    g.lineTo(x+Math.cos(a)*L,y+Math.sin(a)*L*.83)
   }
   g.fill()
  }
 }
 g.globalAlpha=1
}
function effects(){
 drawMagic();
 for(let s of shots){
  const startX=s.muzzle?.x??s.x,startH=s.muzzle?.h??s.h;
  let t=s.t,h=startH+(s.th-startH)*t+(s.arc??(s.cannon?9:s.bow?37:0))*4*t*(1-t);
  let [x,y,z]=toScreen(startX+(s.tx-startX)*t,s.y+(s.ty-s.y)*t);
  if(z<=0)continue;
  y-=h*z;
  if(s.shaft)drawShaft(s,x,y,z);
  else if(s.u.k===22||s.u.k===28){glow(x,y,20*z,'#ff6b27df');ellipse(x,y,5*z,4*z,'#fff0a2')}
  else if(s.u.k===10){ellipse(x,y,4*z,4*z,ink);glow(x,y-4*z,7*z,'#ffbf54ff')}
  else if(s.cannon)ellipse(x,y,3*z,2*z,ink);
  else {
   let a=Math.atan2((s.ty-s.y)*depth()+startH-s.th-((s.arc??(s.bow?37:0))*4)*(1-2*t),s.tx-startX),r=(s.bow?14:22)*z;
   line(x,y,x-r*Math.cos(a),y-r*Math.sin(a),s.bow?'#3e2917':'#ffbd5a',z);
   if(!s.bow&&s.u.k===12){
    line(x,y,x-r*.56*Math.cos(a),y-r*.56*Math.sin(a),'#fff5b1',Math.max(1,1.55*z))
   }
   if(s.bow){
    line(x,y,x-r*Math.cos(a),y-r*Math.sin(a),'#241811',1.8*z);
    line(x,y,x-r*.72*Math.cos(a),y-r*.72*Math.sin(a),'#eda85e',.85*z);
    line(x-r*.79*Math.cos(a),y-r*.79*Math.sin(a),x-r*Math.cos(a),y-r*Math.sin(a),colors[s.u.t],1.9*z)
   }
   g.fillStyle='#faf2cd';g.fillRect(x,y,2*z,2*z)
  }
 }
 drawBursts();drawContacts();
 for(let p of fx){
  let [x,y,z]=toScreen(p.x,p.y);
  g.fillStyle=p.col;g.fillRect(x,y-p.h*z,p.size*z,p.size*z)
 }
 for(let p of clouds){
  let [x,y,z]=toScreen(p.x,p.y),t=p.age/p.life;
  if(z<=0||x<-65*z||x>W+65*z)continue;
  if(p.powder){puff(p,x,y,z,t);continue}
  g.globalAlpha=(p.r>10?.59:.41)*(1-t)**1.56;
  glow(x+p.age*p.drift*z,y-(p.h+p.age*p.r*1.5)*z,p.r*z*(.84+t*1.64),p.color+'fc')
 }
 g.globalAlpha=1
}
function deployment(){
 g.setLineDash([5,6]);
 for(let [x,y,X,Y] of [[0,-440,0,440],[-790,-440,790,-440],[-790,440,790,440],[-790,-440,-790,440],[790,-440,790,440]]){
  for(let i=0;i<40;i++){let [a,b]=toScreen(x+(X-x)*i/40,y+(Y-y)*i/40),[c,d]=toScreen(x+(X-x)*(i+1)/40,y+(Y-y)*(i+1)/40);line(a,b,c,d,'#ffe8ae9a',1.3)}
 }
 g.setLineDash([]);
 for(let t of [0,1]){
  let list=units.filter(u=>u.t===t),y=Math.min(-126,...list.map(u=>u.y-(mount(u.k)?93:74)*size(u))),[X,Y]=toScreen(t?165:-165,y);
  if(Y<55&&H<430||cam.z>1.4)continue;
  g.fillStyle='#101511cc';g.fillRect(X-36,Y-16,72,22);g.fillStyle=colors[t];g.font='15px pixel,monospace';g.textAlign='center';g.fillText(t?'EMBER':'TIDE',X,Y)
 }
}
function draw(time){
 if(tracking&&!hero)followAction(Math.min(.06,(time-(draw.prev||time))*.001));
 draw.prev=time;
 if(playing)time=elapsed*1000;
 let z=cam.z*scale;
 g.save();
 if(!demo&&!cinema&&shake&&!paused&&settings.shake)g.translate(Math.cos(time*.18)*shake,Math.sin(time*.23)*shake*.6);
 drawGround();landMotion(time);if(demo)drawHorizon();if(mission)drawMission(time);drawWorks();
 for(let p of props)if((p.y<0||p.k==='rampart'||p.k==='tower')&&(!demo||p.y>-144))drawProp(p,time);
 for(let m of marks){
  let [x,y,s]=toScreen(m.x,m.y);
  if(s<=0||x<-30*s||x>W+30*s||y<-20*s||y>H+20*s)continue;
  if(m.blast){ellipse(x,y,22*s,14*s,'#3a251762');ellipse(x,y,15*s,10*s,'#251b1b80')}
  else{
   ellipse(x,y,12*s,5*s,'#661515ac');g.fillStyle='#751922aa';
   for(let j=0;j<9;j++)g.fillRect(x+Math.cos(j*13+m.angle)*s*j*2,y+Math.sin(j*5+m.angle)*s*j,4*s,3*s)
  }
 }
 for(let drop of drops){
  let [x,y,z]=toScreen(drop.x,drop.y);if(gearArt(drop,x,y,z))continue;
  line(x-12*z,y+3*z,x+12*z,y-3*z,ink,4*z);line(x-11*z,y+3*z,x+3*z,y-z,'#cf9d59',2*z);
  line(x+2*z,y-z,x+12*z,y-3*z,'#9dacc0',1.3*z);
  weaponGlint(x+9*z,y-2*z,z);
  if(drop.k!==4)line(x,y,x+3*z,y+5*z,ink,2.5*z)
 }
 g.globalAlpha=1;earthArt();drawEquipment(false);drawDust();ridersArt();
 if(!playing)deployment();
 if(chosen){
  for(let u of selectedGroup())if(u.goal&&u.command==='move'){
   let [x,y]=toScreen(u.x,u.y),[X,Y,S]=toScreen(u.goal.x,u.goal.y);
   line(x,y,X,Y,colors[chosen.t]+'bd',1.5);ellipse(X,Y,6*S,4*S,colors[chosen.t],true)
  }
 }
 let queue=units.filter(u=>!u.consumed).sort((a,b)=>(a.hp<=0?0:1)-(b.hp<=0?0:1)||a.y-b.y);
 if(hero){queue.splice(queue.indexOf(hero),1);queue.push(hero)}
 for(let u of queue)if(u.hp>0){
  let [x,y,s]=toScreen(u.x,u.y);s*=figureSize(u);
  if(s<=0||x<-30*s||x>W+30*s||y<-10*s||y>H+30*s)continue;
  if(s<.55&&units.length>230){g.fillStyle="#14121261";g.fillRect(x-11*s,y,22*s,3*s);continue}
  g.beginPath();g.ellipse(x+5*s,y+1*s,(mount(u.k)?25:16)*s,4*s,.18,0,7);g.fillStyle='#19151352';g.fill();
  ellipse(x,y,8*s,2.8*s,'#17131668')
 }
 for(let u of queue)if(!u.air&&u!==hero)fighter(u,time);
 for(let u of queue)if(u.air&&u!==hero)fighter(u,time);
 if(hero)fighter(hero,time);
 drawEquipment(true);
 effects();
 for(let p of props)if(p.y>=0&&p.k!=='tower'&&p.k!=='rampart'){

  drawProp(p,time);g.globalAlpha=1
 }
 let haze=g.createLinearGradient(0,0,0,H*.56);
 haze.addColorStop(0,['#ffe4a249','#ffe2b74d','#80b5e63c','#b1e2ff52','#ffac6744','#fff5b333','#ffdb8054','#a9caff39','#c397ff46','#918aff37','#ffdc903d','#ffc6704c','#fff5b436','#ece2ca34'][biome]);haze.addColorStop(1,'#bfbba800');
 g.fillStyle=haze;g.fillRect(0,0,W,H);
 let shade=g.createRadialGradient(W/2,H/2,Math.min(W,H)*.22,W/2,H/2,Math.hypot(W,H)*.58);shade.addColorStop(0,'#0000');shade.addColorStop(1,'#0b111398');g.fillStyle=shade;g.fillRect(0,0,W,H);
 if(biome===2){
  g.fillStyle='#b5fcff99';
  for(let i=0;i<55;i++)g.fillRect((i*173.6+time*.016)%W,(i*43.2+Math.sin(i+time*.002)*9+H)%H,2,2)
 }
 let bubbles=[];
 for(let u of queue)if(!demo&&!cinema&&settings.chatter&&!paused&&u.say>0&&u.hp>0&&(!hero||Math.abs(u.x-hero.x)>42)){
  let [x,y,s]=toScreen(u.x,u.y);y-=(mount(u.k)?68:56)*s*size(u);
  if(x<40||x>W-40||y<33||y>H-20||bubbles.some(p=>Math.abs(p.x-x)<108&&Math.abs(p.y-y)<32))continue;
  bubbles.push({x,y});bubble(u.line,x,y,'#502b23','#f9edd5');if(bubbles.length===(units.length>55?2:3))break
 }
 twilight();if(mission||ambient[biome])weather(time);
 if(mission&&!cinema)waveSignals();
 focusMark();
 g.restore();
 if(demo){sparks();return}
 const mini=minimapBox();
 if(mini){
  const {w,h,x,y}=mini;
  g.fillStyle='#121a15ce';g.fillRect(x,y,w,h);g.strokeStyle='#c79555';g.lineWidth=1;g.strokeRect(x,y,w,h)
  g.save();g.beginPath();g.rect(x,y,w,h);g.clip();
  mapDetails(x,y,w,h);
  for(let u of units)if(u.hp>0){g.fillStyle=colors[u.t];g.fillRect(x+w*(.5+u.x/1640),y+h*(.5+u.y/940),2,2)}
  g.strokeStyle='#fff2c4ab';g.strokeRect(x+w*(.5+(cam.x-W/2/z)/1640),y+h*(.5+(cam.y-H/2/z/depth())/940),W*w/z/1640,H*h/z/depth()/940);g.restore()
 }
 if(hero&&(hero.cd>0||hero.swing>0)){
  let progress=hero.swing>0?0:1-clamp(hero.cd/(hero.reload||stats[hero.k][4]*.7),0,1);g.fillStyle='#1b1e19';g.fillRect(W/2-55,H-11,110,5);
  g.fillStyle=gold;g.fillRect(W/2-55,H-11,110*progress,4)
 }
}

let last=performance.now();
function loop(now){
 let dt=Math.min(.08,(now-last)/1000)*rate*cinemaSpeed();last=now;
 if(upright.matches||document.hidden){requestAnimationFrame(loop);return}
 // The modal covers a frozen battlefield. Its troop previews animate on
 // their own canvases, so the field only needs a new frame after a resize.
 if(!$('veil').hidden){
  if(!backdropDrawn){draw(now);backdropDrawn=true}
  requestAnimationFrame(loop);return
 }
 backdropDrawn=false;
 if(demo){
  if(paused){
   if(demo.staticFrame){requestAnimationFrame(loop);return}
   demo.staticFrame=true;dt=0
  }else{demo.staticFrame=false;dt*=.73;watchDemo(dt)}
 }
 if(playing&&!paused&&!ended){battleAdvance(dt);fieldAudio()}
 if(!playing&&previewStart>-Infinity)previewTroop(now);
 soundtrack();draw(now);requestAnimationFrame(loop)
}
installSound();installMenu();checkOrientation();requestAnimationFrame(loop)
