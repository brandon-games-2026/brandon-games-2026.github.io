// Three Fords and The Cut share the same world coordinates as the sandbox.
const bridges=[-236,0,236];
const riverX=y=>22*Math.sin(y*.016)+8*Math.sin(y*.036);
const trenchX=y=>127+Math.round(Math.cos(y*.024)*1.4)*22;
function earthworks(id,{rect,oval,grove,add,N,R}){
 if(id===12){
  for(let y=-895;y<896;y++){
   const x=riverX(y);
   for(const [w,c] of [[83,'#786e45'],[74,'#ac995b'],[66,'#a1d2bb'],[63,'#539e99'],[54,'#3e898e'],[41,'#377986'],[27,'#366b7b']]){
    const r=w+N(4);rect(x-r,y,r*2,2,c)
   }
   for(let i=0;i<3;i++)rect(x+N(123)-62,y,1+N(4),1+N(10),'#ace1cc3c')
  }
  for(const y of bridges){
   const x=riverX(y);
   for(let s of [-1,1]){
    for(let i=0;i<32;i++)oval(x+s*(91+i*6),y,10,42+N(15),'#b9976580');
    for(let i=0;i<15;i++)add('stone',x+s*(62+R(29)),y+s*(48+R(86)),.32+R(.63));
    grove('oak',s*349,y+118,5,79,1.06)
   }
   rect(x-109,y-40,218,93,'#16171a6e');
   for(let i=0;i<23;i++){
    let xx=x-103+i*9;
    rect(xx,y-39,9,79,'#493329');rect(xx+1,y-39,8,77,i%3?'#b88553':'#976543');
    rect(xx+1,y-39,1,76,'#e4b46a');
    for(let j=0;j<8;j++)rect(xx+N(7),y-38+N(68),1,1+N(8),'#65362288')
   }
   for(let s of [-1,1]){
    rect(x-108,y+s*36-3,216,6,'#352822');rect(x-108,y+s*36-3,216,2,'#deb678');
    for(let j=-105;j<110;j+=30){
     rect(x+j-4,y+s*36-10,8,14,'#523a29');rect(x+j-4,y+s*36-11,8,5,'#ebc385')
    }
   }
  }
  add('mill',283,-159,1.15);add('barn',-258,-123,1.11)
 }else{
  for(let j=0;j<224;j++){
   const x=R(1100)-550,y=R(950)-475,r=5+R(24);
   oval(x,y,r+4,r*.87,'#b9a26c62');oval(x,y,r,r*.74,'#4f4234');oval(x-2,y-2,r*.76,r*.54,'#302e28')
  }
  for(let side of [-1,1]){
   for(let y=-530;y<532;y+=8){
    const x=side*trenchX(y);
    for(const [w,c] of [[45,'#94744f'],[36,'#c09d69'],[28,'#3a3026'],[19,'#221e1b']])rect(x-w,y,w*2,10,c);
    rect(x-15,y+1,30,6,y%3?'#614f3c':'#594433');
    rect(x-12,y+1,24,1,'#93724e');
    if(y%24===-2||y%24===6)rect(x-side*31-3,y,7,10,'#57432d')
   }
   for(let i=-3;i<=3;i++){
    grove('dead',side*382,i*154,4,54,.9);
    if(i%2===0)add('bunker',side*233,i*159,1.25);
    add('stakes',side*54,i*128+32,.6)
   }
  }
 }
}
let shelters=[],breaches=[],earthScars=[];
function fieldSites(){
 shelters=props.filter(p=>['barn','keep','tower','bunker','manor','mill','chapel'].includes(p.k));
 for(const s of shelters){s.life=s.k==='keep'?420:160;s.lit=s.occupant=0}
 breaches=[];earthScars=[]
}
function terrainGuard(u){
 if(biome===13&&Math.abs(Math.abs(u.x)-trenchX(u.y))<29)return true;
 if(u.inBrush||u.roof?.life>0)return true;
 if(earthScars.length)for(const s of earthScars)if((u.x-s.x)**2+(u.y-s.y)**2<19**2)return true;
 return false
}
function ford(u,v){
 if(u===hero||u.air||!v||u.crossing)return;
 const dx=u.x-riverX(u.y),X=v.x-riverX(v.y);
 if(Math.sign(dx)===Math.sign(X)||Math.abs(dx)>265||Math.abs(dx)<75&&Math.abs(X)<75)return;
 const y=bridges.reduce((a,b)=>Math.abs(b-u.y)<Math.abs(a-u.y)?b:a);
 const lane=y+((u.id%5)-2)*11;
 if(Math.abs(u.y-y)<29&&Math.abs(dx)<112)return [Math.sign(X),clamp((lane-u.y)*.08,-.5,.5)];
 const tx=riverX(y)+Math.sign(dx)*94;
 const r=Math.hypot(tx-u.x,lane-u.y)||1;
 return [(tx-u.x)/r,(lane-u.y)/r]
}
function shellTerrain(x,y){
 if(earthScars.length===45)earthScars.shift();
 earthScars.push({x,y});
 if(biome===10&&Math.abs(x-gateX)<59&&wallBand(y)){
  let b=breaches.find(a=>Math.abs(a.y-y)<38);
  if(!b){b={y,hits:0};breaches.push(b)}
  if(++b.hits===2){smoke(gateX,y,18,33,9,'#c09774');message('Keep wall breached')}
 }
 for(const s of shelters)if(s.life>0&&(x-s.x)**2+(y-s.y)**2<78**2){
  s.life-=70;s.lit=elapsed+7
 }
}
function earthStep(){
 if(!shelters.length)return;
 for(const s of shelters){
  s.occupant=0;
  if(s.lit>elapsed&&!(s.tick>elapsed)){
   s.tick=elapsed+.8;s.life=Math.max(0,s.life-5);
   smoke(s.x,s.y,2,24,4,'#473931');
   for(const b of shelters)if(!b.lit&&(b.x-s.x)**2+(b.y-s.y)**2<121**2)b.lit=elapsed+6;
   for(const a of units)if(a.hp>0&&a.roof===s){
    a.pressure+=11;a.hp=Math.max(1,a.hp-5)
   }
  }
 }
 for(const a of units)if(a.hp>0){
  a.roof=null;
  if(!coverable(a.k))continue;
  for(const b of shelters)if(b.life>0&&Math.abs(a.x-b.x)<39*b.size&&Math.abs(a.y-b.y+10)<33*b.size){
   a.roof=b;b.occupant|=1<<a.t;break
  }
 }
}
function earthArt(){
 for(const b of shelters){
  const [x,y,z]=toScreen(b.x,b.y);
  if(b.life<=0){ellipse(x,y,42*z,24*z,'#30251d98');for(let j=0;j<17;j++){g.fillStyle=j%2?'#5e5247':'#897460';g.fillRect(x+Math.sin(j*6.9)*30*z,y+Math.cos(j*4)*17*z,10*z,6*z)}}
  if(b.occupant)ellipse(x,y,39*z*b.size,26*z*b.size,b.occupant===3?gold:colors[b.occupant-1],true);
  if(b.lit>elapsed)for(let j=-1;j<=1;j++)firelight(g,x+j*17*z,y-12*z,z*1.6,elapsed*1000,j+3)
 }
}
function twilight(){
 if(demo||!playing||!settings.sky)return;
 const t=clamp((elapsed-13)/44,0,1);
 if(t>0){
  g.fillStyle='rgba(16,20,59,'+t*.31+')';g.fillRect(0,0,W,H);
  if((biome===12||biome===13)&&t<.87)for(let i=0;i<90*t;i++){
   const x=(i*107+elapsed*54)%W,y=(i*77+elapsed*325)%H;line(x,y,x+3,y+13,'#d7ecff63',1)
  }
 }
}
