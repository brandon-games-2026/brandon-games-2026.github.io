// Elliptical knolls in world space. The same function displaces the ground,
// determines footing and projects troops, projectiles, cover and taps.
let hills=[];
const relief={
 0:[[6,0,216,179,26],[-380,95,220,167,28],[332,-214,218,195,28]],
 1:[[277,4,196,296,40]],
 3:[[0,-241,530,174,51],[0,266,514,168,40]],
 4:[[-165,-171,246,139,24],[218,154,225,176,26]],
 6:[[274,-135,230,177,27]],
 8:[[-287,128,178,173,22],[241,-169,174,188,31]],
 9:[[15,-177,268,196,29]],
 10:[[-263,0,292,298,27]],
 11:[[-113,2,211,230,68],[254,-154,227,201,48],[281,199,231,181,45],[-435,-230,224,204,41]]
};
function heightAt(x,y){
 let h=0;
 for(let i=0;i<hills.length;i++){
  const r=hills[i],v=1-((x-r[0])/r[2])**2-((y-r[1])/r[3])**2;
  if(v>0)h+=v*v*r[4]
 }
 return h
}
function raiseGround(){
 // Displace once per map, leaving the regular camera strip renderer inexpensive.
 const w=1480,h=1190,x0=(land.width-w)/2,y0=(land.height-h)/2;
 const src=L.getImageData(x0,y0,w,h),dst=L.createImageData(w,h),d=dst.data;
 d.set(src.data);
 for(let x=0;x<w;x++){
  let top=0,X=x-w/2;
  for(let y=0;y<h;y++){
   const Y=y-h/2,z=heightAt(X,Y),row=Math.round(y-z);
   if(z===0&&top===y){top++;continue}
   const light=clamp((heightAt(X+3,Y+2)-z)*32+z*.29,-54,55);
   const a=(y*w+x)*4;
   while(top<=row){
    const b=(top++*w+x)*4;
    for(let c=0;c<3;c++)d[b+c]=src.data[a+c]+light*(c===2?.73:1)
   }
  }
 }
 L.putImageData(dst,x0,y0)
}
function coast(y){return -264+18*Math.sin(y*.022)+6*Math.sin(y*.053)}
function fieldMud(x,y){return clamp((62-Math.abs(Math.abs(x+.21*y)-124))/18,0,1)}
const ambient={3:'snow',4:'ash',7:'rain',9:'stars'};

// A curtain wall between two cliff faces. Ranged defenders can fire over it.
// Melee troops have to funnel through the central gate or take a flank.
const gateX=-97;
function wallBand(y){return !breaches.some(b=>b.hits>=2&&Math.abs(b.y-y)<33)&&Math.abs(y)>43&&Math.abs(y)<201}
function wallBetween(a,b){
 if((a.x-gateX)*(b.x-gateX)>=0)return false;
 return wallBand(a.y+(b.y-a.y)*(gateX-a.x)/(b.x-a.x))
}
function gateRoute(u,v){
 if(!v||(u.x-gateX)*(v.x-gateX)>=0)return;
 const half=Math.sign(u.x-gateX);
 if(!wallBand(u.y)&&Math.abs(u.x-gateX)<36)return [-half,0];
 if(!wallBetween(u,v)&&Math.abs(u.x-gateX)>35)return;
 const side=Math.sign(u.y)||1;
 const byFlank=Math.abs(u.y)>146&&side*v.y>36;
 const target=byFlank?side*(222+u.id%4*7):((u.id%7)-3)*8;
 const dx=gateX+half*25-u.x,dy=target-u.y;
 const n=Math.hypot(dx,dy)||1;
 return [dx/n,dy/n]
}
function enforceGate(u){
 if(u.hp<=0)return;
 if(wallBand(u.y)&&Math.abs(u.x-gateX)<19){
  u.x=gateX+19*u.bank;
  u.vx=0
 }else u.bank=Math.sign(u.x-gateX)||u.bank
}
function garrison(u){
 u.bank=u.x<gateX?-1:1;enforceGate(u);
 if(u.bank<0&&!u.t&&ranged(u)&&u.q.stance!==2&&Math.abs(u.y)<205&&u.x>-430){
  u.command='hold';u.goal={x:u.x,y:u.y}
 }
}
function siege(){
 loadPreset([
  ...host(0,2,177,2,7,223),...host(0,1,145,1,8,0).map(q=>({...q,stance:1})),
  ...host(0,0,223,1,10,0),...host(0,19,273,2,6,242),...host(0,9,227,2,4,213),
  ...host(1,0,208,2,12,129),...host(1,7,309,2,9,172),...host(1,9,387,1,10,0),...host(1,6,280,2,4,436)
 ],10)
}
const mapIcons=['oak','wreck','arch','peak','shell','stand','mill','barn','crypt','cap','tower','bluff','mill','bunker'];
const fieldNotes=[
 'The crossroads climb over a low hill. Troops move faster downhill.',
 'The surf slows troops. Follow the dry sand past the wrecks.',
 'A ring of runestones surrounds an open ritual floor.',
 'A frozen river runs between two snowy ridges.',
 'The broken road runs between two burnt ridges.',
 'Open sand with clear lanes for charges and volleys.',
 'Ploughed strips slow cavalry. Watch for the dark furrows.',
 'The fences on both sides of the barn provide cover.',
 'Low hills flank the graveyard road.',
 'A raised bank overlooks the glowing pools.',
 'Place Tide archers inside the left courtyard. They hold behind the walls. Use the gate or flank around the towers.',
 'The western hill has the highest crest. Climbing slows troops. Charge downhill for extra speed.',
 'Three bridges offer fast crossings. Troops can wade slowly through the river.',
 'Use zigzag trenches and bunkers to survive the barrage. Shell craters provide cover.'
];
function mapGallery(){
 const cards=biomes.map((name,i)=>'<button data-field="'+i+'" aria-pressed="'+(biome===i)+'"><canvas width="160" height="71"></canvas><span>'+name+'</span></button>').join('');
 let selected=biome;
 modal('Battlefields','<div id="maps">'+cards+'</div><div id="advice"></div>',[['Cancel'],['Deploy here',()=>{
  if(selected===biome)return;
  change();terrain(selected);reset();fit();save()
 }]]);
 for(let [i,b] of [...$('maps').children].entries()){
  mapPortrait(b.firstChild,i);
  b.onclick=()=>{
   $('maps').children[selected].setAttribute('aria-pressed','false');
   selected=i;b.setAttribute('aria-pressed','true');$('advice').textContent=fieldNotes[i]
  }
 }
 $('advice').textContent=fieldNotes[selected]
}
const skyColors=['#ffdc95','#e5e4cb','#4777a1','#d7fbff','#f99150','#ffe49d','#fff093','#91aabf','#af96cb','#617dc1','#f4ce9c','#ff9668','#f7b862','#bd997d'];
function mapPortrait(canvas,i){
 const p=canvas.getContext('2d'),sky=skyColors[i];
 const base=['#627639','#4aa8b0','#1e3943','#9dc1da','#713b2b','#d4a96a','#cb9c43','#3d5754','#4e445d','#1d494f','#918146','#88814b','#40726b','#795c47'][i];
 let tone=p.createLinearGradient(0,0,0,70);
 tone.addColorStop(0,'#192436');tone.addColorStop(.61,sky);tone.addColorStop(.62,base);tone.addColorStop(1,'#19262b');
 p.fillStyle=tone;p.fillRect(0,0,160,71);
 p.fillStyle='#fff3c5';p.beginPath();p.arc(i%2?113:39,24,12,0,7);p.fill();
 for(let j=0;j<2;j++)for(let x=0;x<160;x+=2){
  p.fillStyle=j?'#17222899':'#25324275';
  const y=Math.round(35+j*8+Math.sin(i+x/13+j)*6+3*Math.cos(x/4.6));
  p.fillRect(x,y,2,48-y)
 }
 p.imageSmoothingEnabled=false;
 const icon=(k,x,y,h)=>p.drawImage(propSprite(k,1),x-h*.39,y-h*.95,h*.78,h);
 for(let x of [9,29,134,152]){
  icon(['pine','stakes','rune','frost','char','stand','oak','pine','dead','cap','wall','oak','oak','stakes'][i],x,48+x%9,29+x%16)
 }
 icon(mapIcons[i],80,67,[73,100,73,78,79,96,76,83,80,73,73,89,81,100][i]);
 if(i===6)millWheel(p,80,67-76*97/144,.53,-.5);
 if(i===1||i===4)firelight(p,73,49,1,0,0)
}

// Static detail is painted into one world texture. Only silhouettes and
// moving features are drawn separately when the camera moves.
function dressField(id){
 const R=n=>rng()*n,N=n=>Math.floor(R(n));
 const rect=(x,y,w,h,c)=>{L.fillStyle=c;L.fillRect(Math.round(x),Math.round(y),w,h)};
 const oval=(x,y,w,h,c)=>{L.fillStyle=c;L.beginPath();L.ellipse(x,y,w,h,0,0,7);L.fill()};
 const ring=(x,y,r,c,w)=>{L.strokeStyle=c;L.lineWidth=w;L.beginPath();L.arc(x,y,r,0,7);L.stroke()};
 const add=(k,x,y,size=1)=>{
  const wide=['temple','chapel','manor','keep','stand','barn','bluff','cap','peak','mill','oak','tower','arch','crypt'].includes(k);
  const low=['brick','pale','stone','stakes','wall','grave','flame'].includes(k);
  const anim=['mill','wreck','shell','arch','rune','cap','tower','tent','stand','barn','crypt'].includes(k);
  props.push({k,x,y,size,seed:rng(),tall:k==='stone'?0:low?40:139,width:wide?43:low?13:28,anim});
  if(!low){
   L.save();L.translate(x,y);L.rotate(.32);
   oval(15*size,0,48*size,19*size,'#16192239');L.restore()
  }
 };
 const grove=(k,x,y,n,r=83,s=1)=>{
  for(let i=0;i<n;i++)add(k,x+(rng()-.5)*r*2,y+(rng()-.5)*r,s*(.5+R(.58)))
 };
 const litter=['#a6ad56','#bda480','#629195','#d6f2ff','#b38155','#95663e','#ffe08d','#729080','#9a9ab3','#82cdb3','#a1b74c','#c4be60','#adbb59','#c0ab82'][id];
 for(let j=0;j<14400;j++){
  const x=N(2100)-1050,y=N(1440)-720;
  if(id===1&&x<coast(y)){rect(x,y,2,5+N(18),'#c5ffff30');continue}
  if(id===3&&Math.abs(y)<100)continue;
  const grass=id!==1&&id!==4&&id!==5;
  const h=grass?2+N(5):1;
  rect(x-1,y,4+N(6),2,'#1714262a');
  rect(x,y-h,2,h,litter+'9c');rect(x+3,y-h+1,2,h,litter+'66');
  if(grass&&N(14)===2)rect(x,y-h,3,2,id===9?'#b3fff3':j%2?'#edd687':'#c4acf0')
 }
 if(mission?.c.front)return frontierField(mission.c,{rect,oval,add,grove,R,N});
 if(mission?.c.historic&&mission.id<16)return dressHistory(mission.c,{rect,oval,add,grove,R,N});
 for(let i=0;i<185;i++){
  let x=R(1930)-965,y=R(1080)-540;
  if(id===5||id===1&&x<0||Math.abs(x)<292&&Math.abs(y)<155||id===10&&x<0)continue;
  add('stone',x,y,.19+R(.51))
 }
 const forest=['pine','stakes','dead','frost','char','stand','oak','pine','dead','cap','pine','oak','oak','dead'][id];
 if(id!==5)for(let s of [-1,1]){
  for(let x=-948;x<1020;x+=148)if(id!==1||x>170)grove(forest,x,s*(513+R(64)),7,97,1.13);
  if(id!==1||s===1)for(let y=-464;y<=444;y+=140)grove(forest,s*932,y,7,98,1.36)
 }
 if(id===0||id===11||id===10){
  for(let s of [-1,1]){
   if(id!==10||s>0)for(let j=0;j<5;j++){
    const x=s*(335+j*95),y=(j%2?-1:1)*(205+R(140));
    grove(j%2?'oak':'pine',x,y,5,71,1.09);
    grove('stone',x,y,4,85,.89)
   }
  }
  if(id===0){
   for(let i=0;i<88;i++){
    let x=R(1680)-840,y=23*Math.sin(x*.012)-x*.16;
    for(let s of [-1,1])rect(x,y+s*10,17,1,'#59422244')
   }
   for(let s of [-1,1]){
    grove('pine',-s*218,s*229,8,72,.9);
    grove('oak',s*271,-194,3,48,.93);
    add('tent',s*320,-147,.94);add('tent',s*393,-199,1.04);
    add('flame',s*279,-126,.79);
    grove('stone',-s*97,s*155,6,38,.65)
   }
  }
  if(id===11){
   for(const [x,y,rx,ry] of hills){
    for(let j=0;j<10;j++){
     const a=.12+j*.28;
     add('bluff',x+rx*.63*Math.cos(a),y+ry*.56*Math.sin(a),.46+R(.28))
    }
    grove('oak',x-rx*.51,y-ry*.55,3,42,.86);
    add('tent',x+22,y-65,.78);add('flame',x-17,y-44,.8)
   }
  }
 }
 if(id===1){
  for(let i=0;i<95;i++){
   const x=R(820)-162,y=R(846)-425,r=8+R(23);
   oval(x,y,r,r*.73,'#52362443');oval(x,y-2,r*.76,r*.52,'#351d1a33')
  }
  for(let i=0;i<26;i++)add('stakes',N(254)-220,N(850)-425,.53+R(.46));
  for(let i=0;i<6;i++)add('wreck',-311-i%2*78,i*137-348,1.12);
  for(let i=0;i<4;i++)add('wreck',-560-i%2*97,i*182-285,1.4);
  for(let i=-4;i<=4;i++){
   const y=i*96;add('stakes',158+R(41),y,.91);
   if(!(i%2))add('bunker',330+R(30),y,1.12)
  }
  grove('pine',524,-196,14,164)
 }
 if(id===2||id===9){
  if(id===2){
   for(let r of [52,61,119,128,144,245]){
    ring(0,0,r,'#08172977',6);ring(0,0,r,'#8ddfc899',1.6)
   }
   for(let j=0;j<50;j++){
    L.save();L.rotate(j*Math.PI/25);
    rect(-6,128,13,15,'#91a6ac5c');rect(-4,128,4,9,'#12233871');L.restore()
   }
   add('arch',0,-98,.99);
   for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    if(i!==9)add(i%3?'rune':'ruin',Math.cos(a)*168,Math.sin(a)*164,i%3?.79:1.23)
   }
   for(let s of [-1,1])for(let j=-2;j<3;j++)grove('ruin',s*(380+R(323)),j*195,4,75,.97)
  }
  for(let i=0;i<(id===9?58:20);i++){
   const x=R(1730)-865,y=R(868)-434;
   if(Math.abs(x)<248&&Math.abs(y)<142)continue;
   if(id===9){
    oval(x,y,64,27,'#86d4cc51');oval(x,y,62,25,'#143a53af');
    for(let j=0;j<20;j++)rect(x+R(85)-43,y+R(40)-21,4+R(19),1,'#6cfee261')
   }
   grove(id===9?'cap':'dead',x,y,3,43,.96)
  }
  if(id===9)for(let s of [-1,1]){
   add('cap',s*184,-146,1.57);add('cap',s*123,-130,.72);
   grove('cap',s*303,167,5,79,1.13)
  }
 }
 if(id===3){
  for(let i=0;i<530;i++){
   let x=R(1920)-960,y=R(200)-100+Math.sin(x*.009)*25;
   rect(x,y,15+R(70),2,'#cffbff37');
   if(i%8===0){
    L.beginPath();L.moveTo(x,y);
    for(let j=0;j<6;j++)L.lineTo(x+=R(22)-6,y+=R(39)-20);
    L.strokeStyle='#3560846b';L.lineWidth=1.6;L.stroke()
   }
  }
  for(let s of [-1,1])for(let x=-845;x<880;x+=68){
   let y=s*(163+Math.abs(Math.sin(x*.009))*67);
   add('peak',x,y,.73+R(.66));add('frost',x+28,y+32,.38+R(.61));
   if(N(3)===0)add('peak',x+39,y+s*88,1.69)
  }
 }
 if(id===4){
  for(let j=0;j<115;j++){
   const x=R(1800)-900,y=R(950)-475,r=12+R(42);
   oval(x,y,r,r*.8,'#34242d69');oval(x,y-3,r*.82,r*.64,'#211b2396');
   for(let i=0;i<11;i++)rect(x+R(r*1.6)-r*.8,y+R(r)-r*.5,3+N(4),2,'#f6722d6f')
  }
  for(let x=-950;x<950;x+=8)for(let j of [-25,-14,15,26])rect(x,j,6,4,'#1412174d');
  for(let i=-6;i<=6;i++)for(let s of [-1,1]){
   const y=s*(136+R(147));
   grove('char',i*128,y,4,63,.96);
   if(i%2===0)add('shell',i*128+48,y-44,1.12)
  }
  add('shell',-201,-111,1.1);add('shell',244,136,.93)
 }
 if(id===5){
  for(const [rx,ry] of [[408,167],[422,181],[782,416],[801,436]]){
   L.strokeStyle='#fff2c16b';L.lineWidth=4;L.beginPath();L.ellipse(0,0,rx,ry,0,0,7);L.stroke()
  }
  for(let r of [76,82,123])ring(0,0,r,'#93522c66',2);
  for(let i=0;i<18;i++){
   L.save();L.rotate(Math.PI*i/9);L.fillStyle='#94533744';L.beginPath();L.moveTo(-10,84);L.lineTo(0,117);L.lineTo(10,84);L.fill();L.restore()
  }
  for(let s of [-1,1])for(let i=-10;i<=10;i++){
   const y=s*(209+26*Math.cos(i*.55));
   add('stand',i*95,y,.91);add('stand',i*95,s*572,1.12)
  }
  for(let s of [-1,1])for(let y=-450;y<530;y+=75)add('stand',s*879,y,1.2)
 }
 if(id===6||id===7){
  for(let s of [-1,1]){
   if(id===6){
    for(let row=-42;row<43;row++){
     let y=row*11;
     for(let x=70;x<184;x+=5)rect(s*x-.21*y,y,6,3,'#271e1f42')
    }
   }
   for(let j=0;j<9;j++){
    const x=(j-4)*203,y=s*(id===6?165+R(52):251+R(96));
    for(let i=0;i<900;i++){
     let a=x+N(169)-84,b=y+s*N(136),h=4+N(10);
     rect(a,b,2,h,id===6?'#675027':'#344238');rect(a,b-2,2,6,id===6?(i%3?'#e7ad45':'#ffe589'):'#809476')
    }
    if(j%2===1)grove(id===6?'oak':'pine',x+80,y,4,43,1.11)
   }
  }
  if(id===6){
   add('mill',-166,-120,.93);add('barn',-278,-155,.87);add('mill',494,85,1.51);
   for(let s of [-1,1])grove('hay',s*258,s*133,4,57,.88)
  }else{
   add('barn',-135,-113,1.28);add('mill',428,-202,1.26);
   grove('hay',-210,-123,4,36,.72);grove('pine',-348,-112,11,87,1.12);
   for(let i=0;i<65;i++){
    let x=R(1630)-815,y=R(890)-445;
    oval(x,y,R(23)+15,6+R(8),'#95ccf137');rect(x-8,y,19,1,'#b4c6fe69')
   }
  }
 }
 if(id>=12)earthworks(id,{rect,oval,grove,add,N,R});
 if(id===8){
  for(let s of [-1,1]){
   for(let x=-740;x<776;x+=59)for(let j=0;j<3;j++){
    const y=s*(92+j*61)+R(16);
    rect(x-9,y,19,33,'#28213246');add('grave',x,y,.57+R(.48))
   }
   for(let i=-4;i<5;i++)grove('dead',i*159,s*(179+R(92)),3,76,1.05)
  }
  add('crypt',0,-122,1.37);add('crypt',560,40,1.23)
 }
 if(id===10){
  for(let j=-6;j<=5;j++)for(let i=0;i<9;i++){
   const x=gateX-36*(i+1)+j%2*16,y=j*29;
   rect(x,y,36,29,['#706a5e','#746c5d','#777063','#82786c'][N(4)]);
   rect(x,y,34,1,'#d9c8aa69');rect(x,y+26,34,2,'#3a373d74')
  }
  for(let i=0;i<1700;i++){
   let x=gateX-12-R(315),y=R(338)-169;
   rect(x,y,1+N(6),1+N(3),i%2?'#201c2533':'#f0d3a229')
  }
  for(let y=-148;y<164;y+=19)for(let x=-366;x<-96;x+=27){
   if(Math.abs(y)<43||x>-182){
    rect(x,y,26,18,'#544e49');rect(x+1,y,24,16,'#897d6c');rect(x+1,y,25,2,'#baa88d')
   }
  }
  for(let s of [-1,1]){
   grove('pine',-710,s*289,24,155,1.12);grove('oak',-547,s*309,10,91,1.13)
  }
  for(let x=-380;x<-106;x+=24)add('rampart',x,-158,1.06);
  add('keep',-256,-152,1.25);
  for(let x of [-325,-187])add('tower',x,-151,1.03);
  for(let j=0;j<2;j++)for(let s of [-1,1]){
   const y=s*(69+j*107);
   add('tower',gateX,y,.78);if(j)add('tower',-396,y,1.08);
   for(let x=-150;x>-385&&j===1&&s>0;x-=29)add('wall',x,y,1.16)
  }
  for(let s of [-1,1]){
   for(let j=0;j<7;j++)add('rampart',gateX,s*(78+j*15),.96);
   for(let j=0;j<3;j++)add('tent',-505-j*96,s*173,.88);
   add('flame',gateX+25,s*38,.96);
   add('tower',-322,s*347,1.3)
  }
  for(let j=0;j<10;j++)if(j<4||j>5)add('rampart',-396,j*31-143,1.1);
  add('keep',-406,0,1.16);
  for(let x=156;x<773;x+=134)grove('oak',x,-251,3,44,.96)
 }
}

// Local seed keeps the brush independent of battle RNG and cache order.
function paintLandmark(k,v,p,b,poly){
 let seed=4831+v*1951;
 const r=n=>Math.floor((seed=seed*16807%2147483647)/2147483647*n);
 const dk='#251e26',mid='#75513a',lt='#c39b68',ivory='#f6dca2';
 function stroke(x,y,X,Y,c,w=2){
  let n=Math.max(Math.abs(X-x),Math.abs(Y-y),1);
  for(let i=0;i<=n;i++)b(Math.round(x+(X-x)*i/n),Math.round(y+(Y-y)*i/n),w,w,c)
 }
 function ball(x,y,w,h,c){
  for(let j=-h;j<=h;j+=2){
   const span=Math.round(w*Math.sqrt(1-(j/h)**2));b(x-span,y+j,2*span,2,c)
  }
 }
 function stones(x,y,w,h,ice=false){
  b(x,y,w,h,'#312e33');
  for(let j=0;j<h-2;j+=8)for(let i=j%16?-7:1;i<w-2;i+=15){
   const l=Math.max(1,i),span=Math.min(w-1,i+14)-l;
   if(span<1)continue;
   b(x+l,y+j+1,span,7,ice?['#364454','#3e4654','#435369'][r(3)]:['#6b6360','#8b8072','#746c64','#8c7866'][r(4)]);
   b(x+l,y+j+1,span,1,ice?'#667790':'#baa98c')
  }
  b(x+w*.67,y,w*.33,h,'#201d275a')
 }
 function window(x,y){
  b(x-6,y-1,13,19,dk);b(x-4,y,9,14,'#ffb04a');b(x-3,y+1,3,11,'#ffe888');
  b(x,y,1,15,mid);b(x-5,y+6,12,2,mid);b(x-8,y+15,17,2,lt)
 }
 function pennant(x,y){
  b(x,y,2,43,dk);b(x-1,y-1,4,4,gold);
  for(let j=2;j<29;j++){
   let top=y+3+Math.round(2*Math.sin(.2*j));
   b(x+j,top,1,16-Math.max(0,j-19),j<7?'#9a3924':'#c0442b');b(x+j,top,1,2,gold)
  }
  b(x+10,y+8,6,5,ivory)
 }
 if(k==='oak'||k==='dead'||k==='char'){
  b(-7,-64,14,65,dk);b(-5,-62,5,61,k==='char'?'#423238':'#795039');
  for(let i=0;i<9;i++){
   const x=(i%2?-1:1)*(14+r(21)),y=-22-r(48),Y=y-12-r(27);
   stroke(-3,y,x*.7,y-16,dk,5);stroke(x*.7,y-16,x,Y,dk,4);
   stroke(x*.7,y-14,1.4*x,y-19,dk,3);
   if(k==='char')b(x*.7,y-18,3,5,'#b95627')
  }
  if(k==='oak'){
   const c=[['#203229','#324d2b','#60772b','#93a63e','#ccbf54'],['#172e2a','#2b5032','#4e7835','#76a044','#b7c15c'],['#332d20','#785129','#aa7825','#d7a13a','#e8c958']][v];
   for(let j=0;j<19;j++){
    let x=r(73)-36,y=-85+Math.round(Math.abs(x)*.83)-r(22);
    ball(x,y,19,14,c[0]);ball(x-1,y-3,18,13,c[1]);ball(x-5,y-7,11,9,c[2]);
    for(let a=0;a<33;a++)b(x+r(21)-16,y+r(14)-15,2+r(5),3,c[r(3)+2])
   }
  }
 }else if(k==='peak'||k==='bluff'){
  const snow=k==='peak',c=snow?['#283449','#3f596d','#617e98','#99b3c3','#e3f4f9']:['#40302b','#714533','#975f40','#c08755','#b6a046'];
  for(let j=0;j<5;j++){
   const x=j*16-32,h=(snow?99:55)-Math.abs(x)+r(26),w=12+r(9);
   poly(c[0],x-w,0,x-w+4,-h*.69,x,-h,x+w,-h*.68,x+w+3,0);
   poly(c[1],x-w,-5,x-w+4,-h*.69,x,-h,x+6,-h*.62,x+3,-h*.31,x+w,-6);
   poly(c[2],x-w,-5,x-w+5,-h*.69,x,-h,x-4,-h*.46,x,-h*.37);
   poly(c[3],x-w+4,-h*.59,x,-h,x+w,-h*.68,x+3,-h*.78,x-4,-h*.56);
   poly(c[4],x-w+3,-h*.6,x,-h,x+w,-h*.68,x,-h*.8,x-5,-h*.65);
   for(let a=0;a<7;a++)b(x+r(19)-9,-8-r(h*.46),2+r(6),3,c[r(3)])
  }
 }else if(k==='keep'){
  stones(-50,-87,100,87);
  for(let x of [-45,22]){
   stones(x,-99,24,98);b(x-3,-101,30,7,dk);
   poly('#5b2430',x-6,-100,x+12,-134,x+30,-100);
   poly('#b04431',x-6,-100,x+12,-134,x+9,-100);
   b(x-5,-101,35,3,gold);window(x+11,-66);
   b(x+6,-34,12,24,'#431631');b(x+10,-31,4,17,gold)
  }
  for(let i=-18;i<=18;i+=12){b(i-3,-96,9,11,'#908976');b(i-3,-96,9,3,ivory)}
  b(-21,-84,42,4,lt);
  ball(0,-33,18,17,dk);b(-18,-33,36,34,dk);
  ball(0,-32,14,15,'#39272c');b(-14,-32,28,32,'#39272c');
  for(let i=-12;i<=12;i+=5)b(i,-37,2,36,'#744d34');
  for(let i of [-11,-29])b(-15,i,30,4,dk);
  b(-9,-75,18,19,'#7b2428');b(-7,-74,13,3,gold);b(-2,-73,4,15,gold)
 }else if(k==='tower'||k==='rampart'){
  const w=k==='tower'?67:31,h=k==='tower'?83:40,x=-Math.floor(w/2);
  stones(x,-h,w,h);
  for(let i=1;i<4;i++)b(x-i*2,-6+2*i,w+i*4,3,i===2?'#988879':dk);
  b(x-4,-h-5,w+8,11,dk);b(x-4,-h-5,w+8,6,'#b29b7e');
  b(x,-h-11,w,6,'#51453d');
  for(let i=x-3;i<-x;i+=15){b(i,-h-17,10,14,'#8b7869');b(i,-h-17,10,3,'#dcbe94');b(i+8,-h-15,3,10,'#4b4040')}
  if(k==='tower'){
   pennant(-1,-135);
   for(let x of [-20,18]){b(x,-59,5,21,dk);b(x,-58,2,13,'#d48339')}
   b(-10,-79,20,46,'#541e29');b(-8,-79,16,44,'#a5382b');b(-6,-66,11,6,gold);b(-3,-71,5,20,gold);
   b(-11,-32,22,2,'#e4bf71')
  }
 }else if(k==='stand'){
  b(-55,-64,110,67,dk);
  for(let j=0;j<5;j++){
   const y=-67+j*10;b(-55,y,110,7,'#644434');b(-55,y,110,2,lt);
   for(let i=-52;i<53;i+=7){
    const x=i+r(3);b(x,y-4,6,7,['#944033','#297581','#c79449','#635080','#405433','#e3c788'][r(6)]);
    b(x+1,y-9,4,5,dk);b(x+1,y-7,4,3,r(2)?'#e7ad76':'#a86842')
   }
  }
  stones(-55,-20,110,21);b(-55,-22,110,4,ivory);
  for(let x of [-47,43]){b(x,-96,4,81,dk);b(x,-96,2,77,lt)}
  poly('#672933',-55,-77,-41,-99,40,-99,55,-77);
  for(let i=-5;i<=4;i++)poly(i%2?'#f8da9f':'#b64a36',i*8,-99,(i+1)*8,-99,(i+1)*11,-77,i*11,-77);
  b(-55,-78,110,3,gold);b(-12,-23,24,27,'#893332');b(-8,-23,16,23,'#b44332');b(-2,-19,4,15,gold);b(-7,-15,14,4,gold)
 }else if(k==='barn'||k==='crypt'||k==='shell'||k==='bunker'){
  const burnt=k==='shell';
  if(k==='bunker'){
   poly('#242128',-51,-7,-44,-39,35,-39,50,-6,35,1,-45,1);
   poly('#717065',-51,-7,-43,-39,34,-39,31,-7);
   b(-47,-40,87,7,'#a69d86');b(-31,-31,54,10,dk);b(-44,-15,78,4,'#4d5043')
  }else{
   stones(-46,-59,92,60,k==='crypt');
   if(k==='barn')for(let x=-45;x<46;x+=6){b(x,-57,5,55,r(2)?'#873e2e':'#994f39');b(x,-54,1,51,'#b06842')}
   if(burnt){
    p.clearRect(-31,-99,31,58);p.clearRect(0,-109,31,66);
    for(let x=-45;x<40;x+=15)b(x,-52-r(34),5,47,'#302426')
   }else{
    for(let i=0;i<18;i++){
     const w=55-i*3;
     b(-w,-60-i*2,2*w,4,dk);b(-w,-62-i*2,w,3,'#616270');b(0,-62-i*2,w,3,'#43404a');
     b(-w,-62-i*2,4,3,'#ceb697');b(w-4,-62-i*2,4,3,'#a88a6e')
    }
    b(-13,-72,26,14,dk);b(-8,-70,16,10,'#463b3e')
   }
   b(-15,-40,30,41,dk);b(-17,-43,34,4,lt);
   if(k==='crypt'){b(-3,-125,6,35,dk);b(-14,-117,28,6,dk);b(-11,-35,21,36,'#554283')}
   else if(!burnt)for(let x of [-30,30])window(x,-41)
  }
 }else if(k==='mill'){
  poly(dk,-34,1,-18,-98,18,-98,34,1);
  poly('#efc98a',-31,-2,-16,-97,15,-97,30,-2);
  poly('#ac7152',6,-92,15,-97,30,-2,9,-2);
  poly('#672e2c',-30,-89,0,-130,30,-89);
  poly('#bd4c32',-30,-89,0,-130,4,-89);
  b(-29,-90,58,5,dk);b(-8,-26,16,26,dk);window(-8,-62)
 }else if(k==='tent'){
  poly(dk,-49,0,-8,-71,50,-6,15,3);
  poly('#a6724b',-7,-67,47,-7,14,0);
  poly('#ebc584',-46,-2,-7,-67,15,-1);
  poly(dk,-28,-1,-9,-48,2,-1);
  stroke(-8,-67,14,-4,'#a44932',4);pennant(-8,-109)
 }else if(k==='grave'){
  stones(-10,-28,20,27,true);b(-13,-4,26,5,'#272436');b(-1,-25,2,13,'#b1ab9b');b(-5,-21,10,2,'#aaa18f')
 }else if(k==='rune'||k==='arch'){
  for(let s of k==='arch'?[-1,1]:[0]){
   const x=36*s;
   stones(x-12,-77,24,76,true);b(x-17,-8,34,9,'#1b2739');b(x-16,-10,32,4,'#719197');
   poly('#69efe7',x,-68,x-6,-55,x,-42,x+6,-55);
   b(x-1,-38,2,17,'#56ced4');
   if(!s)poly('#7eb6b6',-12,-77,0,-96,12,-77)
  }
  if(k==='arch')for(let j=0;j<15;j++){
   p.save();p.translate(0,-74);p.rotate((j-7)*.212);stones(-6,-49,12,24,true);b(-5,-49,11,2,'#97a4a8');p.restore()
  }
 }else if(k==='wreck'){
  poly('#131f24',-52,-14,-50,-61,27,-61,51,-41,47,-6,-21,3);
  poly('#52605b',-47,-21,-46,-57,24,-57,48,-41,25,-20);
  b(-39,-54,59,31,'#263337');
  for(let j=0;j<7;j++)b(-40+8*j,-51,4,27,'#414b45');
  b(-50,-22,75,14,'#283337');b(-49,-21,74,3,'#87978c');
  b(-44,-50,15,20,dk);b(-43,-48,12,7,'#967962');
  for(let i=0;i<7;i++)b(r(79)-35,-14,4,3,'#845639')
 }else if(k==='cap'){
  const c=[['#d95a60','#ffac67'],['#6850b5','#ee8ff3'],['#318392','#8ffff0']][v];
  poly('#2a2945',-17,2,-7,-34,-15,-71,13,-71,10,-30,17,1);
  poly('#b2cec7',-11,0,-5,-34,-10,-70,4,-70,6,-30,8,0);
  ball(0,-66,48,18,'#332342');ball(0,-68,46,14,c[1]);
  for(let i=-42;i<=42;i+=7)stroke(0,-71,i,-63-Math.abs(i)*.11,c[0]);
  for(let h=0;h<45;h+=2){
   const w=Math.round(48*Math.sqrt(1-((44-h)/45)**2));
   b(-w,-113+h,2*w,3,c[0]);
   b(-w,-113+h,2*w,3,'#280e35'+Math.floor(26+h*2.5).toString(16));
   b(-w+1,-113+h,w*1.29,3,c[0]);b(-w+3,-113+h,Math.floor(w*.37),3,c[1]+'7a')
  }
  ball(-13,-103,13,4,c[1]);b(-41,-68,81,2,c[1]);
  for(let j=0;j<19;j++)ball(r(74)-37,-76-r(20),r(4)+2,2,ivory)
 }else if(k==='hay'){
  ball(0,-15,27,17,'#794c29');ball(-2,-21,24,14,'#cc8733');ball(-3,-28,18,7,'#eabe5b');
  for(let i=0;i<22;i++)b(r(42)-21,-r(24)-6,3,6,'#ffdaa365');
  b(-9,-31,3,30,mid);b(9,-31,3,30,mid)
 }else return false;
 return true
}

function millWheel(p,x,y,z,a){
 p.save();p.translate(x,y);p.scale(z,z);p.rotate(a);
 for(let j=0;j<4;j++){
  p.rotate(Math.PI/2);p.fillStyle='#402723';p.fillRect(-2,-56,4,57);
  p.fillStyle='#e9d2a6';p.fillRect(1,-55,12,43);
  p.fillStyle='#875744';for(let i=0;i<5;i++)p.fillRect(0,-55+i*10,14,2)
 }
 p.fillStyle='#65382a';p.fillRect(-6,-6,12,12);p.fillStyle=gold;p.fillRect(-3,-3,6,6);p.restore()
}
function firelight(p,x,y,z,t,seed){
 p.save();p.translate(x,y);p.scale(z,z);
 for(let i=0;i<17;i++){
  const f=(t*.0013+seed+i*.373)%1;
  p.fillStyle=f>.69?'#df4721':i%2?'#ff8621':'#ffeb95';
  p.fillRect(Math.sin(i*3.7)*13+f*f*11,-f*38,7-5*f,16-10*f)
 }
 p.restore()
}
function animateLandmark(o,x,y,s,time){
 const k=o.k,v=o.seed;
 if(k==='mill')millWheel(g,x,y-97*s,s,time*.00042+v*4);
 if(k==='arch'||k==='cap'||k==='crypt'||k==='rune'||k==='barn'){
  const roof=k==='arch',cap=k==='cap',barn=k==='barn';
  const Y=y-s*(roof?123:cap?59:barn?35:k==='rune'?52:18);
  const col=roof?'#64fff2cc':barn?'#ffac3766':k==='crypt'?'#a582ff99':cap?['#ff8d5488','#df8dff8f','#35fff585'][Math.floor(v*3)]:'#79fff783';
  glow(x,Y,s*(34+Math.sin(time*.003+v)*4+(cap||barn?24:0)),col);
  if(roof){g.fillStyle='#affffc';g.fillRect(x-4*s,Y-7*s,8*s,14*s)}
 }else if(k==='shell'||k==='wreck'){
  const Y=y-s*(k==='wreck'?43:38);
  g.save();
  for(let j=0;j<10;j++){
   const t=(time*.00045+j*.10+v)%1;
   g.globalAlpha*=.61*(1-t);ellipse(x+s*(t*t*51+Math.sin(j*8)*9),Y-s*(t*106+21),s*(9+t*23),s*(12+t*16),'#241f26');
   g.restore();g.save()
  }
  g.restore();
  glow(x,Y,s*51,'#ff6e17a5');firelight(g,x,Y,s,time,v)
 }else if(k==='stand'||k==='tower'||k==='tent'){
  const X=x+s*(k==='stand'?0:k==='tower'?1:-7),Y=y-s*(k==='stand'?102:k==='tower'?131:104);
  for(let j=0;j<12;j++){
   g.fillStyle=k==='stand'?'#a6312c':'#cc612b';
   const a=Y+s*3*Math.sin(j*.45-time*.005+v);
   g.fillRect(X+j*s*2,a,2.1*s,s*(13-j*.62));g.fillStyle=gold;g.fillRect(X+j*s*2,a,2.1*s,2*s)
  }
 }
}
function landMotion(time){
 if(biome===1){
  for(let j=0;j<3;j++)for(let i=-92;i<92;i++){
   const y=i*7,f=(time*.00023+j/3)%1;
   const foam=Y=>coast(Y)-67+f*70+4*Math.sin(Y*.15+time*.002+j);
   const [x0,y0,z]=toScreen(foam(y),y),[x1,y1]=toScreen(foam(y+7),y+7);
   if(x0<-24||x0>W+24||y0<-24||y0>H+24)continue;
   g.globalAlpha=Math.sin(f*Math.PI)*.7;line(x0,y0,x1,y1,'#dcfffd',z*(2.5+Math.cos(i*5)))
  }
  g.globalAlpha=1
 }
 if(biome===7)drawFarmFence();
 if(biome===9||biome===8){
  for(let i=0;i<68;i++){
   const [x,y,z]=toScreen(600*Math.sin(3*i)+17*Math.sin(time*.001+i),304*Math.cos(5*i)+9*Math.sin(time*.002+i));
   g.globalAlpha=.55+.39*Math.cos(i+time*.0017);glow(x,y,12*z,'#87ffdba5');g.fillStyle='#b9ffb6';g.fillRect(x,y,3*z,2*z)
  }
  g.globalAlpha=1
 }
}
function drawFarmFence(){
 for(let x of [-199,35])for(let j=-3;j<=3;j++)if(j!==0){
  let y=j*38;
  const [a,b,z]=toScreen(x,y),[c,d,s]=toScreen(x,y+37);
  for(const h of [6,15]){
   line(a,b-h*z,c,d-h*s,'#392e28',6*z);line(a,b-h*z,c,d-h*s,'#b28759',2*z)
  }
  line(a,b,a,b-23*z,'#32251f',6*z);line(a,b,a,b-23*z,'#b18864',2*z)
 }
}
