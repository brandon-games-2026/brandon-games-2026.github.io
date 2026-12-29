// Each launch owns one record. Checkpoints replace it, so pausing, resuming
// and closing the tab don't manufacture extra runs or double-count a gate.
const prefix='sunwing.run.'
const records=new Map()
let database, current, streak=0, storageWarning=false

function openDatabase(){
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open('sunwing.flights',1)
    request.onupgradeneeded=()=>request.result.createObjectStore('runs',{keyPath:'id'})
    request.onsuccess=()=>resolve(request.result)
    request.onerror=request.onblocked=reject
  })
}

function checkRecord(run){
  return run && typeof run.id==='string' && ['pipe','water','open'].includes(run.end) &&
    ['started','score','seconds','distance','flaps','perfect','chain','moving','peak'].every(
      k=>Number.isFinite(run[k]) && run[k]>=0
    ) && Number.isFinite(new Date(run.started).getTime())
}

function remember(run){
  if(!checkRecord(run))return
  const old=records.get(run.id)
  if(old && old.end!=='open' && run.end==='open')return
  if(!old || run.seconds>old.seconds || (run.seconds===old.seconds && run.flaps>=old.flaps))
    records.set(run.id,run)
}

function backup(run){
  try{localStorage.setItem(prefix+run.id,JSON.stringify(run))}
  catch{storageWarning=true}
}

function persist(run,backupCopy){
  if(!database){backup(run);return}
  try{
    const tx=database.transaction('runs','readwrite')
    tx.objectStore('runs').put(run)
    tx.onabort=()=>backup(run)
    // Retire a pagehide copy only after the durable write has succeeded.
    if(backupCopy)tx.oncomplete=()=>{
      try{
        const key=prefix+run.id
        if(localStorage.getItem(key)===backupCopy)localStorage.removeItem(key)
      }catch{}
    }
  }catch{backup(run)}
}

export async function loadFlights(){
  try{
    database=await openDatabase()
    const all=await new Promise((resolve,reject)=>{
      const request=database.transaction('runs').objectStore('runs').getAll()
      request.onsuccess=()=>resolve(request.result)
      request.onerror=reject
    })
    for(const run of all)remember(run)
  }catch{database=null}

  // A synchronous copy on pagehide also covers browsers that terminate
  // before a pending IndexedDB write commits. Keep the newest snapshot.
  try{
    for(let i=0;i<localStorage.length;i++){
      const key=localStorage.key(i)
      if(!key?.startsWith(prefix))continue
      try{
        const copy=localStorage.getItem(key),run=JSON.parse(copy)
        if(!checkRecord(run) || key!==prefix+run.id)continue
        remember(run)
        if(database)persist(records.get(run.id),copy)
      }catch{}
    }
    if(!database){
      localStorage.setItem('sunwing.storageCheck','1')
      localStorage.removeItem('sunwing.storageCheck')
    }
  }catch{if(!database)storageWarning=true}
  let best=0
  for(const run of records.values())best=Math.max(best,run.score)
  return best
}

export function startFlight(){
  const started=Date.now()
  current={id:started+'-'+Math.random().toString(36).slice(2),started,score:0,
    seconds:0,distance:0,flaps:0,perfect:0,chain:0,moving:0,peak:0,end:'open'}
  records.set(current.id,current)
  streak=0
}
export function flap(){
  if(++current.flaps===1)persist(current)
}
export function advance(dt,distance,speed){
  current.seconds+=dt
  current.distance=distance
  current.peak=Math.max(current.peak,speed)
}
export function clearGate(perfect,moving){
  current.score++
  if(moving)current.moving++
  if(perfect)current.perfect++
  streak=perfect?streak+1:0
  current.chain=Math.max(current.chain,streak)
  persist(current)
}
export function checkpoint(){
  if(current?.end==='open')persist(current)
}
window.addEventListener('pagehide',()=>{if(current)backup(current)})
export function finish(wet){
  current.end=wet?'water':'pipe'
  persist(current)
}
export function runCount(){return records.size}

const $=selector=>document.querySelector(selector)
const fmt=n=>n.toLocaleString()
const distance=n=>n>=1000?(n/1000).toFixed(2)+' km':fmt(Math.round(n))+' m'
function duration(n){
  if(n<60)return n.toFixed(1)+'s'
  const mins=Math.floor(n/60)
  return mins>=60?Math.floor(mins/60)+'h '+mins%60+'m':mins+'m '+Math.floor(n%60)+'s'
}
function outcome(run){
  if(run.end==='pipe')return 'Pipe hit'
  if(run.end==='water')return 'Splash'
  return run===current?'Paused':'Left early'
}
function aggregate(runs,best){
  const totals={best,score:0,flaps:0,seconds:0,distance:0,moving:0,perfect:0,chain:0,
    longest:0,farthest:0,peak:0,pipe:0,water:0,open:0}
  for(const r of runs){
    for(const k of ['score','flaps','seconds','distance','moving','perfect'])totals[k]+=r[k]
    totals[r.end]++
    totals.peak=Math.max(totals.peak,r.peak)
    totals.chain=Math.max(totals.chain,r.chain)
    totals.best=Math.max(totals.best,r.score)
    totals.longest=Math.max(totals.longest,r.seconds)
    totals.farthest=Math.max(totals.farthest,r.distance)
  }
  return totals
}
function metrics(rows){
  return '<dl>'+rows.map(([key,value])=>'<div><dt>'+key+'</dt><dd>'+value+'</dd></div>').join('')+'</dl>'
}
function trend(runs){
  const recent=runs.slice(0,10).reverse()
  const high=Math.max(1,...recent.map(r=>r.score))
  return '<h3>Recent scores</h3><div class="bars">'+recent.map((r,i)=>
    '<div class="bar" aria-label="Run '+(runs.length-recent.length+i+1)+', score '+r.score+'">'+
    '<b>'+fmt(r.score)+'</b><i style="height:'+Math.max(4,48*r.score/high)+'px"></i></div>'
  ).join('')+'</div>'
}
function overview(runs,best){
  const t=aggregate(runs,best)
  const average=runs.length?(t.score/runs.length).toFixed(1):'0'
  return '<div class="totals"><div>Runs<strong>'+fmt(runs.length)+'</strong></div>'+
    '<div>Best score<strong>'+fmt(t.best)+'</strong></div><div>Average<strong>'+average+'</strong></div></div>'+
    (runs.length?trend(runs):'<p class="empty">Take your first flight to start tracking runs.</p>')+
    '<h3>Flight totals</h3>'+metrics([
      ['Gates cleared',fmt(t.score)],['Moving gates',fmt(t.moving)],
      ['Perfect passes',fmt(t.perfect)],['Perfect rate',t.score?Math.round(100*t.perfect/t.score)+'%':'–'],
      ['Flaps',fmt(t.flaps)],['Time flying',duration(t.seconds)],['Distance',distance(t.distance)]
    ])+
    '<h3>Personal records</h3>'+metrics([
      ['Perfect pass streak',fmt(t.chain)],['Longest flight',duration(t.longest)],
      ['Farthest flight',distance(t.farthest)],['Top speed',Math.round(t.peak*3.6)+' km/h']
    ])+'<h3>Outcomes</h3>'+metrics([
      ['Pipe hits',fmt(t.pipe)],['Splashes',fmt(t.water)],['Left early',fmt(t.open-(current?.end==='open'?1:0))],
      ...(current?.end==='open'?[['Paused',1]]:[])
    ])
}
function entry(r,n){
  const date=new Date(r.started).toLocaleString(undefined,{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'})
  return '<details><summary><span><b>Run '+fmt(n)+'</b> · '+outcome(r)+'<small>'+date+'</small></span>'+
    '<strong>'+fmt(r.score)+'</strong></summary>'+metrics([
      ['Flight time',duration(r.seconds)],['Distance',distance(r.distance)],['Flaps',fmt(r.flaps)],
      ['Perfect passes',fmt(r.perfect)],['Best streak',fmt(r.chain)],['Moving gates',fmt(r.moving)],
      ['Top speed',Math.round(r.peak*3.6)+' km/h']
    ])+'</details>'
}
function exportRuns(runs){
  const csv=['Run,Started UTC,Outcome,Score,Flight time (s),Distance (m),Flaps,Perfect passes,Best perfect streak,Moving gates,Top speed (km/h)']
  runs.forEach((r,i)=>csv.push([runs.length-i,new Date(r.started).toISOString(),outcome(r),r.score,
    r.seconds.toFixed(2),r.distance.toFixed(2),r.flaps,r.perfect,r.chain,r.moving,(r.peak*3.6).toFixed(2)].join(',')))
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([csv.join('\r\n')],{type:'text/csv;charset=utf-8'}))
  a.download='Sunwing-flights.csv'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}

export function openStats(best){
  const dialog=$('#stats'), view=$('#statView')
  const runs=[...records.values()].sort((a,b)=>b.started-a.started)
  const overviewTab=$('#overview'), historyTab=$('#history')
  $('#saved').textContent=storageWarning?'Storage unavailable. Some runs may only last this session.':
    'Saved in this browser'+(runs.length?' since '+new Date(runs.at(-1).started).toLocaleDateString():'')
  function select(history){
    overviewTab.setAttribute('aria-pressed',String(!history))
    historyTab.setAttribute('aria-pressed',String(history))
    view.scrollTop=0
    if(!history){view.innerHTML=overview(runs,best);return}
    if(!runs.length){view.innerHTML='<p class="empty">Your flights will appear here.</p>';return}
    view.innerHTML='<div class="historyHead"><h3>'+fmt(runs.length)+(runs.length===1?' run':' runs')+
      '</h3><button id="export">Export CSV</button></div><div id="entries"></div><button id="older">Show older runs</button>'
    $('#export').onclick=()=>exportRuns(runs)
    let shown=0
    function more(){
      const page=runs.slice(shown,shown+25)
      $('#entries').insertAdjacentHTML('beforeend',page.map((r,i)=>entry(r,runs.length-shown-i)).join(''))
      shown+=page.length
      $('#older').hidden=shown>=runs.length
    }
    $('#older').onclick=more
    more()
  }
  overviewTab.onclick=()=>select(false)
  historyTab.onclick=()=>select(true)
  $('#closeStats').onclick=()=>dialog.close()
  select(false)
  dialog.showModal()
}
