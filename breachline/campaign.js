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
// Two specialization paths per weapon. All new nodes use repeatable parts.
// Each step describes the value shown by the inspector and its combat key.
const specializations={
 bow:[
  ['pierce','Jacketed cores','Retain more damage after each penetration.','Retention',79,4,4,'pierce'],
  ['guns','Long burst','Add rounds before the feed pause.','Burst size',4,1,3,'rpm'],
  ['breaker','Bunker buster','Deal extra damage to armored troops.','Armor bonus',0,15,4,'fort'],
  ['shock','Stagger','Push survivors farther down the lane.','Impact force',36,8,4,'return'],
  ['blast','Explosive tips','Every eighth round bursts on first contact.','Explosion radius',0,14,1,'volatile'],
  ['twin','Twin feed','The last shot of each burst fires a second round.','Extra rounds',0,1,1,'tubes']
 ],
 scatter:[
  ['pellets','Flechettes','Cut through additional targets with every pellet.','Targets per pellet',2,1,2,'pierce'],
  ['scatter','Speed loader','Cycle the next canister faster.','Fire rate',100,9,4,'reload'],
  ['close','Point blank','Deal extra damage within 45 units.','Close bonus',0,12,4,'reach'],
  ['impact','Battering ram','Increase pellet knockback.','Impact force',64,10,4,'return'],
  ['slug','Solid slug','Add a heavy piercing round down the center.','Slug targets',0,8,1,'missile'],
  ['fan','Double barrel','Every third volley fires a second, narrower fan.','Extra fans',0,1,1,'pellets']
 ],
 rail:[
  ['bore','Wide sabot','Widen the rail shot to catch adjacent files.','Shot width',7.6,1.2,4,'wide'],
  ['magnet','Recoil brake','Rotate faster between shots.','Turn rate',100,15,4,'reload'],
  ['punch','Heavy penetrator','Hit armored troops harder.','Armor bonus',0,15,4,'fort'],
  ['kick','Kinetic shove','Increase knockback along the beam.','Impact force',90,12,4,'return'],
  ['detonate','Terminal burst','Detonate a charge at the last target pierced.','Blast radius',0,22,1,'volatile'],
  ['echo','Afterimage','Fire a weaker second shot down the same line after 0.2s.','Echo damage',0,55,1,'return']
 ],
 laser:[
  ['prism','Throughput','Cut through more enemies in each beam tick.','Targets per tick',32,6,4,'pierce'],
  ['lens','Heat sink','Reduce the delay between beam sweeps.','Cooldown',.78,-.09,4,'reload'],
  ['finish','Vaporize','Boost damage against targets below half health.','Finisher bonus',0,15,4,'reach'],
  ['focus','Hot lens','Deal extra damage during the last half of a sweep.','Late bonus',0,12,4,'power'],
  ['split','Split prism','A second beam sweeps in the opposite direction.','Split damage',0,50,1,'prism'],
  ['scorch','White heat','The beam ignites enemies for one second.','Burn time',0,1,1,'tracer']
 ],
 frost:[
  ['brittle','Permafrost','Keep enemies exposed and chilled longer.','Duration',1.8,.25,4,'drift'],
  ['drift','Cold cycling','Trigger pulses more frequently.','Pulse rate',100,9,4,'reload'],
  ['shock','Thermal shock','Deal extra pulse damage to burning targets.','Heat bonus',0,25,4,'tracer'],
  ['ice','Hard freeze','Slow exposed targets more strongly.','Slow',48,5,4,'drift'],
  ['shatter','Shatter','Every sixth exposed kill bursts into damaging ice.','Burst radius',0,14,1,'volatile'],
  ['echo','Cold snap','Repeat the pulse at the same spot after 0.65s.','Echo damage',0,60,1,'return']
 ],
 saw:[
  ['teeth','Broad blade','Widen the blade on both passes.','Blade radius',6,1,4,'teeth'],
  ['return','Overdrive','Increase blade travel speed.','Blade speed',254,30,4,'rpm'],
  ['break','Ripping teeth','Cut deeper into armored troops.','Armor bonus',0,16,4,'fort'],
  ['feed','Auto feeder','Launch blades more frequently.','Fire rate',100,10,4,'reload'],
  ['twin','Twin saws','Send a second blade along a diverging path.','Second blade',0,60,1,'tubes'],
  ['burst','Fragment disc','Burst into shrapnel at the turnaround point.','Blast radius',0,19,1,'volatile']
 ],
 pod:[
  ['payload','Airburst','Increase each guided rocket’s blast radius.','Blast radius',13,1.5,4,'wide'],
  ['guidance','Ripple launch','Reduce the interval between rockets.','Launch delay',.11,-.02,4,'rpm'],
  ['shaped','Shaped charge','Increase damage in the inner half of the blast.','Core bonus',0,15,4,'reach'],
  ['motor','Boosters','Increase guided rocket speed.','Travel rate',100,15,4,'missile'],
  ['fire','Firestorm','Guided rocket blasts ignite survivors.','Burn time',0,1.6,1,'tracer'],
  ['hunt','Seeker head','Retarget once if the original target dies.','Retarget range',0,48,1,'reach']
 ],
 fire:[
  ['reload','Fast descent','Shorten the delay before your missile lands.','Flight time',.32,-.04,4,'rpm'],
  ['radius','Shock wave','Increase the reach of the knockback wave.','Push distance',16,4,4,'wide'],
  ['core','Direct hit','Boost damage in the inner half of the main blast.','Core bonus',0,25,4,'reach'],
  ['chill','Concussion','Slow surviving enemies in the blast.','Slow time',0,.35,4,'drift'],
  ['echo','Aftershock','Repeat the main blast after 0.55s.','Echo damage',0,65,1,'return'],
  ['refund','Salvage fuse','Killing 12 or more with the main blast refunds cooldown.','Refund',0,35,1,'reload']
 ],
 flame:[
  ['burn','Gel fuel','Increase lingering fire damage.','Burn damage',100,12,4,'tracer'],
  ['jets','Fan nozzle','Widen the stream of flame.','Jet width',100,9,4,'wide'],
  ['heat','Flash point','Deal extra direct damage to burning enemies.','Heat bonus',0,9,4,'power'],
  ['tip','Pilot light','Deal more damage in the far half of the jet.','Tip bonus',0,13,4,'reach'],
  ['spread','Wildfire','Every fifth burning kill ignites nearby enemies.','Spread radius',0,16,1,'volatile'],
  ['slow','Sticky fuel','Slow targets while they are burning.','Slow',0,25,1,'drift']
 ],
 bomb:[
  ['shell','High velocity','Reduce mortar flight time and lead the target less.','Flight time',.44,-.05,4,'rpm'],
  ['tubes','Breech loader','Load mortar shells faster.','Fire rate',100,9,4,'reload'],
  ['core','Crater maker','Boost damage in the inner half of each blast.','Core bonus',0,20,4,'reach'],
  ['shellshock','Shell shock','Slow survivors of a direct blast.','Slow time',0,.35,4,'drift'],
  ['cluster','Bomblets','Scatter three smaller blasts around the impact.','Bomblets',0,3,1,'pellets'],
  ['echo','Rolling barrage','A second shell lands farther down the lane.','Second shell',0,60,1,'return']
 ],
 arc:[
  ['jump','Arc bridge','Increase the distance between lightning jumps.','Jump range',25,5,4,'jump'],
  ['coils','Resonator','Discharge lightning more often.','Fire rate',100,9,4,'reload'],
  ['amp','Rising current','Strengthen lightning from the sixth target onward.','Chain bonus',0,13,4,'power'],
  ['conduct','Superconductor','Increase damage against chilled enemies.','Cold bonus',0,15,4,'drift'],
  ['fork','Forked lightning','Start a second chain at a nearby target.','Fork power',0,55,1,'prism'],
  ['storm','Thunderclap','Each tenth jump triggers a small shock blast.','Shock radius',0,12,1,'volatile']
 ]
}
const advanced=new Map()
for(let [type,,tree] of branches){
 const rows=specializations[type]
 if(!rows)continue
 const command=type==='fire'
 const keys=[]
 for(let i=0;i<8;i++){
  let lane=i%2,depth=i>>1
  const root=rows[lane][0]
  const [key,title,desc,metric,base,step,max,icon]=depth===0?
   (lane?(command?['yield','Blast casing','Increase the radius of your command missile.','Extra radius',0,2,4,'wide']:
   ['range','Rangefinder','Extend this weapon’s targeting range.','Extra range',0,6,4,'scope']):
   ['damage','Firepower','Increase damage for this weapon only.','Damage',100,8,6,'power']):
   rows[i-2]
  const id=type+'_'+(depth===1?'mod'+lane:key)
  const need=depth===0?root:keys[i-2]
  keys.push(id)
  const price=[18,54,140,960][depth]
  const suffix=/bonus|damage|rate|refund|power|slow$|retention|width$|second blade|second shell/i.test(metric)&&metric!=='Shot width'?'%':/time|duration|cooldown|delay/i.test(metric)?'s':''
  advanced.set(id,{metric:[metric,base,step,suffix],icon,depth,lane,needRank:[1,2,2,3][depth]})
  tree.push([id,title,desc,price,max,need])
 }
}
function required(p){return advanced.get(p[0])?.needRank||1}
function unmet(p){return p[5]&&rank(p[5])<required(p)}
function damageFactor(type){return 1+.08*rank(type+'_damage')}
function commandRadius(){return 22+4*rank('radius')+2*rank('fire_yield')}

const nodes=branches.flatMap(b=>b[2])
const currency={parts:'parts',clear:'licenses',perfect:'medals'}
function balance(key){
 if(key==='parts')return progress.parts
 return progress[key].slice(0,missions.length).filter(Boolean).length-nodes.reduce((n,p)=>n+(p[6]===key?rank(p[0])*p[3]:0),0)
}
function priceOf([id,,,base,,,m]){return m?base:Math.round(base*(advanced.has(id)?1.53:1.65)**rank(id))}
function available(p){
 return rank(p[0])<p[4]&&!unmet(p)&&balance(p[6]||'parts')>=priceOf(p)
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
 campaign=true;skill=noSkills;progress.at=i;mission=scenario(i);report=null
 draft=gesture=null;units=[];towers=[];serial=0;wave=i%tourSize+1
 chooseMap(missions[i%tourSize])
 main.classList.add('campaign');$('forge').setAttribute('aria-label','Workshop')
 $('field').setAttribute('aria-label',mission.name+'. Drag a gun to aim. Tap during battle to fire a missile.')
 let plan=progress.plans[i]||progress.plans[i-tourSize]||[]
 for(let t of plan)if(inventory(t.type)>0)towers.push({...weapon(t.type,t.x,t.y),...t,angle:t.facing})
 if(!installLayout(towers))installLayout([])
 gold=0;kills=earned=breaches=0;rate=1
 resetView();prepare();closePanel();persist()
}
function setMission(){
 hp=50+25*rank('fort');total=waiting=mission.count;inlet=0
 rockets=[];secondary=[];delayedShots.length=0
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
 $('wave').firstElementChild.textContent=(mission.tier?'T'+(mission.tier+1)+'·':'')+(i%tourSize+1)+' · '+mission.name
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
// Each tour revisits the same five routes. Original saves use slots 0–4.
// Later tours have separate records and plans, seeded from the last tour.
const tours=[
 ['Standard',1,1,1,1,0,'All five operations'],
 ['Veteran',1.28,1.8,1.05,1.24,.11,'More armored troops'],
 ['Elite',1.56,2.9,1.12,1.46,.18,'Faster columns and heavier armor'],
 ['Siege',1.9,4.3,1.16,1.65,.24,'Dense waves with armored vanguards'],
 ['Onslaught',2.3,6.8,1.22,1.84,.32,'Maximum pressure on every route']
]
const tourSize=missions.length
function scenario(slot){
 const i=slot%tourSize,tier=Math.floor(slot/tourSize),m=missions[i]
 if(!tier)return m
 let [,size,life,speed,rate,armor]=tours[tier]
 // Keep the first pass of a new tour a meaningful fight after Red Basin.
 return {...m,tier,armor,count:Math.round((m.count+700*tier)*size/10)*10,
  life:(m.life+1.15*tier*(1-i*.25))*life*(tier===4?1+.11*i:1),
  speed:m.speed*speed,rate:(m.rate+35*tier*(1-i*.25))*rate}
}
function unlocked(slot){return slot===0||!!progress.clear[slot-1]}
function tourPrize(slot){return Math.floor(slot/tourSize)*(80+20*(slot%tourSize))}
function maps(page=Math.floor(progress.at/tourSize)){
 let offset=page*tourSize,t=tours[page],s='<div class="tourBar">'+
  btn('‹','tour-'+(page-1),'',page===0)+'<div>'+t[0]+'<small>Tour '+(page+1)+' / '+tours.length+'</small></div>'+
  btn('›','tour-'+(page+1),'',page===tours.length-1)+'</div>'
 let hint=unlocked(offset)?t[6]:('Finish '+tours[page-1][0]+' to unlock this tour.')
 s+='<p>'+hint+'</p>'
 missions.forEach((base,i)=>{
 let slot=offset+i,m=scenario(slot),open=unlocked(slot)
 let preview='<span class="preview" style="background-position:'+i*25+'% center"></span>'
 let status=progress.perfect[slot]?'Perfect':progress.clear[slot]?'Held':open?'Best '+(progress.records[slot]||0):'Locked'
 let prize=tourPrize(slot)
 let bonus=!progress.clear[slot]&&prize?' · +'+prize+' parts':''
 s+=btn(preview+'<span class="desc">'+(i+1)+' · '+m.name+'<small>'+m.count+' enemies'+bonus+'</small></span><em>'+status+'</em>','op-'+slot,slot===progress.at?'selected':'',!open)
 })
 show('maps','Operations',s+btn('Ten-wave survival','survival')+cancel())
}
function finishOperation(win){
 const i=progress.at
 const firstWin=win&&!progress.clear[i],prize=firstWin?tourPrize(i):0
 const parts=prize+(kills?Math.ceil(kills/18*(1+.2*rank('bonus'))):0)
 const unlock=win&&!progress.clear[i],perfect=win&&kills===total&&!progress.perfect[i]
 if(unlock)progress.clear[i]=true
 if(perfect)progress.perfect[i]=true
 progress.parts+=parts;progress.records[i]=Math.max(progress.records[i]||0,kills)
 report={win,parts,unlock:unlock&&i<tourSize,perfect:perfect&&i<tourSize,prize}
 mode='end';persist();ui();resultsPanel()
}
function resultsPanel(){
 let {win,parts,unlock,perfect,prize}=report
 let s='<p>'+mission.name+' · '+kills+' / '+total+' eliminated<br>'+breaches+' reached the gate</p><div class="payout">+'+parts+' parts'+(prize?'<br><small>Includes '+prize+' first-win parts</small>':'')+(unlock?'<br><span class="clear">+1 weapon license</span>':'')+(perfect?'<br><span class="perfect">+1 perfect medal</span>':'')+'</div>'
 s+=gunStats()
 if(!win)s+='<p>Your layout is saved. '+(inventory('bow')?'Deploy your spare cannons.':available(nodes[0])?'Buy an extra cannon in the workshop.':'Try a narrow sweep along a straight lane.')+'</p>'
 s+=btn('Workshop · '+progress.parts+' parts','lab',nodes.some(available)?'credits':'')
 if(win&&progress.at<missions.length*tours.length-1){
  let next=progress.at+1
  s+=btn('Next · '+(next%tourSize?scenario(next).name:tours[next/tourSize][0]+' tour'),'op-'+next,'credits')
 }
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
 else if(k.startsWith('tour-'))maps(+k.slice(5))
 else if(k.startsWith('op-')&&unlocked(+k.slice(3)))operation(+k.slice(3))
 else if(k.startsWith('research-'))lab(k.slice(9))
 else if(k==='back'&&mode==='end'&&!trial)resultsPanel()
 else return false
 return true
}
// Delayed effects run on the combat clock, so pause, double speed, range
// resets and retries never leave a live timer outside the battle.
const delayedShots=[]
function later(seconds,fire){delayedShots.push({at:clock+seconds,fire})}
function ignite(a,t,seconds,flux){
 if(a.hp<=0)return
 if(a.burn<=0||flux>=a.flux){a.burner=t;a.flux=flux}
 a.burn=Math.max(a.burn,seconds)
}
function mortarExtras(p){
 const {tx:x,ty:y,r,d,owner:t}=p
 if(rank('bomb_cluster'))for(let j=0;j<3;j++){
  let angle=j*tau/3+Math.atan2(y-t.y,x-t.x)
  later(.17,()=>blast(x+r*Math.cos(angle),y+r*Math.sin(angle),r*.53,d*.46,false,t))
 }
 if(rank('bomb_echo')){
  let cell=index(x,y),u=dx[cell]||0,v=dy[cell]||0
  later(.38,()=>blast(x+u*19,y+v*19,r,d*.6,false,t))
 }
}
function advanceSupport(dt){
 for(let i=delayedShots.length-1;i>=0;i--)if(clock>=delayedShots[i].at)delayedShots.splice(i,1)[0].fire()
 for(let a of units)if(a.hp>0&&a.burn>0){
 let duration=Math.min(a.burn,dt);a.burn-=duration;hit(a,a.flux*duration,'fire',0,0,a.burner)
 }
 for(let p of rockets){
 p.age+=dt
 if(p.age<p.flight)continue
 let radius=commandRadius()
 let damage=(4+rank('power'))*damageFactor('fire')
 let before=kills,n=blast(p.x,p.y,radius,damage,true)
 if(rank('fire_echo'))later(.55,()=>blast(p.x,p.y,radius,damage*.65,true))
 if(kills-before>=12&&rank('fire_refund'))cd.fire=Math.max(0,cd.fire-.35*1.6/(1+.15*rank('reload')))
 if(rank('salvo'))for(let side of [-1,1])n+=blast(p.x+side*radius,p.y,.7*radius,4*damageFactor('fire'),true)
 if(n)effects.push({x:p.x,y:p.y,r:radius,color:'#ffe198',max:.3,life:.3})
 play(3)
 }
 if(rockets.length)rockets=rockets.filter(p=>p.age<p.flight)
 // Defer chain blasts until after each spatial query completes.
 for(let i=0;secondary.length&&i<12;i++){
 let p=secondary.shift()
 if(p.ignite){
  nearby(p.x,p.y,p.r,a=>ignite(a,p.owner,1,p.d))
  burst(p.x,p.y,p.r,'#ff7542')
 }else if(p.ice){
  nearby(p.x,p.y,p.r,a=>hit(a,p.d,'frost',0,0,p.owner))
  effects.push({x:p.x,y:p.y,tx:p.x,ty:p.y,r:p.r,life:.35,max:.35,frost:true})
 }else blast(p.x,p.y,p.r||15,p.d||4,false,p.owner)
 }
}
function drawSupport(){
 if(crosshair){
 let {x,y}=crosshair,r=commandRadius()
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
 let f=1-p.age/p.flight,r=commandRadius()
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
 show('gun',title,s+btn('View upgrade branch','research-'+(type==='bow'?'guns':type))+cancel())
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
