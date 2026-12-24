// Each operation uses the same physics, gate and free placement rules.
// The last operation uses the original survival map.
const basin=[perimeter,mesas]
const missions=[
 {name:'Dogleg',count:400,rate:34,speed:49,life:1.5,
 map:[[73,-100,348,-100,348,65,380,97,380,184,354,210,152,210,139,223,139,272,152,285,312,285,344,317,344,401,277,468,277,555,139,555,139,441,233,373,143,373,55,337,46,311,46,155,82,119,252,119,252,98,114,98,73,57],[]]},
 {name:'Frost line',count:850,rate:63,speed:53,life:2.25,
 map:[[73,-100,348,-100,348,63,391,106,391,211,328,274,328,332,370,374,370,421,277,485,277,555,139,555,139,480,42,402,42,326,107,261,35,189,35,110,73,72],[
 [106,139,136,109,268,109,308,149,308,174,236,246,235,324,270,375,212,418,136,367,136,351,197,290,197,226,106,157]
 ]]},
 {name:'Copper run',count:1700,rate:118,speed:54,life:3.4,
 map:[[73,-100,348,-100,348,38,399,89,399,198,356,241,178,241,178,263,362,263,401,302,401,386,277,484,277,555,139,555,139,448,256,356,68,356,23,311,23,182,61,144,231,144,231,124,100,124,73,97],[
 [103,194,141,171,306,171,320,145,331,168,304,199,147,199,103,235],
 [109,290,302,290,341,323,338,347,307,319,138,319]
 ]]},
 {name:'Fault line',count:3400,rate:230,speed:52,life:4.95,
 map:[[73,-100,348,-100,348,52,401,105,401,191,340,252,400,312,400,404,277,477,277,555,139,555,139,477,21,408,21,321,85,257,21,193,21,115,73,63],[
 [97,114,131,80,194,80,194,163,148,209,97,158],
 [237,95,256,76,313,133,313,161,248,226,217,195,237,175],
 [167,259,202,224,245,267,215,297,215,355,172,355,172,304,150,282],
 [95,344,123,316,141,337,141,380,187,426,152,426,95,386],
 [263,306,290,306,328,344,328,371,249,428,235,414,275,374,275,352,250,327]
 ]]},
 {name:'Red Basin',count:6400,rate:380,speed:47,life:6.35,map:basin}
]
let progress={at:0,parts:0,clear:[],perfect:[],plans:[],perks:{},records:[]}
try{Object.assign(progress,JSON.parse(localStorage.getItem('breachlineOps1')))}catch{}
let campaign=true,mission,report,rockets=[],secondary=[],breaches=0
function persist(){try{localStorage.setItem('breachlineOps1',JSON.stringify(progress))}catch{}}
function rank(key){return campaign?progress.perks[key]||0:0}
const branches=[
 ['bow','Autocannon',[
 ['guns','Extra cannon','Field one more cannon',4,4],
 ['rpm','Feed belts','Fire 18% faster',5,5,'guns'],
 ['pierce','Tungsten','Pierce one more target at 79% damage',12,3,'rpm'],
 ['tracer','Incendiary rounds','Every fifth shot ignites its targets',1,1,'pierce','perfect']]],
 ['scatter','Canister gun',[
 ['scatter','Canister kit','Unlock a close-range turret',6,1],
 ['pellets','Buckshot','Two extra pellets per volley',7,3,'scatter']]],
 ['rail','Railgun',[
 ['rail','Magnetic rails','Unlock a railgun',16,1],
 ['bore','Heavy sabot','Pierce six more targets',12,3,'rail'],
 ['magnet','Capacitors','Charge 12% faster',10,3,'rail']]],
 ['laser','Laser',[
 ['laser','Laser array','Unlock a cutting beam',24,1],
 ['lens','Cooling fins','Extend each beam by 0.12s',12,3,'laser'],
 ['prism','Beam expander','Widen the cutting beam',14,3,'laser']]],
 ['frost','Frost pulse',[
 ['frost','Cold front','Chill a group and expose it to follow-up hits',8,1],
 ['drift','Ice fog','Increase pulse radius by 3',8,3,'frost'],
 ['brittle','Deep freeze','Frost vulnerability +10 percentage points',14,2,'frost']]],
 ['saw','Saw launcher',[
 ['saw','Buzz saw','Cut through a lane twice',13,1],
 ['teeth','Carbide edge','Cut 3 more enemies on each pass',9,3,'saw'],
 ['return','Reverse drive','Add 30% damage on the return pass',12,2,'saw']]],
 ['pod','Missile rack',[
 ['pod','Ripple fire','Strike separate groups in a single volley',22,1],
 ['payload','Extra tube','Add one rocket to each salvo',14,2,'pod'],
 ['guidance','Fast reload','Reload the rack 12% faster',15,3,'pod']]],
 ['fire','Command missiles',[
 ['radius','Warhead','Blast radius +4',3,4],
 ['reload','Quick load','Reload 15% faster',5,5,'radius'],
 ['salvo','Cluster','Two extra impacts per launch',1,1,'reload','perfect']]],
 ['flame','Flamethrower',[
 ['flame','Ignition','Unlock a flame turret',1,1,null,'clear'],
 ['jets','Extra torch','Field one more torch',12,2,'flame'],
 ['burn','Napalm','Burn for 0.6s longer',8,4,'flame']]],
 ['bomb','Mortar',[
 ['bomb','Siege kit','Unlock a mortar',1,1,null,'clear'],
 ['tubes','Extra mortar','Field one more mortar',20,2,'bomb'],
 ['shell','Shrapnel','Shell radius +3',12,3,'bomb']]],
 ['arc','Tesla coil',[
 ['arc','Induction','Unlock a Tesla coil',1,1,null,'clear'],
 ['coils','Extra coil','Field one more coil',18,2,'arc'],
 ['jump','High voltage','Chain to 4 more targets',10,4,'arc']]],
 ['gem','Field systems',[
 ['power','Overcharge','Turret damage +20%',6,8],
 ['reach','Optics','Turret range +7%',6,4,'power'],
 ['bonus','Recovery','Salvage +20% per attempt',4,4],
 ['volatile','Unstable armor','2% of enemies explode on death',1,1,null,'perfect'],
 ['fort','Reinforce','Gate health +25',1,1,null,'clear'],
 ['scope','Long barrels','Cannon range +20',1,1,'reach','perfect'],
 ['surge','Arc surge','Tesla slow lasts 1s longer',1,1,'arc','perfect']]]
]
const nodes=branches.flatMap(b=>b[2])
const currency={parts:'parts',clear:'licenses',perfect:'medals'}
function balance(key){
 if(key==='parts')return progress.parts
 return progress[key].filter(Boolean).length-nodes.reduce((n,p)=>n+(p[6]===key?rank(p[0])*p[3]:0),0)
}
function priceOf([id,,,base,,,m]){return m?base:Math.round(base*1.65**rank(id))}
function available(p){
 return rank(p[0])<p[4]&&(!p[5]||rank(p[5]))&&balance(p[6]||'parts')>=priceOf(p)
}
function inventory(type){
 const max={pod:rank("pod"),saw:rank("saw"),frost:rank("frost"),scatter:rank('scatter'),rail:rank('rail'),laser:rank('laser'),bow:1+rank('guns'),flame:rank('flame')+rank('jets'),bomb:rank('bomb')+rank('tubes'),arc:rank('arc')+rank('coils')}[type]
 return max-towers.filter(t=>t.type===type).length
}
function remember(){
 if(!campaign||trial)return
 progress.plans[progress.at]=towers.map(({x,y,type,focus,facing,arc,priority})=>({x,y,type,focus,facing,arc,priority}))
 persist()
}
function chooseMap(m){
 const [outline,islands]=m?.map||basin
 if(bg&&outline===perimeter)return
 perimeter=outline;mesas=islands
 mask.fill(0);ground.set(terrainMask());seed=179
 // Release the previous canvas backing store before allocating the next
 // map, especially on iOS where canvases share a memory budget.
 if(bg)bg.width=bg.height=1
 bg=terrain(m?missions.indexOf(m):4)
 clipGround()
}
function operation(i=progress.at){
 trial=false;previousTrial='';main.classList.remove('trial')
 campaign=true;skill=noSkills;progress.at=i;mission=missions[i];report=null
 draft=gesture=null;units=[];towers=[];serial=0;wave=i+1
 chooseMap(mission)
 main.classList.add('campaign');$('forge').setAttribute('aria-label','Workshop')
 $('field').setAttribute('aria-label',mission.name+'. Drag a gun to aim. Tap during battle to fire a missile.')
 let plan=progress.plans[i]||[]
 for(let t of plan)if(inventory(t.type)>0)towers.push({...weapon(t.type,t.x,t.y),...t,angle:t.facing})
 if(!installLayout(towers))installLayout([])
 gold=0;kills=earned=breaches=0;rate=1
 resetView();prepare();closePanel();persist()
}
function setMission(){
 hp=50+25*rank('fort');total=waiting=mission.count;inlet=0
 rockets=[];secondary=[]
 // The first few ranks are visible while planning. Keep the rest in reserve.
 for(let row=0;row<5;row++)for(let col=0;col<21;col++){
 let x=96+col*11+Math.sin(col*34+row)*4,y=7+row*9+Math.sin(row*11+col)*3
 if(mask[index(x,y)]<2||roll()<.22)continue
 create(x,y,0);waiting--
 }
}
function briefing(){
 if(trial)return rangeUI()
 let i=progress.at
 $('wave').firstElementChild.textContent=(i+1)+' · '+mission.name
 $('gold').textContent=kills
 $('gems').textContent=progress.parts
 $('forge').className=nodes.some(available)?'selected':''
 $('forge').disabled=mode==='battle'
 $('start').innerHTML=mode!=='battle'?'<span>Launch</span><small>'+total+' hostiles</small>':'<span>'+waiting+'<small>Inbound</small></span><span>'+units.length+'<small>On field</small></span><span class="charge">'+(cd.fire>0?cd.fire.toFixed(1)+'s':'Ready')+'<small>Hold to aim missile</small></span>'
 $('tips').hidden=mode!=='ready'
 $('tips').textContent=towers.length?'Drag a gun to aim • Tap for options':'Tap to place • Drag to aim'
 $('fire').disabled=mode!=='ready'
 $('fire').lastChild.nodeValue='Workshop'
 $('ice').lastChild.nodeValue='Maps'
 $('ice').disabled=mode==='battle'
 $('ice').className=''
 if(mode==='battle')return
 for(let b of $('rack').children){
 let type=b.dataset.gun,n=inventory(type)
 let unlock=nodes.find(p=>p[0]===type)
 let label=n?n+' left':towers.some(t=>t.type===type)?'Placed':unlock&&available(unlock)?'Unlock':'Locked'
 b.lastElementChild.textContent=label
 b.setAttribute('aria-label',kinds[type][0]+' '+label)
 }
}
function lab(){
 let scroll=modal==='lab'?panel.scrollTop:0
 let s='<div class="wallet">'+['parts','clear','perfect'].map(k=>'<span class="'+k+'">'+balance(k)+' '+currency[k]+'</span>').join('')+'</div>'
 s+='<p>Kills earn parts. The first win on each map grants a weapon license. Stop every enemy for a medal.</p>'
 s+='<nav class="labNav" aria-label="Workshop sections">'+branches.map(([k,name])=>'<button aria-label="'+name+'" data-action="find-'+k+'">'+pic(k)+'</button>').join('')+'</nav>'
 for(let [image,name,tree] of branches){
 s+='<section class="branch" id="branch-'+image+'">'+pic(image)+'<h3>'+name+'</h3>'
 for(let p of tree){
 let [id,title,desc,,max,need,key='parts']=p
 let locked=need&&!rank(need),full=rank(id)>=max
 let info=locked?'Needs '+nodes.find(n=>n[0]===need)[1]:desc
 let cost=full?'Max':priceOf(p)+' '+(key==='parts'?'parts':key==='clear'?'license':'medal')
 s+=btn('<span class="desc">'+title+' <em>'+rank(id)+'/'+max+'</em><small>'+info+'</small></span><span class="'+key+'">'+cost+'</span>','buy-'+id,need?'child':'',!available(p))
 }
 s+='</section>'
 }
 show('lab','Workshop',s+btn(mode==='end'?'Results':'Back to map','back','credits sticky'))
 panel.scrollTop=scroll
}
function maps(){
 let s=''
 missions.forEach((m,i)=>{
 let open=!i||progress.clear[i-1]
 let preview='<span class="preview" style="background-position:'+i*25+'% center"></span>'
 let status=progress.perfect[i]?'Perfect':progress.clear[i]?'Held':open?'Best '+(progress.records[i]||0):'Locked'
 s+=btn(preview+'<span class="desc">'+(i+1)+' · '+m.name+'<small>'+m.count+' enemies</small></span><em>'+status+'</em>','op-'+i,i===progress.at?'selected':'',!open)
 })
 show('maps','Operations',s+btn('Ten-wave survival','survival')+cancel())
}
function finishOperation(win){
 const i=progress.at
 const parts=kills?Math.ceil(kills/18*(1+.2*rank('bonus'))):0
 const unlock=win&&!progress.clear[i],perfect=win&&kills===total&&!progress.perfect[i]
 if(unlock)progress.clear[i]=true
 if(perfect)progress.perfect[i]=true
 progress.parts+=parts;progress.records[i]=Math.max(progress.records[i]||0,kills)
 report={win,parts,unlock,perfect}
 mode='end';persist();ui();resultsPanel()
}
function resultsPanel(){
 let {win,parts,unlock,perfect}=report
 let s='<p>'+mission.name+' · '+kills+' / '+total+' eliminated<br>'+breaches+' reached the gate</p><div class="payout">+'+parts+' parts'+(unlock?'<br><span class="clear">+1 weapon license</span>':'')+(perfect?'<br><span class="perfect">+1 perfect medal</span>':'')+'</div>'
 s+=gunStats()
 if(!win)s+='<p>Your layout is saved. '+(inventory('bow')?'Deploy your spare cannons.':available(nodes[0])?'Buy an extra cannon in the workshop.':'Try a narrow sweep along a straight lane.')+'</p>'
 s+=btn('Workshop · '+progress.parts+' parts','lab',nodes.some(available)?'credits':'')
 if(win&&progress.at<missions.length-1)s+=btn('Next · '+missions[progress.at+1].name,'op-'+(progress.at+1),'credits')
 show('end',win?(kills===total?'Perfect defense':'Gate held'):'Gate breached',s+btn('Retry layout','retry')+btn('Maps','maps'))
}
function operationMenu(){
 if(trial)return show('pause','Firing range','<p>Compare each turret against the same 12-second wave. Trials use your current upgrades and earn no rewards.</p>'+btn('Resume','back','credits')+btn('Sound '+(meta.mute?'off':'on'),'mute')+btn('Exit range','exitTrial'))
 show('pause',mission.name,'<p>Drag a gun outward to narrow its sweep. Tap it to move it, return it to the rack or change its target priority. Tap to launch a missile or hold to slow time and release to fire. Drag outside the map to cancel. Pinch to zoom and drag with two fingers to pan.</p>'+btn('Resume','back','credits')+btn('Sound '+(meta.mute?'off':'on'),'mute')+btn('Retry layout','retry')+(mode==='ready'?btn('Maps & survival','maps')+btn('Clear layout','clearPlan'):'')+btn('Game library','library'))
}
function purchase(p){
 if(!p[6])progress.parts-=priceOf(p)
 progress.perks[p[0]]=rank(p[0])+1
 if(p[0]==='fort'&&mode==='ready')hp+=25
 persist();play(0)
}
function missionAction(k){
 if(k==='operations'){operation();return true}
 if(!campaign)return false
 if(k.startsWith('test-'))testGun(k.slice(5))
 else if(k==='exitTrial')operation()
 else if(k.startsWith('unlock-')){
 let id=k.slice(7),p=nodes.find(n=>n[0]===id)
 if(p&&available(p)){purchase(p);closePanel();plan(id)}
 }else if(k==='retry')operation()
 else if(k==='lab')lab()
 else if(k==='maps')maps()
 else if(k==='clearPlan')show('confirm','Return all guns to the rack?',btn('Clear layout','clearYes')+cancel())
 else if(k==='clearYes'){installLayout([]);remember();discard();closePanel()}
 else if(k==='survival')init()
 else if(k.startsWith('op-'))operation(+k.slice(3))
 else if(k.startsWith('find-')){
  let branch=$('branch-'+k.slice(5))
  panel.scrollTop+=branch.getBoundingClientRect().top-panel.getBoundingClientRect().top-59
 }else if(k.startsWith('buy-')){
 let p=nodes.find(n=>n[0]===k.slice(4))
 if(!p||!available(p))return true
 purchase(p);ui();lab()
 }else if(k==='back'&&mode==='end'&&!trial)resultsPanel()
 else return false
 return true
}
function advanceSupport(dt){
 for(let a of units)if(a.hp>0&&a.burn>0){
 let duration=Math.min(a.burn,dt);a.burn-=duration;hit(a,a.flux*duration,'fire',0,0,a.burner)
 }
 for(let p of rockets){
 p.age+=dt
 if(p.age<p.flight)continue
 let radius=22+4*rank('radius')
 let n=blast(p.x,p.y,radius,4+rank('power'),true)
 if(rank('salvo'))for(let side of [-1,1])n+=blast(p.x+side*radius,p.y,.7*radius,4,true)
 if(n)effects.push({x:p.x,y:p.y,r:radius,color:'#ffe198',max:.3,life:.3})
 play(3)
 }
 if(rockets.length)rockets=rockets.filter(p=>p.age<p.flight)
 // Defer chain blasts until after each spatial query completes.
 for(let i=0;secondary.length&&i<12;i++){
 let p=secondary.shift()
 blast(p.x,p.y,15,4)
 }
}
function drawSupport(){
 if(crosshair){
 let {x,y}=crosshair,r=22+4*rank('radius')
 let valid=x>=0&&x<=420&&y>=0&&y<=540
 let col=valid?'#fff4b4':'#ff5947'
 c.setLineDash([5,3]);oval(x,y,r,r,'#ed612447',col,1.8);c.setLineDash([])
 for(let i of [-1,1]){
 line([x+r*i,y,x+(r+11)*i,y],col,2)
 line([x,y+r*i,x,y+(r+11)*i],col,2)
 if(rank('salvo'))oval(x+r*i,y,.7*r,.7*r,'#ed61242a',col,1)
 }
 }
 for(let p of rockets){
 let f=1-p.age/p.flight,r=22+4*rank('radius')
 oval(p.x,p.y,r,r,'#fe5b2826','#fff4be',1.5)
 line([p.x-6,p.y,p.x+6,p.y],'#fffdcf',1.3)
 line([p.x,p.y-6,p.x,p.y+6],'#fffdcf',1.3)
 local(p.x-60*f,p.y-195*f,1,()=>{
 for(let j=1;j<12;j++)sprite(plume[j%3],0,-j*5,3+j*.9)
 sprite(hot,0,-8,22)
 path([-3,-8,3,-8,3,2,0,8,-3,2],'#e6e3ce','#272426',1)
 },-.3)
 }
}

// A live, isolated trial uses the same battle code and a repeatable stream.
// Keep the selected operation, its purchases and its layout untouched.
let trial=false,trialSeed=0,previousTrial=''
function roll(){
 if(!trial)return Math.random()
 trialSeed=(Math.imul(1664525,trialSeed)+1013904223)>>>0
 return trialSeed/4294967296
}
function testGun(type,keep=false){
 const last=trial?towers[0]:null
 trial=true;trialSeed=373;mission=missions[0];wave=1
 selected=-1;gesture=draft=null;serial=0;rate=1;units=[];towers=[]
 kills=breaches=0;chooseMap(mission)
 const gun=weapon(type,last?.x??286,last?.y??220)
 gun.angle=gun.facing=last?.facing??-.28
 if(keep&&last){gun.focus=last.focus;gun.arc=last.arc}
 if(!installLayout([gun]))installLayout([weapon(type,286,220)])
 main.classList.add('trial')
 if(!last)resetView()
 prepare();closePanel()
}
function rangeUI(){
 let t=towers[0]
 $('wave').firstElementChild.textContent='Test · '+names[t.type]
 $('gold').textContent=kills
 $('forge').disabled=true;$('forge').className=''
 $('tips').hidden=mode==='battle'
 $('tips').textContent=mode==='end'?kills+' kills • Try another gun':previousTrial||kinds[t.type][2]
 $('start').innerHTML=mode==='ready'?'<span>Test fire</span><small>12 sec</small>':mode==='battle'?'<span>'+Math.ceil(12-clock)+'s</span><small>Stop</small>':'<span>Retest</span><small>'+kills+' kills</small>'
 $('start').className=''
 for(let b of $('rack').children){
 let key=b.dataset.gun
 b.lastElementChild.textContent=key===t.type?'Testing':'Try'
 b.setAttribute('aria-label','Test '+kinds[key][0])
 }
}
function stopTrial(){
 mode='end';clock=Math.min(clock,12)
 previousTrial=names[towers[0].type]+' • '+kills+' kills in '+clock.toFixed(1)+'s'
 ui()
}
function trialAction(){
 if(mode==='battle'){stopTrial();return}
 // Reset the stream after repositioning too, so the initial formation
 // never depends on the number of times a gun was moved.
 testGun(towers[0].type,true)
 mode='battle';play(0);ui()
}
function gunCard(type){
 let [title,,desc]=kinds[type],owned=inventory(type)>0||towers.some(t=>t.type===type)
 let p=nodes.find(n=>n[0]===type)
 let s='<div class="gunCard">'+pic(type)+'<div>'+desc+'<small>Range '+Math.round(range(weapon(type,0,0)))+'</small></div></div>'
 s+=btn('Try in firing range','test-'+type,'credits')
 if(!owned&&p){
 let cost=p[6]?'1 weapon license':priceOf(p)+' parts'
 s+=btn('Unlock · '+cost,'unlock-'+type,'',!available(p))
 if(!available(p))s+='<p>'+(p[6]?'Win a new map for a license.':'Earn parts from kills, even on a loss.')+'</p>'
 }else if(!inventory(type))s+='<p>All deployed. Tap one on the map to change its position.</p>'
 show('gun',title,s+cancel())
}
function gunStats(){
 let counts={}
 let lines=towers.map(t=>{
 counts[t.type]=(counts[t.type]||0)+1
 let assists=t.assists?' · '+t.assists+' assists':''
 return [names[t.type]+' '+counts[t.type]+assists,t.score||0,t.type]
 })
 let other=kills-lines.reduce((sum,t)=>sum+t[1],0)
 if(other)lines.push(['Missiles & blasts',other,'fire'])
 return '<details class="tally"><summary>Weapon kills</summary>'+lines.map(([name,n,k])=>'<div>'+pic(k)+'<span>'+name+'</span><strong>'+n+'</strong></div>').join('')+'</details>'
}
