const settings=Object.assign({morale:true,barricades:false,music:false,shake:true,chatter:true},readStore('iv.settings',{}));
let slots=readStore('iv.layouts',[null,null,null]),selectedLayout=null;
function manageLayouts(){
 const html=slots.map((s,i)=>'<div class="saveRow"><span>'+(s?biomes[s.map]+' · '+s.list.reduce((n,q)=>n+q.n,0)+' units':'Slot '+(i+1)+' · Empty')+'</span><button data-save="'+i+'">Save</button><button data-load="'+i+'" '+(s?'':'disabled')+'>Load</button></div>').join('');
 modal('SAVED ARMIES',html+'<p>Saved on this device. Undo restores the previous formation after loading.</p>',[['Back',()=>$('armies').click()]]);
 for(const b of $('copy').querySelectorAll('[data-save]'))b.onclick=()=>{
  let i=+b.dataset.save;
  function saveSlot(){slots[i]={list:JSON.parse(JSON.stringify(squads)),map:biome};if(putStore('iv.layouts',slots))manageLayouts();else modal('SAVE FAILED','<p>Browser storage is full or unavailable.</p>',[['Back',manageLayouts]])}
  if(slots[i])modal('OVERWRITE SLOT '+(i+1)+'?','',[['Cancel',manageLayouts],['Save',saveSlot]]);else saveSlot()
 };
 for(const b of $('copy').querySelectorAll('[data-load]'))b.onclick=()=>{
  let s=slots[b.dataset.load];$('veil').hidden=true;loadPreset(s.list.slice(),s.map)
 }
}
function optionsPanel(){
 const html=[['morale','Morale · sandbox'],['barricades','Cover walls · sandbox'],['chatter','Battle cries'],['shake','Impact shake'],['music','Battle music']].map(([id,label])=>'<button class="toggle" data-option="'+id+'">'+label+'<b>'+(settings[id]?'On':'Off')+'</b></button>').join('');
 modal('OPTIONS',html+'<p>Morale lets pressured fighters fall back. New walls appear on deployment. The speaker controls all sound.</p>',[['Back',guide]]);
 for(let b of $('copy').querySelectorAll('[data-option]'))b.onclick=()=>{
  const id=b.dataset.option;settings[id]=!settings[id];putStore('iv.settings',settings);
  if(id==='barricades'&&!playing)initField();
  if(id==='music'&&settings.music){sound=true;putStore('iv.sound',sound);soundIcon()}
  optionsPanel()
 }
}
function guide(){
 const buttons=[['Done'],['Options',optionsPanel],['Troops',()=>codex(kind)]];
 modal('FIELD GUIDE','<p><b>Deploy</b> · Switch troop groups with the arrows, then tap left for Tide or right for Ember. Press and hold a deployed squad to move or remove it. Armies includes quick battles and three save slots.</p><p><b>Camera</b> · Drag to pan, pinch to zoom and tap the four corners to fit both sides. Follow tracks the fighting.</p><p><b>Command</b> · Select a soldier, then tap the ground to move. Cycle Squad, Solo and Army to change who obeys. Hold anchors units. Dig in takes a second and cuts incoming ranged damage for foot troops. Charge resumes pursuit. Hold spears against cavalry.</p><p><b>Control</b> · Move with the stick or WASD. Hold attack or Space. Tap a foe to lock on, or ground to clear. Guard reduces damage. The small buttons shove foes and activate skills. Tap Troops to see each skill. Some melee fighters pick up fallen guns.</p><p><b>Campaign</b> · Lead Tide through five battles. Three losses end the march. Troops keep injuries, weapons and kills. Spend supply in camp and set squad tactics. A saved march resumes from camp.</p>',buttons)
}
function skillHelp(k){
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
function codex(k){
 const [hp,speed,reach,damage,cd]=stats[k];
 modal(names[k],'<div id="codex"><canvas width="165" height="133"></canvas><div><small>'+companies[k>>3]+' · '+costs[k]+' pts</small><p>'+roles[k]+'</p><b>Skill · '+abilityNames[k]+' · 8s</b><p>'+skillHelp(k)+'</p><p>'+hp+' HP · '+damage+' base hit<br>'+reach+' reach · '+speed+' speed<br>'+cd+'s recovery</p></div></div>',[['‹',()=>codex((k+31)%32)],['Guide',guide],['›',()=>codex((k+1)%32)]]);
 const p=$('codex').firstChild.getContext('2d');p.imageSmoothingEnabled=false;
 const z=mount(k)?1.67:2.35;p.drawImage(sprite(k,0,-1,pose.rest),64-36*z,124-71*z,100*z,74*z)
}
function quickBattle(){
 let points=pick([48,72,96,136,180]);
 const left=pick(rosters.map((r,i)=>i)),right=pick(rosters.map((r,i)=>i).filter(i=>i!==left));
 loadPreset([...muster(0,points,left,pick([0,1,2])),...muster(1,points,right,pick([0,1,2]))],Math.floor(rand()*biomes.length));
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
  ['Cancel'],['Move',()=>{selectedLayout=q;message('Tap the new position · Crossing the center changes sides')}],
  ['Tactic',()=>modal('SQUAD ORDERS','<p>Counter waits for contact. Flank sends melee troops around the wings.</p>',tactics.map((label,i)=>[label,()=>changeSquad(q,{...q,stance:i})]))],
  ['Remove',()=>changeSquad(q,null)]])
}
function changeSquad(q,next){
 const i=squads.indexOf(q);if(i<0)return;change();
 if(next)squads[i]=next;else squads.splice(i,1);
 reset();save()
}
function showReport(back){
 const table=units.slice().sort((a,b)=>b.kills-a.kills||b.damage-a.damage).slice(0,8);
 const row=u=>'<div class="scoreline"><span style="color:'+colors[u.t]+'">'+(u.callsign||names[u.k]+' #'+u.id)+'</span><span>'+u.kills+' KO</span><span>'+Math.round(u.damage)+' dmg</span><span>'+(u.hp>0?Math.ceil(u.hp)+' HP':'Fallen')+'</span></div>';
 const log=report.slice(-6).reverse().map(e=>'<div class="story" style="color:'+colors[e.t]+'">'+e.time+'s · '+e.title+'</div>').join('');
 modal('BATTLE REPORT','<div id="scores">'+table.map(row).join('')+'</div>'+log,[['Back',back]])
}
// Small modal-scale score. The tempo follows the action without feeding back into combat RNG.
let nextBeat=0,barStep=0;
function soundtrack(){
 if(!ctx||!sound||!settings.music||paused||ended||!playing||!$('veil').hidden||document.hidden)return;
 const now=ctx.currentTime;if(nextBeat>now)return;
 const step=barStep++%32,base=[110,87.31,98,82.41][step>>3];nextBeat=now+.26;
 function note(frequency,duration,volume,shape){
  const osc=ctx.createOscillator(),env=ctx.createGain();osc.type=shape;osc.frequency.value=frequency;
  env.gain.setValueAtTime(.0001,now);env.gain.exponentialRampToValueAtTime(volume,now+.015);
  env.gain.exponentialRampToValueAtTime(.0001,now+duration);osc.connect(env);env.connect(ctx.destination);osc.start(now);osc.stop(now+duration)
 }
 if(!(step%4)){note(base,1.26,.055,'triangle');note(base*1.5,.78,.023,'sine')}
 if([0,3,4,6].includes(step%8))note(base*[2,2.5,3,4,3,2,2.5,3][step%8],.49,.027,'triangle');
 if(!(step%2))note(step%8?71:56,.17,.07,'sine')
}
