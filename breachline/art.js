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

// Canyon floor, off-grid mesas and a fortified extraction gate.
const perimeter=[73,-100,348,-100,348,39,391,82,391,170,363,198,309,198,268,240,268,286,302,320,372,320,397,346,397,409,367,440,338,440,282,495,282,555,139,555,139,506,105,472,50,472,24,446,24,343,61,306,118,306,156,268,156,241,122,208,53,208,26,181,26,96,73,49]
const mesas=[
 [120,100,179,100,203,124,203,170,180,193,147,193,101,147,101,119],
 [266,88,301,88,321,108,321,143,299,164,278,164,246,132,246,108],
 [200,226,214,211,228,211,228,273,213,288,200,288],
 [111,358,160,358,190,388,190,442,162,442,141,422,96,422,79,405,79,386],
 [261,370,322,370,335,383,335,400,316,419,283,419,252,450,231,450,231,400]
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
const trim={bow:'#ffcc68',flame:'#ff7040',bomb:'#bccd94',arc:'#65e9ff'}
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
function terrain(){
 const w=1800,h=1400,bg=canvas(w,h)
 c=bg.getContext('2d',{willReadFrequently:true});c.scale(2,2);c.translate(240,50)
 roads(0)
 let data=c.getImageData(0,0,w,h),pixels=data.data
 let rock=new Uint8Array(w*h),n=new Float32Array(w*h)
 for(let i=0;i<n.length;i++)n[i]=rand()-.5
 function noise(x,y,s){
 let u=x/s,v=y/s,i=(u|0)+(v|0)*w
 u%=1;v%=1
 return (n[i]*(1-u)+n[i+1]*u)*(1-v)+(n[i+w]*(1-u)+n[i+w+1]*u)*v
 }
 for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
 let j=i+Math.round(noise(x,y,12)*5)+Math.round(noise(x+41,y,8)*5)*w
 rock[i]=pixels[j*4+3]>120?0:1
 }
 for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
 let k=i*4,high=rock[i],grain=n[i]*18+noise(x,y,4)*17+noise(x,y,13)*23+noise(x,y,44)*27+noise(x,y,127)*40
 let a=high?[87,72,54]:[186,158,108],f=1
 if(high){
 if(!rock[i+w]||!rock[i+1])f=.46
 else if(!rock[i+4*w+2])f=.64
 else if(!rock[i+w*9+3])f=.48
 else if(!rock[i+12*w+5])f=.77
 else if(!rock[i-w]||!rock[i-1])f=1.55
 else if(!rock[i-4*w-2])f=1.25
 else if(!rock[i-8*w-4])f=1.12
 grain+=noise(x+250,y,6)*29
 }else{
 if(rock[i-w]||rock[i-1])f=.41
 else if(rock[i-8*w-4])f=.57
 else if(rock[i-w*13-7])f=.72
 else if(rock[i+w*4]||rock[i+4])f=.86
 }
 for(let j=0;j<3;j++)pixels[k+j]=(a[j]+grain)*f
 pixels[k+3]=255
 }
 c.putImageData(data,0,0)
 for(let j=0;j<17500;j++){
 let x=rand()*900-240,y=rand()*700-50,s=rand()**5*2.1+.22
 if(roadAt(x,y))s*=.43
 oval(x+.6*s,y+.7*s,s,s*.66,'#291e1677')
 oval(x,y,s,s*.66,'#ffdeb838')
 }
 // Broken scrub and rock shadows on the high ground.
 for(let j=0;j<1050;j++){
 let x=rand()*570-75,y=rand()*540
 if(roadAt(x,y))continue
 for(let k=0;k<9;k++){
 let u=x+rand()*13,v=y+rand()*10,r=rand()*2+.4
 oval(u+1,v+1,r*1.2,r,'#28241770')
 oval(u,v,r,r*.9,rand()>.4?'#606039':'#454a31')
 oval(u-.3,v-.55,r*.65,r*.35,'#9f9b5c99')
 }
 }
 for(let j=0;j<380;j++){
 let x=rand()*900-240,y=rand()*690-40
 if(roadAt(x,y))continue
 for(let k=0;k<7;k++){
 let u=x+rand()*16,v=y+rand()*12,s=rand()*3.2
 oct(u+1,v+2,s,'#24181788');oct(u,v,s,'#62553e')
 line([u-s,v,u-s*.5,v-s,u+s*.4,v-s],'#938464',.9)
 }
 }
 for(let [x,y] of [[42,241],[361,284],[135,172],[43,508],[372,481],[102,405],[306,105],[4,40],[382,228]]){
 cargo(x,y,16,7,'#624e3c',.1);cargo(x+4,y+10,14,6,'#6b7263',.1)
 }
 for(let d of [-1,1]){
 for(let j=0;j<6;j++){
 let x=210+d*46
 line([x,501+j*6,x,504+j*6],'#ffefbe99',1.5)
 }
 }
 base()
 c=ctx;return bg
}
function monster(t){
 let color=['#65882a','#b25c28','#39503a','#b23b20'][t]
 oval(1,1.4,4,3,'#1c1713aa')
 oval(0,0,4,3.4,color,'#192111',1.25)
 oval(-.8,-1,2.35,1.8,['#9abd41','#ffae33','#718458','#ff8852'][t])
 line([3,0,4,4],'#231c16',1.2)
}
const sprites=[0,1,2,3].map(t=>imageOf(12,12,2,()=>monster(t)))
function icons(){
 document.querySelectorAll('i[data-art]').forEach(el=>{
 let t=el.dataset.art
 if(['bow','arc','bomb','flame'].includes(t))el.style.backgroundImage='url('+ (icons[t]??=imageOf(46,46,3,()=>local(-2,4,1.13,()=>tower(t,1,.58))).toDataURL())+')'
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
