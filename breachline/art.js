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
const trim={scatter:'#fca66b',rail:'#60ccff',laser:'#fe486e',bow:'#ffcc68',flame:'#ff7040',bomb:'#bccd94',arc:'#65e9ff'}
function tower(type,level,a,recoil=0){
 const accent=trim[type],dark='#101717'
 oval(2,4,16,14,'#19191383')
 oct(0,1,13,'#323832','#151916',1.4)
 oct(0,-.5,12,'#687164','#a2a797',.8)
 for(let side of [-1,1]){
 box(side*11-1.8,-6,3.6,12,1,'#313733',dark,.8)
 for(let i=-4;i<=4;i+=4)line([side*11-1,i,side*11+1,i],'#808775',1)
 }
 oval(0,0,10.3,10.3,'#202520','#101611',.9)
 local(0,0,1,()=>{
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
 for(let j=0;j<level;j++)box((j-(level-1)/2)*4-1.5,10,3,2,0,'#fff2bb')
}
function cargo(x,y,w,h,col,ang=0){
 local(x,y,1,()=>{
 box(3,4,w,h,.4,'#20190fb0')
 box(0,0,w,h,.6,col,'#2c2921',.8)
 for(let i=2;i<w-1;i+=2)line([i,1,i,h-1],'#12191e66',.9)
 line([0,h,0,0,w,0],'#ffe9b977',.7)
 },ang)
}
function base(){
 for(let i of [-1,1]){
 for(let j=0;j<10;j++){
 let x=211+i*(38+j*14)
 box(x-6,549,14,12,1,'#4b5049','#25241f',1)
 box(x-6,547,13,7,1,'#8f9384','#2b3131',1)
 line([x-4,548,x+4,548],'#d2c8a7',1)
 }
 for(let j=0;j<3;j++)cargo(205+i*74+j*4,566+j*10,21,9,['#8b5539','#8c8c75','#455658'][j])
 oct(210+i*31,548,13,'#5e6b68','#24231c')
 oct(210+i*31,548,9,'#323d3e','#b9baa0')
 for(let j=0;j<5;j++)line([204+i*31,544+j*2,216+i*31,544+j*2],'#171f21',1)
 line([202+i*31,538,218+i*31,538],'#38e4d2',1.8)
 }
 box(190,535,40,55,0,'#514f43','#222b26')
 for(let j=0;j<8;j++)line([191+j*5,541,195+j*5,536],j%2?'#ffd462':'#151b1b',3)
 for(let j=0;j<6;j++)line([192,545+j*2.5,228,545+j*2.5],'#282923',1.4)
 oct(210,570,21,'#232b2b','#121919')
 oct(210,568,18,'#73827e','#bdbda7')
 oct(210,568,13,'#273335','#384343')
 oct(210,568,10,'#183c41','#49ded3')
 line([205,570,210,564,215,570],'#74fff2',2)
}
// The cliffs follow the navigation polygons. A chamfer distance map gives
// them broken ledges without changing the walkable area.
function terrain(colors){
 const w=1800,h=1400,bg=canvas(w,h)
 c=bg.getContext('2d',{willReadFrequently:true});c.scale(2,2);c.translate(240,50)
 roads(0)
 const data=c.getImageData(0,0,w,h),rgba=data.data
 const rock=new Uint8Array(w*h),depth=new Uint8Array(w*h).fill(100)
 for(let i=0;i<rock.length;i++)rock[i]=rgba[i*4+3]<128?1:0
 for(let i=w+1;i<rock.length-w-1;i++){
 if(rock[i]!==rock[i-1]||rock[i]!==rock[i-w]||rock[i]!==rock[i+1]||rock[i]!==rock[i+w])depth[i]=0
 else depth[i]=Math.min(depth[i-1]+3,depth[i-w]+3,depth[i-w-1]+4,depth[i-w+1]+4,100)
 }
 for(let i=rock.length-w-2;i>w;i--){
 depth[i]=Math.min(depth[i],depth[i+1]+3,depth[i+w]+3,depth[i+w+1]+4,depth[i+w-1]+4)
 }
 // Sample a periodic texture so the noise is computed once at startup.
 const n=new Float32Array(512*512),fine=n.slice(),broad=n.slice()
 for(let i=0;i<n.length;i++)n[i]=rand()-.5
 function noise(x,y,s){
 let u=x/s,v=y/s,i=u|0,j=v|0,k=512/s-1
 u-=i;v-=j
 let a=i&k,b=(i+1)&k,l=(j&k)*512,m=((j+1)&k)*512
 return (n[l+a]*(1-u)+n[l+b]*u)*(1-v)+(n[m+a]*(1-u)+n[m+b]*u)*v
 }
 for(let y=0,i=0;y<512;y++)for(let x=0;x<512;x++,i++){
 fine[i]=n[i]*16+noise(x,y,4)*21+noise(x,y,8)*33+noise(x,y,16)*24
 broad[i]=noise(x+67,y,32)*22+noise(x,y,64)*28+noise(x,y,128)*31
 }
 const [sand,earth,cap,face,seam]=colors||[[179,160,104],[157,131,78],[108,62,28],[75,38,19],[55,30,21]]
 for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
 let j=(x&511)+((y&511)<<9),f=fine[j],b=broad[j]
 let distance=depth[i]/6,edge=distance+Math.min(1,distance*.36)*(b*.11+f*.052)
 let tone,light=f*.74+b*.52
 if(rock[i]){
 let sun=depth[i+w*2+1]>depth[i-w*2-1]
 tone=cap
 if(distance<.65)tone=seam
 else if(edge<3.8){
 tone=face
 light+=sun?44:-10
 if(edge<1.3)light-=12
 if(edge>2.9)light+=sun?21:10
 }else if(edge<5.2)light+=sun?21:12
 else if(edge<8.5)light+=7
 else if(edge<9.1)light-=15
 else if(edge<10.3)light+=10
 else light+=b>.5?4:-4
 }else{
 const shade=depth[i-w*3-3]<depth[i]
 tone=edge<3?earth:sand
 light=f*1.13+b*.66
 if(distance<.5)light-=52
 else if(shade&&edge<6)light-=75-10*edge
 else if(edge<8)light-=9
 }
 let k=i*4
 rgba[k]=tone[0]+light;rgba[k+1]=tone[1]+light*.94;rgba[k+2]=tone[2]+light*.75;rgba[k+3]=255
 }
 c.putImageData(data,0,0)
 // Flat chipped stone, with a shaded side and a sunlit bevel.
 function slab(x,y,r){
 let a=r*(.5+rand()*.44),b=r*(.65+rand()*.35)
 path([x-r,y,x+a,y-b*.4,x+r+1,y+b*.7,x+a,y+b*1.2,x-a,y+b],'#36201793')
 path([x-r,y,x-a,y-b*.72,x+a*.65,y-b,x+r,y+b*.26,x+a*.42,y+b*.7,x-a,y+b*.55],'#874f31','#57301e',.55)
 path([x-r,y,x-a,y-b*.72,x+a*.65,y-b,x+r,y+b*.26,x-a*.6,y+b*.18],'#aa6941')
 line([x-r,y,x-a,y-b*.72,x+a*.65,y-b],'#da935b',.6)
 }
 for(let j=0;j<960;j++){
 let x=rand()*900-240,y=rand()*680-42
 let idx=((x+240)*2|0)+((y+50)*2|0)*w
 if(!rock[idx]||depth[idx]<43||colors&&j%3)continue
 let r=1+rand()**2*4
 slab(x,y,r)
 for(let a=0;a<6;a++)slab(x+(rand()-.5)*r*5,y+(rand()-.5)*r*4,.35+rand()*r*.51)
 }
 for(let j=0;j<8300;j++){
 let x=rand()*420,y=rand()*532,idx=((x+240)*2|0)+((y+50)*2|0)*w
 if(rock[idx]||depth[idx]>38&&rand()>.12)continue
 let s=.22+rand()**3*1.25
 oval(x,y,s,s*.72,'#60412a68')
 oval(x-.15,y-.28,s*.8,s*.44,'#f2d48a90')
 }
 // Faded tread marks into the checkpoint and field stores near the gate.
 for(let side of [-1,1]){
 for(let j=0;j<27;j++){
 let x=210+side*(13+j*j*.05),y=534-j*2.7
 line([x-2,y,x+2,y-.5*side],'#66503640',1.3)
 }
 for(let j=0;j<6;j++){
 let x=210+side*46
 line([x,501+j*6,x,504+j*6],'#ffefbe99',1.5)
 }
 }
 for(let [x,y] of [[51,507],[335,482],[355,496],[110,495],[296,514]]){
 cargo(x,y,15,7,'#59422c',.1);cargo(x+4,y+9,14,6,'#707054',.1)
 }
 base()
 c=ctx;return bg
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
function icons(){
 document.querySelectorAll('i[data-art]').forEach(el=>{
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
