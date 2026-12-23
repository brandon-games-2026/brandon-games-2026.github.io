// The replay stores squad definitions, a seed and input changes. No canvas
// images or microphone capture. Simulation ticks do not depend on rendering.
let randomState=0,tape=null,playback=null,frameDebt=0,battleTick=0,logIndex=0,previousKeys='',rules=null,sharedSeed=0;
function battleRandom(){
 if(!randomState)return Math.random();
 randomState=randomState*16807%2147483647;return randomState/2147483647
}
function beginRecord(){
 frameDebt=0;battleTick=0;previousKeys='';logIndex=0;tape=null;
 if(mission||wave||arena||expedition||lesson||demo){randomState=0;return}
 randomState=playback?.seed||sharedSeed||Math.floor(Math.random()*2147483645)+1;
 if(!playback){
  tape={melee:19,seed:randomState,map:biome,list:JSON.parse(JSON.stringify(squads)),events:[],rules:rules||{morale:settings.morale,barricades:settings.barricades,sight:!!settings.sight}}
 }
 rules=playback?.rules||tape.rules
}
function logInput(type,...values){
 if(tape&&battleTick<48*900)tape.events.push([battleTick,type,...values])
}
function inputStep(){
 if(playback){
  while(playback.events[logIndex]?.[0]===battleTick){
   const [,event,a,b,c,d,e,f,tap,guard,evade,angle]=playback.events[logIndex++],u=units[a-1];
   if(event==='drive'){
    if(u&&hero!==u&&pilotMode())startDrive(u);
    hero=u||null;pad.x=b;pad.y=c;keys.attack=d;keys.block=e;
    if(hero){
     if(pilotMode()&&(hero.locked?.id||0)!==f)hero.scan=0;
     hero.locked=units[f-1]||null;
     if(pilotMode())acceptDrive(hero,tap,guard,evade,angle)
    }
   }else if(event==='order'){
    chosen=u;single=b;ordersAll=c;orders(d,e,f);chosen=null
   }else if(event==='focus'){
    for(const id of a){const x=units[id-1];x.priority=units[b-1]||null;if(!x.swing){x.target=null;x.scan=0}}
   }else if(event==='skill')ability(u);
   else if(event==='bash')shove(u);
   else if(event==='kit')gearChange(u,b,c)
  }
 }else{
  if(hero)acceptDrive(hero,keys.tapStrike,keys.tapGuard,keys.evade,touchDrive.aim);
  if(tape){
  const args=[hero?.id||0,pad.x+(keys.KeyD?1:0)-(keys.KeyA?1:0),pad.y+(keys.KeyS?1:0)-(keys.KeyW?1:0),!!(keys.attack||keys.Space),!!(keys.block||keys.ShiftLeft),hero?.locked?.id||0,!!keys.tapStrike,!!keys.tapGuard,!!keys.evade,touchDrive.aim];
  const key=args.join(',');
  if(previousKeys!==key||keys.tapStrike||keys.tapGuard||keys.evade){previousKeys=key;logInput('drive',...args)}
  }
  keys.tapStrike=keys.tapGuard=keys.evade=false
 }
 battleTick++
}
function battleAdvance(dt){
 frameDebt+=dt;
 const step=units.length>420?1/30:1/48;
 while(frameDebt>=step&&!ended){
  frameDebt-=step;
  if(!demo)inputStep();
  simulate(step)
 }
}
function finishRecord(){
 if(!tape||lesson||arena||battleTick>=48*900)return;
 tape.seconds=elapsed;tape.score=units.reduce((score,u)=>score+u.id*Math.round(Math.max(u.hp,0)),0);
 const recent=readStore('iv.archive.15',[]);recent.unshift(tape);recent.length=Math.min(3,recent.length);
 if(!putStore('iv.archive.15',recent))putStore('iv.archive.15',[tape]);
 tape=null
}
function watchRecord(item){
 leaveTitle();if(playing)deploy();
 playback=item;temporary(JSON.parse(JSON.stringify(item.list)),item.map);
 message('Replay · Tap Play')
}
function archive(){
 const recent=readStore('iv.archive.15',[]);
 const html=recent.map((o,i)=>'<button class="archiveRow" data-film="'+i+'">'+icon('swords')+biomes[o.map]+' · '+o.list.reduce((n,q)=>n+q.n,0)+' troops · '+o.seconds.toFixed(1)+'s</button>').join('');
 modal('Battle archive','<p>Watch the last three completed sandbox and quick battles on this device. Playback includes your orders and soldier controls.</p>'+html,[['Back',warRoom]]);
 for(const b of $('copy').querySelectorAll('[data-film]'))b.onclick=()=>{$('veil').hidden=true;watchRecord(recent[b.dataset.film])}
}
function gearChange(a,choice,index){
 logInput('kit',a.id,choice,index);
 if(choice===0){if(drops[index])pickup(a,drops.splice(index,1)[0])}
 else if(choice===1&&(a.k===3||a.k===38))abandonGun(a);
 else if(choice===1){if(a.shield){drops.push({x:a.x,y:a.y,shield:a.shield});a.shield=0}stash(a);a.outfit??=a.k;equip(a,sidearm(a.k))}
 else if(horse(a.k))unseat(a,false);else a.layLow=!a.layLow
}
function resetTape(){
 rules=null;randomState=sharedSeed=0;tape=playback=null;frameDebt=0;release()
}
