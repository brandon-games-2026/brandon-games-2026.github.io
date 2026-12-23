const settings=Object.assign({sky:true,morale:true,barricades:false,music:false,menuMusic:true,shake:true,chatter:true},readStore('iv.settings',{}));
let slots=readStore('iv.layouts',[null,null,null]),selectedLayout=null;
function manageLayouts(){
 const html=slots.map((s,i)=>'<div class="saveRow"><span>'+(s?biomes[s.map]+' · '+s.list.reduce((n,q)=>n+q.n,0)+' units':'Slot '+(i+1)+' · Empty')+'</span><button data-save="'+i+'">Save</button><button data-load="'+i+'" '+(s?'':'disabled')+'>Load</button></div>').join('');
 modal('SAVED ARMIES',html+'<p>Saved in this browser. After loading an army, tap Undo to bring back your previous setup.</p>',[['Back',()=>$('armies').click()]]);
 for(const b of $('copy').querySelectorAll('[data-save]'))b.onclick=()=>{
  let i=+b.dataset.save;
  function saveSlot(){slots[i]={list:JSON.parse(JSON.stringify(squads)),map:biome};if(putStore('iv.layouts',slots))manageLayouts();else modal('SAVE FAILED','<p>Browser storage is full or unavailable.</p>',[['Back',manageLayouts]])}
  if(slots[i])modal('OVERWRITE SLOT '+(i+1)+'?','',[['Cancel',manageLayouts],['Save',saveSlot]]);else saveSlot()
 };
 for(const b of $('copy').querySelectorAll('[data-load]'))b.onclick=()=>{
  let s=slots[b.dataset.load];$('veil').hidden=true;loadPreset(s.list.slice(),s.map)
 }
}
function optionsPanel(direct=false,page=0){
 const options=[['morale','Morale','Troops under pressure may fall back.'],['barricades','Field cover','Start with barricades on both sides.'],['sight','Directional vision','Look ahead and listen for threats nearby.'],['sky','Dusk','Daylight fades and storms cross the new maps.'],['chatter','Battle cries','Show what soldiers say.'],['shake','Camera shake','Shake the view on heavy hits.'],['menuMusic','Menu music','Play the main theme.'],['music','Battle music','Play music during battles.']];
 const html=options.map(([id,label,help],i)=>(i===0?'<small>Sandbox rules</small>':i===4?'<small>Sound & display</small>':'')+'<button class="toggle" data-option="'+id+'" role="switch" aria-checked="'+!!settings[id]+'"><span>'+label+'<em>'+help+'</em></span><b>'+(settings[id]?'On':'Off')+'</b></button>').join('');
 modal('Settings','<div id="preferences">'+html+'</div>',[['Back',direct?null:()=>guide(page)]]);
 for(let b of $('copy').querySelectorAll('[data-option]'))b.onclick=()=>{
  const id=b.dataset.option;settings[id]=!settings[id];putStore('iv.settings',settings);
  if(id==='barricades'&&!playing)initField();
  if(id==='music'||id==='menuMusic'){if(settings[id])setSound(true);else syncSound()}
  b.setAttribute('aria-checked',String(settings[id]));b.lastChild.textContent=settings[id]?'On':'Off'
 }
}
const lessons=[
 ['Start','swords','Choose a battle','Quick battle starts a random fight. To play the battle on the main menu, tap Join battle. Tap the dice icon to change armies.','Drag to pan and pinch to zoom. Follow tracks the action. Cinema hides most controls and slows down big hits at 1× speed.'],
 ['Deploy','helm','Build two armies','In Sandbox, tap the group name to browse all 72 troops. Select one, then tap the left side of the field for Tide or the right for Ember.','Tap the map name to change terrain. Press and hold a squad to move or edit it. Open Armies to save your setup.'],
 ['Orders','banner','Command your troops','Tap a soldier. Tap ground to move or hold a finger on a foe to focus attacks. Repeat to clear. Switch between Squad, Solo and Army.','Hold keeps troops in place. Dig in protects infantry after a second. Charge sends them forward. Tap the minimap when zoomed in to move the camera.'],
 ['Control','fire','Fight as a soldier','Tap a fighter twice or press Control. Keep moving with the stick while you tap or hold Attack. Drag on Attack to aim as you run. Tap an enemy to lock on or open ground to clear.','Dodge follows the stick or retreats. Hold Block or Guard until Heavy lights up, then slide onto Heavy. On a keyboard use WASD, Space, Shift, E for dodge, Q for shove and R for skill.'],
 ['Gear','helm','Field equipment','When controlling a fighter, tap Gear to pause. Pick up nearby equipment or drop your primary weapon. Riflemen can go prone and riders can dismount.','Ammunition is limited. Shooters switch to a backup at zero. Stationary shooters take less damage when prone. Take shelter in buildings or shell craters.'],
 ['Campaign','map','March the Long Road','Win five battles with Tide. Choose a route at each fork. Survivors keep their weapons, wounds and kills. Three defeats end the campaign.','Spend supplies at camp to recruit, heal and train troops. Your progress saves in this browser between battles.']
];
function guide(page=0){
 if(!Number.isInteger(page))page=0;
 const [name,symbol,heading,first,second]=lessons[page];
 const tabs=lessons.map(([label],i)=>'<button data-page="'+i+'" class="'+(page===i?'on':'')+'">'+label+'</button>').join('');
 modal('Field guide','<div id="lessons"><div>'+tabs+'</div><h3>'+icon(symbol)+heading+'</h3><p>'+first+'</p><p>'+second+'</p></div>',[['Close'],['Settings',()=>optionsPanel(false,page)],['Troops',()=>troopPicker(kind>>3,false,page)]]);
 for(let b of $('copy').querySelectorAll('[data-page]'))b.onclick=()=>guide(+b.dataset.page)
}
function skillHelp(k){
 k=rigOf(k);
 if(k>=32)return hostSkills[k-32][1];
 if(k===24)return 'Rally nearby allies for 4s. They recover faster and stop retreating.';
 if(k===27)return 'Build a short wall in front of you to shelter allies from shots.';
 if(k===30)return 'Raise a nearby fallen soldier to fight for you.';
 if(k===13||k===29)return 'Restore up to 32 HP to each nearby unarmored ally.';
 if([17,18,31].includes(k))return 'Double your attack recovery speed for 4s.';
 if([3,10,11,15,22,28].includes(k))return k===28?'Explode a flaming arrow and ignite the ground.':'Lob an explosive shot into a cluster of enemies.';
 if(k===14)return 'Take one powerful shot at your target.';
 if(k===20)return 'Slow up to three foes for 4s.';
 return stats[k][2]>100?'Strike up to three targets in range.':'Dash toward a nearby foe and hit enemies around them.'
}
function codex(k,page=0){
 const [hp,speed,reach,damage,cd]=stats[k];
 const values=[['Health',hp],['Damage',damage],['Reach',reach],['Speed',speed],['Recovery',cd+'s']];
 const row=values.map(([label,v])=>'<span>'+label+'<b>'+v+'</b></span>').join('');
 modal(names[k],'<div id="codex"><canvas width="165" height="133"></canvas><div><small>'+companies[k>>3]+' · '+costs[k]+' points</small><p>'+roles[k]+'</p><b>'+abilityNames[k]+' · 8s cooldown</b><p>'+skillHelp(k)+'</p></div></div><div id="attributes">'+row+'</div>',[
  ['Previous',()=>codex((k+names.length-1)%names.length,page)],['All troops',()=>troopPicker(k>>3,false,page)],['Next',()=>codex((k+1)%names.length,page)]]);
 const p=$('codex').firstChild.getContext('2d');p.imageSmoothingEnabled=false;
 const z=mount(k)||[5,20,21,25,32,33,40].includes(k)?1.58:1.94;
 const start=performance.now(),image=p.canvas;
 let last=-100;
 function show(now){
  if(!image.isConnected||$('veil').hidden)return;
  if(now-last>=33){
   last=now;
   const args=drill(k,0,(now-start)*.001);
   p.clearRect(0,0,165,133);p.save();p.translate(67,123);p.scale(z,z);
   p.fillStyle='#1a101450';p.beginPath();p.ellipse(0,0,mount(k)?26:15,4,0,0,7);p.fill();
   if(k===46||k===22)p.translate(0,-3-2*Math.sin(now*.006));
   troopFrame(p,...args,z);p.restore()
  }
  requestAnimationFrame(show)
 }
 show(start)
}
function quickBattle(){
 leaveTitle();exhibition={saved:squads,map:biome};
 let points=pick([48,72,96,136,180]);
 const left=pick(rosters.map((r,i)=>i)),right=pick(rosters.map((r,i)=>i).filter(i=>i!==left));
 squads=[...muster(0,points,left,pick([0,1,2])),...muster(1,points,right,pick([0,1,2]))];
 const map=Math.floor(rand()*biomes.length);if(biome!==map)terrain(map);
 start();message(rosters[left][0]+' vs '+rosters[right][0]+' · '+points+' pts')
}
function editPosition(x,y){
 if(playing||!$('veil').hidden)return;
 let u=null,best=40;
 for(const a of units){
  const [X,Y,Z]=toScreen(a.x,a.y);
  const d=Math.hypot(x-X,y-Y+Z*17*size(a));if(d<best){best=d;u=a}
 }
 if(!u)return;
 const q=u.q;
 pointers.clear();
 modal(names[q.k]+' ×'+q.n,'<p>'+(q.t?'Ember':'Tide')+' · '+forms[q.s]+' · '+tactics[q.stance||0]+'</p>',[
  ['Cancel'],['Move',()=>{selectedLayout=q;message('Tap the new position · Cross the center to switch sides')}],
  ['Tactics',()=>modal('Squad orders','<p>Counter waits for the enemy. Flank swings wide. Ambush conceals troops for up to 8 seconds.</p>',[...tactics.map((label,i)=>[label,()=>changeSquad(q,{...q,stance:i})]),['Cancel']])],
  ['Remove',()=>changeSquad(q,null)]])
}
function changeSquad(q,next){
 const i=squads.indexOf(q);if(i<0)return;change();
 if(next)squads[i]=next;else squads.splice(i,1);
 reset();save()
}
function showReport(back){
 const table=units.slice().sort((a,b)=>b.kills-a.kills||b.damage-a.damage).slice(0,8);
 const row=u=>'<div class="scoreline"><span style="color:'+colors[u.t]+'">'+(u.callsign||titleOf(u)+' #'+u.id)+'</span><span>'+u.kills+' KO</span><span>'+Math.round(u.damage)+' dmg</span><span>'+(u.hp>0?Math.ceil(u.hp)+' HP':u.surrendered?'Yielded':'Fallen')+'</span></div>';
 const log=report.slice(-6).reverse().map(e=>'<div class="story" style="color:'+colors[e.t]+'">'+e.time+'s · '+e.title+'</div>').join('');
 modal('BATTLE REPORT','<div id="scores">'+table.map(row).join('')+'</div>'+log,[['Back',back]])
}
// Small modal-scale score. The tempo follows the action without feeding back into combat RNG.
let nextBeat=0,barStep=0;
function soundtrack(){
 if(demo||!ctx||!sound||!settings.music||paused||ended||!playing||!$('veil').hidden||document.hidden)return;
 const now=ctx.currentTime;if(nextBeat>now)return;
 const step=barStep++%32,base=[110,87.31,98,82.41][step>>3];nextBeat=now+.26;
 function note(frequency,duration,volume,shape){
  const osc=ctx.createOscillator(),env=ctx.createGain();osc.type=shape;osc.frequency.value=frequency;
  env.gain.setValueAtTime(.0001,now);env.gain.exponentialRampToValueAtTime(volume,now+.015);
  env.gain.exponentialRampToValueAtTime(.0001,now+duration);osc.connect(env);env.connect(output);osc.start(now);osc.stop(now+duration)
 }
 if(!(step%4)){note(base,1.26,.055,'triangle');note(base*1.5,.78,.023,'sine')}
 if([0,3,4,6].includes(step%8))note(base*[2,2.5,3,4,3,2,2.5,3][step%8],.49,.027,'triangle');
 if(!(step%2))note(step%8?71:56,.17,.07,'sine')
}
