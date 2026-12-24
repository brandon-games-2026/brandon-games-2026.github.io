const $=id=>document.getElementById(id), field=$('field'),ctx=field.getContext('2d')
let c=ctx,seed=179,rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const ink='#242032',br='#562f23',tau=Math.PI*2
function canvas(w,h){let a=document.createElement('canvas');a.width=w;a.height=h;return a}
function paint(fill,line,w=2){
 c.lineJoin=c.lineCap='round'
 if(fill){c.fillStyle=fill;c.fill()}
 if(line){c.lineWidth=w;c.strokeStyle=line;c.stroke()}
}
function oval(x,y,w,h,f,l,d){c.beginPath();c.ellipse(x,y,w,h,0,0,tau);paint(f,l,d)}
function box(x,y,w,h,r,f,l,d){c.beginPath();c.roundRect(x,y,w,h,r);paint(f,l,d)}
function path(a,f,l,w){
 c.beginPath();c.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)c.lineTo(a[i],a[i+1])
 if(f)c.closePath();paint(f,l,w)
}
function line(a,l,w=2){path(a,null,l,w)}
function local(x,y,s,fn,angle=0){c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s);fn();c.restore()}

// A broad northern inlet splits into a central race and two longer flanks.
// Staggered cuts open into a second fork just above the checkpoint.
let perimeter=[73,-100,348,-100,348,42,394,88,394,170,371,193,327,193,299,221,299,254,337,292,378,292,399,313,399,388,371,416,334,416,305,445,305,478,277,506,277,555,139,555,139,510,109,480,109,450,78,419,44,419,21,396,21,339,43,317,86,317,120,283,120,230,92,202,51,202,26,177,26,98,73,51]
let mesas=[
 [92,103,110,85,169,85,186,102,186,164,165,185,154,185,142,173,142,148,106,148,92,134],
 [237,113,257,93,311,93,325,107,325,139,312,152,273,152,263,162,263,191,250,204,237,191],
 [60,132,70,122,76,122,76,155,90,169,115,169,136,190,136,204,126,204,102,180,72,180,60,168],
 [347,114,359,126,359,152,343,168,309,168,286,191,278,191,278,175,298,155,330,155,347,138],
 [192,191,204,179,209,179,220,190,220,266,236,282,236,299,218,299,192,273],
 [145,239,161,223,172,223,172,277,159,290,145,290],
 [242,232,256,218,275,218,275,262,290,277,290,289,269,289,242,262],
 [110,341,144,307,173,307,194,328,194,366,175,385,152,385,138,371,138,359,110,359],
 [222,333,237,318,291,318,304,331,304,347,280,347,267,360,267,387,247,407,222,407],
 [59,354,80,333,95,333,95,378,124,407,146,407,146,431,127,431,98,402,76,402,59,385],
 [330,319,355,319,368,332,368,370,348,390,315,390,274,431,254,431,254,421,307,368,333,368,344,357,344,345,330,331],
 [174,417,187,404,197,404,207,414,207,461,227,481,227,490,207,490,174,457]
]
function roads(extra){
 c.fillStyle='#fff';path(perimeter,'white')
 if(extra<0)path(perimeter,null,'#0000',1)
 c.globalCompositeOperation='destination-out'
 if(extra<0)line(perimeter,'white',-extra)
 for(let m of mesas)path(m,'white',extra<0?'white':null,-extra)
 c.globalCompositeOperation='source-over'
}
function oct(x,y,r,f,b,w=1){
 let k=r*.47
 path([x-k,y-r,x+k,y-r,x+r,y-k,x+r,y+k,x+k,y+r,x-k,y+r,x-r,y+k,x-r,y-k],f,b,w)
}
// Different mount profiles stay identifiable at battle scale.
const trim={frost:'#76fffa',saw:'#ff9f21',pod:'#ff8256',scatter:'#fca66b',rail:'#60ccff',laser:'#fe486e',bow:'#ffcc68',flame:'#ff7040',bomb:'#bccd94',arc:'#65e9ff'}
// The cradle stays planted. Only the barrel assembly slides on its rails.
function scoutHead(b,kick,state){
 const {path:role,mk,color}=b,dark='#091321',steel='#708694',light='#d5ebec'
 const heat=state?.heat||0,heavy=mk>=3,elite=mk===5
 const warm=heat>.82?'#fff3ab':color
 const coil=(state?.volley||0)%3
 for(const s of [-1,1]){
  if(heavy){
   path([s*5,7,s*14,6,s*16,-4,s*12,-11,s*6,-9],dark,dark,2)
   path([s*8,4,s*13,3,s*14,-4,s*11,-10,s*7,-8],steel)
   line([s*13,1,s*14,-4,s*11,-9],color,2)
   if(elite)line([s*9,6,s*13,5],light,1.7)
  }
 }
 if(role==='rapid'){
  for(const s of [-1,1]){
   const x=s*4.1,y=(state?.side||0)*s>0?kick:0,h=heavy?26:23
   box(x-3,-h+y,6,h,1,dark,dark,1)
   line([x-1,-h+1+y,x-1,-7+y],light,1.7)
   line([x+1,-h+1+y,x+1,-7+y],steel,1.3)
   box(x-3.1,-h+y,6.2,5,1,'#354253',dark,1.2)
   line([x-2,-h+3+y,x+2,-h+3+y],warm,1.6)
   if(elite)line([x-2,-h+6+y,x+2,-h+6+y],warm,1.4)
   box(s*9-3,-8,6,15,2,'#704621',dark,1.5)
   for(let i=0;i<5;i++)line([s*7,-6+2.6*i,s*11,-6+2.6*i],i<heat*5?'#fff5be':'#ffb138',1.6)
  }
 }else if(role==='spike'){
  const h=heavy?31:28
  path([0,-h-1+kick,6,-11,4,2,-4,2,-6,-11],'#102c43',dark,2)
  line([0,-h+kick,0,-5],coil===2?'#fff':color,2.1)
  for(const s of [-1,1]){
   path([s*2,-h+kick,s*5,-h+4+kick,s*6,-6,s*2,-6],steel,dark,1.15)
   line([s*3,-h+4+kick,s*4,-10],light,1)
   for(let i=0;i<(elite?5:3);i++)line([s*3,-11-i*3,s*6,-12-i*3],color,1.5)
   path([s*4,-6,s*10,-15,s*10,5,s*5,9],'#245372',dark,1.4)
   line([s*9,-10,s*9,1],coil>= (s>0?2:1)?'#edffff':color,2)
  }
 }else if(role==='shell'){
  box(-6,-20+kick,12,17,2,'#bf502e',dark,1.7)
  box(-8,-20+kick,16,7,2,'#364651',dark,1.8)
  oval(0,-19+kick,7.2,2.8,'#180f19','#e0eddd',1.1)
  line([-6,-14+kick,6,-14+kick],color,2.2)
  if(elite)line([-6,-10+kick,6,-10+kick],light,1.5)
  for(const s of [-1,1]){
   box(s*9-3.5,-9,7,17,2,'#6d3021',dark,1.5)
   for(let j=0;j<3;j++)oval(s*9,-5+5*j,2.5,2.5,'#ff7036','#ffcd86',.9)
  }
 }else{
  box(-2.8,-20+kick,5.6,18,1,'#536a76',dark,1.4)
  line([-1,-19+kick,-1,-5],light,1.3)
  box(-3.8,-20+kick,7.6,4,1,dark)
  line([-2.5,-18+kick,2.5,-18+kick],color,1.5)
  box(4,-7,4,10,1,'#b98b4e',dark,1.3)
  line([-7,-5,-7,-13],dark,1.4)
  oval(-7,-13,1.3,1.3,'#ff7356')
 }
 const body=role==='shell'?'#b9492d':role==='rapid'?'#ac6e20':role==='spike'?'#246882':'#546a72'
 path([-7,-4,-4,-8,4,-8,7,-4,7,5,4,9,-4,9,-7,5],body,dark,1.6)
 line([-6,2,-6,-4,-3,-7,3,-7],light,1.25)
 box(-4.5,-4,9,8,2,dark)
 if(role==='spike'){
  path([0,-4,3,0,0,4,-3,0],coil===2?'white':color)
 }else{
  for(let y of [-2,1])line([-2.5,y,2.5,y],warm,1.4)
 }
 line([-3,6,3,6],color,2)
 if(elite)line([-3,9,0,11,3,9],color,1.8)
}
function tower(type,level,a,recoil=0,build=null,state=null){
 const accent=build?.color||trim[type],dark='#101717'
 oval(2,4,16,14,'#19191383')
 oct(0,1,13,'#323832','#151916',1.4)
 oct(0,-.5,12,'#687164','#a2a797',.8)
 for(let side of [-1,1]){
 box(side*11-1.8,-6,3.6,12,1,'#313733',dark,.8)
 for(let i=-4;i<=4;i+=4)line([side*11-1,i,side*11+1,i],'#808775',1)
 }
 oval(0,0,10.3,10.3,'#202520','#101611',.9)
 local(0,0,1,()=>{
 if(build)return scoutHead(build,recoil,state)
 c.translate(0,recoil)
 if(type==='bow'){
 for(let side of [-1,1]){
 let x=side*3.1
 box(x-1.6,-22,3.2,18,.6,'#505b56',dark,1)
 line([x-.65,-21,x-.65,-9],'#c8d0c4',.8)
 box(x-2,-23,4,5,.5,'#232928',dark,.7)
 line([x-1.4,-21,x+1.4,-21],'#778381',.8)
 box(side*7-2,-6,4,12,1,'#485149',dark,1)
 for(let j=-4;j<=4;j+=2)line([side*7-1.3,j,side*7+1.3,j],accent,1.15)
 }
 }else if(type==='frost'){
 for(let i of [-1,1]){
  path([i*3,-6,i*6,-21,i*10,-18,i*9,5,i*4,6],'#395d76',dark,1)
  for(let j=0;j<4;j++)line([i*6,-7-j*3,i*9,-7-j*3],accent,1.5)
 }
 oval(0,-13,6,6,'#278bc6','#122d4b',1.5)
 path([0,-20,4,-13,0,-6,-4,-13],accent,'#f7ffff',1)
 line([0,-16,0,-12],'#fff',2)
 }else if(type==='pod'){
 for(let i of [-1,1]){
  box(i*6-5,-16,10,23,1,'#687269',dark,1.2)
  box(i*6-4,-15,8,17,1,'#292e31',dark,1)
  for(let j=0;j<3;j++){
   oval(i*6,-12+j*5.3,2.9,2.8,'#a04422','#d7dcba',.7)
   oval(i*6-.6,-13+j*5.3,1.6,1.6,accent)
  }
  line([i*3,4,i*9,4],accent,2)
 }
 }else if(type==='saw'){
 for(let i of [-1,1]){
  box(i*8-2,-15,4,19,1,'#595c5e',dark,1)
  line([i*8,-13,i*8,-5],accent,2)
 }
 let pts=[]
 for(let j=0;j<20;j++){
  let a=j*tau/20,r=j%2?10:6
  pts.push(Math.cos(a)*r,Math.sin(a)*r-13)
 }
 path(pts,'#f0e7d7',dark,1)
 oval(0,-13,5,5,'#303741',accent,2)
 oval(0,-13,1.8,1.8,'#b9cbd5')
 }else if(type==='rail'){
 path([-8,4,-8,-9,-5,-15,5,-15,8,-9,8,4],'#314051',dark,1)
 for(let i of [-1,1]){
 let x=i*3.2
 box(x-1.6,-27,3.2,24,.6,'#7c939a',dark,1)
 line([x,-25,x,-7],'#d7f6ff',.8)
 box(x-2.3,-27,4.6,4,.4,'#202b33',dark,.6)
 for(let j=0;j<4;j++)line([i*2,-9-j*3,i*5,-9-j*3],accent,1.4)
 }
 line([0,-24,0,-6],accent,1.6)
 }else if(type==='laser'){
 box(-4,-19,8,14,1,'#323d4d',dark,1)
 for(let i of [-1,1]){
 path([i*4,-11,i*10,-7,i*10,5,i*6,9,i*4,4],'#aaafbc',dark,1)
 line([i*7,-6,i*7,1],accent,2)
 }
 oval(0,-16,6,5,'#731e4a',dark,1.3)
 oval(0,-16,4,3,accent);oval(0,-16,2,1.7,'#fff3fc')
 }else if(type==='scatter'){
 for(let i of [-1,1]){
 box(i*9-2,-5,4,13,1,'#976142',dark,1)
 for(let y=-3;y<=5;y+=3)line([i*8,y,i*10,y],accent,1.4)
 }
 for(let j=-1;j<=1;j++){
 let x=j*5
 box(x-2.4,-16,4.8,14,.8,'#6b645b',dark,1)
 line([x,-16,x,-8],'#c2b6a4',1.4)
 box(x-2.5,-18,5,4,.5,'#20211d',dark,.6)
 }
 box(-8,-12,16,2.5,.6,accent,dark,.9)
 }else if(type==='flame'){
 for(let side of [-1,1]){
 let x=side*7.2
 box(x-2.6,-6,5.2,15,2.5,'#b43b19',dark,1)
 line([x-1,-4,x-1,7],'#ff9a46',1.2)
 for(let j of [-3,5])line([x-2.4,j,x+2.4,j],'#363e36',1.5)
 line([x,-6,x,-10,0,-12],'#242623',2)
 }
 box(-2.6,-18,5.2,15,1,'#9f8670',dark,1)
 path([-3,-14,-4,-20,4,-20,3,-14],'#322f26',dark,1)
 line([-2,-19,2,-19],'#ffa141',1.6)
 }else if(type==='bomb'){
 path([-8,6,-8,-8,-5,-12,5,-12,8,-8,8,6],'#636f47',dark,1)
 box(-5,-17,10,16,1.5,'#778168',dark,1)
 line([-3,-15,-3,-7],'#c6cda5',1.6)
 box(-6,-19,12,6,1,'#3b4137',dark,1)
 line([-5,-15,5,-15],accent,1.6)
 oval(0,-18,4.6,2.4,'#171c18','#8d977a',1)
 }else{
 for(let i of [-1,1]){
 let x=i*6
 box(x-2.4,-14,4.8,19,1,'#345069',dark,1)
 for(let j=-12;j<2;j+=3)line([x-2.4,j,x+2.4,j],accent,1.3)
 oval(x,-15,2.5,2.5,'#c1fcff','#1f4350',1)
 }
 line([-6,-15,-1,-12,1,-16,6,-15],'#c3ffff',1)
 }
 oct(0,1,6,type==='arc'?'#334456':'#515c50',dark,1.1)
 line([-5,2,-5,-2,-2,-5,3,-5],'#c4c6ab',1)
 for(let j=0;j<3;j++)line([-3,j*1.6-1,3,j*1.6-1],'#171d1a',1)
 line([-3,5,3,5],accent,1.6)
 },a)
 let marks=build?build.mk:level
 for(let j=0;j<marks;j++)box((j-(marks-1)/2)*4-1.5,10,3,2,0,build?accent:'#fff2bb')

}
function cargo(x,y,w,h,col,ang=0){
 local(x,y,1,()=>{
 box(3,4,w,h,.4,'#20190fb0')
 box(0,0,w,h,.6,col,'#2c2921',.8)
 for(let i=2;i<w-1;i+=2)line([i,1,i,h-1],'#12191e66',.9)
 line([0,h,0,0,w,0],'#ffe9b977',.7)
 },ang)
}
// Bake the landscape once per operation. Only the weather and signal lights
// are dynamic. The outlines and the placement mask share the same source.
const biomes=[
 // road, shoulder, turf, shadow, cliff, ledge, rim, accent
 ['#e2bd81','#b68851','#719744','#293b2b','#62553a','#a18554','#afc754','#3c713b'],
 ['#c9e4eb','#8ab5d3','#e2f5fc','#173452','#326088','#56a6bf','#faffff','#86c5e8'],
 ['#d6a56c','#ab6940','#925b3c','#281e24','#583833','#b0613b','#fca65b','#63372e'],
 ['#ada0a3','#78616a','#493949','#241926','#342837','#704151','#b76854','#271f30'],
 ['#efc281','#c7864c','#c66a3e','#4e2926','#813724','#b44a25','#ffa853','#a34127']
]
let climate=0
function terrain(id){
 climate=id
 const forest=id===0,ice=id===1,mine=id===2,lava=id===3,desert=id===4
 const [sand,edge,top,shade,wall,stripe,rim,dark]=biomes[id]
 const bg=canvas(1800,1400)
 c=bg.getContext('2d',{willReadFrequently:true});c.scale(2,2);c.translate(240,50)
 let pick=a=>a[Math.floor(rand()*a.length)]
 const lane=new Path2D(),land=new Path2D()
 for(let a of [perimeter,...mesas]){
  lane.moveTo(a[0],a[1])
  for(let i=0;i<a.length;i+=2){
   let x=a[i],y=a[i+1],u=a[(i+2)%a.length]-x,v=a[(i+3)%a.length]-y
   let d=Math.hypot(u,v)
   for(let t=4;t<d-2;t+=3+rand()*5){
    let f=mine?0:(rand()-.5)*(forest?5:3)
    lane.lineTo(x+(u*t-v*f)/d,y+(v*t+u*f)/d)
   }
   lane.lineTo(x+u,y+v)
  }
  lane.closePath()
 }
 land.rect(-270,-150,960,850);land.addPath(lane)
 function glow(x,y,r,col){
  let g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00')
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
 }
 function fillLand(x,y,color){
  c.save();c.translate(x,y);c.fillStyle=color;c.fill(land,'evenodd');c.restore()
 }
 function outline(p,col,w){
  c.strokeStyle=col;c.lineWidth=w;c.lineJoin='round';c.stroke(p)
 }
 // Windblown streaks and mineral patches laid down at several scales.
 function texture(count,amount){
  for(let i=0;i<count;i++){
   let x=rand()*900-240,y=rand()*700-50,r=.4+rand()**5*amount
   let h=r*(.22+rand()*.46)
   path([x-r,y,x-.4*r,y-h,x+r,y-h*.46,x+r*.34,y+h*.44,x-r*.7,y+h*.5],
    pick(['#fff9c80d','#27173309','#ffecae12','#190d240b']))
  }
 }
 c.fillStyle=sand;c.fillRect(-240,-50,900,700)
 outline(lane,edge+'50',44);outline(lane,edge+'89',17)
 texture(8500,20)
 // Convoy trails. Offset the wheels along the normal of a smoothed curve.
 function tracks(points){
  let p=new Path2D();p.moveTo(points[0],points[1])
  for(let i=2;i<points.length-2;i+=2)p.quadraticCurveTo(points[i],points[i+1],(points[i]+points[i+2])/2,(points[i+1]+points[i+3])/2)
  p.lineTo(...points.slice(-2))
  let s=canvas(900,1200),g=s.getContext('2d')
  g.scale(2,2);g.lineJoin='round';g.strokeStyle=ice?'#ffffff':'#683d2b'
  g.lineWidth=20;g.stroke(p)
  g.globalCompositeOperation='destination-out';g.lineWidth=13;g.stroke(p)
  g.globalAlpha=.45;g.lineWidth=21;g.setLineDash([1,2]);g.stroke(p)
  c.globalAlpha=ice?.47:.18;c.drawImage(s,0,0,450,600);c.globalAlpha=1
  s.width=s.height=1
 }
 c.save();c.clip(lane,'evenodd')
 if(forest)tracks([292,-8,334,144,276,168,86,156,97,331,296,323,262,388,193,454,208,548])
 else if(mine)tracks([148,-5,148,65,357,67,372,200,56,226,63,323,366,307,337,383,190,482,213,550])
 else for(let s of [-1,1]){
  let trail=ice?[72,0,170,140,155,185,44,263,143,380,75,428,0,484]:
   lava?[10,0,165,89,160,177,40,248,165,334,150,395,4,465]:
   [20,0,0,146,78,204,89,238,0,317,0,392,28,446]
  tracks(trail.map((v,i)=>i%2?v:210+v*s).concat(210+s*6,552))
 }
 for(let i=0;i<2500;i++){
  let x=rand()*420,y=rand()*530,s=.22+rand()**4*1.6
  oval(x,y,s,.63*s,'#38253529')
  if(s>1)line([x-s,y-.5,x,y-.9],'#fff6c187',.72)
 }
 if(ice||lava||mine)for(let i=0;i<85;i++){
  let x=rand()*420,y=rand()*540,a=rand()*tau,p=[x,y]
  for(let j=0;j<7;j++){
   a+=(rand()-.5)*2
   x+=Math.cos(a)*rand()*10;y+=Math.sin(a)*rand()*10;p.push(x,y)
   if(j===4)line([x,y,x+3,y+6,x+1,y+11],'#231a3828',.6)
  }
  line(p,ice?'#28569143':'#37182b45',.77);line(p.map((v,i)=>v+(i%2)),'#ffffff60',.6)
 }
 c.restore()
 // Broken rock faces, cast shadows and turf lips.
 fillLand(7,12,'#1b0d2814');fillLand(5,10,'#1b0d2826');fillLand(4,8,'#16092436')
 fillLand(1,5,shade);outline(lane,shade,5)
 fillLand(0,3,wall);fillLand(0,1,stripe);fillLand(0,0,wall)
 for(let a of [perimeter,...mesas])for(let i=0;i<a.length;i+=2){
  let x=a[i],y=a[i+1],u=a[(i+2)%a.length]-x,v=a[(i+3)%a.length]-y,d=Math.hypot(u,v)
  for(let t=0;t<d;){
   let b=Math.min(d,t+3+rand()*10),X=x+t*u/d,Y=y+t*v/d,U=x+b*u/d,V=y+b*v/d
   path([X,Y,U,V,U+1,V+4,X+2,Y+5],pick([shade+'95',stripe,wall,shade+'55']))
   line([X,Y,X+1,Y+4],shade,.62)
   t=b
  }
 }
 fillLand(0,-2,rim);fillLand(0,-3,top)
 c.save();c.translate(0,-3);c.clip(land,'evenodd');c.translate(0,3)
 for(let i=0;i<540;i++)glow(rand()*900-240,rand()*700-50,rand()*62+13,pick([dark+'78',rim+'5e',dark+'87']))
 texture(12500,15)
 if(lava||ice||desert){
  for(let i=0;i<38;i++){
   let x=rand()*900-240,y=rand()*700-50,p=[x,y],a=rand()*tau
   for(let j=0;j<16;j++){x+=Math.cos(a)*16;y+=Math.sin(a)*16;a+=rand()*1.64-.82;p.push(x,y)}
   let r=1+rand()*4
   line(p,ice?'#ffffff88':lava?'#f3351348':'#ffb95585',r*3)
   line(p,lava?'#ff4400':ice?'#5db5dc':'#85372580',r)
   line(p,lava?'#ffcd43':ice?'#3987b0':'#8d382556',r*.42)
   if(lava)for(let j=0;j<p.length;j+=6)glow(p[j],p[j+1],17,'#ff540070')
  }
 }
 c.restore()
 function rock(x,y,r){
  let a=rand()*.4+.44,h=r*(.54+rand()*.48),l=forest?'#878067':stripe,f=forest?'#c6b98c':ice?'#b3e7ed':rim
  oval(x+r*.4,y+h*.5,r*1.2,h*.68,'#180d2255')
  path([x-r,y,x-a*r,y-h,x+.61*r,y-h*.85,x+r,y,x+.6*r,y+h*.74,x-.5*r,y+.7*h],wall,shade,.6)
  path([x-r,y,x-.6*r,y-h,x+r*.6,y-h*.85,x+r,y,x+.32*r,y+h*.32,x-r*.6,y+h*.19],l)
  path([x-r,y,x-.6*r,y-h,x+r*.6,y-h*.85,x+r*.27,y-h*.14,x-.53*r,y+h*.07],f)
  path([x+.61*r,y-h*.85,x+r,y,x+.6*r,y+h*.74,x+.28*r,y+h*.22],shade+'85')
 }
 function pine(x,y,r){
  path([x-r*.5,y,x+r*1.8,y+r*1.2,x+2.6*r,y+r,x+.4*r,y-r],'#14203940')
  oval(x,y,r*.88,r*.5,'#101f29a1')
  let n=rand()>.55
  for(let i=0;i<4;i++){
   let h=y-(.26+i*.51)*r,w=r*(1-.175*i)
   for(let j=0;j<2;j++){
    let Y=h-j*w*.22,k=w*(1-j*.12)
    let mid=ice?j?'#d9fcff':'#38617a':j?n?'#4e923e':'#2e7341':'#183e30'
    path([x-k,Y,x,Y-1.61*w,x+k,Y,x+k*.7,Y,x+k*.48,Y+k*.34,x+.2*k,Y+k*.24,x-.12*k,Y+k*.47,x-k*.61,Y+.25*k],mid)
    path([x,Y-1.61*w,x+k,Y,x+k*.52,Y-.11*k,x+k*.48,Y+k*.34,x-.18*k,Y+.25*k],ice?'#5a8bb964':'#0a322773')
    if(j)path([x-k,Y,x,Y-1.61*w,x-.16*k,Y-.58*k,x-.62*k,Y-.16*k,x-.42*k,Y-.16*k],ice?'#fff':n?'#a4ca54':'#7cb14a')
   }
  }
 }
 function cactus(x,y,r){
  oval(x+.36*r,y,r,.31*r,'#582b2380')
  for(let [col,w] of [['#1d4535',.56],['#528243',.41],['#bad061',.13]]){
   let X=x+(w-.56)*r*.32
   line([X,y,X,y-2.54*r],col,r*w)
   for(let j of [-1,1])line([X,y-r*(1+j*.22),X+r*.69*j,y-r*(1.3+j*.22),X+r*.69*j,y-r*(1.88+j*.22)],col,r*w*.81)
  }
 }
 let props=[]
 for(let i=0;i<4100;i++){
  let x=rand()*900-240,y=rand()*700-50
  if(roadAt(x,y))continue
  let r=rand()**2
  let tall=(forest||ice||desert)&&i<(forest?1300:ice?670:270)
  let size=tall?(desert?3:6)+r*6:1.3+r*(lava?14:desert?9:6)
  if([1,-1].some(s=>roadAt(x+s*size*.78,y)||roadAt(x,y+s*size)))continue
  props.push([x,y,size,tall?desert?cactus:pine:rock])
 }
 props.sort((a,b)=>a[1]-b[1])
 for(let [x,y,r,draw] of props){
  draw(x,y,r)
  if(forest||desert)for(let j=0;j<6;j++){
   let X=x-r+rand()*2*r,Y=y+rand()*r
   line([X,Y,X+rand()*3-1,Y-1-rand()*3],pick([rim,dark,forest?'#d9ce68':'#ffc165']),.98)
  }
 }
 // Survey pads, relay towers, heat exchangers and mine infrastructure.
 function pad(x,y,r){
  oct(x+4,y+6,r+1,'#100e236b')
  oct(x,y+3,r,'#222530','#172021')
  oct(x,y,r,'#5a6765','#acaf99')
  oct(x,y,r*.81,'#39494a','#242a2c')
  for(let i=-1;i<=1;i++)line([x-r*.55,y+i*r*.33,x+r*.55,y+i*r*.33],'#889189',.5)
 }
 function relay(x,y,s){
  local(x,y,s,()=>{
   pad(0,0,17)
   path([-10,4,27,22,6,-6],'#0e192799')
   for(let i of [-1,1]){
    line([i*19,7,0,-31],'#13191b',.85)
    line([i*9,3,0,-47],'#1f2b30',3)
    for(let j=0;j<6;j++){
     let w=(6-j)*1.47,Y=-8*j
     line([w*i,Y,-(w-1.47)*i,Y-8],j%2?'#ce4c2e':'#f4e8c7',1)
     line([w*i,Y,(w-1.47)*i,Y-8],j%2?'#ff6e45':'#fff3d3',1.7)
    }
   }
   for(let y of [-18,-32]){
    box(-8,y,16,2,1,'#414b48','#1c292d',.8)
    box(-9,y-4,4,9,1,'#d5e0db','#485551',.8);box(5,y-4,4,9,1,'#99aaa6','#304846',.8)
   }
   line([0,-45,0,-57],'#28312a',1.6)
   glow(0,-57,8,'#ff4923ee');oval(0,-57,1.85,1.85,'#ff4b22','#ffe9bc',.9)
  })
 }
 function fan(x,y,s){
  local(x,y,s,()=>{
   pad(0,0,22);oval(0,0,17,17,'#15232c','#ec8f40',2)
   for(let j=0;j<8;j++)local(0,0,1,()=>{
    path([0,0,0,-15,7,-13,4,-4],'#638285')
    line([0,0,0,-15],'#ccd3be',1)
   },j*Math.PI/4)
   oval(0,0,5,5,'#364347','#bab59e',1.5)
  })
 }
 function pipe(x,y,w){
  for(let [dy,size,col] of [[3,10,'#170e20a1'],[0,9,'#3e2c2b'],[0,7,'#ba592e'],[-1,4,'#ff9947'],[-2,1,'#ffda78']])line([x,y+dy,x+w,y+dy],col,size)
  for(let i=0;i<=w;i+=17)box(x+i,y-5,3,10,0,'#697272','#292626',.8)
 }
 function depot(x,y){
  for(let j=0;j<3;j++)cargo(x+j*3,y+j*11,24,10,['#934829','#c88843','#527579'][j],-.12)
 }
 if(forest){
  relay(302,260,1.08);depot(347,235)
  relay(64,455,.86);depot(88,406)
  cargo(174,103,22,8,'#656749');cargo(200,103,22,8,'#b06535')
 }else if(ice){
  pad(206,162,34)
  local(206,145,1,()=>{
   oval(10,25,24,12,'#0a1d3677')
   oct(0,17,14,'#202d3a','#c8e0da',2)
   line([0,18,0,0],'#839b9d',13)
   local(0,0,1,()=>{
    oval(0,5,31,18,'#436384','#23364d',1)
    oval(0,1,31,17,'#90b3c6','#ffffff',2)
    oval(0,0,24,12,'#d9ecf3','#abc6d2',1.2)
    for(let i of [-24,0,24])line([i,4,0,-19],'#50687c',1.6)
    oval(0,-20,4,3,'#ff6d36','#8d4b3e',.8)
   },-.43)
  })
  depot(134,130);relay(193,380,.84);depot(329,484)
 }else if(mine){
  for(let [x,y,w] of [[102,109,116],[128,184,177],[139,304,168],[196,250,160],[20,387,124],[282,498,183]])pipe(x,y,w)
  for(let i of [164,271]){fan(i,183,.52);fan(i+12,303,.56)}
  fan(69,397,1.33);fan(333,499,1.03);depot(103,421);depot(367,453)
 }else if(lava){
  for(let [x,y,r] of [[146,143,30],[265,144,20],[201,267,16],[114,361,12],[294,346,12],[47,473,27],[357,491,20]]){
   for(let j=0;j<13;j++){
    let a=j*tau/13
    rock(x+Math.cos(a)*r,y+Math.sin(a)*r*.82,r*(.21+rand()*.4))
   }
   glow(x,y,r*1.6,'#ff5400ff')
   oval(x,y,r*.73,r*.54,'#d8270e','#ff6a05',2)
   for(let j=0;j<35;j++){
    let a=rand()*tau,s=rand()*r*.58
    oval(x+Math.cos(a)*s,y+Math.sin(a)*s*.72,rand()*r*.2,rand()*r*.15,pick(['#ff8621','#ffcb2b','#ff5100']))
   }
   glow(x,y,r*.6,'#fff767ff')
  }
  relay(97,510,.94)
 }else{
  for(let [x,y,r] of [[138,122,29],[287,123,23],[163,351,23],[247,364,17],[69,486,32],[360,484,29]]){
   for(let i=0;i<5;i++){
    oct(x,y,r,wall,shade)
    oct(x,y-4,r,stripe,'#eb8a40',1.5)
    oct(x,y-5,r*.9,top)
    y-=4;r*=.82
   }
   rock(x,y,r*.57)
  }
  relay(338,501,1.15);depot(30,459)
 }
 for(let i of [-1,1]){
  relay(210+i*314,249,1.5);depot(210+i*275,268)
  for(let j=0;j<5;j++)cargo(210+i*288,441+j*15,36,13,pick(['#455958','#975533','#b79156']),.18)
  for(let j=0;j<2;j++)cargo(210+i*113,485+j*12,25,10,j?'#475459':'#ac7848')
 }
 // Recessed checkpoint with armoured shutters and approach markings.
 for(let i of [-1,1]){
  for(let j=0;j<9;j++){
   let x=210+i*46
   line([x,473+j*6,x,476+j*6],'#fff5ccbb',1.8)
  }
  for(let j=0;j<6;j++){
   let x=210+i*(92+j*23)
   box(x-11,532,22,23,2,'#384142','#161f25')
   box(x-11,531,22,13,2,'#839698','#283633')
   line([x-9,533,x+9,533],'#cedac6',2)
   box(x-5,537,10,5,1,'#434e4c')
  }
 }
 box(150,529,120,79,2,'#374547','#17262c',2)
 for(let j=0;j<11;j++)box(151,532+j*5,118,4,0,'#697672','#253238',.9)
 for(let j=0;j<15;j++)line([151+j*8,535,155+j*8,529],j%2?'#fabc49':'#25231f',5)
 for(let x of [140,279]){
  fan(x,535,.82)
  box(x-9,517,18,3,1,'#62faff','#17333c',1)
  glow(x,518,14,'#3cfff890')
 }
 let shadeEdge=c.createRadialGradient(210,234,126,210,261,384)
 shadeEdge.addColorStop(0,'#08112600');shadeEdge.addColorStop(1,'#090d2070')
 c.fillStyle=shadeEdge;c.fillRect(-240,-50,900,700)
 c=ctx;return bg
}
function weather(now){
 let t=now*.001
 for(let i=0;i<(climate===1?90:30);i++){
  let x=(i*71.82+t*(8+i%19))%500-40,y=(i*137.38+t*(12+i%15))%580-20
  if(climate===3)y=550-y
  if(climate===1||climate===3)oval(x,y,.5+i%3*.33,.75,climate===1?'#ffffffce':'#ffbe52bf')
  else line([x,y,x+(climate?14:2),y+.75],climate?'#fff6c64a':'#fff29398',.85)
 }
}
// Facing is baked into a small atlas. Each moving body still costs only
// one canvas blit, including its shadow, stride, armor and weapon.
const unitSize=[7.05,6.55,8.2,18]
const tile=24,army=canvas(16*tile,21*tile)
function paintSoldier(kind,step){
 let heavy=kind===5||kind===6,boss=kind===6,runner=kind===4
 let skin=['#3f763c','#536e2f','#287043','#4e7142','#786132','#677644','#c45e34'][kind]
 let light=['#548940','#798943','#488650','#74934b','#cb9a41','#6b8350','#ff9f43'][kind]
 let dark='#20331b',size=heavy?1.12:runner?.86:1
 c.scale(size,size)
 // Front is down. Runners lean forward and carry no shield.
 for(let side of [-1,1]){
 let foot=side*step
 oval(side*1.8,foot*2.3,1.55,1.9,'#2b291f')
 oval(side*4,-foot*1.95,1.6,2.08,skin,dark,.6)
 }
 oval(0,-.5,4.35,4.25,skin,dark,.78)
 if(heavy){
 path([-5,-1,-4,-4,0,-5,4,-4,5,-1,3,1,-3,1],boss?'#a33920':'#485440','#212625',.8)
 line([-4,-2,0,-4,4,-2],boss?'#ffc555':'#828760',1.1)
 }else if(kind===1||runner)line([-3,1,2.5,-3],'#614126',1.4)
 oval(0,1.4,2.85,2.7,skin,dark,.7)
 oval(-.5,1,2.05,1.66,light)
 if(!runner){
 let y=-step*1.6
 line([4.6,y-3,5.7,y+3.3],'#33281c',1.05)
 path([4.6,y+2.1,6.9,y+1.1,7,y+4.3,5.2,y+4.1],heavy?'#dce1ce':'#a09e74','#263021',.45)
 }
 if(heavy){
 oval(-4.5,step,2.3,3.2,boss?'#b44421':'#4a5e53','#22281f',.72)
 line([-5.5,step-2,-5.5,step+1.8],'#c3ae7c',.8)
 }
 if(boss)for(let s of [-1,1])path([s*2,2,s*6,5,s*4,.5],'#ffdd9c','#5d281c',.45)
}
{
 let old=c;c=army.getContext('2d')
 for(let k=0;k<7;k++)for(let step=0;step<2;step++)for(let d=0;d<8;d++){
 let x=(d+step*8+.5)*tile,y=(k+.5)*tile
 local(x,y,1.43,()=>{
 oval(.7,1,5.65,5.1,'#141f11a6')
 local(0,0,1,()=>paintSoldier(k,step?1:-1),d*tau/8)
 })
 }
 // A frozen silhouette uses the same poses and alpha edges.
 c.drawImage(army,0,0,army.width,7*tile,0,7*tile,army.width,7*tile)
 c.drawImage(army,0,0,army.width,7*tile,0,14*tile,army.width,7*tile)
 c.globalCompositeOperation='source-atop'
 c.fillStyle='#fffbe9ef';c.fillRect(0,14*tile,army.width,7*tile)
 c.fillStyle='#85ebffe0';c.fillRect(0,7*tile,army.width,7*tile)
 c=old
}
function icons(root=document){
 root.querySelectorAll('i[data-art]').forEach(el=>{
 let t=el.dataset.art
 if(trim[t])el.style.backgroundImage='url('+ (icons[t]??=imageOf(46,46,3,()=>local(-3,5,1.13,()=>tower(t,1,.58))).toDataURL())+')'
 else el.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="'+({
 heart:'M12 2L21 6V13L18 18L12 22L6 18L3 13V6ZM12 7V16M8 11H16',
 coin:'M4 5H20V19H4ZM7 9H17M7 13H12',
 gem:'M12 2L21 7V17L12 22L3 17V7ZM3 7L12 12L21 7M12 12V22',
 forge:'M3 17L12 8M7 20L15 11M2 16L8 22M17 11L13 7L14 3L18 2L16 5L19 8L22 6L21 10Z',
 fire:'M12 2L14 5V9L22 14V16L14 14V19L17 21V22L12 21L7 22V21L10 19V14L2 16V14L10 9V5Z',
 ice:'M12 1V23M1 12H23M4 4L20 20M20 4L4 20M8 3L12 6L16 3M8 21L12 18L16 21',
 crest:'M2 18L12 3L22 18H16L12 12L8 18Z'
 })[t]+'"/></svg>'
 })
}

function imageOf(w,h,s,fn){
 let old=c,a=canvas(w*s,h*s);c=a.getContext('2d');c.scale(s,s);c.translate(w/2,h/2);fn();c=old;return a
}

// Short armored traffic barrier with steel feet and a striped beam.
function drawBarrier(b,number,edge){
 local(b.x,b.y,1,()=>{
  if(edge)box(-24,-10,48,20,6,edge+'30',edge,1.5)
  box(-19,-3,40,10,3,'#291e17a6')
  for(const x of [-15,15]){
   box(x-3,-6,6,13,1,'#36424a','#101e25',1)
   line([x-2,-5,x+2,-5],'#bac3bb',1)
  }
  box(-19,-4,38,9,1.5,'#3e4644','#161c1f',1.3)
  box(-18,-3.6,36,6,1,'#ffbc42')
  for(let x=-17;x<=9;x+=7)path([x,2.5,x+3,2.5,x+7,-3.5,x+4,-3.5],'#242b2d')
  line([-17,-3.6,17,-3.6],'#ffedab',.95)
  for(const x of [-17,17])box(x-1.25,-2.8,2.5,5,1,'#fff7da')
 },b.angle)
 if(number){
  const y=b.y+12+Math.abs(Math.sin(b.angle))*14
  box(b.x-6,y-6,12,12,3,'#1e242b','#ffbd54',.85)
  c.fillStyle='#ffda88';c.font='10px barlow';c.textAlign='center';c.fillText(number,b.x,y+3.5)
 }
}
// Preview the local downhill direction. Congestion can change this at runtime.
function drawFlow(b){
 const {mask,dx,dy}=previewField
 for(let y=b.y-84;y<=b.y+84;y+=21)for(let x=b.x-84;x<=b.x+84;x+=21){
  const r=Math.hypot(x-b.x,y-b.y)
  if(r>85||x<6||x>414||y<6||y>521||railDist(b,x,y)<16)continue
  let j=index(x,y)
  if(!mask[j]||towers.some(t=>Math.hypot(t.x-x,t.y-y)<24))continue
  local(x,y,1,()=>{
   c.globalAlpha=Math.min(1,(99-r)/35)
   const mark=[-6,-1.6,0,-1.6,0,-4.5,6,0,0,4.5,0,1.6,-6,1.6]
   path(mark,'#8fffe6','#093636',1.25)
  },Math.atan2(dy[j],dx[j]))
 }
}
