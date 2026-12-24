// Perk IDs, prices, dependencies and save data belong to the combat systems.
// This view shares their purchase rules and only owns selection and camera.
const workshop=(()=>{
 const glyphs={
  moveUnit:'M12 2v20M2 12h20M9 5l3-3 3 3m-6 14 3 3 3-3M5 9l-3 3 3 3m14-6 3 3-3 3',
  undo:'M8 4L2 10l6 6M3 10h11a7 7 0 0 1 7 7v2',
  railBlock:'M2 6h20v9H2zM5 15v5M19 15v5M2 12l5-6m-2 9 8-9m-2 9 8-9m-2 9 5-6',
  forgeTool:'M4 20l-1-3 9-9a6 6 0 0 1 7-6l-4 4 3 3 4-4a6 6 0 0 1-7 7l-9 9z',
  rows:'M3 5h2m5 0h11M3 12h2m5 0h11M3 19h2m5 0h11',
  cases:'M3 8h18v12H3zM8 8V4h8v4M3 13h18M8 12v3M16 12v3',
  down:'M5 9l7 7 7-7',
  map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17',
  play:'M6 3l14 9-14 9z',
  home:'M3 10V3h7M14 3h7v7M21 14v7h-7M10 21H3v-7M9 12h6M12 9v6',
  back:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',plus:'M5 12h14M12 5v14',minus:'M5 12h14',
  branches:'M12 21V9M5 6v5l7 5 7-5V6M3 2h4v4H3zM17 2h4v4h-4zM10 5h4v4h-4z',
  lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 14v3',
  check:'M4 12l5 5L20 6',close:'M5 5l14 14M5 19L19 5',
  hq:'M3 5l9-3 9 3v8l-9 9-9-9zM7 11l5-4 5 4M8 15l4-3 4 3',
  power:'M14 2L4 14h7l-1 8 10-13h-7z',
  reach:'M12 1v6M12 17v6M1 12h6M17 12h6M12 4a8 8 0 1 1-.01 0M11 12h2',
  bonus:'M4 8l8-5 8 5-8 5zM4 12l8 5 8-5M4 16l8 5 8-5',
  volatile:'M12 7l5-5-1 7 6 1-5 4 3 6-7-3-3 5-2-6-6 1 4-6-3-6 7 3z',
  fort:'M3 5l9-3 9 3v8l-9 9-9-9zM8 11h8M12 7v8',
  scope:'M2 9h4l12-3v12L6 15H2zM6 9v6M21 5v14',
  rpm:'M3 5l7 7-7 7M11 5l7 7-7 7M21 5v14',
  pierce:'M6 4v5M6 15v5M12 4v5M12 15v5M2 12h20l-4-4M22 12l-4 4',
  tracer:'M12 2c1 7 7 8 7 13a7 7 0 1 1-14 0q0-4 3-7l1 5zM12 14l-2 5 2 2 2-2z',
  pellets:'M9 6a3 3 0 1 1 6 0 3 3 0 1 1-6 0M3 16a3 3 0 1 1 6 0 3 3 0 1 1-6 0M15 16a3 3 0 1 1 6 0 3 3 0 1 1-6 0',
  reload:'M20 10a8 8 0 1 0-2 8M20 4v6h-6M12 7v5l3 2',
  lens:'M3 6h18M3 12h18M3 18h18M6 3v18M18 3v18',
  prism:'M3 12h7M7 20l7-16 7 16zM15 12l7-4M15 12h7M15 12l7 4',
  drift:'M12 2v20M3 7l18 10M3 17l18-10M9 4l3 3 3-3M9 20l3-3 3 3',
  teeth:'M12 4l5-2v6l5 2-4 4 2 6-6-1-4 3-2-5-6-1 3-5-2-5 6 1zM9 12a3 3 0 1 1 6 0 3 3 0 1 1-6 0',
  return:'M8 5l-6 6 6 6M2 11h12q7 0 7 8',
  jump:'M6 4l4 4-4 4 4 4-4 4M14 4l4 4-4 4 4 4-4 4',
  tubes:'M3 6h7v14H3zM14 6h7v14h-7zM3 10h7M14 10h7',
  wide:'M8 3H3v5M16 3h5v5M21 16v5h-5M8 21H3v-5M8 12h8M12 8v8',
  missile:'M4 17l4-5 1-4 7-5 5-1-1 5-5 7-4 1-5 4zM9 9H5l-3 4h5M14 15v4l-4 3v-5M3 21l2-2'
 }
 const alias={magnet:'reload',guidance:'reload',payload:'tubes',bore:'pierce',brittle:'drift',jets:'tubes',burn:'tracer',coils:'tubes',shell:'volatile',surge:'power',salvo:'pellets',radius:'missile'}
 const svg=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="'+glyphs[alias[k]||k]+'"/></svg>'
 const colors={parts:'#62ccff',clear:'#ffb754',perfect:'#fd80be',cores:'#82edc6'}
 const tokens={
  parts:'<path fill="#237bcb" d="M2 9l5-6h10l5 6-10 13z"/><path fill="#c7f9ff" d="M2 9l5-6h10l5 6z"/><path fill="#67dfff" d="M7 9l5-6 5 6-5 13z"/><path fill="#48abfa" d="M7 9h10l-5 13z"/>',
  clear:'<path fill="#f58b29" d="M12 1l10 6v10l-10 6-10-6V7z"/><path fill="#ffce65" d="M12 1l10 6-10 6L2 7z"/><path fill="#fff4bc" d="M12 4l7 4v7l-7 5-7-5V8z"/><path fill="#b9641f" d="M12 7l5 7H7z"/>',
  perfect:'<path fill="#c03c79" d="M6 2h12v19l-6-3-6 3z"/><path fill="#ff8ec5" d="M12 1l10 9-10 12L2 10z"/><path fill="#fff2fa" d="M12 4l2 4 5 2-5 2-2 5-2-5-5-2 5-2z"/>',
  cores:'<path fill="#4ebf9c" d="M12 1l10 6v10l-10 6-10-6V7z"/><path fill="#bdffec" d="M12 1l10 6-10 6L2 7z"/><path fill="#7befce" d="M2 7l10 6v10L2 17z"/>'
 }
 const token=k=>'<svg class="token" aria-hidden="true" viewBox="0 0 24 24">'+tokens[k]+'</svg>'
 const currencyNames={parts:'parts',clear:'licenses',perfect:'medals',cores:'cores'}
 const amount=(n,k)=>n+' '+(n===1?currencyNames[k].slice(0,-1):currencyNames[k])
 const earn={parts:'Earn parts for kills, even in a defeat.',clear:'Win a new Standard map to earn a license.',perfect:'Stop every enemy on a Standard map to earn a medal.',cores:'Clear waves or defeat 900 enemies to earn cores.'}
 // Each tuple is a stat name, its starting value, gain per rank and suffix.
 const stats={
  guns:['Scout turrets',1,1],rpm:['Fire rate',100,18,'%'],pierce:['Extra targets',0,1],pellets:['Pellets',11,2],
  bore:['Targets per shot',18,6],magnet:['Charge rate',100,12,'%'],lens:['Beam duration',.64,.12,'s'],prism:['Beam width',5,1.3],
  drift:['Pulse radius',28,3],brittle:['Bonus damage',35,10,'%'],teeth:['Targets per pass',12,3],return:['Return damage',100,30,'%'],
  payload:['Rockets',3,1],guidance:['Reload rate',100,12,'%'],radius:['Blast radius',11,4],reload:['Reload rate',100,15,'%'],salvo:['Impacts',1,2],
  jets:['Torches',1,1],burn:['Burn time',.46,.6,'s'],tubes:['Mortars',1,1],shell:['Shell radius',22,3],coils:['Coils',1,1],jump:['Chain targets',10,4],
  power:['Turret damage',100,20,'%'],reach:['Range',100,7,'%'],bonus:['Salvage',100,20,'%'],volatile:['Detonation chance',0,2,'%'],
  fort:['Gate health',50,25],scope:['Extra range',0,20],surge:['Slow time',1.4,1,'s'],
  tech0:['Damage',100,15,'%'],tech1:['Starting credits',190,30],tech2:['Gate health',150,50],
  tech3:['Recharge rate',100,15,'%'],tech4:['Blast radius',100,10,'%'],tech5:['Turret range',100,6,'%']
 }
 const tips={
  guns:'Recruit a stock Scout. Pick its own role in My turrets.',rpm:'Shorten the pause between rounds and bursts.',
  tech0:'Raise damage for every survival turret.',tech2:'Reinforce the gate in this run and future runs.',tech4:'Widen the blast of mortars, rockets and airstrikes.',tech5:'Increase the effective range of every turret.',
  prism:'Catch more enemies along both edges of the laser.',brittle:'Other weapons deal more damage to enemies exposed by Frost.',
  bonus:'Collect extra parts after every operation, including defeats.',power:'Boost every turret and add 1 damage to command missiles.',
  volatile:'Defeated enemies can explode and damage nearby groups.',fort:'Absorb more damage before the gate falls.',
  tech1:'Adds credits at the start of wave one.',tech3:'Recharge both Airstrike and Cryo faster.'
 }
 // Each spoke starts at a purchase with no prerequisite. Forks derive
 // from the saved tree, including Arc surge on the Tesla spoke.
 const spokes=['guns','scatter','frost','rail','laser','bonus','pod','radius','fort','saw','bomb','flame','volatile','arc','power']
 let data,byId,roots,view,stage,focus,ready,zoomLevel,cx,cy,extent,overview,observer
 let paintFrame=0,fitButton,viewWidth,viewHeight
 let lastChoice='',lastTech='',branchMenu=false
 const rankOf=p=>campaign?rank(p[0]):skill[p.index]
 const cost=p=>campaign?priceOf(p):price(p.index)
 const can=p=>campaign?available(p):canLearn(p.index)
 const funds=k=>campaign?balance(k):meta.gems
 const label=p=>p.unlock?kinds[p[0]][0]:p[1]
 const art=p=>p.unlock||p[0]==='guns'?pic(p.group):campaign?svg(advanced.get(p[0])?.icon||p[0]):pic(p.group)
 function build(){
  data=campaign?branches.flatMap(([group,category,tree])=>tree.map(n=>Object.assign([...n],{group,category,unlock:n[0]===group}))):
   talents.map(([group,title,desc],index)=>Object.assign(['tech'+index,title,desc,2,4,index<3?null:'tech'+(index-3),'cores'],{index,group,category:'Survival'}))
  byId=Object.fromEntries(data.map(p=>[p[0],p]))
  for(let p of data){
   p.money=p[6]||'parts'
   p.children=data.filter(n=>n[5]===p[0])
   p.parent=byId[p[5]]
   p.mastery=advanced.get(p[0])?.depth===3
   p.color=p.mastery?'#db9cff':colors[p.money]
   if(p[0]==='surge')p.category='Tesla coil'
  }
 }
 function layoutMap(){
  roots=campaign?spokes.map(id=>byId[id]):data.slice(0,3)
  // Keep each weapon on a spoke. Split its descendants into parallel
  // tracks, keeping their lateral position when a sibling track ends.
  roots.forEach((root,i)=>{
   let a=tau*i/roots.length
   function place(p,r,shift){
    p.x=Math.round(Math.sin(a)*r+Math.cos(a)*shift)
    p.y=Math.round(-Math.cos(a)*r+Math.sin(a)*shift)
    let n=p.children.length
    p.children.forEach((q,j)=>{
     let offset=n===1?shift:(j-(n-1)/2)*84
     if(n>1&&p!==root)offset+=shift
     if(shift===42&&(root[0]==="guns"||root[0]==="radius"))offset=84
     place(q,!campaign?212:p===root?380:r+115,offset)
    })
   }
   place(root,campaign?186:105,0)
  })
  extent={x:Math.max(...data.map(p=>Math.abs(p.x)))+51,y:Math.max(...data.map(p=>Math.abs(p.y)))+54}
 }
 function state(p){
  if(campaign&&needsVictory(p))return 'gated'
  if(rankOf(p)>=p[4])return 'maxed'
  if(p.parent&&rankOf(p.parent)<required(p))return 'locked'
  return can(p)?'ready':'open'
 }
 function iconButton(key,action,title){
  return '<button data-action="'+action+'" aria-label="'+title+'">'+svg(key)+'</button>'
 }
 // The list only mounts the current weapon. The large map is built on demand.
 const wide=matchMedia('(min-width:720px), (orientation:landscape) and (min-width:540px)')
 let tab,detailOpen,sections,section,scrollPositions,returnFocus
 function header(){
  return '<div class="workHead">'+iconButton('back','back','Back')+
   '<div class="workTitle">'+(campaign?'Workshop':'Tech lab')+'</div><div id="funds"></div></div>'
 }
 function updateWallet(){
  ready=data.filter(can)
  $('funds').innerHTML=(campaign?['parts','clear','perfect']:['cores']).map(k=>'<div style="color:'+colors[k]+'">'+token(k)+'<span>'+funds(k)+'<small>'+currencyNames[k]+'</small></span></div>').join('')
 }
 function open(id){
  build()
  sections=campaign?branches.map(([group,title])=>({group,title,items:data.filter(p=>p.category===title)})):
   [{group:'crest',title:'Survival',items:data}]
  focus=byId[id]||byId[campaign?lastChoice:lastTech]||(campaign&&readyRigs().length?byId.guns:data.find(can))||data[0]
  scrollPositions=new Map()
  openList(!!byId[id])
 }
 // Reserve the top of the sheet for a one-finger drag. Scrolling the
 // catalog and tapping the spend button never initiate this gesture.
 function sheetGesture(){
  const sheet=$('details')
  let drag
  sheet.onpointerdown=e=>{
   if(wide.matches||!e.isPrimary||e.button!==0||!e.target.closest('#grip,.infoTop'))return
   sheet.setPointerCapture(e.pointerId)
   drag={id:e.pointerId,y:e.clientY}
  }
  sheet.onpointermove=e=>{
   if(e.pointerId===drag?.id)sheet.style.transform='translateY('+Math.max(0,e.clientY-drag.y)+'px)'
  }
  sheet.onpointerup=sheet.onpointercancel=sheet.onlostpointercapture=e=>{
   if(e.pointerId!==drag?.id)return
   const dismiss=e.type==='pointerup'&&e.clientY-drag.y>58
   drag=null;sheet.style.transform=''
   if(dismiss)closeDetails()
  }
 }
 function sectionOf(p){return sections.find(s=>s.title===p.category)}
 function openList(detail=false){
  observer?.disconnect()
  cancelAnimationFrame(paintFrame);paintFrame=0
  branchMenu=false
  section=sectionOf(focus)
  tab='list';detailOpen=detail;returnFocus=null
  show('lab','Upgrades',header()+
   '<div id="catalog" role="region" aria-label="Upgrade catalog" tabindex="0"></div>'+
   '<nav id="libraryTabs" aria-label="Workshop views">'+
    (campaign?btn(svg('cases')+'Weapons','weapons'):'')+
    btn(svg('rows')+'Upgrades','list')+btn(svg('power')+'<span id="readyLabel"></span>','affordable')+
    btn(svg('branches')+'Full tree','atlas')+btn(svg('back')+'Back','back','dockBack')+'</nav>'+
   '<div id="sheetShade" hidden></div><div id="details" hidden>'+
   '<div id="grip" aria-hidden="true"></div><div id="contextArt"></div><div id="inspector" aria-live="polite"></div><div id="related"></div>'+iconButton('close','dismiss','Close details')+'</div>')
  panel.classList.add('catalogue')
  $('sheetShade').onclick=closeDetails
  sheetGesture()
  renderList()
  if(detail||wide.matches)locateSelection()
 }
 function rankTotal(items){return items.reduce((n,p)=>n+p[4],0)}
 function owned(items){return items.reduce((n,p)=>n+rankOf(p),0)}
 function progressBar(items){
  return '<span class="researchMeter"><span style="width:'+100*owned(items)/rankTotal(items)+'%"></span></span>'
 }
 function banner(){
  const {group,title,items}=section
  let total=rankTotal(items),n=owned(items)
  let info='<span class="schematic">'+pic(group)+'</span><span class="categoryTitle">'+
   '<span>'+title+(campaign?svg('down'):'')+'</span><small>'+n+' / '+total+' ranks</small>'+progressBar(items)+'</span>'
  return campaign?btn(info,'weapons','blueprint'):'<div class="blueprint">'+info+'</div>'
 }
 function directory(){
  return '<div class="shelfTitle">Weapons & systems<small>'+owned(data)+' / '+rankTotal(data)+' ranks</small></div>'+
   '<div class="shelf">'+sections.map((s,i)=>{
    let n=s.items.filter(can).length+(s.group==='bow'?readyRigs().length:0)
    return btn(pic(s.group)+'<span>'+s.title+'<small>'+owned(s.items)+' / '+rankTotal(s.items)+' ranks</small>'+progressBar(s.items)+'</span>'+
     (n?'<em>'+n+' ready</em>':''),'group-'+i,s===section?'current':'')
   }).join('')+'</div>'
 }
 function upgradeRow(p){
  let s=state(p),n=rankOf(p),full=s==='maxed',locked=s==='locked'
  const parent=locked?label(p.parent)+(p.parent[4]>1?' rank '+required(p):''):''
  let caption=s==='gated'?'Win Dogleg':tab==='affordable'?(p.unlock?'Weapon unlock':p.category):locked?'Needs '+parent:full?'Fully upgraded':p.unlock?'Weapon unlock':'Rank '+n+' / '+p[4]
  let icon=tab==='affordable'&&campaign?pic(sectionOf(p).group):art(p)
  let price=full?svg('check')+'Max':token(p.money)+cost(p)
  let name=label(p)+', '+caption+(full?'':', '+cost(p)+' '+currencyNames[p.money])
  return '<button class="upgradeRow '+s+(p.mastery?' special':'')+'" data-action="pick-'+p[0]+'" aria-label="'+name+'" style="--tone:'+p.color+'">'+
   '<span class="rowArt">'+icon+'</span><span class="rowName">'+label(p)+'<small>'+(locked?svg('lock'):'')+caption+'</small></span>'+
   '<span class="rowPrice">'+price+'</span>'+svg('next')+'</button>'
 }
 function groupRows(title,items){
  return items.length?'<div class="groupLabel">'+title+'</div>'+items.map(upgradeRow).join(''):''
 }
 function readyRigs(){return campaign?rosterIds().filter(rigReady):[]}
 function turretLinks(ids){
  return ids.map(id=>btn(thumbnail(rigAt(id))+'<span class="rowName">'+rigName(id)+'<small>'+(rigAt(id).mk?'Upgrade to Mk '+(rigAt(id).mk+1):'Choose a role')+'</small></span><span class="rowPrice">'+token('parts')+rigPrice(id)+'</span>'+svg('next'),'unit-'+id,'upgradeRow '+(rigReady(id)?'ready':''))).join('')
 }
 function listContent(){
  if(tab==='weapons')return directory()
  if(tab==='affordable'){
   const title='<div class="shelfTitle">Ready to upgrade<small>'+(ready.length+readyRigs().length)+' available</small></div>'+turretLinks(readyRigs())
   if(!ready.length&&readyRigs().length)return title
   if(!ready.length){
    let complete=data.every(p=>state(p)==='maxed')&&(!campaign||rosterIds().every(id=>!rigPrice(id)))
    let next=data.filter(p=>state(p)==='open'&&p.money===(campaign?'parts':'cores')).sort((a,b)=>cost(a)-cost(b))[0]
    let tip=campaign?'Earn parts for kills, even on a loss. Win Standard maps for licenses and stop every enemy for medals.':earn.cores
    let action=next?btn('View '+label(next)+' · Need '+amount(cost(next)-funds(next.money),next.money),'suggest-'+next[0]):btn('Browse upgrades','list')
    if(campaign){
     const id=rosterIds().filter(i=>rigPrice(i)).sort((a,b)=>rigPrice(a)-rigPrice(b))[0]
     if(id!=null&&(!next||rigPrice(id)<=cost(next)))action=btn('View '+rigName(id)+' · Need '+amount(rigPrice(id)-progress.parts,'parts'),'unit-'+id)
    }
    return title+'<div class="noFunds">'+svg(complete?'check':'bonus')+'<h3>'+(complete?'All upgrades complete':'Nothing affordable yet')+'</h3>'+(complete?'':'<p>'+tip+'</p>')+action+'</div>'
   }
   return title+(campaign?['parts','clear','perfect']:['cores']).map(k=>groupRows(currencyNames[k],ready.filter(p=>p.money===k).sort((a,b)=>cost(a)-cost(b)))).join('')
  }
  const items=section.items,base=items.filter(p=>!advanced.has(p[0]))
  let guns=campaign&&section.group==='bow'
  let html=banner()
  if(guns&&rosterIds().some(id=>rigPrice(id)!=null))html+='<div class="groupLabel">My turrets</div>'+turretLinks(rosterIds().filter(id=>rigPrice(id)!=null))
  html+=groupRows(guns?'Shared upgrades':'Core upgrades',base)
  for(let lane of [0,1]){
   let path=items.filter(p=>advanced.get(p[0])?.lane===lane)
   if(path.length)html+=groupRows(label(path[0])+' path',path)
  }
  return html
 }
 function listKey(){return tab==='list'?section.title:tab}
 function changeTab(next){
  scrollPositions.set(listKey(),$('catalog').scrollTop)
  if(next==='atlas'){openMap();return}
  if(next==='list')section=sectionOf(focus)
  tab=next;detailOpen=false;returnFocus=null
  renderList()
  if(wide.matches)locateSelection()
 }
 function renderList(){
  updateWallet()
  $('readyLabel').textContent='Ready · '+(ready.length+readyRigs().length)
  for(let b of $('libraryTabs').children)b.setAttribute('aria-pressed',b.dataset.action===tab)
  const el=$('catalog')
  el.innerHTML='<div class="catalogBody">'+listContent()+'</div>'
  el.scrollTop=scrollPositions.get(listKey())||0
  icons(el)
  syncDetails()
 }
 function syncDetails(){
  if(!panel.classList.contains('catalogue')||modal!=='lab')return
  if(wide.matches&&!detailOpen&&tab==='affordable'&&ready.length&&!ready.includes(focus))focus=ready[0]
  const overlay=detailOpen&&!wide.matches
  const visible=detailOpen||(wide.matches&&tab!=='weapons'&&(tab!=='affordable'||ready.length>0))
  $('details').hidden=!visible
  $('sheetShade').hidden=!overlay
  panel.classList.toggle('withDetails',visible)
  $('catalog').inert=overlay
  $('libraryTabs').inert=overlay
  panel.querySelector('.workHead').inert=overlay
  for(let b of $('catalog').querySelectorAll('.upgradeRow'))b.setAttribute('aria-pressed',visible&&b.dataset.action==='pick-'+focus[0])
  if(visible){
   inspect()
   if(wide.matches)sidePanel()
   $('details').scrollTop=0
   $('details').setAttribute('role',overlay?'dialog':'region')
   $('details').setAttribute('aria-label',label(focus))
   $('details').setAttribute('aria-modal',String(overlay))
   if(overlay)$('details').querySelector('[data-action=dismiss]').focus({preventScroll:true})
  }
 }
 function sidePanel(){
  const s=sectionOf(focus)
  $('contextArt').innerHTML=pic(s.group)+'<div>'+s.title+'<small>'+owned(s.items)+' / '+rankTotal(s.items)+' ranks</small>'+progressBar(s.items)+'</div>'
  icons($('contextArt'))
  const related=focus.children.length?focus.children:focus.parent?[focus.parent]:[]
  let target=$('related')
  target.hidden=!related.length||tab==='affordable'
  if(!target.hidden){
   target.innerHTML='<div class="groupLabel">'+(focus.children.length?'Leads to':'Requires')+'</div>'+
    related.map(p=>btn(label(p)+'<small>'+rankOf(p)+' / '+p[4]+'</small>'+svg('next'),'node-'+p[0])).join('')
  }
 }
 function closeDetails(){
  detailOpen=false
  syncDetails()
  if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true})
 }
 function locateSelection(){
  const el=$('catalog'),row=el.querySelector('[data-action="pick-'+focus[0]+'"]')
  if(!row)return
  const a=el.getBoundingClientRect(),b=row.getBoundingClientRect()
  if(b.top<a.top||b.bottom>a.bottom)el.scrollTop+=b.top-a.top-(a.height-b.height)/2
 }
 wide.addEventListener('change',syncDetails)
 function listAction(k){
  if(k==='dismiss')closeDetails()
  else if(['list','weapons','affordable','atlas'].includes(k))changeTab(k)
  else if(k.startsWith('suggest-')){
   focus=byId[k.slice(8)]
   changeTab('list')
   detailOpen=true
   syncDetails();locateSelection()
  }else if(k.startsWith('group-')){
   let s=sections[+k.slice(6)]
   if(sectionOf(focus)!==s)focus=s.items.find(can)||s.items.find(p=>state(p)!=='maxed')||s.items[0]
   changeTab('list')
  }else if(k.startsWith('pick-')||k.startsWith('node-')){
   let jump=k.startsWith('node-')
   focus=byId[k.slice(5)]
   returnFocus=$('catalog').querySelector('[data-action="pick-'+focus[0]+'"]')
   detailOpen=true
   syncDetails()
   if(jump||wide.matches)locateSelection()
  }else if(k==='branches')changeTab(campaign?'weapons':'list')
  else return false
  return true
 }
 function openMap(){
  layoutMap()
  branchMenu=false
  show('lab',campaign?'Workshop':'Tech lab',header()+
   '<div id="atlas"><div id="plane"></div></div>'+
   '<div class="treeTools"><button data-action="catalog">'+svg('rows')+'List</button><button data-action="branches">'+svg('branches')+(campaign?'Branches':'Research')+'</button><button data-action="nextReady" id="ready"></button></div>'+
   '<div class="mapTools">'+iconButton('minus','zoomOut','Zoom out')+iconButton('home','fitTree','Show entire tree')+iconButton('plus','zoomIn','Zoom in')+'</div>'+
   (campaign?'<div class="pathNav">'+iconButton('back','pathPrev','Previous perk')+'<span id="pathIndex"></span>'+iconButton('next','pathNext','Next perk')+'</div>':'<div class="workHint">Drag to pan · Pinch to zoom</div>')+'<div id="inspector" aria-live="polite"></div><div id="directory" hidden></div>')
  cancelAnimationFrame(paintFrame);paintFrame=0
  view=$('atlas');stage=$('plane')
  fitButton=panel.querySelector('[data-action=fitTree]')
  viewWidth=view.clientWidth;viewHeight=view.clientHeight
  redraw()
  cx=cy=0;overview=false
  resizeTree(true)
  gestures()
 }
 function redraw(){
  updateWallet()
  $('ready').innerHTML=ready.length?ready.length+' ready '+svg('next'):'None ready'
  $('ready').disabled=!ready.length
  const rays=data.map(p=>{
   let from=p.parent||{x:0,y:0}
   let d='M'+from.x+' '+from.y+'L'+p.x+' '+p.y
   return '<path data-line="'+p[0]+'" d="'+d+'" stroke="'+p.color+'" class="'+state(p)+(rankOf(p)?' learned':'')+'"/>'
  }).join('')
  stage.innerHTML='<svg aria-hidden="true" class="links" viewBox="-1060 -1060 2120 2120">'+
   (campaign?[186,380,495,610,725,840,955]:[105,212]).map(r=>'<circle r="'+r+'" />').join('')+
   '<g class="wires">'+rays+'</g></svg><div class="core">'+svg('hq')+'</div>'+
   (campaign?roots.filter(p=>p.group!=='gem').map(p=>'<div class="spokeName" style="left:'+p.x*1.48+'px;top:'+p.y*1.48+'px">'+p.category+'</div>').join(''):'')+
   data.map(p=>{
    let n=rankOf(p),s=state(p)
    return '<button data-action="node-'+p[0]+'" style="left:'+p.x+'px;top:'+p.y+'px;--tone:'+p.color+'" class="perk '+s+(p.mastery?' mastery':'')+(n?' learned':'')+(p.unlock||p[0]==='guns'?' weapon':'')+'" aria-label="'+label(p)+', '+n+' of '+p[4]+', '+s+'">'+
     '<span>'+art(p)+'</span><small>'+n+'/'+p[4]+'</small>'+(s==='locked'||s==='maxed'?'<em>'+svg(s==='locked'?'lock':'check')+'</em>':'')+'</button>'
   }).join('')
  inspect()
 }
 function pathNodes(){
  return data.filter(p=>p.category===focus.category)
 }
 function inspect(){
  let list=panel.classList.contains("catalogue")
  if(!list&&campaign){
   const path=pathNodes()
   $('pathIndex').textContent=(path.indexOf(focus)+1)+' / '+path.length
  }
  let p=focus,n=rankOf(p),s=state(p),k=p.money,full=s==='maxed',locked=s==='locked'
  if(campaign)lastChoice=p[0];else lastTech=p[0]
  if(!list){
   let route=new Set()
   for(let q=p;q;q=q.parent)route.add(q[0])
   for(let el of stage.querySelectorAll('.perk'))el.setAttribute('aria-pressed',el.dataset.action==='node-'+p[0])
   for(let path of stage.querySelectorAll('path[data-line]'))path.classList.toggle('route',route.has(path.dataset.line))
  }
  let stat=advanced.get(p[0])?.metric||stats[p[0]],value=i=>stat?Number((stat[1]+i*stat[2]).toFixed(2))+(stat[3]||''):i?'On':'Off'
  let detail=p.unlock?kinds[p[0]][2]:tips[p[0]]||p[2]
  if(p[0]==='pierce')detail='Pierce an extra target at '+(79+4*rank('bow_mod0'))+'% damage, or '+(87+4*rank('bow_mod0'))+'% for Lancers.'
  let statLine=p.unlock?'Weapon':stat?stat[0]:'Incendiary'
  if(p.unlock)value=i=>i?'Unlocked':'Locked'
  let priceTag=token(k)+amount(cost(p),k)
  let action=locked?'node-'+p[5]:full?'branches':(campaign?'buy-'+p[0]:'learn'+p.index)
  let child=p.children.find(can)||p.children.find(q=>state(q)!=='maxed')
  if(full&&child)action='node-'+child[0]
  let name=locked?'View '+label(p.parent):full?child?'Next · '+label(child):'Max rank · Browse branches':(p.unlock?'Unlock':'Upgrade')
  let gap=cost(p)-funds(k)
  if(!locked&&!full&&gap>0)name='Need '+gap+' more'
  let note=full?'Fully upgraded':locked?'Requires '+label(p.parent)+(p.parent[4]>1?' rank '+required(p):''):gap>0?earn[k]:child?'Opens '+label(child)+(required(child)>1?' at rank '+required(child):''):'Permanent upgrade'
  if(list){
   if(locked)name='View requirement'
   if(full&&!child)name=campaign?'Browse weapons':'Back to upgrades'
   if(full&&tab==='affordable'){name='See upgrades';action='list'}
   if(!full&&!locked&&gap>0)name='Short by '+gap
   if(!full&&!locked&&gap<=0&&child&&state(child)!=='locked')note='Permanent upgrade'
  }
  if(s==='gated'){note='Win Dogleg to open specialist blueprints.';name='Locked'}
  $('inspector').style.setProperty('--tone',p.color)
  $('inspector').innerHTML='<div class="infoTop"><div class="infoImage">'+art(p)+'</div><div class="caption"><small>'+(p.unlock?'Weapon unlock':p.category+(p.mastery?' · Mastery':''))+'</small><h3>'+label(p)+'</h3></div>'+
   '<div class="levels">'+(full?'MAX':n+' / '+p[4])+'<div>'+Array.from({length:p[4]},(_,i)=>'<span class="'+(i<n?'on':'')+'"></span>').join('')+'</div></div></div>'+
   '<p>'+detail+'</p><div class="change">'+statLine+'<span>'+value(n)+(full?'':svg('next')+'<strong>'+value(n+1)+'</strong>')+'</span></div>'+
   '<div class="workNote">'+note+'</div><button class="workBuy '+s+'" data-action="'+action+'" '+(!locked&&!full&&!can(p)?'disabled':'')+'>'+name+(full?'':'<span>'+priceTag+'</span>')+'</button>'
  if(list)icons($('inspector'))
  else icons()
 }
 function showBranches(){
  branchMenu=!branchMenu
  let el=$('directory')
  el.hidden=!branchMenu
  if(!branchMenu){el.replaceChildren();return}
  el.scrollTop=0
  let list=campaign?branches.map(([group,title])=>[group,title,data.filter(p=>p.category===title)]):data.map(p=>[p.group,label(p),[p]])
  el.innerHTML='<div class="dirHead">Choose a branch'+iconButton('close','branches','Close branches')+'</div><div class="dirGrid">'+list.map(([group,title,tree])=>{
   let count=tree.filter(can).length,owned=tree.reduce((r,p)=>r+rankOf(p),0),total=tree.reduce((r,p)=>r+p[4],0)
   let start=tree.find(can)||tree.find(p=>state(p)!=='maxed')||tree[0]
   return '<button data-action="node-'+start[0]+'">'+pic(group)+'<span>'+title+'<small class="'+(count?'active':'')+'">'+owned+'/'+total+(count?' · '+count+' ready':' ranks')+'</small><i class="meter"><b style="width:'+100*owned/total+'%"></b></i></span></button>'
  }).join('')+'</div>'
  icons()
 }
 function fitScale(){
  let margin=campaign?20:110
  return Math.min((viewWidth-18)/(2*extent.x),Math.max(90,viewHeight-margin)/(2*extent.y),1.45)
 }
 function normalScale(){
  return Math.max(.78,Math.min(1.38,(viewWidth-12)/(campaign?445:388),(viewHeight-100)/(campaign?448:494)))
 }
 // Only the tree moves. Keep input handling independent of layout and paint.
 function queueView(){
  if(!paintFrame)paintFrame=requestAnimationFrame(()=>placeView())
 }
 function placeView(animate=false){
  if(paintFrame){cancelAnimationFrame(paintFrame);paintFrame=0}
  cx=Math.max(-extent.x,Math.min(extent.x,cx))
  cy=Math.max(-extent.y,Math.min(extent.y,cy))
  stage.classList.toggle('compact',zoomLevel<.66)
  let label=overview?'Return to selection':'Show entire tree'
  if(fitButton.getAttribute('aria-label')!==label)fitButton.setAttribute('aria-label',label)
  stage.style.transition=animate&&zoomLevel>.5&&!matchMedia('(prefers-reduced-motion: reduce)').matches?'transform .22s ease-out':'none'
  stage.style.transform='translate3d('+(-cx*zoomLevel)+'px,'+(-cy*zoomLevel)+'px,0) scale('+zoomLevel+')'
 }
 function reveal(p,center=false){
  if(zoomLevel<.76)zoomLevel=normalScale()
  let x=Math.max(0,viewWidth/2/zoomLevel-46),y=Math.max(0,(viewHeight/2-56)/zoomLevel-41)
  if(center){cx=p.x;cy=p.y}
  else{
   cx=Math.min(p.x+x,Math.max(p.x-x,cx))
   cy=Math.min(p.y+y,Math.max(p.y-y,cy))
  }
  overview=false;placeView(true)
 }
 function resizeTree(initial=false){
  if(overview){cx=cy=0;zoomLevel=fitScale()}
  else if(initial){
   zoomLevel=campaign?normalScale():Math.max(.78,fitScale())
   if(focus.parent&&campaign){cx=focus.x;cy=focus.y}
   reveal(focus)
  }else zoomLevel=Math.max(fitScale(),zoomLevel)
  placeView()
 }
 function zoomAt(z,x=0,y=0){
  let next=Math.min(2.15,Math.max(fitScale(),z))
  cx+=x*(1/zoomLevel-1/next);cy+=y*(1/zoomLevel-1/next)
  zoomLevel=next;overview=false
 }
 function gestures(){
  const points=new Map()
  let origin,rect,moved=false
  function sample(){
   let [a,b]=points.values()
   if(!a)return null
   return {x:((b?b.clientX:a.clientX)+a.clientX-rect.left-rect.right)/2,
    y:((b?b.clientY:a.clientY)+a.clientY-rect.top-rect.bottom)/2,
    dist:b?Math.max(3,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)):0}
  }
  view.onpointerdown=e=>{
   if(e.button!==0||points.size>=2)return
   // Stop a focus change from scrolling a partly visible node into view.
   if(e.pointerType==='mouse')e.preventDefault()
   if(!points.size){
    moved=false
    rect=view.getBoundingClientRect()
    // A drag can interrupt a jump to another branch. Start where it is now.
    if(stage.style.transition!=='none'&&stage.getAnimations().length){
     let matrix=new DOMMatrixReadOnly(getComputedStyle(stage).transform)
     zoomLevel=matrix.a;cx=-matrix.e/zoomLevel;cy=-matrix.f/zoomLevel
     placeView()
    }
   }
   points.set(e.pointerId,e);origin=sample()
   if(points.size>1)moved=true
   let target=e.target.closest('button')||view
   target.setPointerCapture(e.pointerId)
  }
  view.onpointermove=e=>{
   if(!points.has(e.pointerId))return
   points.set(e.pointerId,e)
   let now=sample(),u=now.x-origin.x,v=now.y-origin.y
   if(!moved&&Math.hypot(u,v)<5)return
   moved=true;overview=false
   if(origin.dist&&now.dist)zoomAt(zoomLevel*now.dist/origin.dist,origin.x,origin.y)
   cx-=u/zoomLevel;cy-=v/zoomLevel
   origin=now;queueView()
  }
  view.onpointerup=view.onpointercancel=view.onlostpointercapture=e=>{
   if(!points.delete(e.pointerId))return
   if(e.type!=='pointerup')moved=true
   origin=sample()
  }
  // Suppress Safari's native scroll/pinch only on the interactive map.
  view.addEventListener('touchmove',e=>{if(e.cancelable)e.preventDefault()},{passive:false})
  view.addEventListener('click',e=>{
   if(moved&&e.detail){e.stopPropagation();e.preventDefault()}
  },true)
  view.onwheel=e=>{
   e.preventDefault()
   let r=view.getBoundingClientRect()
   zoomAt(zoomLevel*Math.exp(-.002*e.deltaY),e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)
   queueView()
  }
  view.onfocusin=e=>{
   if(!points.size&&e.target.matches('button:focus-visible'))reveal(byId[e.target.dataset.action.slice(5)],true)
  }
  observer?.disconnect()
  observer=new ResizeObserver(([entry])=>{
   if(entry.target!==view)return
   if(!view.isConnected){observer.disconnect();return}
   const {width,height}=entry.contentRect
   if(!width||!height||width===viewWidth&&height===viewHeight)return
   viewWidth=width;viewHeight=height
   if(points.size){rect=view.getBoundingClientRect();origin=sample()}
   resizeTree()
  })
  observer.observe(view)
 }
 function action(k){
  const list=panel.classList.contains('catalogue')
  if(k==='catalog'){openList(true);return}
  if(list&&listAction(k))return
  if(k==='branches'){showBranches();return}
  if(k==='fitTree'){
   if(overview){zoomLevel=normalScale();reveal(focus,true);return}
   overview=true;cx=cy=0;zoomLevel=fitScale();placeView(true);return
  }
  if(k==='zoomIn'||k==='zoomOut'){
   zoomAt(zoomLevel*(k==='zoomIn'?1.3:1/1.3));placeView(true);return
  }
  if(k==='pathPrev'||k==='pathNext'){
   let path=pathNodes()
   focus=path[(path.indexOf(focus)+(k==='pathNext'?1:-1)+path.length)%path.length]
   inspect();reveal(focus,true);return
  }
  if(k==='nextReady'&&ready.length){
   focus=ready[(ready.indexOf(focus)+1)%ready.length]
   inspect();reveal(focus,true);return
  }
  if(k.startsWith('node-')){
   focus=byId[k.slice(5)]
   let jump=branchMenu||overview||zoomLevel<.76
   if(branchMenu)showBranches()
   inspect();reveal(focus,jump);return
  }
  if(!can(focus))return
  if(campaign&&k==='buy-'+focus[0])purchase(focus)
  else if(!campaign&&k==='learn'+focus.index){
   let i=focus.index
   meta.gems-=price(i);skill[i]++
   if(i===2&&mode!=='end')hp+=50
   if(i===1&&wave===1&&mode==='ready')gold+=30
   save();play(0)
  }else return
  ui()
  if(list){
   scrollPositions.set(listKey(),$('catalog').scrollTop)
   // Keep the purchased upgrade in view even if it just left Ready.
   detailOpen=true
   renderList()
   $('inspector').querySelector('.workNote').textContent='Installed · '+label(focus)+'  '+rankOf(focus)+' / '+focus[4]
   return
  }
  redraw()
  if(campaign&&rankOf(focus)===1&&focus.children.length)reveal(focus,true)
  stage.querySelector('[aria-pressed=true]').classList.add('bought')
  $('inspector').querySelector('.workNote').textContent='Installed · '+label(focus)+'  '+rankOf(focus)+' / '+focus[4]
 }
 function back(){
  if(!panel.classList.contains('catalogue')&&branchMenu){showBranches();return true}
  if(panel.classList.contains('catalogue')&&detailOpen&&!wide.matches){closeDetails();return true}
  return false
 }
 // Rebuild prices after visiting an individual turret, preserving the list.
 function resume(){
  const top=$('catalog').scrollTop,previous=tab,detail=detailOpen,group=section
  return ()=>{
   openList(detail)
   tab=previous;section=group
   renderList()
   $('catalog').scrollTop=top
  }
 }
 return {open,action,svg,back,resume}
})()
function lab(id){workshop.open(id)}
