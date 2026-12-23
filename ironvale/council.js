let arena=null,lesson=null;
const metalwork=['Balanced','Keen edge','Quick grip','Heavy guard'];
const heraldry=['Star','Cross','Chevron','Tower','Diamond'];
const fabrics=['#236c72','#8f3847','#48418b','#b67722','#385c38','#403744'];
const blades=[0,1,7,8,19,24,25,31,33,2,4,9,11,14];
function warRoom(){
 const items=[
  ['helm','Armorer','Design and deploy a company',forge],
  ['swords','Crown Trials','Three rounds in the arena',trials],
  ['banner','Drill field','Practice orders and duels',drills],
  ['map','Battle archive','Watch your last sandbox fight',archive],
  ['fire','Thousand Spears','500 a side · demanding',()=>temporary(grandRanks(),0)],
  ['dice','Peer battle','Two devices · army draft',peerRoom]
 ];
 modal('War room','<div id="council">'+items.map(([ico,label,desc],i)=>'<button data-council="'+i+'">'+icon(ico)+'<span>'+label+'<small>'+desc+'</small></span></button>').join('')+'</div>',[['Back']]);
 for(const b of $('council').children)b.onclick=()=>{$('veil').hidden=true;items[b.dataset.council][3]()}
}
function temporary(list,map){
 leaveTitle();if(playing)deploy();
 exhibition={saved:squads,map:biome};squads=list;
 if(map!==biome)terrain(map);
 start();paused=true;updateUI()
}
function selectBox(label,id,items,index){
 return '<label>'+label+'<select id="'+id+'">'+items.map((name,i)=>'<option value="'+i+'" '+(i===index?'selected':'')+'>'+name+'</option>').join('')+'</select></label>'
}
function markCoat(box,x,y,c,mark){
 const rows=[['010','111','010'],['010','111','010','010'],['010','101','000','010','101'],['10101','11111','11011','11011'],['010','101','010']][mark];
 rows.forEach((r,j)=>[...r].forEach((a,i)=>{if(+a)box(x+i-(r.length>>1),y+j,1,1,c)}))
}
function forge(){
 const spec=readStore('iv.forge',{blade:0,clothes:0,dye:2,sign:3,temper:0,teamPick:0});
 const wear=[0,1,2,7,8,11,19,24,25,33,48,50,52,54,56,57,60,62,64,69,70,71];
 const fields=[['Weapon','blade',blades.map(k=>['Sword','Spear','Axe','Rapier','Mace','Sabre','Halberd','Twin axes','Greatsword','Bow','Musket','Crossbow','Carbine','Long rifle'][blades.indexOf(k)])],['Uniform','clothes',wear.map(k=>names[k])],['Cloth','dye',['Jade','Wine','Iris','Ochre','Moss','Charcoal']],['Emblem','sign',heraldry],['Build','temper',metalwork],['Army','teamPick',['Tide','Ember']]];
 modal('Armorer','<div id="forge"><canvas width="192" height="198"></canvas><div class="pairForm">'+fields.map(([l,id,opts])=>selectBox(l,id,opts,spec[id])).join('')+'</div></div><div id="craftNote"></div>',[['Back',warRoom],['Save',()=>{message(putStore('iv.forge',spec)?'Pattern saved':'Storage unavailable');warRoom()}],['Deploy ×8',()=>{
  leaveTitle();if(units.length+8>1000)return message('Make room for eight troops');
  putStore('iv.forge',spec);change();
  const t=spec.teamPick;
  squads.push({k:blades[spec.blade],s:1,t,x:t?250:-250,y:-120,n:8,pattern:{...spec,coat:wear[spec.clothes]}});
  reset();save();fit();message('Squad added · Hold a fighter to move')
 }]]);
 const image=$('forge').firstChild,p=image.getContext('2d');p.imageSmoothingEnabled=false;
 const update=()=>{
  for(const [,id] of fields)spec[id]=+$(id).value;
  const k=blades[spec.blade],armored=k===0||k===19;
  $('temper').options[3].textContent=armored?'Tower shield':'Heavy armor';
  const statsLine=['Standard weight and reach','+18% damage · −12% speed','15% shorter recovery · −12% damage',armored?'+40 shield · −20% speed':'+40 health · −20% speed'][spec.temper];
  $('craftNote').textContent=names[k]+' · '+statsLine;
  p.fillStyle='#101c20';p.fillRect(0,0,192,198);
  p.save();p.translate(76,181);p.scale(3.22,3.22);
  p.fillStyle='#080f12';p.beginPath();p.ellipse(0,0,15,3,0,0,7);p.fill();
  p.drawImage(sprite(k,spec.teamPick,-1,pose.rest,1,false,wear[spec.clothes],0,0,0,false,false,spec),-36,-71);
  p.restore();
  p.fillStyle=fabrics[spec.dye];p.fillRect(145,9,38,44);
  markCoat((x,y,w,h,c)=>{p.fillStyle=c;p.fillRect(161+x*5,18+y*5,w*5,h*5)},0,0,'#ffd988',spec.sign)
 };
 $('forge').onchange=update;update()
}
function trials(){
 const result=readStore('iv.trials',[]);
 const options=[0,1,7,8,18,19,24,25,31,33,48,52,53,55,56,59,70,71];
 modal('Crown Trials','<div class="pairForm">'+selectBox('Your fighter','contender',options.map(k=>names[k]),10)+selectBox('Field','league',['Old World','Free blades','Open melee'],0)+'</div><p>Eight fighters enter. Win three duels to claim the crown. Train between rounds. Tap twice to take control or press Play to watch.</p><b>Champions</b><p>'+(result.map(k=>names[k]).join(' · ')||'No winners yet.')+'</p>',[['Back',warRoom],['Draw bracket',()=>{
  const league=+$('league').value,pool=league===0?[48,52,53,55,56,57,59]:league===1?[0,1,7,8,19,24,25]:options.slice();
  const bracket=[options[+$('contender').value]];
  while(bracket.length<8)bracket.push(pool.splice(Math.floor(rand()*pool.length),1)[0]);
  arena={bracket,rank:0,health:0,round:0};bracketView()
 }]])
}
function bracketView(){
 const a=arena;
 let cards='';
 for(let i=0;i<a.bracket.length;i+=2){
  let k=a.bracket[i],b=a.bracket[i+1];
  cards+='<div class="duelRow">'+iconMarkup(k)+'<b>'+names[k]+(!i?' · You':'')+'</b> vs '+iconMarkup(b)+names[b]+'</div>'
 }
 modal(['Quarterfinals','Semifinals','Final'][a.round],cards,[['Retire',()=>{arena=null;trials()}],['Enter arena',()=>{
  temporary(a.bracket.slice(0,2).map((k,t)=>({t,k,n:1,x:t?77:-77,y:0,s:1,rank:t?a.round:a.rank})),5);
  const u=units[0];u.hp=u.maxHp+=a.health;cam.z=2.07;cam.y=-24
 }]]);icons()
}
function trialResult(win){
 const a=arena;arena=null;
 const champ=a.bracket[0];
 if(!win||a.round===2){
  if(win)putStore('iv.trials',[champ,...readStore('iv.trials',[])].slice(0,12));
  modal(win?'Crown claimed':'Eliminated','<p>'+names[champ]+' won '+(a.round+(win?1:0))+' of three duels.</p>',[['Menu',titleScreen],['Another draw',()=>{deploy();titleScreen();trials()}]]);return
 }
 const next=[champ];
 for(let i=2;i<a.bracket.length;i+=2){
  const x=a.bracket[i],y=a.bracket[i+1];
  const strength=k=>stats[k][0]*stats[k][3]/stats[k][4];
  next.push(rand()*(strength(x)+strength(y))<strength(x)?x:y)
 }
 a.bracket=next;a.round++;
 const onward=()=>{deploy();titleScreen();arena=a;bracketView()};
 modal('Duel won','<p>'+names[champ]+' advances. Choose a permanent bonus for this tournament.</p>',[['+30 health',()=>{a.health+=30;onward()}],['+12% damage',()=>{a.rank++;onward()}]])
}
const instructions=['Tap a teal guard','Tap Hold to anchor the squad','Tap Dig in to fortify the position','Press Control to take over','Move next to the spear fighter','Hold Block until Heavy lights up','Release Block and tap Heavy within 1s'];
function drills(){
 temporary([{t:0,k:0,x:-32,y:0,n:1,s:0},{t:1,k:1,x:82,y:0,n:1,s:0,defend:true}],5);
 lesson={stage:0};tape=null;cam.z=2;cam.y=-16;units[1].goal={x:82,y:0};units[1].command="hold";units[1].cd=600;updateUI()
}
function instructor(){
 if(!lesson)return;
 const a=units[0],n=lesson.stage;
 if(a.hp<=0||units[1].hp<=0||n===6&&a.heavyAt>0){
  const success=n===6&&a.heavyAt>0;
  lesson=null;ended=true;modal(success?'Drill complete':'Practice ended','<p>'+(success?'You can now command a squad and fight as an individual.':'Try the drill again and follow each order.')+'</p>',[['Menu',titleScreen],['Retry',()=>{deploy();drills()}]]);return
 }
 if(n===3&&hero===a){a.hp=a.maxHp=500}
 if(n===0&&chosen===a||n===1&&a.command==='hold'||n===2&&a.command==='dig'||n===3&&hero===a||n===4&&Math.hypot(a.x-units[1].x,a.y-units[1].y)<24.8||n===5&&a.powerUntil>elapsed){
  lesson.stage++;lesson.hits=a.strikes
 }
 $('objective').hidden=false;$('objective').textContent=(lesson.stage+1)+'/7 · '+instructions[lesson.stage]
}
function crestShield(box,x,y,spec){
 const wide=spec.temper===3,r=wide?8:6,h=wide?12:8;
 for(let j=-h;j<=h;j++){
  let half=wide?r-(Math.abs(j)>10?2:0):Math.round(Math.sqrt(1-j*j/64)*7);
  box(x-half,y+j,half*2+1,1,ink);
  if(Math.abs(j)<h&&half>1)box(x-half+1,y+j,half*2-1,1,gold);
  if(Math.abs(j)<h-2&&half>2)box(x-half+2,y+j,half*2-3,1,fabrics[spec.dye])
 }
 markCoat(box,x,y-2,'#ffedbd',spec.sign)
}
