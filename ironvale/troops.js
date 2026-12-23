'use strict';
function canvas(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c}
// Attack clocks count down to contact. The same clock drives the weapon and damage.
const windTime=[.25,.22,.46,.34,.33,.79,.24,.49],returnTime=[.32,.28,.33,.52,.42,.63,.36,.44];
const pose={rest:0,hit:1,guard:2,raise:3,recover:4,ready:5,swing:6,load:7,ram:8,kick:9,bash:10,duck:11,flinch:12,fallen:13,breathe:14,jab:15,pull:16,charge:17,settle:18};
function stance(u,clock){
 if(u.dead)return pose.fallen;
 if(u.air>0||u.stun>0)return pose.flinch;
 if(u.action>0)return u.k===5?pose.duck:u.actionKind;
 if(u.block||u.brace>0)return u.shield?pose.guard:pose.duck;
 if(u.swing>0){
  if(u.close)return pose.pull;
  let t=u.swing/windTime[u.k];
  return t>.72?pose.raise:t>.28?pose.ready:pose.swing
 }
 if(u.attack>0){
  if(u.close)return pose.jab;
  let t=u.attack/returnTime[u.k];
  return t>.68?pose.hit:t>.29?pose.recover:pose.settle
 }
 if(u.hit>0)return pose.flinch;
 if(u.k===6&&u.momentum>28)return pose.charge;
 if((u.k===4||u.k===3)&&u.cd>0&&u.reload){
  const r=u.cd/u.reload;
  if(r>.2)return r>.64?pose.load:r>.42?pose.ram:pose.load
 }
 if(u.k===2&&u.cd>0&&u.cd<.65&&u.reload)return pose.load;
 if(u.cover)return pose.duck;
 return !u.walk&&Math.sin(u.id*27+clock*.003)>.62?pose.breathe:pose.rest
}
// Sprite cache uses one-pixel limbs and integer poses. Moving feet are tied to distance.
const cache=new Map();
function sprite(k,t,frame,state,variant=0,broken=false){
 const rider=k===6,titan=k===5,axe=k===7,shield=k===0&&!broken;
 if(!rider&&state!==pose.rest&&state!==pose.guard&&state!==pose.charge)frame=-1;
 const key=((((k*2+t)*19+state)*10+frame+1)*3+variant)*2+Number(broken);
 if(cache.has(key))return cache.get(key);
 if(cache.size>=760)cache.delete(cache.keys().next().value);
 const c=canvas(100,74),p=c.getContext('2d');cache.set(key,c);p.translate(36,71);
 function box(x,y,w,h,col){p.fillStyle=col;p.fillRect(Math.round(x),Math.round(y),w,h)}
 function stroke(x,y,X,Y,w,col){
  let n=Math.max(1,Math.ceil(Math.max(Math.abs(X-x),Math.abs(Y-y))));
  for(let i=0;i<=n;i++)box(x+(X-x)*i/n-(w>>1),y+(Y-y)*i/n-(w>>1),w,w,col)
 }
 function limb(x,y,X,Y,w,col){stroke(x,y,X,Y,w+2,ink);stroke(x,y,X,Y,w,col)}
 const shirt=cloth[t],shade=dark[t],trim=colors[t],boot='#55382b',leather='#99582b',
 skin=['#ffca91','#dfa071','#ad7153'][variant],iron=titan?'#63758d':'#a5b6c1',light=titan?'#d8e0df':'#fff4d9',shadow='#475365';
 const phase=Math.max(0,frame)/8,cycle=phase*Math.PI*2;
 const hit=state===pose.hit,wind=state===pose.ready,low=state===pose.duck,block=state===pose.guard;
 function keyframe(rest,raise,ready,swing,impact,follow,settle){
  switch(state){
   case pose.raise:return raise;case pose.ready:return ready;case pose.swing:return swing;
   case pose.hit:return impact;case pose.recover:return follow;case pose.settle:return settle;
   default:return rest
  }
 }
 const gait=frame>=0,lean=state===pose.flinch?-4:state===pose.kick?-3:state===pose.bash?6:low?4:
   keyframe(gait?3:1,0,-2,2,k===4?-1:5,4,2);
 let bounce=gait?Math.round(1.6*Math.cos(2*cycle)):state===pose.breathe?1:0;
 function horse(){
  const coat=['#b26439','#858083','#ebd6ae'][variant],hind=['#753d2e','#47474e','#9c8668'][variant];
  let lift=gait?Math.round(1.7*Math.sin(cycle)):0,base=-22+lift;
  function hoof(front,far){
   let off=(phase+(front?.46:0)+(far?.13:0))%1;
   let x=front?12:-13,y=base+1;
   let hoof=x+(gait?Math.cos(off*6.28)*11:(far?-5:3)),h=gait?Math.max(0,Math.sin(off*6.28))*7:0;
   let knee=(x+hoof)/2+(front?4:-4),ky=-11-h*.6;
   limb(x,y,knee,ky,5,far?hind:coat);limb(knee,ky,hoof,-3-h,3,far?hind:coat);
   box(hoof-2,-4-h,6,4,ink);box(hoof-1,-4-h,3,1,light)
  }
  hoof(true,true);hoof(false,true);
  limb(-15,base-2,-26,base+3+lift,4,'#40302c');stroke(-21,base,-31,base+5+lift,2,'#35232a');
  limb(-13,base,12,base,14,coat);stroke(-12,base+5,11,base+5,3,hind);
  hoof(false,false);hoof(true,false);
  limb(12,base-1,19,base-15,8,coat);
  limb(18,base-15,28,base-10+lift,6,coat);box(26,base-11+lift,5,4,hind);
  stroke(19,base-16,20,base-22,2,ink);stroke(17,base-15,12,base-8,3,ink);
  box(22,base-16,2,2,ink);stroke(25,base-15,23,base-10,1,gold);
  stroke(25,base-10,4,base-5,1,boot);
  box(-12,base-9,21,13,ink);box(-11,base-8,19,11,shade);box(-10,base-8,17,9,shirt);
  box(-10,base+1,18,1,gold);box(-11,base-9,21,3,boot);
  p.translate(0,base+7);bounce=0
 }
 if(rider)horse();
 const hip=-17+bounce+(low?7:state===pose.recover?3:block?2:0);
 const a=lean,b=hip-(titan?12:10);
 function leg(front){
  const off=(phase+(front?0:.5))%1;
  let foot=gait?8-32*Math.min(off,1-off):(front?1:-1)*(wind||hit||block?7:4);
  let lift=gait&&off>.5?Math.round(6*Math.sin((off-.5)*6.28)):0;
  let knee=foot*.5+2+lift,ky=-10-lift*.5;
  if(low){knee=front?7:-1;ky=front?-9:-3;foot=front?7:-9}
  if(rider){knee=6;ky=-11;foot=0;lift=2}
  if(front&&state===pose.kick){foot=17;knee=9;ky=-21;lift=15}
  if(!front&&state===pose.fallen){foot=-5;knee=-7;ky=-10}
  const pants=!front?'#42353a':titan?shadow:k===4?'#e4dbbd':k===2?'#7b6453':'#a98b68';
  limb(0,hip,knee,ky,4,pants);limb(knee,ky,foot,-3-lift,3,titan?iron:boot);
  box(foot-2,-5-lift,5,5,ink);box(foot-2,-3-lift,8,3,ink);box(foot-1,-4-lift,4,3,titan?iron:boot);
  if(front){box(knee-2,ky-1,4,2,k<2||rider||titan?iron:shirt);box(foot-1,-5-lift,4,1,leather)}
 }
 leg(false);leg(true);
 if(k===0||titan||rider||axe){
  let end=-(gait?15:10)-variant,tail=hip+(gait?Math.round(Math.sin(cycle)*2):4);
  limb(a-3,b,end,tail,4,shade);stroke(a-4,b,end-1,tail-1,2,shirt);
  stroke(a-5,b,end-3,tail+1,1,trim)
 }
 const steel=k<=1||titan||rider;
 limb(0,hip-2,a,b,7,steel?iron:shirt);stroke(a-3,b,-3,hip-2,2,steel?shadow:shade);
 if(steel){
  for(let i=0;i<3;i++){let cx=a*(1-i*.29);box(cx-1,b+i*3,5,1,light);box(cx-1,b+i*3+2,5,1,shadow)}
 }else{stroke(a-2,b-1,3,hip-2,2,k===4?'#faf1d2':leather);box(-2,hip-3,5,3,boot)}
 box(-5,hip-2,11,6,ink);box(-4,hip,9,3,shirt);box(-4,hip,3,3,shade);box(2,hip-2,2,2,gold);
 let x=a+1,y=b-10;
 box(x-4,y+1,9,9,ink);box(x-3,y+1,7,8,skin);box(x+2,y+4,4,3,ink);box(x+2,y+4,3,2,skin);
 box(x+2,y+4,1,2,ink);box(x-3,y+3,2,6,boot);
 if(variant===1||axe){box(x,y+7,4,4,boot);box(x-1,y+5,2,5,boot);box(x+1,y+8,2,1,skin)}
 if(k===3||k===4){
  box(x-5,y-3,10,7,ink);box(x-4,y-2,8,5,shade);box(x-4,y-2,8,2,shirt);
  box(x+1,y,2,2,gold);box(x+2,y+2,5,2,ink);
  if(k===4){box(x-5,y-6,10,4,ink);box(x-4,y-5,8,3,shade);box(x-5,y-3,9,1,trim);box(x-6,y-5,2,4,gold)}
 }else if(k===2||axe){
  limb(x-5,y+5,x-2,y+1,6,axe?boot:shirt);box(x-4,y-1,8,5,ink);box(x-4,y,7,3,shirt);
  box(x-2,y,4,1,trim);box(x-6,y+3,4,7,shade);box(x-4,y+8,8,2,shirt);
  if(axe){box(x-4,y-4,5,4,boot);stroke(x-4,y+1,x-10,y+6,2,shirt)}
 }else{
  if(k===0||rider){
   let tip=x-9-variant-(gait?3:0);
   limb(x,y-2,x-5,y-5,2,shirt);limb(x-5,y-5,tip,y-3+bounce,2,shade);
   stroke(x-5,y-6,tip,y-4+bounce,1,trim)
  }
  box(x-5,y,10,5,ink);box(x-3,y-2,6,3,ink);box(x-5,y+2,3,7,ink);
  box(x-4,y+1,8,3,iron);box(x-2,y-1,4,3,iron);box(x,y,2,2,light);
  box(x-4,y+3,8,1,titan||rider?gold:shade);box(x-4,y+4,2,4,iron);
  if(k===1){box(x-6,y+3,13,2,ink);box(x-5,y+3,11,1,light);box(x+2,y+5,1,1,ink)}
  if(titan||rider){
   box(x-5,y+4,10,6,ink);box(x,y+5,4,1,titan?'#ffdb76':trim);box(x-3,y+7,6,2,iron);
   if(titan)for(let i of [-1,1])limb(x+4*i,y+1,x+6*i,y-4,1,gold)
  }
 }
 function arm(ex,ey,dx,dy){
  let w=titan?5:3,col=steel?iron:shirt;
  limb(a,b,ex,ey,w,col);limb(ex,ey,dx,dy,w,titan?iron:skin);stroke(a,b,ex,ey,w,col);
  box(a-3,b-2,6,5,shirt);box(a-3,b-2,6,1,trim);box(dx-2,dy-1,4,3,titan?iron:boot);
  if(titan){box(a-5,b-3,10,6,shade);box(a-5,b-3,10,2,gold)}
 }
 if(state===pose.fallen&&k!==3&&k!==5){arm(2,b+4,7,b+7);return c}
 if(k===0){
  const angle=keyframe(-1.06,-1.8,-2.53,-1.05,-.05,.73,-.26);
  let dx=keyframe(9,3,-5,8,17,14,11),dy=b+keyframe(5,-4,-8,-7,0,6,6);
  arm(dx-6,dy+2,dx,dy);
  let X=Math.cos(angle),Y=Math.sin(angle);
  limb(dx,dy,dx+15*X,dy+15*Y,2,'#e6edf2');stroke(dx,dy,dx+14*X,dy+14*Y,1,light);
  limb(dx-3*Y,dy+3*X,dx+3*Y,dy-3*X,1,gold);
  let sx=state===pose.bash?20:block?13:hit?2:wind?11:10,sy=b-(block?5:1);
  arm(a+1,b+6,sx,b+4);
  if(shield){
   for(let i=-6;i<=6;i++){
    let h=Math.round(Math.abs(i)*.74);
    box(sx+i,sy,1,20-h,ink);if(Math.abs(i)<6)box(sx+i,sy+1,1,17-h,gold);
    if(Math.abs(i)<5)box(sx+i,sy+2,1,15-h,i<0?shade:shirt)
   }
   stroke(sx-4,sy+8,sx,sy+4,1,trim);stroke(sx,sy+4,sx+4,sy+8,1,trim);
   box(sx-1,sy+7,3,3,'#fff4ad');box(sx,sy+9,1,5,gold)
  }
 }else if(k===1||rider){
  let reach=keyframe(0,-3,-6,1,9,6,2),tip=b+(state===pose.charge?4:keyframe(gait?-5:-12,-6,1,0,1,4,-2))+variant;
  let len=rider?45:31;
  if(rider)tip+=5;
  arm(6,b+1,12+reach,b+2);limb(-11+reach,b+6,len+reach,tip,1,'#d79a5b');
  limb(len+reach,tip,len+reach+5,tip,2,light);arm(-2,b+6,6+reach,b+4);
  if(rider){box(len+reach-4,tip+1,4,8,shirt);box(len+reach-4,tip+1,4,2,trim)}
 }else if(state===pose.pull||state===pose.jab){
  let dx=state===pose.jab?16:2;
  arm(dx-5,b+6,dx,b+1);
  if(k===4){limb(dx-13,b+3,dx+5,b,2,boot);limb(dx+5,b,dx+17,b-1,1,iron)}
  else limb(dx,b+1,dx+10,b-4,2,light)
 }else if(k===2){
  limb(-8,b-4,-5,hip,3,boot);
  for(let j=0;j<3;j++)stroke(-11+j*2,b-10+j,-8+j,b-3,1,'#ffe3a3');
  let pull=keyframe(8,5,-3,-4,13,11,10),end=keyframe(12,13,14,14,15,14,13);
  arm(7,b+1,end-1,b);
  stroke(10,b-11,pull,b,1,light);stroke(10,b+11,pull,b,1,light);
  limb(10,b-11,end,b,1,'#d29c55');limb(end,b,10,b+11,1,'#d29c55');
  if(state===pose.load)arm(-7,b+2,-9,b-6);
  else{arm(pull-6,b+3,pull,b);if(wind||state===pose.swing||state===pose.raise)limb(pull,b,19,b,1,'#eee1bb')}
 }else if(k===4){
  let load=state===pose.load||state===pose.ram,dx=load?8:hit?-5:0,dy=load?12:0;
  let X=load?14:26+dx,Y=load?b-14:b+keyframe(-8,-4,-2,-1,-7,-9,-8);
  arm(7,b+4,load?10:13+dx,b);limb(dx-2,b+dy,(dx+X)/2,(b+dy+Y)/2,3,leather);
  limb((dx+X)/2,(b+dy+Y)/2,X,Y,2,shadow);stroke((dx+X)/2,(b+dy+Y)/2-1,X,Y-1,1,iron);
  if(load){let tip=state===pose.ram?Y-1:Y-9;limb(X,tip,X,Y+4,1,iron);arm(5,b-6,X,tip+3)}
  else arm(1,b+5,6+dx,b)
 }else if(titan||axe){
  const theta=keyframe(-1,-1.68,-2.27,-1.28,-.08,.65,-.4);
  const dx=keyframe(10,6,-2,10,14,12,11),dy=b+keyframe(1,-8,-11,-9,0,6,4);
  let X=Math.cos(theta),Y=Math.sin(theta),len=titan?16:17;
  let tx=dx+X*len,ty=dy+Y*len;
  arm(a-4,b+6,dx-7*X,dy-7*Y);
  limb(dx-13*X,dy-13*Y,tx,ty,2,leather);
  arm(dx-5,dy+4,dx,dy);
  if(titan){
   limb(tx-6*Y,ty+6*X,tx+6*Y,ty-6*X,9,iron);
   for(let i of [-4,4])stroke(tx-i*Y-4*X,ty+i*X-4*Y,tx-i*Y+4*X,ty+i*X+4*Y,2,gold);
   box(tx-2,ty-2,5,5,shade);box(tx-1,ty-1,3,3,trim)
  }else{
   for(let i=-3;i<7;i++){
    let w=i<0?3:4+Math.floor(i*.5);
    stroke(tx-i*Y-w*X,ty+i*X-w*Y,tx-i*Y+w*X,ty+i*X+w*Y,2,ink)
   }
   for(let i=-2;i<6;i++){
    let w=i<0?2:3+Math.floor(i*.5);
    stroke(tx-i*Y-w*X,ty+i*X-w*Y,tx-i*Y+w*X,ty+i*X+w*Y,1,i>3?light:iron)
   }
   box(tx-1,ty-1,3,3,gold)
  }
 }else{
  let r=hit?-5:state===pose.recover?-3:0;
  arm(4,b+5,11,b+8);limb(2,-3,18,-10,3,boot);
  if(state===pose.ram||state===pose.load){
   let push=state===pose.ram?12:0;
   limb(4+push,b+6,32+push,b+4,1,leather);arm(4,b,11+push,b+6)
  }
  limb(8,-12,30+r,-16,6,'#424345');stroke(7,-14,30+r,-18,1,'#a99a79');
  box(28+r,-21,4,10,ink);box(29+r,-20,2,8,'#867153');
  for(let i=0;i<3;i++){p.fillStyle=[ink,'#bd9256','#563c26'][i];p.beginPath();p.arc(14,-8,8-i*1.7,0,7);p.fill()}
  for(let i=0;i<6;i++)stroke(14,-8,14+5*Math.cos(i*1.047+cycle/3),-8+5*Math.sin(i*1.047+cycle/3),1,gold);
  box(12,-10,4,4,ink)
 }
 return c
}
