// Army generation uses points per fighter. Every roster includes a two-point unit.
const costs=[2,2,2,6,3,30,7,3];
const rosters=[
 ['Vanguard',[0,0,0,1,1,2]],
 ['Powder Corps',[0,4,4,4,3]],
 ['Highlanders',[1,1,2,2,0]],
 ['Iron Host',[5,0,1,4]],
 ['Free Company',[]],['Outriders',[6,6,7,0,2]],
 ['Expedition',[0,8,9,10,11,13,14]],['Steel Division',[1,11,12,13,15,15]],
 ['Wild Hunt',[16,16,17,18,20,22]],['Rune Guard',[1,19,19,20,21,23]],
 ['Border Watch',[0,24,25,25,26,27,28]],['Night Court',[17,18,28,30,31,31]],['Sun Legion',[1,1,19,24,25,29,29]],
 ['Highguard',[32,33,33,34,34,35,36,37,38,39]],
 ['Hollowfen',[40,41,41,42,42,43,44,45,46,47]],
 ['Steppe Riders',[34,35,36,36,37,37,6]],
 ['Siege Train',[1,9,25,27,32,35,38,39]],
 ['Marsh Raiders',[41,42,43,43,44,46,47]]
];
const tactics=['Advance','Counter','Flank','Ambush'];
let wave=null;
function pick(list){return list[Math.floor(rand()*list.length)]}
function muster(t,budget,roster,stance=0){
 const budgetForField=budget;
 let choices=rosters[roster][1],counts=names.map(()=>0);
 // Only spend points if this roster can also spend the exact remainder.
 const possible=[true];
 for(let n=1;n<=budget;n++)possible[n]=choices.some(k=>possible[n-costs[k]]);
 while(budget>0){
  let k=roster===3&&!counts[5]&&budget>=32?5:pick(choices.filter(i=>possible[budget-costs[i]]));
  budget-=costs[k];counts[k]++
 }
 let result=[],x=96;
 for(let k of [5,23,15,6,37,40,26,16,17,42,44,18,0,19,33,7,8,31,41,24,32,45,1,25,47,22,10,35,43,46,39,34,36,9,4,2,28,11,12,13,27,20,21,29,30,3,38,14,...houses.map((_,i)=>48+i)]){
  let n=counts[k];if(!n)continue;
  let cap=mount(k)?4:huge(k)?5:k===3||k===38?6:12,groups=Math.ceil(n/cap),rows=Math.min(groups,k===5?2:3);
  for(let i=0;i<groups;i++){
   let amount=Math.ceil(n/(groups-i)),row=i%rows;
   let offset=row-(Math.min(rows,groups-i+row)-1)/2;
   result.push({t,k,n:amount,x:(t?1:-1)*x,y:offset*137,s:1,stance});
   n-=amount;if(row===rows-1||i===groups-1)x+=huge(k)||mount(k)?98:74
  }
 }
 const advance=Math.min(142,budgetForField*.61);
 for(const q of result){
  q.x=(q.x+(t?advance:-advance))*Math.min(1,735/(x+advance));
  q.y*=1.44
 }
 return result
}
function generator(){
 let choose=(id,list,index)=>'<select id="'+id+'" aria-label="'+({roster0:'Tide army',roster1:'Ember army',stance0:'Tide tactics',stance1:'Ember tactics',budget:'Points per army',terrain:'Terrain'})[id]+'">'+list.map((label,i)=>'<option value="'+i+'" '+(i===index?'selected':'')+'>'+label+'</option>').join('')+'</select>';
 let body='<div class="setup">'+['Tide','Ember'].map((name,t)=>'<div class="armySelectors"><label for="roster'+t+'">'+name+'</label>'+choose('roster'+t,rosters.map(r=>r[0]),t)+choose('stance'+t,tactics,0)+'</div>').join('')+'</div>'+
 '<div class="setup"><label>Points per army'+choose('budget',['36','72','120','180','240'],1)+'</label><label>Terrain'+choose('terrain',biomes,biome)+'</label></div><p>Counter holds until the enemy approaches. Flank swings wide. Ambush conceals troops until contact or 8 seconds.</p>';
 modal('MATCHED ARMIES',body,[['Back',()=>$('armies').click()],['Shuffle',generatorRandom],['Deploy',()=>{
  let points=Number($('budget').selectedOptions[0].textContent);
  loadPreset([0,1].flatMap(t=>muster(t,points,+$('roster'+t).value,+$('stance'+t).value)),+$('terrain').value)
 }]]);
 function generatorRandom(){
  for(let id of ['roster0','roster1','stance0','stance1','terrain']){
   const el=$(id);el.selectedIndex=Math.floor(rand()*el.length)
  }
  $('veil').hidden=false
 }
}
// A separate survival run leaves the player's saved sandbox deployment intact.
function survival(){
 modal('Survival','<p><b>Free Blades</b> · Draft six fighters. Pin offers, heal veterans and spend silver between waves. Your camp saves automatically.</p><p><b>Last Beacon</b> · Lead an army against endless waves. Rest or recruit after a win. Leaving ends this run.</p>',[['Back',demo?null:()=>$('armies').click()],[reserve?'Resume draft':'Free Blades',openDraft],['Last Beacon',()=>{
  leaveTitle();wave={number:1,saved:squads,map:biome};
  terrain(2);nextWave([...host(0,0,95,1,6,0),...host(0,2,177,1,4,0)])
 }]])
}
function nextWave(friends){
 squads=[...friends,...muster(1,Math.min(240,6+wave.number*6),pick([0,1,2,4,6,7,8,9,13,14,15,16,17]))];
 start();message('Last Beacon · Wave '+wave.number)
}
function waveResult(survivors){
 if(wave.draft)return draftResult(survivors);
 let n=wave.number,best=0;
 try{
  best=Math.max(Number(localStorage.getItem('beaconBest'))||0,survivors?n:n-1);
  localStorage.setItem('beaconBest',best)
 }catch{}
 if(!survivors){
  modal('BEACON LOST','<p>Waves survived · '+(n-1)+'<br>Best on this device · '+best+'</p>',[['Sandbox',deploy],['Retry',()=>{deploy();survival()}]]);return
 }
 const survivorsByType=Array.from({length:names.length},()=>[]);
 for(let u of units)if(!u.t&&u.hp>0)survivorsByType[u.k].push({hp:u.hp,maxHp:u.maxHp,shield:u.shield,outfit:u.outfit});
 let reinforcements=pick([0,1,2,4,6,7,8,9,11,13,24,25,27,28,29,31,32,33,34,35,36,37,39,40,41,42,43,44,45,46,47]),amount=Math.max(2,Math.round(12/costs[reinforcements]));
 function advance(recruit){
  if(recruit)for(let j=0;j<Math.min(amount,96-survivors);j++)survivorsByType[reinforcements].push({hp:stats[reinforcements][0],shield:shieldHP(reinforcements)});
  let roster=[],i=0;
  for(let k of names.keys()){
   let group=survivorsByType[k];
   while(group.length){
    let veterans=group.splice(0,10);
    if(!recruit||survivors>=96)for(let v of veterans){v.hp=Math.min(v.maxHp??stats[k][0],v.hp+55);v.shield=shieldHP(k)}
    roster.push({t:0,k,x:-96-Math.floor(i/3)*90,y:[0,-121,121][i%3],s:1,n:veterans.length,veterans});i++
   }
  }
  wave.number++;nextWave(roster)
 }
 modal('WAVE '+n+' CLEARED','<p>Survivors · '+survivors+'. Rest restores 55 HP per survivor and repairs shields.</p>',[['Sandbox',deploy],['Rest',()=>advance(false)],['+'+amount+' '+names[reinforcements],()=>advance(true)]])
}
function intel(u){
 let nearby=0;
 for(let a of units)if(a.hp>0&&a.t!==u.t&&Math.hypot(a.x-u.x,a.y-u.y)<135)nearby++;
 let target=u.target?.hp>0?u.target:null;
 let state=u.prone?'Prone':u.roof?'In shelter':boundBlade(u)?'Parrying':u.hiddenInBrush?'Ambushing':u.fallingBack>elapsed?'Seeking guard':u.lockedRow?'Shield wall':u.pickup>elapsed?'Rearming':u.dashUntil>elapsed&&u.walk?'Seeking cover':u.priority?.hp>0?'Focus #'+u.priority.id:u.crossing?u.k===44?'Tunneling':'Leaping':u.venomUntil>elapsed?'Poisoned':u.dug?'Dug in':u.command==='dig'?'Digging':u.shaken>elapsed?'Regrouping':u.inspired>elapsed?'Inspired':u.sheltered?'In cover':u.stun>0?'Staggered':u.swing>0?'Winding up':u.attack>0?'Attacking':u.command==='hold'?'Holding':u.command==='move'?'Moving':u.waiting?'Waiting':u.flanking?'Flanking':u.momentum>38?'Charging':u.retreat>0?'Falling back':u.walk?'Closing in':u.cd>0&&ranged(u)?'Reloading':'Ready';
 let shield=shieldHP(u.k)?' · Shield '+Math.ceil(u.shield):'';
 return (u.callsign?u.callsign+' · '+names[u.k]:titleOf(u)+' #'+u.id)+' · '+Math.ceil(u.hp)+' HP'+shield+(u.kills?' · '+u.kills+' KO':'')+'\n'+state+(target?' → '+names[target.k]+' #'+target.id:'')+' · '+nearby+' nearby'+(u.rounds!=null?' · '+u.rounds+' ammo':'')
}
