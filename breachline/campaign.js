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
const slotKey=n=>'breachlineOps'+n
let slot=1
try{if(localStorage.getItem('breachlineSlot')==='2')slot=2}catch{}
function newCampaign(){
 return {at:0,parts:0,clear:[],perfect:[],plans:[],perks:{},records:[]}
}
function readCampaign(n){
 return Object.assign(newCampaign(),JSON.parse(localStorage.getItem(slotKey(n))))
}
let progress
try{progress=readCampaign(slot)}catch{progress=newCampaign()}
let campaign=true,mission,report,rockets=[],secondary=[],breaches=0
function persist(){
 try{
  // Opening an empty slot must not recreate a deleted save.
  if(!campaignStarted(progress)&&localStorage.getItem(slotKey(slot))===null)return true
  localStorage.setItem(slotKey(slot),JSON.stringify(progress))
  return true
 }catch{return false}
}
function rank(key){return campaign?progress.perks[key]||0:0}
// A numbered turret belongs to the player. Plans store only where it is
// deployed, so moving it, changing maps and retrying keep its upgrades.
const routes={
 basic:{name:'Scout',color:'#acc5da',note:'Every fifth shot ricochets to a nearby enemy.',rate:[4.4],damage:[1.63],reach:[102]},
 rapid:{name:'Repeater',color:'#ffcf60',note:'Twin barrels gain speed and up to 22% damage as they fire.',rate:[7.5,10,13,16.5,20],damage:[1.92,2,2.15,2.45,2.8],reach:[110,116,123,130,138]},
 spike:{name:'Lancer',color:'#72e6ff',note:'Lines up a column. Every third shot fires a piercing beam.',rate:[2.7,3.2,3.8,4.4,5.1],damage:[3.1,3.6,4.4,5.1,6],reach:[144,157,170,184,200],pierce:[3,4,5,6,8]},
 shell:{name:'Flak',color:'#ff906b',note:'Shells burst into a fan of shrapnel on impact.',rate:[1.15,1.3,1.47,1.75,2.12],damage:[2.1,2.35,2.65,3.1,3.6],reach:[103,108,115,121,128],blast:[7,8,9,10.5,12]}
}
const rigPrices=[2,7,18,48,130],recruitPrices=[5,12,35,90]
const basicRig={path:'basic',mk:0}
function rigCount(){return 1+rank('guns')}
function rigAt(i){return progress.rigs[i]||basicRig}
function rigName(i){return routes[rigAt(i).path].name+' '+(i+1)}
function nextRig(){
 for(let i=0;i<rigCount();i++)if(!towers.some(t=>t.type==='bow'&&t.rig===i))return i
 return -1
}
function rigStats(rig){
 const {path,mk}=rig,profile=routes[path],j=Math.max(0,mk-1)
 return {path,mk,reach:profile.reach[j],damage:profile.damage[j],rate:profile.rate[j],
  pierce:profile.pierce?.[j]||1,blast:profile.blast?.[j]||0,color:profile.color}
}
function loadRig(t,id){
 if(campaign&&t.type==='bow'){
  t.rig=id
  t.build=rigStats(rigAt(id))
 }
 return t
}
// Preserve the performance of cannons bought under the old burst system.
function ensureRoster(){
 if(progress.rigs)return
 const veteran=Object.values(progress.perks).some(Boolean)||progress.clear.some(Boolean)
 progress.rigs=Array.from({length:rigCount()},()=>veteran?{path:'rapid',mk:3}:{...basicRig})
}
ensureRoster()
function campaignStarted(p){
 return !!(p.at||p.parts||p.clear.some(Boolean)||p.perfect.some(Boolean)||p.records.some(Boolean)||
  p.plans.some(plan=>plan?.length)||p.barriers?.some(plan=>plan?.length)||
  Object.values(p.perks).some(Boolean)||p.rigs?.some(r=>r.mk))
}
function campaignSummary(p){
 const held=p.clear.filter(Boolean).length
 return (1+(p.perks.guns||0))+' / 5 turrets · '+held+(held===1?' map':' maps')+' held · '+p.parts+(p.parts===1?' part':' parts')
}
function saveMenu(message=''){
 const other=3-slot
 let alt
 try{alt=readCampaign(other)}catch{message='Cannot open Campaign '+other+' on this device.'}
 function row(n,p){
  const current=n===slot,started=campaignStarted(p)
  const action=current?'Playing':started?'Continue':'Start'
  const detail=started?campaignSummary(p):'New campaign · One Scout'
  const remove=started?'<button class="erase" aria-label="Delete Campaign '+n+'" data-action="delete-'+n+'">Delete</button>':''
  return '<div class="saveRow">'+btn('Campaign '+n+' · '+action+'<small>'+detail+'</small>',current?'back':'slot-'+n,current?'selected':'')+remove+'</div>'
 }
 show('saves','Campaign saves','<p>Each campaign keeps its own turrets, upgrades and maps on this device.</p>'+
  row(slot,progress)+(alt?row(other,alt):'')+
  (message?'<p role="status">'+message+'</p>':'')+cancel(),saveMenu)
}
function deleteCampaign(n,confirmed){
 if(![1,2].includes(n)||!campaign||trial||draft||mode!=='ready')return
 if(modal!==(confirmed?'erase':'saves'))return
 const active=n===slot
 try{
  const data=active?progress:readCampaign(n)
  if(!campaignStarted(data))return
  if(!confirmed){
   return show('erase','Delete Campaign '+n+'?',
    '<p>'+campaignSummary(data)+'</p><p>This permanently erases the turrets, upgrades, parts, layouts and records in Campaign '+n+'. '+
    (active?'You’ll restart on Dogleg with one Scout. ':'')+'Campaign '+(3-n)+' and Survival are safe.</p>'+
    btn('Keep campaign','back','credits')+btn('Delete Campaign '+n,'erase-'+n,'erase'))
  }
  localStorage.removeItem(slotKey(n))
 }catch{
  if(confirmed)backMenu()
  return saveMenu('Could not delete Campaign '+n+'. Check browser storage.')
 }
 if(active){
  progress=newCampaign()
  ensureRoster()
  operation()
  notify('Campaign '+n+' deleted · Fresh start')
 }else{
  backMenu()
  saveMenu('Campaign '+n+' deleted')
 }
}
function switchCampaign(n){
 if(n!==3-slot||mode!=='ready'||trial||!persist())return notify('Cannot switch saves')
 try{
  const alt=readCampaign(n)
  localStorage.setItem('breachlineSlot',String(n))
  slot=n;progress=alt
 }catch{return notify('Cannot open the other save')}
 ensureRoster()
 operation()
}
const specialistKits=new Set(['scatter','rail','laser','frost','saw','pod'])
function needsVictory(p){
 return specialistKits.has(p[0])&&!rank(p[0])&&!progress.clear[0]
}

const branches=[
 ['bow','Scout turrets',[
 ['guns','New turret','Recruit a fresh Scout',5,4],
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
  ['pierce','Jacketed cores','Retain more damage after each hit. Lancers keep an extra 8 percentage points.','Retention',79,4,4,'pierce'],
  ['guns','Long burst','Add shots to each Repeater burst. Other Scout turrets fire 5% faster per rank.','Burst size',4,1,3,'rpm'],
  ['breaker','Bunker buster','Deal extra damage to armored troops.','Armor bonus',0,15,4,'fort'],
  ['shock','Stagger','Push survivors farther down the lane.','Impact force',36,8,4,'return'],
  ['blast','Explosive tips','Every eighth round bursts on first contact.','Explosion radius',0,14,1,'volatile'],
  ['twin','Twin feed','Fire an extra round at the end of a Repeater burst or every fourth shot for other Scout turrets.','Extra rounds',0,1,1,'tubes']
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
function commandRadius(){return 11+4*rank('radius')+2*rank('fire_yield')}

const nodes=branches.flatMap(b=>b[2])
const currency={parts:'parts',clear:'licenses',perfect:'medals'}
function balance(key){
 if(key==='parts')return progress.parts
 return progress[key].slice(0,missions.length).filter(Boolean).length-nodes.reduce((n,p)=>n+(p[6]===key?rank(p[0])*p[3]:0),0)
}
function priceOf([id,,,base,,,m]){return id==='guns'?recruitPrices[Math.min(3,rank('guns'))]:m?base:Math.round(base*(advanced.has(id)?1.53:1.65)**rank(id))}
function available(p){
 return !needsVictory(p)&&rank(p[0])<p[4]&&!unmet(p)&&balance(p[6]||'parts')>=priceOf(p)
}
function inventory(type){
 const max={pod:rank("pod"),saw:rank("saw"),frost:rank("frost"),scatter:rank('scatter'),rail:rank('rail'),laser:rank('laser'),bow:1+rank('guns'),flame:rank('flame')+rank('jets'),bomb:rank('bomb')+rank('tubes'),arc:rank('arc')+rank('coils')}[type]
 return max-towers.filter(t=>t.type===type).length
}
// The same roster powers planning, individual turret menus and the debrief.
const rigArt=new Map()
function rigImage(rig){
 const key=rig.path+rig.mk
 if(!rigArt.has(key)){
  const a=imageOf(50,50,3,()=>local(-3,5,1.15,()=>tower('bow',1,.6,0,rigStats(rig))))
  rigArt.set(key,a.toDataURL())
 }
 return rigArt.get(key)
}
function thumbnail(rig){
 return '<i class="turretArt" style="background-image:url('+rigImage(rig)+')"></i>'
}
function onField(id){return towers.findIndex(t=>t.type==='bow'&&t.rig===id)}
function serialName(i){return 'T'+String(i+1).padStart(2,'0')}
function rigPrice(id){return rigPrices[rigAt(id).mk]}
function rigReady(id){return rigPrice(id)<=progress.parts}
function rosterIds(){return Array.from({length:rigCount()},(_,i)=>i)}
function buttonCost(n){return n===undefined?'Max rank':n+' parts'}
function rigRank(r){return r.mk?'Mk '+r.mk:'Stock'}
function rosterButtons(){
 return rosterIds().map(id=>{
  let rig=rigAt(id),used=onField(id)>=0
  return '<button data-rig="'+id+'" style="--accent:'+routes[rig.path].color+'" class="chassis '+(used?'inUse':'')+'">'+
   thumbnail(rig)+'<span>'+routes[rig.path].name+'<small>'+serialName(id)+' · '+(used?'Placed':'Ready')+'</small></span></button>'
 }).join('')
}
function renderRoster(){
 const box=$('roster')
 const key=JSON.stringify([barriers.length,progress.rigs,rosterIds().map(onField),progress.parts,progress.clear[0],towers.map(t=>t.type),Object.keys(names).map(inventory)])
 if(box.dataset.key===key)return
 box.dataset.key=key
 const ids=rosterIds()
 const choices=ids.filter(rigReady).length
 const extra=rigCount()<5
 const recruits=extra?btn(workshop.svg('plus')+'<span>Scout<small>'+buttonCost(priceOf(nodes[0]))+'</small></span>','recruit','recruit'+(available(nodes[0])?' enough':'')):''
 const support=Object.keys(names).filter(k=>k!=='bow').reduce((n,k)=>n+inventory(k),0)
 const unlocked=progress.clear[0]||support||towers.some(t=>!t.build)
 const status=unlocked?(support?support+' ready':'View arsenal'):'Win Dogleg'
 box.innerHTML='<div id="lineup" class="'+(ids.length>2?'many':'')+'">'+rosterButtons()+recruits+'</div>'+
  '<div class="armoryTools">'+btn(workshop.svg('forgeTool')+'<span>My turrets<small>'+(choices?choices+' can upgrade':ids.length+' / 5 owned')+'</small></span>','fleet','myGuns'+(choices?' enough':''))+
  btn(workshop.svg('railBlock')+'<span>Barriers<small>'+(barriers.length===railLimit?'Edit both':(railLimit-barriers.length)+' left')+'</small></span>','barriers','railTool')+
  btn(workshop.svg('cases')+'<span>Specialists<small>'+status+'</small></span>','specialists')+'</div>'
 const tool=box.querySelector('.railTool')
 tool.onpointerdown=e=>{
  if(!e.isPrimary||pointers.size||e.button!==0||barriers.length>=railLimit||draft)return
  grabCard(e,'barrier')
 }
 for(let b of box.querySelectorAll('[data-rig]')){
  const id=+b.dataset.rig
  b.onpointerdown=e=>{
   if(!e.isPrimary||pointers.size||e.button!==0||draft)return
   grabCard(e,'bow',id)
  }
 }
 box.onclick=e=>{
  let b=e.target.closest('button')
  if(!b||modal||draft||mode!=='ready')return
  if(b.dataset.action==='barriers'){
   if(barriers.length<railLimit)return planBarrier()
   return show('barriers','Barriers','<p>Both barriers are in use. Move, rotate or remove either one for free.</p>'+
    barriers.map((b,i)=>btn('Edit barrier '+(i+1),'wall-'+i)).join('')+cancel())
  }
  if(b.dataset.action==='fleet')return garage(preferredRig())
  if(b.dataset.action==='recruit')return garage(rigCount())
  if(b.dataset.action==='specialists')return specialistMenu()
  const id=+b.dataset.rig,placed=onField(id)
  plan('bow',null,towers[placed],id)
 }
}
function preferredRig(){
 const ids=rosterIds()
 return ids.find(id=>!rigAt(id).mk)??ids.find(rigReady)??ids.find(id=>rigPrice(id)!=null)??0
}
function specialistMenu(){
 const cards=Object.keys(names).filter(k=>k!=='bow').sort((a,b)=>inventory(b)-inventory(a)).map(k=>{
  const p=nodes.find(n=>n[0]===k),n=inventory(k),placed=towers.some(t=>t.type===k)
  const info=n?'Deploy · '+n:placed?'Edit placed':needsVictory(p)?'Win Dogleg':p[6]?'1 license':buttonCost(priceOf(p))
  return btn(pic(k)+'<span>'+names[k]+'<small>'+info+'</small></span>','arsenal-'+k,n?'armed':available(p)?'enough':'')
 }).join('')
 show('arsenal','Specialists','<p>'+(progress.clear[0]?'Tap a ready gun to deploy it, or a placed gun to move it.':'Win Dogleg to open specialist blueprints. Try any weapon in the range.')+'</p><div class="specialKits">'+cards+'</div>'+cancel(),specialistMenu)
}
function signature(path,mk){
 if(path==='rapid')return mk===5?'Triple burst finish':mk>=3?'Twin burst finish':'Spins up as it fires'
 if(path==='spike')return (mk===5?'Heavy beam':mk>=3?'Wide beam':'Beam')+' every 3 shots'
 if(path==='shell')return (mk===5?9:mk>=3?7:5)+' shards on impact'
 return 'Ricochet every 5 shots'
}
function garage(id,notice=''){
 const count=rigCount(),hire=id===count
 const head='<div class="fleetHead"><span>My turrets</span><em>'+pic('gem')+progress.parts+' parts</em></div>'
 let tabs=rosterIds().map(i=>btn(thumbnail(rigAt(i))+serialName(i),'unit-'+i,i===id?'selected':'')).join('')
 if(count<5)tabs+=btn(workshop.svg('plus')+'New','unit-'+count,hire?'selected':'')
 let s='<div class="fleetTabs">'+tabs+'</div>'
 if(hire){
  const fee=priceOf(nodes[0])
  s+='<div class="unitHead">'+thumbnail(basicRig)+'<span>'+serialName(id)+' · Scout<small>New turret · Stock</small></span></div>'+
   '<p>Start with a light single barrel. Pick its own role later. You keep this turret on every map.</p>'+
   btn('Recruit Scout · '+buttonCost(fee),'hire-'+id,'credits',!available(nodes[0]))
  if(!available(nodes[0]))s+='<p>Earn '+(fee-progress.parts)+' more parts from kills.</p>'
 }else{
  const current=rigAt(id),j=onField(id),mk=current.mk,fee=rigPrice(id)
  const spec=rigStats(current)
  const record=j>=0&&mode==='end'?towers[j].score+' kills last run':j>=0?'On the field':'In reserve'
  s+='<div class="unitHead" style="--accent:'+spec.color+'">'+thumbnail(current)+'<span>'+serialName(id)+' · '+routes[current.path].name+'<small>'+rigRank(current)+' · '+record+'</small></span>'+
   '<div class="rankMarks">'+rigPrices.map((_,k)=>'<u class="'+(k<mk?'filled':'')+'"></u>').join('')+'</div></div>'
  const preview=mk||1
  s+='<div class="fleetHint">'+(notice||(mk?'Switch roles for free. Keep your rank.':'Choose a role for '+buttonCost(fee)+' · Switch free'))+'</div>'
  for(let path of ['rapid','spike','shell']){
   const r={path,mk:preview},p=routes[path],active=current.path===path
   let feature=signature(path,preview)
   let tag=active?'Equipped':mk?'Switch':buttonCost(fee)
   let content=thumbnail(r)+'<span>'+p.name+'<small>'+feature+'</small></span><em>'+tag+'</em>'
   s+=btn(content,'equip-'+id+'-'+path+'-'+mk,'route '+path+(active?' active':''),active||(!mk&&!rigReady(id)))
  }
  if(mode==='ready'&&!draft)s+=btn(workshop.svg('play')+'Try roles for free','compare-'+id,'compareRoles')
  if(mk&&fee!=null){
   const a=rigStats({path:current.path,mk:mk+1})
   const bonus=current.path==='spike'?' · '+a.pierce+' targets':current.path==='shell'?' · '+a.blast+' splash':''
   const unlock=mk===2||mk===4?'<br><strong>'+signature(current.path,mk+1)+'</strong>':''
   const change=spec.rate+' → '+a.rate+' shots/s · '+spec.damage+' → '+a.damage+' damage<br>'+spec.reach+' → '+a.reach+' range'+bonus+unlock
   s+='<div class="fleetHint">'+change+'</div>'+btn('Upgrade to Mk '+(mk+1)+' · '+buttonCost(fee),'raise-'+id+'-'+mk,'credits',!rigReady(id))
  }
  if(mk===rigPrices.length)s+='<div class="fleetHint">Max rank · '+spec.damage+' damage · '+spec.reach+' range</div>'
  if(!rigReady(id)&&fee!=null)s+='<div class="fleetHint">Need '+(fee-progress.parts)+' more parts for Mk '+(mk+1)+'</div>'
  if(mode==='ready'&&!draft)s+=btn(j>=0?'Edit placement':'Place '+serialName(id),'position-'+id,'tuneRig')
 }
 if(mode==='end')s+=btn('Edit & retry','retry','credits')
 show('garage',head,s+btn(modal==='tower'||modal==='lab'||parents.length?'Back':'Done','back'))
}
function rigAction(k){
 const [action,index,path,version]=k.split('-'),id=+index
 if(!['unit','hire','equip','raise','position','arsenal'].includes(action))return false
 if(trial||mode==='battle')return true
 if(action==='arsenal'){
  const placed=towers.filter(t=>t.type===index)
  if(mode==='ready'&&canPlace(index)){closePanel();plan(index)}
  else if(placed.length===1){closePanel();plan(index,null,placed[0])}
  else if(placed.length){
   show('locations',kinds[index][0],'<p>Choose the gun to move or aim.</p>'+placed.map((t,i)=>
    btn(names[index]+' '+(i+1)+' · '+(t.y<177?'Upper':t.y<354?'Middle':'Lower')+' '+(t.x<140?'left':t.x<280?'center':'right'),'locate-'+towers.indexOf(t))).join('')+cancel())
  }else gunCard(index)
  return true
 }
 if(action==='unit'){garage(id);panel.scrollTop=0;return true}
 if(modal!=='garage')return true
 if(action==='hire'){
  if(id!==rigCount()||!available(nodes[0]))return true
  purchase(nodes[0]);ui();garage(id,'Scout recruited · Choose a role or deploy stock')
  return true
 }
 if(!(id>=0&&id<rigCount()))return true
 if(action==='position'){
  if(mode!=='ready'||draft)return true
  const prev=towers[onField(id)]
  closePanel();plan('bow',null,prev,id);return true
 }
 const current=rigAt(id),upgrade=action==='raise'
 if(upgrade?(!current.mk||+path!==current.mk):(!['rapid','spike','shell'].includes(path)||+version!==current.mk))return true
 const fee=upgrade||!current.mk?rigPrice(id):0
 if(fee==null||progress.parts<fee)return true
 progress.parts-=fee
 const r=progress.rigs[id]={path:upgrade?current.path:path,mk:upgrade?current.mk+1:current.mk||1}
 if(mode==='ready'){
  for(const t of towers)if(t.rig===id)loadRig(t,id)
  if(draft?.rig===id)loadRig(draft,id)
 }
 persist();play(0);ui()
 garage(id,routes[r.path].name+' · '+rigRank(r)+' installed · Switch free')
 return true
}

function remember(){
 if(!campaign||trial)return
 progress.barriers??=[]
 progress.barriers[progress.at]=barriers
 progress.plans[progress.at]=towers.map(({x,y,type,focus,facing,arc,priority,rig})=>({x,y,type,focus,facing,arc,priority,rig}))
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
 layoutHistory.length=0
 trial=false;previousTrial='';main.classList.remove('trial')
 campaign=true;skill=noSkills;progress.at=i;mission=scenario(i);report=null
 draft=gesture=null;units=[];towers=[];barriers=[];serial=0;wave=i%tourSize+1
 chooseMap(missions[i%tourSize])
 main.classList.add('campaign');$('forge').setAttribute('aria-label','Workshop')
 $('field').setAttribute('aria-label',mission.name+'. Drag guns and barriers to move. Select Aim. Drag a gold edge to resize or the center to rotate. Tap during battle to fire a missile.')
 let plan=progress.plans[i]||progress.plans[i-tourSize]||[]
 for(let t of plan)if(inventory(t.type)>0){
  const id=t.type==='bow'&&Number.isInteger(t.rig)&&t.rig>=0&&t.rig<rigCount()&&!towers.some(a=>a.rig===t.rig)?t.rig:nextRig()
  towers.push(loadRig({...weapon(t.type,t.x,t.y),...t,angle:t.facing},id))
 }
 const saved=progress.barriers?.[i]??progress.barriers?.[i-tourSize]??[]
 if(!installLayout(towers,saved)&&!installLayout(towers,[]))installLayout([],[])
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
function earnedParts(){
 // A small first salvage payout makes every successful kill count.
 return kills?Math.max(2,Math.ceil(kills/(progress.at===0?22:18)*(1+.2*rank('bonus')))):0
}
function battleHUD(){
 let left=units.length+waiting
 let bar=$('remaining'),button=$('missile')
 bar.querySelector('strong').textContent=left.toLocaleString()
 bar.style.setProperty('--p',100*left/total+'%')
 $('inbound').textContent=waiting
 $('activeUnits').textContent=units.length
 button.disabled=cd.fire>0
 button.style.setProperty('--p',100*(1-cd.fire/reloadTime())+'%')
 button.querySelector('span').textContent=cd.fire>0?'Reload '+(Math.ceil(cd.fire*10)/10).toFixed(1)+'s':'Fire missile'
 button.querySelector('small').textContent=cd.fire>0?'Charging':'Target a crowd'
}
function briefing(){
 if(trial)return rangeUI()
 let i=progress.at,battle=mode==='battle'
 $('wave').firstElementChild.textContent=mission.name
 $('missionInfo').textContent=tours[mission.tier||0][0]+' · '+(i%tourSize+1)+'/'+tourSize
 $('gold').textContent=mode==='ready'?(progress.records[i]||0):kills
 $('gold').nextElementSibling.textContent=mode==='ready'?'Best':'Kills'
 $('gems').textContent=battle?'+'+earnedParts():progress.parts
 $('forge').disabled=battle
 $('forge').setAttribute('aria-label',battle?earnedParts()+' parts earned':'Workshop, '+progress.parts+' parts')
 $('tips').hidden=mode!=='ready'
 $('fire').disabled=$('ice').disabled=mode!=='ready'
 if(battle){
  // Keep the early savings goal clear while the player fires missiles.
  if(!progress.clear[0]&&rigCount()===1){
   const role=!rigAt(0).mk,cost=role?rigPrice(0):priceOf(nodes[0])
   if(progress.parts<cost){
    const bank=progress.parts+earnedParts(),goal=role?'First role':'Second Scout'
    $('tips').hidden=false
    $('tips').textContent=goal+(bank>=cost?' ready after battle':' · '+bank+' / '+cost+' parts')
   }
  }
  return battleHUD()
 }
 $('fire').className=''
 let ready=nodes.filter(available).length+rosterIds().filter(rigReady).length
 $('forge').className=''
 $('fire').lastChild.nodeValue='Workshop'
 $('fire').dataset.ready=ready
 $('fire').setAttribute('aria-label','Workshop, '+ready+' affordable')
 $('ice').lastChild.nodeValue='Maps'
 $('ice').className=''
 const id=nextRig()
 $('start').innerHTML=workshop.svg(towers.length?'play':'plus')+'<span>'+(towers.length?'Launch':'Place '+routes[rigAt(id).path].name)+'<small>'+total.toLocaleString()+' enemies</small></span>'
 $('tips').textContent=!towers.length?(meta.quickDrop?'Drag to deploy · Tap to preview':'Drag or tap to preview'):id>=0?'Tap to place '+rigName(id):'Tap to edit · Drag to move'
 renderRoster()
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
  btn('<span aria-label="Previous tour">‹</span>','tour-'+(page-1),'',page===0)+'<div>'+t[0]+'<small>Tour '+(page+1)+' / '+tours.length+'</small></div>'+
  btn('<span aria-label="Next tour">›</span>','tour-'+(page+1),'',page===tours.length-1)+'</div>'
 let cleared=progress.clear.slice(offset,offset+tourSize).filter(Boolean).length
 let hint=unlocked(offset)?cleared+' / '+tourSize+' held · '+(page?t[6]:'Win to unlock the next map'):('Finish '+tours[page-1][0]+' to unlock this tour.')
 s+='<p>'+hint+'</p>'
 missions.forEach((base,i)=>{
 let slot=offset+i,m=scenario(slot),open=unlocked(slot)
 let preview='<span class="preview" style="background-position:'+i*25+'% center"></span>'
 let status=slot===progress.at?'Current':progress.perfect[slot]?'Perfect':progress.clear[slot]?'Held':open?(progress.records[slot]?'Best '+progress.records[slot]:'Open'):'Locked'
 let prize=tourPrize(slot)
 let bonus=!progress.clear[slot]&&prize?' · +'+prize+' parts':''
 s+=btn(preview+'<span class="desc">'+(i+1)+' · '+m.name+'<small>'+m.count.toLocaleString()+' enemies'+bonus+'</small></span><em>'+status+'</em>','op-'+slot,slot===progress.at?'selected':'',!open)
 })
 show('maps','Operations',s+btn('Ten-wave survival','survival')+cancel())
}
function finishOperation(win){
 const i=progress.at
 const firstWin=win&&!progress.clear[i],prize=firstWin?tourPrize(i):0
 const parts=prize+earnedParts(),previous=progress.records[i]||0
 const unlock=win&&!progress.clear[i],perfect=win&&kills===total&&!progress.perfect[i]
 if(unlock)progress.clear[i]=true
 if(perfect)progress.perfect[i]=true
 progress.parts+=parts;progress.records[i]=Math.max(progress.records[i]||0,kills)
 report={win,parts,previous,unlock:unlock&&i<tourSize,perfect:perfect&&i<tourSize,prize}
 mode='end';persist();ui();resultsPanel()
}
function resultsPanel(){
 let {win,parts,unlock,perfect,prize,previous}=report
 let ratio=kills===total?100:Math.min(99.9,Math.round(1000*kills/total)/10)
 let record=kills>previous&&previous?'New best · +'+(kills-previous):'Best · '+progress.records[progress.at]
 let s='<div class="score"><div class="scoreHead"><span>'+mission.name+'</span><em>'+record+'</em></div>'+
  '<div class="percent">'+ratio+'% <small>eliminated</small></div><div class="track" style="--p:'+ratio+'%"></div>'+
  '<div class="scoreHead"><span>'+kills+' / '+total+' kills</span><span>'+breaches+' reached the gate</span></div></div>'+
  '<div class="earnings">'+pic('gem')+'+'+parts+' parts <small>'+progress.parts+' available</small></div>'+
  (prize?'<small>Includes '+prize+' first-win parts</small>':'')+(unlock?'<div class="clear">+1 weapon license</div>':'')+(perfect?'<div class="perfect">+1 perfect medal</div>':'')
 s+=gunStats()
 let action='retry',label='Edit & retry',upgrade=nodes[0]
 if(win&&progress.at<missions.length*tours.length-1){
  let next=progress.at+1
  action='op-'+next
  label='Next · '+(next%tourSize?scenario(next).name:tours[next/tourSize][0]+' tour')
 }else if(!win){
  const spare=nextRig(),id=preferredRig(),idle=towers.find(t=>t.build&&!t.score)
  let tip='Aim down a long lane for more hits per sweep.'
  if(spare>=0)tip=rigName(spare)+' is in reserve. Place it to cover another bend.'
  else if(idle)tip=serialName(idle.rig)+' scored no kills. Move it closer to a busy bend.'
  else if(rigReady(id)){
   tip=rigAt(id).mk?'Raise a turret’s rank or switch its role for free.':'Pick a role for '+serialName(id)+'. You can switch later for free.'
   label='Upgrade '+serialName(id)+' · '+buttonCost(rigPrice(id))
   action='unit-'+id
  }else if(available(upgrade)){
   label='Recruit a Scout · '+buttonCost(priceOf(upgrade))
   action='unit-'+rigCount()
   tip='Start a second line of fire with a fresh turret.'
  }else if(rigPrice(id)!=null){
   tip='Earn '+(rigPrice(id)-progress.parts)+' more parts to upgrade '+serialName(id)+'.'
  }
  s+='<p class="advice">'+tip+'</p>'
 }
 s+=btn(label,action,'credits')
 if(available(upgrade)&&!inventory('bow')&&action!=='unit-'+rigCount())s+=btn('Recruit Scout · '+buttonCost(priceOf(upgrade)),'unit-'+rigCount(),'tuneRig')
 s+='<div class="choices">'+(action==='unit-'+preferredRig()?'':btn('My turrets','unit-'+preferredRig()))+(action!=='retry'?btn('Edit & retry','retry'):'')+btn('Workshop','lab')+btn('Maps','maps')+'</div>'
 show('end',win?(kills===total?'Perfect defense':'Gate held'):'Gate breached',s,resultsPanel)
}
function operationMenu(){
 if(trial)return show('pause','Firing range','<p>Test each turret against the same 12-second wave. Trials use your upgrades and earn no rewards.</p>'+btn('Resume','back','credits')+audioSwitches()+btn('Exit range','exitTrial'))
 let battle=mode==='battle'
 let guide=battle?
  [['Fire missile','Tap the map to strike a spot or use Fire missile to target a crowd.'],['Aim precisely','Hold the map to slow time. Slide to aim and release to fire. Slide outside to cancel.']]:
  [['Place','Tap the map to preview, then Deploy. Quick drop saves direct drags from the rack or map on release. Drag back off the map to cancel. In Move, slide Fine move for small adjustments.'],['Barriers','Place two free barriers on a road. Drag to move, rotate to steer, then check the arrows. Tap a barrier to edit or remove it. Shots pass over them.'],['Build','Open My turrets to recruit Scouts or fit a role to each gun. Ranks carry between maps.'],['Aim','Select a gun and tap Aim. Drag either gold edge to change just that side. Drag the center sight or tap a target to rotate. The slider adjusts both sides. Focus adds 30% damage. Auto covers 360°.'],['Change target','Tap a deployed gun and open Details to set priority or upgrade it. Drag directly to move. Undo reverses layout changes before launch.']]
 guide.push(['Camera','Pinch to zoom. Pan with two fingers. Tap Fit to reset.'])
 let help='<details class="guide"><summary>How to play</summary><p>Keep the gate above zero. Kills earn parts even on a loss.</p>'+guide.map(([title,text])=>'<p><strong>'+title+'</strong> '+text+'</p>').join('')+'</details>'
 let actions=battle?btn('Restart battle','restartBattle'):draft?btn('Cancel placement','discard'):btn('Maps & survival','maps')+btn('Campaign saves','saves')+btn('Clear layout','clearPlan','returnGun',!towers.length&&!barriers.length)
 show('pause',battle?'Battle paused':'Game menu',
  '<div class="pauseSummary">'+mission.name+'<small>'+total.toLocaleString()+' enemies · Campaign '+slot+'</small></div>'+
  btn(battle?'Resume battle':draft?'Resume placement':'Back to map','back','credits')+
  audioSwitches()+'<div class="choices">'+actions+'</div>'+
  (!battle&&!draft?'<button class="dropSetting" data-action="quickDrop" role="switch" aria-checked="'+meta.quickDrop+'"><span>Quick drop<small>'+(meta.quickDrop?'Drag to deploy. Tap to preview.':'Confirm every placement.')+'</small></span><i></i></button>':'')+
  help+btn('Game library','library','libraryExit'),operationMenu)
}
function purchase(p){
 if(!p[6])progress.parts-=priceOf(p)
 progress.perks[p[0]]=rank(p[0])+1
 if(p[0]==='guns')progress.rigs[rank('guns')]={...basicRig}
 if(p[0]==='fort'&&mode==='ready')hp+=25
 persist();play(0)
}
function missionAction(k){
 if(k==='operations'){operation();return true}
 if(!campaign)return false
 if(rigAction(k))return true
 if(k.startsWith('test-'))testGun(k.slice(5),false,towers[selected]?.rig??0)
 else if(k.startsWith('compare-')&&mode==='ready'&&!draft&&!trial&&modal==='garage'){
  const id=+k.slice(8)
  testGun('bow',false,id)
  rangeReturn.garage=id
  if(!towers[0].build.mk)tryRole('rapid',1)
  else trialAction()
 }
 else if(k==='exitTrial')leaveRange()
 else if(k.startsWith('unlock-')){
 let id=k.slice(7),p=nodes.find(n=>n[0]===id)
 if(p&&available(p)){purchase(p);closePanel();plan(id)}
 }else if(k==='retry')operation()
 else if(k==='restartBattle')show('confirm','Restart battle?', '<p>Return to your layout. Kills from this attempt will earn no parts.</p>'+btn('Restart','retry','returnGun')+cancel())
 else if(k==='discard'){discard();closePanel()}
 else if(k==='lab')lab()
 else if(k==='maps')maps()
 else if(k==='saves')saveMenu()
 else if(k.startsWith('delete-'))deleteCampaign(+k.slice(7),false)
 else if(k.startsWith('erase-'))deleteCampaign(+k.slice(6),true)
 else if(k.startsWith('slot-'))switchCampaign(+k.slice(5))
 else if(k.startsWith('wall-')){closePanel();planBarrier(barriers[+k.slice(5)])}
 else if(k==='clearPlan')show('confirm','Remove all guns and barriers?',btn('Clear layout','clearYes','returnGun')+cancel())
 else if(k==='clearYes'){storeLayout([],[]);remember();discard();closePanel()}
 else if(k==='survival')init()
 else if(k.startsWith('tour-'))maps(+k.slice(5))
 else if(k.startsWith('op-')&&unlocked(+k.slice(3)))operation(+k.slice(3))
 else if(k.startsWith('research-'))lab(k.slice(9))
 else if(k.startsWith('locate-')){
  const t=towers[+k.slice(7)]
  closePanel();plan(t.type,null,t)
 }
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
 if(kills-before>=12&&rank('fire_refund'))cd.fire=Math.max(0,cd.fire-.35*reloadTime())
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
let rangeReturn=null
function leaveRange(){
 const saved=rangeReturn
 rangeReturn=null
 operation()
 if(!saved)return
 const {from,plan,tool,camera,history,blueprint}=saved
 layoutHistory.push(...history)
 ;[zoom,panX,panY]=camera
 $('fit').hidden=zoom<=1.01
 if(plan){
  draft={...plan,original:towers[from]}
  editTool=tool
 }
 ui()
 if(saved.garage!=null)garage(saved.garage)
 if(blueprint){specialistMenu();gunCard(blueprint)}
}
// A test build belongs only to the range tower, never to progress.rigs.
function tryRole(path,mk){
 if(!trial||draft||!towers[0].build||pointers.size)return
 towers[0].build=rigStats({path,mk:path==='basic'?0:mk})
 mode='ready'
 trialAction()
}
function roleStrip(t){
 const bar=$('roleStrip')
 bar.hidden=!t.build
 if(!t.build)return
 // Keep the range controls clear of guns placed near the south gate.
 bar.classList.toggle('north',t.y>=430)
 const {path,mk}=t.build
 const key=path+mk
 if(bar.dataset.key===key)return
 bar.dataset.key=key
 const tier=mk||1
 bar.innerHTML=Object.entries(routes).map(([k,v])=>
  '<button data-role="'+k+'" style="--tone:'+v.color+'" aria-pressed="'+(k===path)+'">'+
  thumbnail({path:k,mk:k==='basic'?0:tier})+v.name+'</button>').join('')+
  '<button data-role="rank" aria-label="Change test rank" '+(mk?'':'disabled')+'>'+(mk?'Mk '+mk+' ↻':'Stock')+'</button>'
}
$('roleStrip').onclick=e=>{
 const key=e.target.closest('button')?.dataset.role
 if(!trial||!key||!towers[0].build)return
 const {path,mk}=towers[0].build
 if(key==='rank')tryRole(path,mk%5+1)
 else tryRole(key,mk||1)
}
function testGun(type,keep=false,id=0){
 if(!trial)rangeReturn={blueprint:modal==='gun'?type:null,from:towers.indexOf(draft?.original),plan:draft,tool:editTool,camera:[zoom,panX,panY],history:layoutHistory.slice()}
 const last=trial?towers[0]:null
 trial=true;trialSeed=373;mission=missions[0];wave=1
 selected=-1;gesture=draft=null;serial=0;rate=1;units=[];towers=[];barriers=[]
 kills=breaches=0;chooseMap(mission)
 const gun=loadRig(weapon(type,last?.x??268,last?.y??135),keep?last.rig:id)
 gun.angle=gun.facing=last?.facing??-.28
 if(!last&&rangeReturn?.plan?.type===type){
  const source=rangeReturn.plan
  gun.focus=source.focus;gun.arc=source.arc;gun.facing=gun.angle=source.facing;gun.priority=source.priority
 }
 if(keep&&last){
  if(last.build)gun.build=last.build
  gun.focus=last.focus;gun.arc=last.arc;gun.priority=last.priority
 }
 if(!installLayout([gun]))installLayout([weapon(type,286,220)])
 main.classList.add('trial')
 if(!last)resetView()
 prepare();closePanel()
}
function rangeUI(){
 let t=towers[0]
 roleStrip(t)
 $('missionInfo').textContent=''
 $('wave').firstElementChild.textContent='Test · '+(t.build?routes[t.build.path].name:names[t.type])
 $('gold').textContent=kills
 $('forge').disabled=true;$('forge').className=''
 $('tips').hidden=mode==='battle'
 $('tips').textContent=mode==='end'?previousTrial:t.build?signature(t.build.path,t.build.mk):kinds[t.type][2]
 $('start').innerHTML=mode==='ready'?'<span>Test fire</span><small>12 sec</small>':mode==='battle'?'<span>'+Math.ceil(12-clock)+'s</span><small>Stop</small>':'<span>Retest</span><small>'+kills+' kills</small>'
 $('start').className=''
 for(let b of $('rack').children){
 let key=b.dataset.gun
 b.lastElementChild.textContent=key==='bow'?'Roles':key===t.type?'Testing':'Try'
 b.setAttribute('aria-label','Test '+kinds[key][0])
 }
}
function stopTrial(){
 mode='end';clock=Math.min(clock,12)
 previousTrial=(towers[0].build?routes[towers[0].build.path].name+' '+rigRank(towers[0].build):names[towers[0].type])+' • '+kills+' kills in '+clock.toFixed(1)+'s'
 ui()
}
function trialAction(){
 if(mode==='battle'){stopTrial();return}
 // Reset the stream after repositioning too, so the initial formation
 // never depends on the number of times a gun was moved.
 testGun(towers[0].type,true)
 mode='battle';play(0);ui()
}
function weaponSummary(gun,info){
 return '<div class="gunCard">'+(gun.build?thumbnail(gun.build):pic(gun.type))+'<div>'+(gun.build?routes[gun.build.path].note:kinds[gun.type][2])+'<small>'+info+'</small></div></div>'
}
function gunCard(type){
 let [title]=kinds[type],owned=inventory(type)>0||towers.some(t=>t.type===type)
 let p=nodes.find(n=>n[0]===type)
 let gun=weapon(type,0,0)
 let s=weaponSummary(gun,Math.round(range(gun))+' range · '+(gun.focus?gun.arc+'° arc':'360° tracking'))
 if(p&&needsVictory(p))s+='<p>Win Dogleg to unlock this blueprint.</p>'
 else if(!owned&&p){
  let cost=p[6]?'1 weapon license':priceOf(p)+' parts'
  if(available(p))s+=btn('Unlock & place · '+cost,'unlock-'+type,'credits')
  else s+='<p>'+(p[6]?'Win a new Standard map to earn a weapon license.':'You have '+progress.parts+' of '+cost+'. Kills earn parts even on a loss.')+'</p>'
 }else if(!inventory(type))s+='<p>All deployed. Tap a gun on the map to edit it.</p>'
 s+=btn('Try in firing range','test-'+type,!owned&&available(p)?'':'credits')
 show('gun',title,s+btn('View upgrades','research-'+(type==='bow'?'guns':type))+cancel(),()=>gunCard(type))
}
function gunStats(){
 let counts={}
 let lines=towers.map(t=>{
 counts[t.type]=(counts[t.type]||0)+1
 let assists=t.assists?' · '+t.assists+' assists':''
 return [(t.build?serialName(t.rig)+' '+routes[t.build.path].name:names[t.type]+' '+counts[t.type])+assists,t.score||0,t.type,t.build]
 })
 let other=kills-lines.reduce((sum,t)=>sum+t[1],0)
 if(other)lines.push(['Missiles & blasts',other,'fire'])
 lines.sort((a,b)=>b[1]-a[1])
 let lead=lines[0]
 return '<details class="tally"><summary>'+(lead&&lead[1]?'Most kills · '+lead[0]+' ('+lead[1]+')':'Weapon kills')+'</summary>'+lines.map(([name,n,k,build])=>'<div>'+(build?thumbnail(build):pic(k))+'<span>'+name+'</span><strong>'+n+'</strong></div>').join('')+'</details>'
}
