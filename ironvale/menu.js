// A title match runs in the battle simulator with a temporary deployment.
let demo=null, exhibition=null, homeClock=0;
const glyphs={
 swords:'M1 1h4l10 10-4 4L1 5zM19 1h-4l-4 4 4 4 4-4zM1 17l5-5 2 2-5 5zm12-3 3-3 2 2-1 1 3 3-3 3-3-3-1 1-2-2zM1 12l2-2 7 7-2 2z',
 helm:'M2 11V6h2V4h3V2h7v2h2v2h2v5h-7v7H9v-7zM3 12h2v2h3v5H6v-2H3zm14 0v5h-3v2h-2v-5h3v-2z',
 banner:'M3 1h3v18H3zM7 3h5v2h6v9h-6v-2H7z',
 map:'M1 5l5-3v13l-5 3zM8 2l5 3v13l-5-3zm7 3 4-3v13l-4 3z',
 fire:'M9 1h2v2h2v3h2v4h1V8h2v7h-2v2h-3v-5h-2V9H9v4H7v4H4v-2H2V9h2V7h1v3h2V6h2zM9 14h2v5H9z',
 book:'M1 3h5v1h3v13H7v-1H1zM19 3h-5v1h-3v13h2v-1h6z',
 gear:'M8 1h4v3h2V3h2v2h2v2h-2v1h3v4h-3v2h2v2h-2v2h-2v-2h-2v3H8v-3H6v2H4v-2H2v-2h2v-2H1V8h3V7H2V5h2V3h2v1h2zM8 7v1H7v4h1v1h4v-1h1V8h-1V7z',
 dice:'M4 1h12v2h2v14h-2v2H4v-2H2V3h2zM5 4v3h3V4zm7 0v3h3V4zM9 9v2h2V9zm-4 4v3h3v-3zm7 0v3h3v-3z',
 pause:'M4 3h4v14H4zm8 0h4v14h-4z',play:'M5 2v16l12-8z'
};
const icon=name=>'<svg viewBox="0 0 20 20" aria-hidden="true"><path fill-rule="evenodd" d="'+glyphs[name]+'"/></svg>';
function wordmark(){
 const c=$('wordmark'),p=c.getContext('2d');
 const rect=(x,y,w,h,col)=>{p.fillStyle=col;p.fillRect(x,y,w,h)};
 // Cut the letter faces from a pixel grid, then shade the bevel and cast shadow.
 const letters=[
 ['11111','01110','01110','01110','01110','01110','01110','01110','11111'],
 ['1111110','0110011','0110011','0110011','0111110','0111100','0110110','0110011','1110011'],
 ['0111110','1100011','1100011','1100011','1100011','1100011','1100011','1100011','0111110'],
 ['1100011','1110011','1110011','1111011','1101011','1101111','1100111','1100111','1100011'],
 ['11000011','11000011','11000011','11000011','01100110','01100110','01100110','00111100','00011000'],
 ['0011100','0111110','0110110','0110110','1100011','1111111','1100011','1100011','1100011'],
 ['111100','011000','011000','011000','011000','011000','011000','011001','111111'],
 ['1111111','0110011','0110000','0110100','0111100','0110100','0110000','0110011','1111111']
 ];
 const mask=canvas(230,68),m=mask.getContext('2d');
 let x=20;
 for(const glyph of letters){
  glyph.forEach((r,j)=>[...r].forEach((a,i)=>{if(a==='1')m.fillRect(x+i*3,23+j*4,3,4)}));
  x+=glyph[0].length*3+4
 }
 const bytes=m.getImageData(0,0,230,68).data;
 const on=(x,y)=>bytes[(230*y+x)*4+3];
 for(let y=23;y<59;y++)for(let i=0;i<230;i++)if(on(i,y))rect(i-2,y-2,5,11,'#080e11');
 for(let y=23;y<59;y++)for(let i=0;i<230;i++)if(on(i,y)){
  rect(i,y+4,1,1,'#71341c');rect(i,y+2,1,1,'#ab5b26')
 }
 for(let y=23;y<59;y++)for(let i=0;i<230;i++)if(on(i,y)){
  const tint=!on(i,y-1)||!on(i-1,y)?'#fff7c5':!on(i+1,y)||!on(i,y+1)?'#b5702c':y<28?'#fff4b9':y<36?'#ffe494':y<43?'#ffd26a':y<52?'#efaa46':'#f8bf55';
  rect(i,y,1,1,tint)
 }
 // A hill fort flanked by the two company pennants.
 for(const side of [-1,1]){
  p.save();p.translate(115,0);p.scale(side,1);
  for(let i=0;i<3;i++)rect(20+i*3,18-i*3,72-i*17,1,i?'#9e753d':'#ffcc68');
  for(let i=0;i<4;i++)rect(92+i,17-Math.min(i,3-i),1,3+Math.min(i,3-i)*2,'#ffd37a');
  rect(15,4,1,16,'#e3bd72');rect(14,3,3,2,'#ffda82');
  for(let i=0;i<16;i++){
   const y=6+(i>4?1:0)-(i>10?1:0),h=i<7?7:i<13?5:3;
   rect(16+i,y,1,h,side<0?'#267b76':'#b74330');
   rect(16+i,y,1,2,side<0?'#75e6cb':'#ff8057')
  }
  rect(6,10,7,10,'#edb14b');rect(6,10,7,2,'#ffeb9f');
  rect(6,8,2,2,'#ffeb9f');rect(11,8,2,2,'#ffeb9f');rect(9,14,1,4,'#473620');p.restore()
 }
 rect(109,8,12,12,'#6e431b');rect(111,7,8,13,'#ffd36b');
 for(let j=0;j<3;j++)rect(110+j*4,4,2,5,'#ffebb1');
 rect(110,8,10,2,'#fff1a3');rect(113,15,4,5,'#281e14');rect(114,13,2,3,'#281e14')
}
// Paint a distant skyline at pixel resolution. The foreground remains the playable map.
function skyline(){
 const c=canvas(576,124),p=c.getContext('2d');
 let seed=1528;
 const noise=()=>((seed=seed*16807%2147483647)/2147483647);
 const bar=(x,y,w,h,color)=>{p.fillStyle=color;p.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h))};
 const sky=p.createLinearGradient(0,0,0,81);
 for(const [i,color] of ['#61939c','#efae77','#ffdf88','#f6bd6a'].entries())sky.addColorStop(i/3,color);
 bar(0,0,576,120,sky);
 const glow=p.createRadialGradient(377,44,10,377,44,88);
 glow.addColorStop(0,'#ffe08ee3');glow.addColorStop(1,'#ffd47600');bar(270,0,210,90,glow);
 for(let i=0;i<39;i++){
  const x=noise()*576,y=4+noise()*40,w=3+noise()*47;
  for(let j=0;j<7;j++)bar(x+noise()*w*.65,y+noise()*3,w*.51,1+noise()*2,noise()>.5?'#fff2b23b':'#ffc28c63')
 }
 for(let j=-14;j<=14;j++){
  const w=Math.round(Math.sqrt(214-j*j));
  bar(377-w,45+j,w*2,1,j===10||j===6?'#ffe992':'#fff9c4')
 }
 for(let j=0;j<4;j++){
  let d=0;
  for(let x=0;x<576;x++){
   d=d*.83+noise()*2-1;
   const y=41+j*13+Math.sin(x*.051+j*7)*7+Math.sin(x*.098+j)*4+d+13*Math.cos((x-374)*.033);
   bar(x,y,1,112-y,['#bc856b','#91736b','#616265','#3e5150'][j]);
   if(j>1)bar(x,y-3*noise(),1,4,['','','#616265','#3e5150'][j])
  }
 }
 function tower(x,y,w,h){
  bar(x,y,w,h,'#344346');bar(x,y,3,h,'#7b6860');bar(x-1,y,w+2,4,'#475050');
  for(let j=0;j<w;j+=4)bar(x+j,y-2,2,3,'#43484d');
  for(let j=0;j<h-4;j+=7)bar(x+4,y+j+5,2,3,j%2?'#ffcb79':'#202f32')
 }
 p.save();p.translate(-56,0);
 for(let x=446;x<530;x++)bar(x,54+Math.abs(x-489)*.40,1,27,'#404d4c');
 tower(459,47,11,22);tower(471,39,13,26);tower(486,25,13,39);tower(495,43,15,25);tower(509,37,10,33);
 for(let i=0;i<13;i++)bar(484+i*.65,26-i,17-i*1.25,1,i<3?'#533c35':'#733e38');
 bar(492,3,1,14,'#313634');
 for(let i=0;i<16;i++)bar(493+i,4+Math.sin(i*.32),1,i>9?3:5,'#bd4434');
 p.restore();
 for(let j=0;j<3;j++)for(let i=0;i<185;i++){
  const x=noise()*580,h=(6+noise()*18)*(Math.abs(x-380)>92?1.15:.62),base=83+j*7+Math.cos(x*.045)*4;
  const color=['#3c5045','#2a4239','#1f352e'][j];
  for(let n=0;n<h;n++){
   const w=Math.floor(n*.22+noise()*1.6);
   bar(x-w,base-h+n,w*2+1,1,color)
  }
 }
 for(let x=0;x<576;x++)bar(x,87+noise()*4+3*Math.sin(x*.043),1,40,'#384632');
 const mist=p.createLinearGradient(0,50,0,104);
 mist.addColorStop(0,'#ffbe6600');mist.addColorStop(.6,'#ffd57e44');mist.addColorStop(1,'#e39f4700');bar(0,50,576,66,mist);
 const fade=p.createLinearGradient(0,87,0,123);
 fade.addColorStop(0,'#000');fade.addColorStop(1,'#0000');p.globalCompositeOperation='destination-in';bar(0,0,576,124,fade);
 return c
}
function drawHorizon(){
 const h=Math.floor(H*.36);
 g.drawImage(demo.sky,0,0,W,h);
 for(let j=0;j<6;j++){
  const x=(((homeClock*6+j*13)%380)+217)*W/576,y=(30+Math.sin(j*43)*7+Math.sin(homeClock*.8+j)*2)*h/124;
  const s=Math.max(1,Math.round(W/650)),flap=Math.sin(j+homeClock*5)>0?-s:s;
  g.fillStyle='#644935';g.fillRect(x,y,2*s,s);g.fillRect(x-2*s,y+flap,2*s,s);g.fillRect(x+2*s,y+flap,2*s,s)
 }
}
function sparks(){
 for(let i=0;i<38;i++){
  const f=(homeClock*.04+i*.179)%1;
  const x=(i*.618%1)*W+Math.sin(homeClock*.85+i*5)*18,y=H*(1.05-f*.92);
  const size=i%4?1.6:2.6;
  g.globalAlpha=.74*Math.sin(f*Math.PI);g.fillStyle='#ffe980';g.fillRect(x,y,size,size)
 }
 g.globalAlpha=1
}
// Front, second rank, missile troops and a specialist for each company.
const companiesOnParade=[
 ['Vanguard',0,1,2,6],['Iron Guard',19,25,9,24],['Firewatch',0,7,28,29],
 ['Wolf Clan',18,31,2,16],['Night Host',17,18,30,20],['Kingsguard',0,25,4,24],
 ['Stormguard',19,8,20,21],['Rangers',8,1,11,26],['Highlanders',7,1,2,5],
 ['Highguard',33,32,35,37],['Hollowfen',42,41,43,40],['Lantern Watch',44,45,46,47],['Horse Guard',37,35,36,39]
];
function homeArmy(t,army){
 const at=(k,n,x,y=0)=>({k,n,x:t?x:-x,y,t,s:1});
 const [,front,second,range,special]=army;
 return [at(front,7,82),at(second,7,117),at(range,range===30?2:5,156),
         at(special,huge(special)?1:2,196,0),at(24,1,131,-81)]
}
function framePreview(){
 const z=Math.min(H/330,W/707)*(1+Math.min(1,elapsed/10)*.16);
 cam={x:demo.focusX-W*.173/z,y:demo.focusY-H*.161/z,z:z/scale}
}
function rollDemo(){
 demo.staticFrame=false;
 const left=pick(companiesOnParade.filter(c=>c!==demo.a));
 const right=pick(companiesOnParade.filter(c=>c!==left&&c!==demo.b));
 Object.assign(demo,{a:left,b:right,finish:0,focusX:0,focusY:0});
 squads=[...homeArmy(0,left),...homeArmy(1,right)];
 playing=true;reset();
 for(let j=0;j<28;j++)simulate(1/48);
 framePreview();updateUI();
 $('world').getAnimations?.().forEach(a=>a.cancel());
 $('world').animate?.([{opacity:.6},{opacity:1}],{duration:360})
}
function previewScore(a,b){
 $('teamA').textContent=demo.a[0];$('countA').textContent=a;
 $('teamB').textContent=demo.b[0];$('countB').textContent=b;
 $('split').firstChild.style.width=(a+b?100*a/(a+b):50)+'%';
 const done=(!a||!b)&&!units.some(u=>u.rise&&!(u.t?b:a));
 if(done&&!demo.finish)demo.finish=homeClock+1.7;
 $('join').disabled=done;
 $('join').textContent=done?(a?'Tide wins':b?'Ember wins':'Draw'):'Join battle';
 if($('freeze').dataset.paused===String(paused))return;
 $('freeze').dataset.paused=String(paused);$('freeze').innerHTML=icon(paused?'play':'pause');
 $('freeze').title=paused?'Resume preview':'Pause preview';
 $('freeze').setAttribute('aria-label',$('freeze').title)
}
function watchDemo(dt){
 homeClock+=dt;
 if(demo.finish&&homeClock>demo.finish||elapsed>52){rollDemo();return}
 let x=0,y=0,n=0;
 for(const u of units)if(u.hp>0&&u.target?.hp>0){
  let w=1/(4000+(u.x-u.target.x)**2+(u.y-u.target.y)**2);
  x+=(u.x+u.target.x)*w/2;y+=(u.y+u.target.y)*w/2;n+=w
 }
 if(n){
  demo.focusX+=(x/n-demo.focusX)*dt*1.35;
  demo.focusY+=(y/n-demo.focusY)*dt*.82
 }
 framePreview()
}
function campaignLabel(){
 $('journey').classList.toggle('continue',!!run);
 $('journey').querySelector('span').textContent=run?'Resume campaign':'Campaign'
}
function titleScreen(initialMap){
 if(demo)return;
 if(playing)deploy();
 release();
 demo={saved:squads,map:initialMap??biome,sky:skyline()};
 if(biome!==0)terrain(0);
 document.body.classList.add('atHome');
 campaignLabel();
 resize();rollDemo();syncSound()
}
function leaveTitle(join=false){
 if(!demo)return;
 const previous=demo;demo=null;syncSound();
 document.body.classList.remove('atHome');
 if(join){
  exhibition={saved:previous.saved,map:previous.map};
  paused=false;updateUI()
 }else{
  squads=previous.saved;if(biome!==previous.map)terrain(previous.map);
  playing=false;reset()
 }
 resize();fit();release()
}
function installMenu(){
 wordmark();$('warRoom').onclick=warRoom;
 for(const el of document.querySelectorAll('#home [data-icon]'))el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon));
 $('sandbox').onclick=()=>leaveTitle();
 $('instant').onclick=quickBattle;
 $('journey').onclick=companyPanel;
 $('stories').onclick=gallery;
 $('endless').onclick=survival;
 $('manual').onclick=guide;
 $('prefs').onclick=()=>optionsPanel(true);
 $('join').onclick=()=>leaveTitle(true);
 $('freeze').onclick=()=>{paused=!paused;updateUI()};
 $('shuffle').onclick=rollDemo;
 $('brand').onclick=()=>{
  if(!playing)return titleScreen();
  modal('Main menu',expedition?'<p>Leave this battle? You can resume your campaign from camp.</p>':wave?.draft?'<p>Leave this fight? Your camp is saved.</p>':wave?'<p>Leave the battle and end this survival run?</p>':'<p>Leave the battle? Your sandbox setup will be kept.</p>',[['Stay'],['Main menu',titleScreen]])
 };
 // A featured match is temporary. Returning to Sandbox restores the saved layout.
 const match=new URLSearchParams(location.search).get('battle');
 if(match==='ring'||match==='broken'||match==='seven'){
  const ring=match==='ring',seven=match==='seven';
  document.body.classList.remove('atHome');campaignLabel();
  exhibition={saved:squads,map:mapId||0};squads=ring?ringOfSteel():seven?lastGuard():brokenRanks();terrain(0);start();
  cam=seven?{x:8,y:-19,z:Math.min(W/320,H/247)/scale}:ring?{x:22,y:-23,z:Math.min(W/437,H/304)/scale}:{x:0,y:-20,z:Math.min(W/585,H/490)/scale};
  const direct=new URLSearchParams(location.search).get('control')==='1';
  if(direct){chosen=units[0];$('possess').click()}
  paused=true;updateUI();message((ring?'Ring of Steel':seven?'Seven Against One':'Broken Ranks')+' · Tap Play')
 }else if(match==='thousand'){
  document.body.classList.remove('atHome');campaignLabel();exhibition={saved:squads,map:mapId||0};squads=grandRanks();start();paused=true;updateUI();message('Thousand Spears · Tap Play')
 }else if(match==='bannerfall'||match==='shieldbreak'){
  document.body.classList.remove('atHome');campaignLabel();
  exhibition={saved:squads,map:biomes[mapId]?mapId:0};
  const line=match==='shieldbreak';
  squads=line?shieldbreakArmies():bannerfallArmies();terrain(line?0:11);start();paused=true;updateUI();
  message((line?'Shieldbreak':'Bannerfall')+' · Tap Play')
 }else{
  titleScreen(biomes[mapId]?mapId:0);
  if(match==='peer')openPeerLink();else if(match==='room')warRoom();
  else if(match==='history')gallery(true);
  else if(match==='frontiers')gallery('fronts');
  else if(match==='draft')openDraft();
  else if(match){
   const id=chapters.findIndex(c=>c.historic===match||c.front===match);
   if(id>=0)brief(id)
  }
 }
}

// Keep the formation button legible on phones without the symbol fonts.
function formationIcon(shape){
 const rows=[['1111'],['111','111','111'],['010','101','101'],['101','010','101']][shape];
 return '<svg viewBox="0 0 20 20" aria-hidden="true">'+rows.map((row,j)=>[...row].map((on,i)=>on==='1'?
  '<rect x="'+(8+(i-(row.length-1)/2)*5)+'" y="'+(8+(j-(rows.length-1)/2)*6)+'" width="4" height="4"/>':'').join('')).join('')+'</svg>'
}
function armyMenu(){
 const modes=[['swords','Quick battle',quickBattle],['helm','Matched armies',generator],['book','Saved armies',manageLayouts],['fire','Survival',survival]];
 const art=[[0,1,19],[11,33,40],[11,6,1],[10,9,7],[0,0,0],[1,1,4],[2,5,1],[0,2,1],[0,0,2],[5,19,31],[0,0,19],[0,5,7],[0,7,19],[0,19,0]];
 const tools=modes.map(([glyph,title],i)=>'<button data-mode="'+i+'">'+icon(glyph)+title+'</button>').join('');
 const cards=presets.map(([name],i)=>'<button data-preset="'+i+'"><canvas width="178" height="67"></canvas>'+(i===10?'<small>1,000 troops</small>':i===7?'<small>320 troops</small>':'')+'<span>'+name+'</span></button>').join('');
 modal('Armies','<div id="armyMenu"><div class="tools">'+tools+'</div><div class="subline"><small>Presets</small>Tap to deploy · Undo restores your setup</div><div id="presets">'+cards+'</div></div>',[['Back']]);
 for(const b of $('armyMenu').querySelectorAll('[data-mode]')){
  b.onclick=()=>{$('veil').hidden=true;modes[b.dataset.mode][2]()}
 }
 for(const b of $('presets').children){
  const i=+b.dataset.preset,[map,left,right]=art[i];
  paintCard(b.firstChild,{art:[left,right],map,sky:skyColors[map]},i);
  b.onclick=()=>{$('veil').hidden=true;presets[i][1]()}
 }
}
function troopPicker(group,deploying=false,page=0){
 const tabs=companies.map((name,i)=>'<button data-tab="'+i+'" aria-pressed="'+(i===group)+'">'+name+'</button>').join('');
 const troops=names.slice(group*8,group*8+8).map((name,j)=>{
  const k=group*8+j;
  return '<button data-entry="'+k+'" class="'+(deploying&&k===kind?'on':'')+'">'+iconMarkup(k)+'<span>'+name+'</span></button>'
 }).join('');
 modal(deploying?'Choose a troop':'Troop guide','<div id="catalog"><div class="tools">'+tabs+'</div><div class="subline"><small>'+companies[group]+'</small>'+(deploying?'Select a troop to deploy':'Select a troop to see skills and stats')+'</div><div id="entries">'+troops+'</div></div>',[['Back',deploying?null:()=>guide(page)]]);
 icons();
 const activeTab=$('catalog').querySelector('[aria-pressed=true]');
 if(activeTab)activeTab.parentNode.scrollLeft=activeTab.offsetLeft-activeTab.parentNode.clientWidth/2;
 for(const b of $('catalog').querySelectorAll('[data-tab]'))b.onclick=()=>troopPicker(+b.dataset.tab,deploying,page);
 for(const b of $('entries').children)b.onclick=()=>{
  const k=+b.dataset.entry;
  if(!deploying)return codex(k,page);
  $('veil').hidden=true;$('u'+k).click()
 }
}
