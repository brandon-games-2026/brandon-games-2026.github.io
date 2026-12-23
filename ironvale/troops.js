function canvas(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c}
// Pixel figures face east. Coordinates are relative to the planted foot.
const cache=new Map();
function sprite(k,t,frame,pose,variant=0,broken=false){
 const key=[k,t,frame,pose,variant,broken].join();
 if(cache.has(key))return cache.get(key);
 const c=canvas(92,66),p=c.getContext('2d');
 p.translate(31,63);
 const box=(x,y,w,h,color)=>{p.fillStyle=color;p.fillRect(Math.round(x),Math.round(y),w,h)};
 function stroke(x,y,X,Y,w,col){
  let n=Math.max(1,Math.ceil(Math.max(Math.abs(X-x),Math.abs(Y-y))));
  for(let i=0;i<=n;i++)box(x+(X-x)*i/n-(w>>1),y+(Y-y)*i/n-(w>>1),w,w,col)
 }
 function limb(x,y,X,Y,w,col){
  stroke(x,y,X,Y,w+2,ink);stroke(x,y,X,Y,w,col)
 }
 const titan=k===5,steel=k<2||titan,shirt=cloth[t],shade=dark[t],trim=colors[t],boot='#563629',
 skin=['#f1b77e','#ce895d','#985738'][variant],metal=titan?'#536175':'#9baeb2',light=titan?'#acbfd3':'#f6edda';
 const hit=pose===1,guard=pose===2,wind=pose===3,follow=pose===4;
 const angle=frame*Math.PI/4, stride=frame<0?0:Math.sin(angle),bob=frame<0?0:Math.round(Math.abs(stride)*2);
 const lean=wind?-2:hit?5:follow?3:guard?0:frame<0?1:2;
 const hip=-17+bob+(guard||follow?2:0),b=hip-(titan?11:10),a=lean;
 function leg(f){
  let foot=frame<0?f*(wind||hit?7:4):Math.round(f*stride*8),
  lift=frame<0?0:Math.round(5*Math.max(0,-f*Math.cos(angle))),knee=Math.round(foot*.48+2+lift);
  let pants=f<0?'#493f43':titan?'#4e5360':k>=3?'#c7b9a0':'#867566';
  limb(0,hip,knee,-9-lift/2,4,pants);limb(knee,-9-lift/2,foot,-3-lift,3,titan?metal:boot);
  box(foot-2,-5-lift,5,5,ink);box(foot-2,-3-lift,8,3,ink);box(foot-1,-4-lift,3,3,titan?metal:boot);box(foot+2,-2-lift,3,1,titan?metal:boot);
  if(f>0)box(knee-2,-10-lift/2,4,2,steel?metal:shirt)
 }
 leg(-1);leg(1);
 if(k===0||titan){
  let end=-9-(frame>=0?4:0);
  limb(a-2,b-1,end,hip+2,4,shade);stroke(a-3,b-1,end-2,hip+1,2,shirt);
 }
 limb(0,hip-2,lean,b,7,steel?metal:shirt);
 stroke(lean-3,b, -3,hip-2,2,steel?'#505660':shade);
 if(steel){
  for(let j=0;j<3;j++){
   let x=lean*(1-j*.29);box(x-1,b+j*3,5,1,light);box(x-1,b+1+j*3,5,1,metal);
   box(x-1,b+2+j*3,5,1,'#596474')
  }
 }else{stroke(a-2,b-1,3,hip-2,1,'#ffe8bb');box(-2,hip-3,5,3,'#795438')}
 box(-5,hip-2,11,6,ink);box(-4,hip,9,3,shirt);box(-4,hip,3,3,shade);box(2,hip-2,2,2,gold);
 let x=lean+1,y=b-10;
 box(x-4,y+1,8,9,ink);box(x-3,y+1,6,8,skin);box(x+1,y+4,4,3,ink);box(x+1,y+4,3,2,skin);
 box(x+2,y+4,1,1,ink);box(x-3,y+3,2,6,boot);
 if(variant===1){box(x,y+7,4,3,'#53332c');box(x-1,y+5,2,4,'#53332c')}
 if(k===3||k===4){
  box(x-5,y-3,10,7,ink);box(x-4,y-2,8,5,shade);box(x-4,y-2,8,1,trim);box(x+1,y,2,2,gold);box(x+2,y+2,5,2,ink);
  if(k===4){box(x-5,y-5,10,3,ink);box(x-4,y-4,8,2,shade);box(x-5,y-3,2,4,shirt)}
 }else if(k===2){
  limb(x-5,y+5,x-2,y+1,6,shirt);box(x-4,y-1,8,5,ink);box(x-4,y,7,3,shirt);box(x-2,y,4,1,trim);
  box(x-6,y+3,4,7,shade);box(x-4,y+8,8,2,shirt)
 }else{
  if(k===0){
   limb(x-1,y-3,x-6,y-4,2,shirt);stroke(x-6,y-5,x-9,y-1,2,ink);stroke(x-6,y-4,x-9,y-1,1,trim);
  }
  box(x-5,y,10,5,ink);box(x-3,y-2,6,3,ink);box(x-5,y+2,3,7,ink);
  box(x-4,y+1,8,3,metal);box(x-2,y-1,4,3,metal);box(x,y,2,2,light);box(x-4,y+3,8,1,titan?gold:shade);
  box(x-4,y+4,2,4,metal);
  if(k===1){box(x-6,y+3,12,2,ink);box(x-5,y+3,10,1,light);box(x+2,y+5,1,1,ink)}
  if(titan){
   box(x-5,y+4,10,6,ink);box(x,y+5,4,1,'#ffdb76');box(x-3,y+7,6,2,metal);
   for(let i of [-1,1])limb(x+4*i,y+1,x+6*i,y-4,1,gold)
  }
 }
 function arm(ex,ey,dx,dy){
  let w=titan?5:3,col=steel?metal:shirt;
  limb(a,b,ex,ey,w,col);limb(ex,ey,dx,dy,w,titan?metal:skin);
  stroke(a,b,ex,ey,w,col);box(a-3,b-2,6,5,shirt);box(a-3,b-2,6,1,trim);
  box(dx-2,dy-1,4,3,titan?metal:boot);
  if(titan){box(a-5,b-3,10,6,shade);box(a-5,b-3,10,2,gold)}
 }
 if(k===0){
  let dx=wind?-4:hit?18:follow?14:8,dy=b+(wind?-7:hit?0:follow?6:4);
  let tx=dx+(wind?-9:hit?14:follow?12:8),ty=dy+(wind?-9:hit?-1:follow?5:-12);
  arm(wind?-8:a+5,wind?b-1:b+4,dx,dy);limb(dx,dy,tx,ty,2,'#dfe9ed');
  limb(dx-2,dy+(wind?2:-2),dx+2,dy+(wind?-2:2),1,gold);
  let sx=guard?13:hit?2:wind?10:9,sy=b-(guard?5:1);
  arm(a+1,b+6,sx,b+4);
  if(!broken){
  for(let i=0;i<13;i++){
   let h=Math.round(Math.abs(i-6)*.74),xx=sx+i-6;
   box(xx,sy,1,20-h,ink);if(i>0&&i<12)box(xx,sy+1,1,17-h,gold);
   if(i>1&&i<11)box(xx,sy+2,1,15-h,i<6?shade:shirt)
  }
  stroke(sx-4,sy+8,sx,sy+4,1,trim);stroke(sx,sy+4,sx+4,sy+8,1,trim);
  box(sx-1,sy+7,3,3,'#fff4ad');box(sx,sy+9,1,5,gold)
  }
 }else if(k===1){
  let reach=wind?-6:hit?10:follow?5:0,tip=b+(hit?0:wind?-2:-8)+variant*2;
  arm(6,b+1,10+reach,b+2);limb(-11+reach,b+6,30+reach,tip,1,'#c89159');
  limb(30+reach,tip,35+reach,tip-1,2,'#d3d5cd');arm(-1,b+6,6+reach,b+3);
 }else if(k===2){
  limb(-8,b-4,-5,hip,3,boot);stroke(-9,b-8,-7,b-3,1,'#ffd999');
  arm(7,b,13,b);let pull=wind?-2:hit?14:9;
  stroke(10,b-11,pull,b,1,'#f4dba9');stroke(10,b+11,pull,b,1,'#f4dba9');
  limb(10,b-11,15,b,1,'#c28b50');limb(15,b,10,b+11,1,'#c28b50');
  arm(wind?-8:-3,b+3,pull,b);if(wind)limb(-2,b,18,b,1,'#dad4b6')
 }else if(k===4){
  let r=hit?-3:0,tip=b-(hit?5:wind?1:6);
  arm(9,b+3,14+r,b-1);limb(-2,b+1,14+r,b-2,2,'#965334');limb(14+r,b-2,27+r,tip,1,metal);arm(0,b+5,6+r,b)
 }else if(titan){
  let X=wind?-5:hit?23:follow?21:19,Y=wind?-52:hit?-7:follow?-10:-39;
  arm(wind?-9:3,wind?-38:b+6,wind?-2:9,wind?-41:b+5);
  limb(4,b+11,X,Y,2,'#b67437');arm(wind?6:8,wind?-31:b+8,wind?0:12,wind?-36:hit||follow?-16:-29);
  box(X-7,Y-6,15,13,ink);box(X-6,Y-5,13,11,metal);box(X-6,Y-5,13,2,light);
  for(let i of [-4,4])box(X+i,Y-5,2,11,gold);box(X-1,Y-1,3,3,trim);
 }else{
  arm(5,b+6,10,b+7);limb(2,-3,18,-10,3,boot);let r=hit?-4:0;
  limb(8,-12,30+r,-16,6,'#424345');stroke(7,-14,30+r,-18,1,'#888789');
  box(28+r,-21,4,10,ink);box(29+r,-20,2,8,'#575858');
  for(let i=0;i<3;i++){p.fillStyle=[ink,'#bd9256','#563c26'][i];p.beginPath();p.arc(14,-8,8-i*1.7,0,7);p.fill()}
  for(let i=0;i<6;i++)stroke(14,-8,Math.round(14+5*Math.cos(i*1.047)),Math.round(-8+5*Math.sin(i*1.047)),1,gold);
  box(12,-10,4,4,ink)
 }
 cache.set(key,c);return c
}
