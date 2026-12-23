'use strict';
function canvas(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c}
// Attack clocks count down to contact. The same clock drives the weapon and damage.
const windTime=[.25,.22,.46,.34,.33,.79,.24,.49],returnTime=[.32,.28,.33,.52,.42,.63,.36,.44];
const pose={rest:0,hit:1,guard:2,raise:3,recover:4,ready:5,swing:6,load:7,ram:8,kick:9,bash:10,duck:11,flinch:12,fallen:13,breathe:14,jab:15,pull:16,charge:17,settle:18,coil:19,drive:20,pass:21,reset:22,plant:23,rise:24};
function stance(u,clock){
 if(u.dead){
  const fall=u.dead/(u.fallTime||.36);
  return !mount(u.k)&&!u.air&&fall<.32?(fall<.14?pose.flinch:pose.rise):pose.fallen
 }
 if(u.gettingUp>elapsed&&!u.air&&u.swing<=0&&u.action<=0)return u.gettingUp-elapsed>.12?pose.rise:pose.duck;
 if(u.crossing)return u.k===41?pose.ready:pose.duck;
 if(u.air>0&&u.vh<0)return pose.rise;
 if(u.air>0||u.stun>0)return pose.flinch;
 if(u.action>0)return u.k===5?pose.duck:u.actionKind;
 if(u.block||u.brace>0&&u.swing<=0&&!(u.attack>returnTime[u.k]*.58))return u.shield?pose.guard:pose.duck;
 if(u.swing>0){
  if(u.close)return pose.pull;
  let t=u.swing/(u.wind||windTime[u.k]);
  return t>.77?pose.raise:t>.59?pose.coil:t>.30?pose.ready:t>.15?pose.drive:pose.swing
 }
 if(u.attack>0){
  if(u.close)return pose.jab;
  let t=u.attack/returnTime[u.k];
  return t>.80?pose.hit:t>.62?pose.pass:t>.39?pose.recover:t>.19?pose.reset:pose.settle
 }
 if(u.hit>.055)return pose.flinch;

 if(u.bumpStart<=elapsed&&u.bumpEnd>elapsed||u.queuedUntil>elapsed){
  if(u.shield)return pose.guard;
  if(braceWeapon(u.k))return pose.plant
 }
 if(u.shield&&u.target?.swing>0&&u.target.target===u&&u.target.swing<.23&&!u.walk)return pose.guard;
 if((u.k===6||u.k===37)&&u.stun<=0&&u.momentum>28)return pose.charge;

 if(([3,4,9,11,12,13,14,15,38].includes(u.k))&&u.cd>0&&u.reload){
  const r=u.cd/u.reload;
  if(r>.2)return r>.64?pose.load:r>.42?pose.ram:pose.load
 }
 if((u.k===2||u.k===28||u.k===36)&&u.cd>0&&u.cd<.65&&u.reload)return pose.load;
 if(u.cover&&braceWeapon(u.k))return pose.plant;
 if(u.cover||u.dug||u.shaken>elapsed)return pose.duck;
 return !u.walk&&Math.sin(u.id*27+clock*.003)>.62?pose.breathe:pose.rest
}
// Sprite cache uses one-pixel limbs and integer poses. Moving feet are tied to distance.
const cache=new Map();
function sprite(k,t,frame,state,variant=0,broken=false,outfit=k,style=0,aim=0,idle=0,rig=false,bare=false,pattern=null,torso=false){
 k=rigOf(k);
 const rider=k===6||k===26||k===36||k===37,titan=k===5,axe=k===7,shield=k===0&&!broken;
 const attackPose=(state>=pose.raise&&state<=pose.swing)||state===pose.hit||(state>=pose.settle&&state<=pose.reset);
 if(!attackPose||![0,7,8,18,19,24,25,31].includes(k))style=0;
 if(attackPose&&!mount(k)&&k!==16&&frame>=0)frame=(frame&4)+1;
 // Keep footfalls moving through reloads and windups with a smaller set of strides.
 if(frame>=0&&!mount(k)&&k!==16&&state!==pose.rest&&state!==pose.guard){
  frame=state===pose.flinch||state===pose.kick||state===pose.bash?-1:frame&6
 }
 if(rig){style=0;aim=0;idle=0}
 if(!attackPose)aim=0;
 const key=(torso?5e10:0)+(pattern?1e14*(1+pattern.dye*5+pattern.sign+(pattern.temper===3?30:0)):0)+(outfit>=48?1e13:0)+(bare?1e12:0)+(idle+(rig?8:0))*1000000000+(((((((k+64*outfit)*2+t)*25+state)*10+frame+1)*3+variant)*2+Number(broken))*2+style)*5+aim+2;
 if(cache.has(key)){
  const hit=cache.get(key);
  if(cache.size>=760){cache.delete(key);cache.set(key,hit)}
  return hit
 }
 if(cache.size>=760)cache.delete(cache.keys().next().value);
 const c=canvas(100,74),p=c.getContext('2d');cache.set(key,c);p.translate(36,71);
 function box(x,y,w,h,col){p.fillStyle=col;p.fillRect(Math.round(x),Math.round(y),w,h)}
 function stroke(x,y,X,Y,w,col){
  let n=Math.max(1,Math.ceil(Math.max(Math.abs(X-x),Math.abs(Y-y))));
  for(let i=0;i<=n;i++)box(x+(X-x)*i/n-(w>>1),y+(Y-y)*i/n-(w>>1),w,w,col)
 }
 function limb(x,y,X,Y,w,col){stroke(x,y,X,Y,w+2,ink);stroke(x,y,X,Y,w,col)}
 const shirt=pattern?fabrics[pattern.dye]:cloth[t],shade=dark[t],trim=colors[t],boot='#55382b',leather='#99582b',
 skin=k===40?'#ab6d42':k===41?'#87ae4f':k===43?'#529579':k===46?'#7c9a9e':k===47?'#ebdaaf':k===42?'#89a05a':k===17?"#a7bc76":k===18?"#7fa054":['#ffca91','#dfa071','#ad7153'][variant],iron=titan?'#63758d':'#a5b6c1',light=titan?'#d8e0df':'#fff4d9',shadow='#475365';
 const phase=(frame<0?idle:frame)/8,cycle=phase*Math.PI*2;
 const guardLift=state===pose.guard?variant-1:0;
 const hit=state===pose.hit,wind=state===pose.ready,low=state===pose.duck,block=state===pose.guard;
 function keyframe(rest,raise,ready,swing,impact,follow,settle){
  switch(state){
   case pose.coil:return raise*.35+ready*.65;
   case pose.drive:return ready*.52+swing*.48;
   case pose.pass:return impact*.57+follow*.43;
   case pose.reset:return follow*.48+settle*.52;
   case pose.raise:return raise;case pose.ready:return ready;case pose.swing:return swing;
   case pose.hit:return impact;case pose.recover:return follow;case pose.settle:return settle;
   default:return rest
  }
 }
 const gait=frame>=0,planted=state===pose.plant, rising=state===pose.rise;
 const heavy=titan||k===23||k===40,shamble=k===17,crouched=k===41||k===43||k===44,fallen=state===pose.fallen;
 const lean=fallen?4:state===pose.flinch?-5:state===pose.kick?-4:state===pose.bash?7:low||planted||rising?5:
   block?2+guardLift:
   keyframe(gait?(crouched?7:shamble?6:heavy?2:3)+Math.round(Math.cos(cycle)*(shamble?3:1)):crouched?5:shamble?4:1,0,titan?-6:-3,2,k===4||k>=11&&k<=14?-2:6,5,2);
 let bounce=gait?Math.round((heavy?.8:1.45)*Math.cos(2*cycle)+(shamble?2*Math.sin(cycle):0)):state===pose.breathe?1:0;
 if(crouched)bounce+=3;
 if(shamble)bounce+=2;
 if(k===42){
  const reach=keyframe(13,10,8,15,24,20,14),rise=keyframe(0,1,2,3,5,2,0);
  for(const i of [-1,1]){
   const wave=gait?Math.sin(cycle)*i:0;
   limb(-5,-7,-14,-6+wave*2,4,shade);limb(-14,-6+wave*2,-21+4*wave,-3,3,boot);
   const hand=reach+wave*7+i*3,h=-3-rise+(gait?Math.min(0,Math.cos(cycle)*i*5):0);
   limb(4,-9-rise,8+wave*5,-5,3,i===1?skin:shade);limb(8+wave*5,-5,hand,h,2,skin);
   for(let j=-1;j<=1;j++)stroke(hand,h+j,hand+3-j*j,h+j-1,1,light)
  }
  limb(-7,-6,5,-10-rise,7,shirt);stroke(-6,-8,5,-12-rise,1,trim);
  for(let j=0;j<4;j++){box(-6+j*2,-9-j-rise*.5,1,4,light);box(-9-j*2,-7+j%2,2,2,shirt)}
  box(5,-19-rise,10,11,ink);box(6,-18-rise,8,8,skin);box(10,-15-rise,5,3,ink);
  box(12,-15-rise,2,2,gold);box(6,-20-rise,5,3,shade);box(11,-10-rise,4,2,light);
  return c
 }
 if(k===15){
  const r=Math.round(keyframe(0,0,0,0,-7,-3,0)),base=low?-2:-4;
  const tread=gait?Math.floor(phase*8):0;
  limb(-17,-7,18,-7,12,'#363536');
  for(let i=-18;i<=18;i+=9){
   box(i-4,-11,8,8,ink);box(i-3,-10,6,6,shadow);box(i-1,-8,2,2,iron);
   box(i+Math.round(Math.cos(cycle)*2),-7+Math.round(Math.sin(cycle)*2),1,1,light)
  }
  for(let i=0;i<10;i++)box(-22+i*4+Math.floor(phase*4),-2,3,1,iron);
  limb(-15,-16,16,-16,10,shade);box(-22,-14,45,5,ink);box(-21,-14,43,3,shirt);
  stroke(-19,-17,16,-19,3,'#737557');stroke(-16,-21,16,-21,1,iron);
  limb(-13,-19,-17,-37,1,shadow);box(-18,-39,3,3,trim);
  limb(1+r,-26,37+r,base-22,4,'#4c5346');box(33+r,base-26,7,8,ink);box(34+r,base-25,5,5,shadow);
  limb(-6+r,-26,8+r,-26,11,shade);box(-11+r,-31,23,4,shirt);box(-9+r,-33,16,3,ink);box(-8+r,-32,12,1,iron);
  box(-3+r,-29,5,5,trim);box(-2+r,-28,3,3,light);box(-20,-17,5,2,gold);
  // Sloped hull, track skirts, cupola and a dished turret with independent recoil.
  for(let i=0;i<5;i++){
   box(-19+i,-15-i,41-i*2,1,i===4?'#c2ae80':i<2?'#645542':'#8d805d');
   box(-11+r+i,-26-i,24-i*2,1,i===4?'#b1a078':'#777458')
  }
  for(let i=-19;i<20;i+=8){
   box(i,-14,7,4,ink);box(i+1,-13,6,3,shade);box(i+1,-13,6,1,shirt);box(i+2,-12,1,1,iron)
  }
  for(let i=0;i<5;i++)box(-17+i*2,-18,1,3,'#403937');
  box(13,-16,6,2,ink);box(14,-16,3,1,'#ffdc92');
  box(-9+r,-33,9,2,shadow);box(-8+r,-32,6,1,light);
  box(-4+r,-30,4,9,trim);box(-6+r,-28,8,4,shirt);box(-3+r,-27,2,2,light);
  stroke(12+r,-28,32+r,-28,1,iron);box(29+r,-29,2,6,boot);
  for(let j=0;j<11;j++)box(-22+j*4+tread%4,-4,2,2,'#756956');
  box(-7+r,-36,10,3,ink);box(-6+r,-35,8,2,shadow);box(-4+r,-35,4,1,trim);
  for(let j=0;j<3;j++)box(2+r+j*2,-24,1,2,ink);
  limb(-19,-16,-21,-21,2,shadow);box(-22,-21,3,1,light);
  if(gait)for(let j=0;j<3;j++)box(-25-j*3,-21-(tread+j*2)%7,4-j,3-j,'#675f56');
  if(state===pose.fallen){box(-9,-28,16,12,'#282322');box(-12,-16,25,5,shadow)}
  return c
 }
 if(k===16||k===22){
  const dragon=k===22,fur=dragon?shade:['#736863','#948574','#574f55'][variant],hide=dragon?shirt:fur;
  let base=(dragon?-26:-13)+bounce+(low?4:0)+(fallen?6:keyframe(0,2,4,0,-2,1,0)),nose=keyframe(18,16,13,18,26,22,19);
  const back=dragon?-19:-13;
  for(let i=0;i<4;i++){
   let j=(i%2?1:-1),X=j*9,F=X+(gait?Math.round(8*Math.sin(cycle+i*2.3)):i<2?-4:4);
   const Y=dragon?base+11:gait?-3-Math.max(0,5*Math.cos(cycle+i*2.3)):-3;
   if(!dragon&&j>0){F+=keyframe(0,-2,-6,3,9,6,2);box(F+3,Y+1,2,1,light)}
   limb(X,base,F-j*3,base+6,3,i<2?shadow:hide);limb(F-j*3,base+6,F,Y,2,hide);box(F-2,Y,6,3,ink)
  }
  limb(-10,base,back-5,base-5,4,fur);limb(back-5,base-5,back-10,base+(dragon?6:-9)+bounce+Math.round(4*Math.sin(cycle)),2,hide);
  limb(-9,base,10,base,10,hide);stroke(-9,base-3,9,base-3,3,fur);
  if(dragon){
   const Y=Math.max(-56,base-13+Math.round(Math.sin(cycle)*17)),dx=-19+Math.round(Math.cos(cycle)*7);
   limb(-23,base-5,-31,base+5+bounce,3,shade);
   for(let j=0;j<5;j++)box(-27+j*4,base-5-Math.min(j,3)*2,2,3,gold);
   for(let i=0;i<16;i++){
    let X=dx+i*1.5;
    stroke(1,base-3,X,Y+5*Math.sin(i*.43)-8,2,i%7===0?ink:shirt)
   }
   limb(2,base-4,dx+7,Y-13,2,trim);limb(dx+7,Y-13,dx-6,Y-8,2,trim);
   for(let j=0;j<3;j++)stroke(dx+7,Y-12,dx+1+j*7,Y-3+Math.sin(j*2)*4,1,trim);
   stroke(dx+7,Y-12,1,base-6,1,light);
   for(let i=-10;i<6;i+=5)box(i,base-8,2,4,gold)
  }
  let Y=base+(dragon?-10:-6)+keyframe(0,-3,-6,-2,4,2,0);
  limb(10,base,nose-3,Y,7,hide);limb(nose-4,Y,nose+4,Y+2,5,fur);
  limb(nose-6,Y-2,nose-(dragon?13:8),Y-8,2,dragon?gold:fur);
  box(nose+4,Y,3,3,ink);box(nose,Y-2,3,2,dragon?gold:'#fffcd9');
  const jaw=keyframe(5,7,10,11,5,6,5);
  limb(nose-2,Y+4,nose+5,Y+jaw,2,hide);
  stroke(nose+1,Y+5,nose+4,Y+jaw-1,1,light);box(nose+4,Y+4,1,3,light);
  if(!dragon){
   for(let j=0;j<4;j++)stroke(5+j*2,base-4,1+j*2,base-9-j%2*2,2,fur);
   box(nose-4,Y-5,2,4,'#c6aa88');box(nose+2,Y-2,1,2,ink)
  }else{
   limb(nose-4,Y-4,nose-8,Y-10,1,gold);stroke(11,base+1,nose-3,Y+3,2,'#dfa254');
   if(wind||hit)box(nose+3,Y+5,5,2,'#ff9136')
  }
  limb(8,base-6,13,base+2,2,trim);box(12,base+2,3,3,gold);
  if(!dragon){stroke(-11,base-3,6,base-4,2,'#ad947a');stroke(nose+1,Y+3,nose+4,Y+3,2,'#cdc7ae');box(nose,Y-2,2,1,gold);box(-10,base+3,17,1,'#bca77d')}
  else{stroke(nose-7,Y-2,nose+2,Y-3,1,trim);box(nose+3,Y+4,2,3,light)}
  return c
 }
 let seat=0;
 function horse(){
  const coat=['#b26439','#858083','#ebd6ae'][variant],hind=['#753d2e','#47474e','#9c8668'][variant];
  let lift=gait?Math.round(2.2*Math.sin(cycle)):0,base=-22+lift;
  const nod=Math.round((gait?Math.cos(cycle)*2:0)+keyframe(0,-1,-2,0,3,2,0));
  function hoof(front,far){
   let off=(phase+(front?.37:0)+(far?.15:0))%1;
   let x=front?12:-13,y=base+1;
   const step=off<.45?11-off*50:-11+22*(off-.45)/.55;
   let hoof=x+(gait?step:(far?-5:3)),h=gait&&off>.45?Math.sin((off-.45)*Math.PI/.55)*8:0;
   if(fallen){hoof=x+5;h=10}
   let knee=(x+hoof)/2+(front?4+h*.63:-4-h*.45),ky=-11-h*.54;
   limb(x,y,knee,ky,5,far?hind:coat);limb(knee,ky,hoof,-3-h,3,far?hind:coat);
   if(!far){stroke(knee,ky,hoof,-5-h,1,hind);box(hoof-1,-7-h,3,3,light)}
   box(hoof-2,-4-h,6,4,ink);box(hoof-1,-4-h,3,1,light)
  }
  hoof(true,true);hoof(false,true);
  limb(-15,base-2,-26,base+3+lift,4,'#40302c');stroke(-21,base,-31,base+5+lift,2,'#35232a');
  limb(-13,base,12,base,14,coat);stroke(-12,base+5,11,base+5,3,hind);
  hoof(false,false);hoof(true,false);
  stroke(-15,base-3,-30,base+3+lift*2,2,hind);
  p.save();p.translate(0,nod);
  limb(12,base-1-nod,19,base-15,8,coat);
  limb(18,base-15,28,base-10+lift,6,coat);box(26,base-11+lift,5,4,hind);
  stroke(19,base-16,20,base-22,2,ink);stroke(17,base-15,12,base-8,3,ink);
  box(22,base-16,2,2,ink);stroke(25,base-15,23,base-10,1,gold);
  stroke(19,base-18,26,base-13+lift,1,light);
  box(27,base-10+lift,2,1,ink);box(23,base-14,1,1,light);
  if(k===6||k===37){
   stroke(14,base-12,19,base-19,3,k===6?iron:shade);
   stroke(17,base-18,24,base-17+lift,2,k===6?shadow:shirt);
   box(19,base-19,3,2,gold)
  }
  const rein=base-5+Math.round(lift*.5);
  stroke(25,base-10+lift,16,rein,1,boot);stroke(16,rein,5,base-8-nod,1,boot);
  box(24,base-10+lift,2,2,gold);p.restore();
  limb(14,base-6,15,base+3,2,shade);box(14,base,3,3,gold);
  box(-12,base-9,21,13,ink);box(-11,base-8,19,11,shade);box(-10,base-8,17,9,shirt);
  box(-10,base+1,18,1,gold);box(-11,base-9,21,3,boot);
  for(let j=0;j<3;j++){box(-9+j*5,base+2,3,k===37?4:2,shade);box(-9+j*5,base+2,1,2,gold)}
  if(k===6)for(let j=0;j<4;j++)box(-12+j*3,base-7,2,6,j%2?iron:shadow);
  seat=base+7;p.translate(0,seat);bounce=0
 }
 if(rider)horse();if(bare)return c;
 const hip=-17+(rising||low||fallen?0:bounce)+(fallen?5:low?7:rising?10:planted?5:block?4+guardLift:keyframe(0,1,-1,0,2,3,0));
 // Height through the torso and a different shoulder width give the
 // same uniform several silhouettes, even during a held guard.
 const form=rider||titan||k===46?0:variant-1;
 const a=lean,b=hip-(titan?12:10)-form;
 function leg(front){
  const off=(phase+(front?0:.5))%1;
  // The planted foot retreats exactly as far as the body advances.
  const spread=keyframe(block?8:5,6,7,9,10,9,7)-form;
  let foot=gait?8-32*Math.min(off,1-off):front?spread:-Math.min(7,spread);
  if(!gait&&(block||planted||state===pose.bash))foot=front?8:-8;
  let lift=gait&&off>.5?Math.round((heavy?4:shamble&&!front?1:crouched?8:6)*Math.sin((off-.5)*6.28)):0;
  let knee=foot*.52+(front?3:1)+lift*.83+Math.max(0,hip+17)*.58,ky=-10-lift*.65;
  if(rising||planted){knee=front?10:-2;ky=front?-10:-3;foot=front?8:-10;lift=0}
  if(low){knee=front?7:-1;ky=front?-9:-3;foot=front?7:-9}
  if(rider){knee=6;ky=-11;foot=gait?Math.round(Math.cos(cycle)*2):0;lift=2}
  if(block&&!gait){knee=front?11:-3;ky=front?-9:-6;foot=front?8:-10}
  if(front&&state===pose.kick){foot=17;knee=9;ky=-21;lift=15}
  if(state===pose.fallen){
   foot=front?7-variant*3:-4-variant;knee=front?9-variant*2:-2;ky=front?-9:-11;lift=front?3:0
  }
  const pants=!front?'#42353a':titan?shadow:k>=11&&k<=14?'#66644f':k===17?'#776252':k===4?'#e4dbbd':k===2?'#7b6453':'#a98b68';
  limb(0,hip,knee,ky,4,pants);limb(knee,ky,foot,-3-lift,3,titan?iron:boot);
  box(foot-2,-5-lift,5,5,ink);box(foot-2,-3-lift,7,3,ink);box(foot-1,-4-lift,4,3,titan?iron:boot);box(foot+2,-2-lift,2,1,'#8e5a34');
  if(k===23){box(knee-4,ky-3,8,8,ink);box(knee-3,ky-2,6,6,shadow);box(knee-2,ky-2,5,2,iron);
   box(foot-3,-6-lift,8,6,ink);box(foot-2,-5-lift,6,4,shadow);box(foot-1,-4-lift,4,1,trim)}
  if(rider&&front){box(foot-3,-2-lift,9,2,gold);stroke(foot-3,-2-lift,-2,hip+4,1,boot)}
  if(front){box(knee-2,ky-1,4,2,k<2||rider||titan?iron:shirt);box(foot-1,-5-lift,4,1,leather)}
 }
 if(!torso&&k!==46){leg(false);leg(true)}
 if([32,33,39,44,46].includes(k)||outfit===24||outfit===29||outfit===30||outfit===0||titan||rider||axe||outfit===8||k===19||k===20||k===21){
  let end=-(gait?17:10)-variant-keyframe(0,0,-2,1,5,3,1);
  const wave=gait?Math.round(Math.sin(cycle+variant)*2):state===pose.breathe?1:0;
  const tail=hip+(gait?wave:4)+form*2,fold=(a+end)*.5;
  for(let i=0;i<5;i++){
   const dx=end+i*.94,dy=tail+i;
   stroke(a-3,b+i,fold,b+2+i+wave,3,ink);stroke(fold,b+2+i+wave,dx,dy,3,ink)
  }
  for(let i=0;i<5;i++){
   const color=i===0?trim:i===2?shirt:shade;
   stroke(a-3,b+i,fold,b+2+i+wave,2,color);stroke(fold,b+2+i+wave,end+i*.94,tail+i,2,color)
  }
 }
 if(k===20||k===21||k===29||k===30){
  for(let i=0;i<13;i++){let w=5+Math.floor(i*.37);box(-w,hip+i,w*2,2,ink);box(1-w,hip+i,w*2-2,1,i===11?gold:k===23?shadow:shade)}
 }
 const steel=[32,33,45].includes(k)||outfit===24||outfit===25||outfit<=1||titan||rider||k===19||k===23;
 limb(0,hip-2,a,b,7-form,steel?iron:shirt);stroke(a-3,b,-3,hip-2,2,steel?shadow:shade);
 if(steel){
  for(let i=0;i<3;i++){let cx=a*(1-i*.29);box(cx-1,b+i*3,5,1,light);box(cx-1,b+i*3+2,5,1,shadow)}
 }else{stroke(a-2,b-1,3,hip-2,2,k===4?'#faf1d2':leather);box(-2,hip-3,5,3,boot)}
 box(-5,hip-2,11,6,ink);box(-4,hip,9,3,shirt);box(-4,hip,3,3,shade);box(2,hip-2,2,2,gold);
 if(steel){
  box(-3,hip+1,7,1,shade);
  for(let j=-3;j<=3;j+=3){box(j,hip+2,2,3,ink);box(j,hip+1,1,3,j===0?gold:iron)}
  box(a-4,b-2,9,2,shade);box(a-3,b-2,7,1,trim)
 }
 let x=a+(state===pose.flinch?-2:1),y=b-10+(block?2:0);
 box(x-4,y+1,9,9,ink);box(x-3,y+1,7,8,skin);box(x+2,y+4,4,3,ink);box(x+2,y+4,3,2,skin);
 box(x+2,y+4,1,2,ink);box(x-3,y+3,2,6,boot);
 box(x+1,y+6,2,1,skin);box(x+2,y+7,2,1,boot);
 if(variant===1||axe){box(x,y+7,4,4,boot);box(x-1,y+5,2,5,boot);box(x+1,y+8,2,1,skin)}
 const weapon=k;k=outfit;
 // Helmets and packs stay with the outfit through each weapon pose.
 if(k>=32){
  if([32,33,37,45].includes(k)){
   const metal=k===45?'#c58f4e':iron;
   box(x-6,y-2,12,12,ink);box(x-5,y-1,10,10,metal);
   box(x-4,y-4,8,3,ink);box(x-3,y-3,6,3,metal);
   box(x-4,y,9,1,light);box(x-2,y+3,8,3,ink);box(x+2,y+4,3,1,trim);
   for(let j=0;j<3;j++)box(x+j*2,y+7,1,2,shadow);
   if(k===37){
    // Curved feather rack, set behind the head and saddle.
    for(let j=0;j<9;j++){
     const X=-11-Math.floor(j*j*.13),Y=hip+3-j*3.7;
     limb(X,Y,X-6,Y-5,2,j%2?light:trim);stroke(X+1,Y,X-2,Y-4,2,gold)
    }
    box(x-2,y-7,4,5,ink);box(x-1,y-7,2,6,gold)
   }else if(k===33){
    limb(x,y-4,x-7,y-10,3,shirt);limb(x-7,y-10,x-12,y-6+bounce,2,trim)
   }else if(k===45){
    box(x-8,y+1,16,3,ink);box(x-7,y+1,14,1,gold);box(x-2,y+8,7,6,boot)
   }else box(x-1,y-3,2,6,gold)
  }else if(k===38||k===39){
   const top=k===39?11:5;
   box(x-5,y-top,11,top+3,ink);box(x-4,y-top+1,9,top+1,shade);
   box(x-4,y-top+2,9,2,shirt);box(x-7,y+1,15,2,ink);box(x-2,y-2,4,3,gold);
   if(k===39){limb(x-5,y-6,x-7,y-13,2,light);box(a-6,b-2,5,5,gold)}
   else{limb(-7,b-3,-7,hip,6,boot);box(-10,b,7,3,gold)}
   stroke(a+2,b-1,-3,hip-1,2,light)
  }else if(k<=36){
   limb(x-5,y+4,x-2,y-2,4,k===35?iron:shade);
   box(x-5,y-2,10,5,ink);box(x-4,y-1,8,3,k===35?iron:shirt);
   box(x-5,y+1,11,2,k===35?gold:trim);
   if(k===34){limb(x-4,y+1,x-12,y+4+bounce,1,shirt);box(-8,hip-4,6,6,boot)}
   if(k===35){limb(x,y-3,x-6,y-6,2,shirt);limb(-6,b-3,-3,hip,4,boot);limb(-6,b-2,-9,b-13,1,leather);box(-10,b-16,3,4,iron)}
   if(k===36){limb(x-5,y,x-1,y-6,3,boot);limb(x-1,y-6,x+3,y-1,2,shirt);box(x-5,y+7,10,3,shade)}
  }else if(k===40){
   for(const j of [-1,1]){
    limb(x+3*j,y+1,x+9*j,y-2,3,'#c7834e');limb(x+9*j,y-2,x+10*j,y-9,2,light)
   }
   limb(x-4,y,x+3,y+7,9,'#935235');box(x,y+2,6,3,ink);box(x+2,y+3,3,1,'#ffda52');
   limb(x+3,y+8,x+9,y+8,5,'#ca8855');box(x+8,y+7,2,2,ink);box(x+6,y+10,2,3,gold);
   limb(a-5,b+2,-3,hip,5,'#714028')
  }else if(k===41||k===43){
   const moss=k===41?'#87ae4f':'#429271';
   limb(x-3,y+5,x+8,y+6,7,moss);box(x+3,y+8,8,1,ink);box(x,y+9,7,2,'#dfd382');
   box(x,y-2,7,7,ink);box(x+1,y-1,5,5,gold);box(x+3,y-1,1,4,ink);
   if(k===43){
    for(let i=0;i<4;i++)limb(x-2-i,y+i*2,x-7-i,y-6+i*3,1,trim);
    limb(-3,hip,-12,hip+6,4,moss);limb(-12,hip+6,-23,hip+4+bounce,2,moss)
   }else box(x-7,y+2,6,3,shirt)
  }else if(k===44){
   box(x-7,y-2,13,6,ink);box(x-6,y-1,11,4,'#d18c33');box(x-7,y+1,16,2,gold);
   box(x-4,y+3,10,4,ink);box(x+1,y+4,4,2,'#6fedee');box(x-2,y+7,7,5,boot);
   limb(-8,b-1,-8,hip+1,6,leather);box(-11,b+3,7,2,shirt)
  }else{
   if(k===46){
    limb(x-5,y+6,x-3,y-5,6,'#35415a');limb(x-3,y-5,x+4,y,4,shade);
    box(x-2,y+1,9,9,ink);box(x+1,y+4,5,2,'#94ffda');
    for(let i=0;i<5;i++)stroke(-4+i*2,hip,-11+2*i+bounce,-2-i%3*2,3,i%2?shirt:shade)
   }else{
    box(x-5,y-1,11,9,ink);box(x-4,y,9,7,'#e6dcac');box(x+1,y+3,4,3,ink);
    box(x+1,y+4,2,1,'#d5ff76');box(x-2,y+7,7,3,light);box(x+2,y+7,1,3,ink);
    box(x-6,y,12,2,shirt);limb(x-4,y,x-9,y-7,2,trim)
   }
  }
 }else
 if(k>=24){
  if(k===24||k===25){
   box(x-6,y-2,12,6,ink);box(x-5,y-1,10,4,iron);box(x-6,y+2,14,2,ink);
   box(x-5,y+3,3,6,shadow);box(x-1,y,5,1,gold);
   if(k===24){
    limb(x-4,y-3,x+1,y-8,3,shirt);limb(x+1,y-8,x+5,y-5,2,trim);box(x-4,y+2,10,1,gold)
   }else{box(x+1,y+4,5,5,ink);box(x+2,y+4,2,1,trim);box(x+1,y+7,5,1,iron)}
  }else if(k===26||k===27){
   const hat=k===26?shade:'#c07a34';
   box(x-5,y-4,10,8,ink);box(x-4,y-3,8,6,hat);box(x-7,y+1,15,3,ink);box(x-6,y+1,13,1,gold);
   if(k===26){limb(x-4,y-2,x-9,y-8,2,trim);box(x-2,y+7,7,3,shirt)}
   else{box(x-4,y+3,9,3,ink);box(x+2,y+3,3,2,'#89fcfb');limb(-8,b-2,-7,b+8,5,boot);limb(-9,b+1,-13,b-9,1,iron);box(-16,b-10,6,3,shadow)}
  }else if(k===31){
   limb(x-4,y,x+1,y-4,4,'#b14f29');box(x-5,y+2,10,2,shirt);box(x-3,y+7,7,5,'#974124');box(x+3,y+4,1,2,ink)
  }else{
   const hood=k===29?'#e3d7b8':k===30?'#554568':'#7d3429';
   limb(x-5,y+6,x-2,y-2,6,hood);limb(x-2,y-2,x+3,y+1,4,hood);box(x-2,y+3,8,6,ink);
   box(x+1,y+4,4,2,k===30?'#adff55':gold);box(x-6,y+8,12,3,shirt);
   if(k===29){box(x-1,y-5,2,6,gold);box(x-2,y-3,5,2,gold)}
   if(k===30){limb(x-5,y-1,x-9,y-9,1,light);limb(x+1,y-2,x+2,y-8,1,light)}
  }
 }else

 if(k===8){
  limb(x-5,y,x-10,y-7,2,trim);box(x-7,y,15,3,ink);box(x-4,y-5,8,6,ink);box(x-3,y-4,6,5,shade);box(x-4,y-1,8,2,gold);
  box(x-2,y+7,8,3,shirt)
 }else if(k===9||k===10){
  box(x-5,y-3,10,6,ink);box(x-4,y-2,8,4,k===10?shirt:shadow);
  box(x-7,y+1,14,3,ink);box(x-6,y+1,12,1,iron);
  if(k===10){box(x-3,y-6,6,5,ink);box(x-2,y-6,4,3,gold);limb(-7,b,-6,b+9,4,boot)}
  else{box(x-5,y+2,3,9,shadow);box(x-3,y+7,8,3,shade)}
 }else if(k>=11&&k<=14){
  box(x-6,y-2,11,6,ink);box(x-4,y-4,7,3,ink);box(x-5,y,12,4,ink);
  const hat=k===13?light:k===14?'#7c784c':'#6f795e';
  box(x-5,y-1,9,4,hat);box(x-3,y-3,6,3,hat);box(x-4,y+1,10,2,hat);box(x-3,y,7,1,shirt);
  limb(-6,b,-7,b+8,k===12?7:5,'#686044');
  if(k===13){for(let [X,Y] of [[x,y],[-7,b+4]]){box(X-2,Y-2,5,5,light);box(X-2,Y,5,1,'#ba3830');box(X,Y-2,1,5,'#ba3830')}}
  if(k===14){box(x-10,y+1,20,2,boot);for(let i=-6;i<5;i+=3)box(x+i,y+1,2,4,'#8c995d');box(x-3,y+6,8,4,shade)}
  if(k===12){box(x-4,y+3,9,3,ink);box(x+1,y+3,4,2,'#ffd16e');box(x-6,y+2,3,5,shadow)}
 }else if(k===17||k===18){
  box(x-4,y,9,9,ink);box(x-3,y+1,7,7,skin);box(x+1,y+4,3,2,ink);box(x+2,y+4,1,1,'#fcdd79');
  box(x,y+7,6,3,ink);
  if(k===18){
   limb(x-4,y+4,x-9,y,2,skin);box(x+4,y+5,2,4,light);
   box(x-4,y,10,2,shirt);box(x-2,y-5,4,6,shade);box(x-2,y-5,4,1,trim);
  }else{box(x-3,y-1,7,2,boot);box(x-3,y-2,2,4,boot);box(x+1,y+7,2,1,light);box(x-3,y+10,6,3,shade)}
 }else if(k===19||k===23){
  const helm=k===19?'#c68a41':'#67646b';
  box(x-7,y-2,14,12,ink);box(x-6,y-1,12,9,helm);box(x-5,y-1,10,2,light);
  box(x-1,y+3,7,4,ink);box(x+1,y+4,4,2,trim);
  if(k===19){limb(x,y+8,x+4,y+15,5,'#9e492f');box(x+2,y+14,4,2,gold);limb(x-5,y,x-9,y-6,2,light)}
  else{box(x-8,y,4,9,shadow);box(x+2,y-6,4,5,shadow);box(x-1,y+8,4,5,shade);box(x-1,y+8,1,5,trim)}
 }else if(k===20||k===21){
  const cap=k===20?'#609ccc':'#885fa2';
  for(let i=0;i<12;i++){let w=6-Math.floor(i/2);box(x-w-i/3,y+1-i,2*w+2,2,ink);box(x-w+1-i/3,y+1-i,2*w,2,cap)}
  box(x-9,y+1,18,3,ink);box(x-8,y+1,16,1,gold);box(x-4,y+3,9,7,ink);box(x+2,y+4,3,2,boltColor[k]);
  if(k===21){limb(x,y+7,x+3,y+14,3,light);limb(x-5,y,x-10,y-7,2,gold);box(x-2,y-5,4,4,boltColor[k])}
  else{stroke(x-6,y-1,x-4,y-6,1,light);box(x+1,y-3,2,3,light)}
 }else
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
   let tip=x-9-variant*2-(gait?3:0);
   limb(x,y-2,x-5,y-5,2,shirt);limb(x-5,y-5,tip,y-3+bounce,2,shade);
   stroke(x-5,y-6,tip,y-4+bounce,1,trim)
  }
  box(x-5,y,10,5,ink);box(x-3,y-2,6,3,ink);box(x-5,y+2,3,7,ink);
  box(x-4,y+1,8,3,iron);box(x-2,y-1,4,3,iron);box(x,y,2,2,light);
  box(x-4,y+3,8,1,titan||rider?gold:shade);
  box(x-2,y,5,1,light);box(x-2,y+4,2,5,shadow);box(x-1,y+4,1,4,iron);
  if(k===0){box(x+2,y+2,4,1,light);box(x+4,y+3,1,3,shadow);box(x-3,y+3,2,1,gold);
   if(variant===2){box(x-6,y,3,5,shadow);box(x-5,y,2,3,light)}
   if(variant===0){box(x-3,y-2,6,2,shade);box(x-3,y-2,5,1,gold)}
  }
  box(x-4,y+4,2,4,iron);
  if(k===1){box(x-6,y+3,13,2,ink);box(x-5,y+3,11,1,light);box(x+2,y+5,1,1,ink)}
  if(titan||rider){
   box(x-5,y+4,10,6,ink);box(x,y+5,4,1,titan?'#ffdb76':trim);box(x-3,y+7,6,2,iron);
   if(titan)for(let i of [-1,1])limb(x+4*i,y+1,x+6*i,y-4,1,gold)
  }
 }
 k=weapon;
 if(k>=11&&k<=14){
  stroke(a-2,b,-2,hip-3,4,'#69694a');box(-4,hip-5,8,3,boot);
  for(let i=0;i<3;i++)box(-4+i*3,hip-5,2,3,'#a69765')
 }
 // Contrasting edges and equipment keep the two armies legible at troop scale.
 if(steel){
  box(a-4,b-2,8,3,shade);box(a-3,b-2,7,1,trim);
  box(a-4,b+1,2,4,shadow);box(-4,hip+2,8,1,shirt);box(-1,hip-2,3,2,gold)
 }else{
  stroke(a-2,b+1,-2,hip-3,2,shade);box(-4,hip+1,8,1,trim);box(2,hip-1,2,1,gold)
 }
 // Unit-specific crests, belts, gear and markings.
 switch(outfit){
  case 0:
   box(x-5,y+3,11,1,gold);box(x-6,y+4,3,5,shadow);box(x-5,y+4,1,5,light);break;
  case 1:
   box(x-4,y-2,8,2,shadow);box(x-3,y-2,6,1,light);
   limb(x-3,y-3,x-7,y-7+bounce,1,trim);box(x-6,y+2,11,1,shirt);
   box(x-4,y+5,2,5,iron);box(x-3,y+8,2,3,gold);break;
  case 2:case 28:case 36:
   box(x-4,y+7,9,3,shade);box(x-3,y+7,8,1,trim);
   if(outfit===28){limb(x-4,y-2,x-7,y-7,2,'#e27539');box(x-5,y,9,1,gold)}
   if(outfit===36)box(x-5,y+1,10,2,gold);
   if(outfit===2){limb(x-4,y+1,x-8,y-3,2,shade);box(x-4,y,6,1,trim)}
   if(rig){
    limb(-8,b-5,-5,hip,4,boot);
    for(let i=0;i<3;i++){stroke(-11+i*2,b-10+i,-8+i,b-3,1,'#f3dda5');box(-12+i*2,b-11+i,2,3,outfit===28?'#fc842c':light)}
   }
   break;
  case 3:case 4:case 39:
   stroke(a+3,b-1,-3,hip-1,2,light);stroke(a-2,b-1,3,hip-1,2,light);
   box(-5,hip-3,10,3,boot);box(-1,hip-3,3,2,gold);
   if(k===3){box(x-5,y-1,10,2,shirt);box(x-4,y-4,9,1,gold);box(-8,b+3,5,7,ink);box(-7,b+4,3,4,leather)}
   if(k===4){box(x-6,y-7,11,2,ink);box(x-4,y-6,8,1,gold);box(x-6,y-9,3,4,shirt)}
   if(k===39){box(x-5,y-8,10,1,gold);box(a-5,b,4,2,gold)}
   break;
  case 5:
   box(x-7,y,14,3,shadow);box(x-5,y,10,1,gold);box(x-1,y+1,3,3,gold);
   for(let i of [-1,1]){limb(x+5*i,y,x+9*i,y-5,2,gold);limb(x+9*i,y-5,x+8*i,y-10,1,light)}
   box(-6,hip,12,3,shade);box(-5,hip,10,1,trim);break;
  case 6:
   box(x-5,y+1,11,2,gold);box(x+2,y+4,3,1,light);box(x+3,y+6,2,3,shadow);break;
  case 7:
   box(x-4,y+1,9,2,shade);box(x-4,y+1,9,1,trim);
   box(x-1,y+9,4,4,'#874322');box(x,y+11,3,1,gold);break;
  case 8:case 24:
   box(a-4,b,6,3,gold);box(a-3,b,4,1,light);
   if(k===8)limb(x-5,y-1,x-13,y-3+bounce,1,shirt);
   else{box(x-5,y+2,10,1,gold);box(x-5,y+4,3,5,iron);box(x-3,y+5,1,3,light)}
   break;
  case 9:
   limb(-7,b,-8,hip,4,boot);box(-10,b+2,5,2,gold);
   for(let j=-1;j<=1;j++)stroke(-8+j*2,b-7,-8+j,b,1,light);
   box(x-4,y-1,9,2,shirt);break;
  case 10:case 38:
   box(-10,b+2,7,6,boot);box(-10,b+3,7,1,gold);box(-7,b+4,2,2,iron);
   if(k===10){box(x-4,y-1,8,1,gold);box(x-5,y+8,9,2,shade)}
   else{box(x-5,y+3,10,3,ink);box(x+1,y+3,4,2,'#eab965');box(x-5,y+7,9,3,shade)}
   break;
  case 11:case 12:case 13:case 14:
   box(-10,b+2,6,2,'#39372e');box(-10,b+4,6,2,'#a49b72');
   box(x-5,y,4,1,'#b9bf85');box(x-4,y+7,3,2,boot);
   if(k===11){limb(-9,b+2,-11,b-13,1,shadow);box(-12,b-14,3,3,trim);box(x-5,y+2,11,1,shirt)}
   if(k===12){box(x-6,y,11,2,shade);box(-10,b+5,6,3,shade);for(let j=0;j<3;j++)box(-9+j*2,b+5,1,3,gold)}
   if(k===13){box(-11,b,7,8,light);box(-10,b+3,5,2,'#bb332c');box(-8,b+1,2,6,'#bb332c')}
   if(k===14)for(let j=0;j<5;j++)stroke(-8+j,b-2,-13+j,b+8+j%2*4,2,j%2?'#9d9659':'#596442');
   break;
  case 17:
   box(x-4,y+1,3,2,'#5b6d44');box(x-4,y+6,3,3,'#879552');box(x-1,y+8,2,1,light);
   for(let j=0;j<3;j++)box(-5+j*3,hip+1,2,3+j%2*2,shade);break;
  case 18:
   box(x-5,y+2,4,2,'#576c39');box(x-1,y+7,2,3,light);box(x-4,y,11,1,gold);
   limb(a-4,b,a-8,b-6,2,iron);break;
  case 19:
   box(x-6,y,13,1,shirt);box(x-1,y-4,2,7,gold);box(x-4,y+4,2,2,gold);break;
  case 20:case 21:case 29:case 30:
   for(let j=0;j<3;j++){
    stroke(-3+j*3,hip+2,-5+j*5,hip+10,2,j===1?shirt:dark[t]);
    box(-6+j*5,hip+10,3,1,j===1?gold:trim)
   }
   box(a-5,b+1,9,2,shade);box(a-1,b+1,3,3,boltColor[k]);break;
  case 23:
   box(x-6,y,12,2,iron);box(x-5,y+1,10,1,shadow);
   box(x-4,y+4,2,5,shirt);box(-6,hip+4,13,4,shadow);
   for(let j=0;j<3;j++)box(-6+j*5,hip+4,3,7,iron);break;
  case 25:
   box(x-3,y-4,6,3,shadow);box(x-3,y-3,7,1,light);
   box(x-6,y+2,13,1,shirt);box(x-5,y+5,2,5,iron);break;
  case 26:
   box(x-3,y-2,5,1,shirt);box(x-6,y+1,14,1,light);box(x+1,y+6,4,1,trim);break;
  case 27:
   box(-11,b+6,7,3,leather);box(x-5,y,11,1,light);box(-8,b+5,2,4,gold);break;
  case 31:
   box(x-2,y-4,3,2,'#df8444');box(x-3,y+2,9,1,trim);
   box(x-1,y+9,2,4,boot);box(x+2,y+10,2,4,boot);
   for(let j=-1;j<=1;j++)box(a-4+j*2,b+j*j,2,3,'#cfb393');break;
  case 32:case 33:case 37:case 45:
   box(x-5,y+2,11,1,shirt);box(x-4,y+3,2,5,shadow);box(x-4,y+2,2,1,gold);
   if(k===32)limb(x-3,y-3,x-8,y-7,1,trim);
   if(k===37)box(x-6,y+1,12,1,gold);
   if(k===45){box(x-6,y+1,13,1,light);box(x-4,y-1,9,1,gold)}
   break;
  case 34:
   box(x-4,y-2,9,1,trim);box(x-2,y+7,7,3,shirt);box(-9,hip-3,5,2,gold);break;
  case 35:
   box(x-4,y-1,8,1,light);box(x-4,y+3,3,6,iron);box(x-3,y+3,1,5,light);break;
  case 40:
   limb(x-4,y-1,x-7,y+9,4,'#462e2a');box(x-3,y-4,7,2,shirt);box(x+5,y+9,3,2,ink);
   box(x+7,y+10,2,2,gold);box(x-2,y+10,6,3,boot);break;
  case 41:case 43:
   box(x-4,y+1,3,3,'#426346');box(x+2,y-1,2,1,light);
   box(x+6,y+4,4,1,'#b8d672');box(x+8,y+6,1,1,ink);
   if(k===43){box(x+4,y+9,2,2,light);box(x-5,y+7,5,2,shirt)}
   break;
  case 44:
   box(x-1,y-4,5,6,ink);box(x,y-3,3,4,gold);box(x,y-2,2,2,light);
   box(-11,b+6,6,1,trim);break;
  case 46:
   for(let j=0;j<3;j++)stroke(-4+j*2,hip+3,-11+j*3+bounce,hip+12-2*j,1,j===1?'#88ebcb':trim);
   box(x-4,y,2,9,shirt);box(x,y+7,2,2,'#4c9d8a');break;
  case 47:
   box(x-4,y+3,3,3,ink);box(x-3,y+4,1,1,gold);box(x-3,y+8,2,1,ink);
   stroke(a-4,b-2,3,hip,1,light);break
 }
 if(k===23){
  box(x-6,y+1,13,3,ink);box(x-2,y+2,8,1,trim);box(x+2,y+2,2,1,light);
  stroke(x-4,y-2,x-1,y+1,1,shadow);box(x-6,y+4,3,5,shadow);
  box(x+2,y+5,4,2,iron);box(x-4,y+8,8,1,trim)
 }
 if(houses[outfit-48])uniform(houses[outfit-48],box,x,y,a,b,trim);
 if(pattern){
  box(a-6,b+1,10,9,shirt);box(a-6,b+1,10,2,trim);
  markCoat(box,a-1,b+3,gold,pattern.sign)
 }
 if(rig){c.socket=[a,b+(rider?seat:0),titan?iron:skin];return c}
 function arm(ex,ey,dx,dy){
  let w=titan?5:3,col=steel?iron:shirt;
  limb(a,b,ex,ey,w,col);limb(ex,ey,dx,dy,w,titan?iron:skin);stroke(a,b,ex,ey,w,col);
  box(a-3,b-2,6,5,shirt);box(a-3,b-2,6,1,trim);box(dx-2,dy-1,4,3,titan?iron:boot);
  if(steel){box(a-3,b-2,6,1,light);box(a-3,b+1,5,1,shade);box(a-2,b,2,1,trim);box(dx-1,dy-1,2,1,gold)}
  if(titan){box(a-5,b-3,10,6,shade);box(a-5,b-3,10,2,gold)}
 }
 if(fallen){
  arm(-4,b+5,-6,b+10);arm(4,b+3,variant===1?10:6,variant===2?b-4:b+10);return c
 }
 if(k>=32&&k!==36&&state!==pose.pull&&state!==pose.jab){
  const dx=keyframe(10,5,-1,8,18,15,11),dy=b+keyframe(4,-4,-9,-8,0,6,4);
  function disc(X,Y,col){
   for(let j=-7;j<=7;j++){
    const h=Math.round(Math.sqrt(56-j*j));
    box(X+j,Y-h,1,h*2+1,ink);if(Math.abs(j)<7)box(X+j,Y-h+1,1,h*2,gold);
    if(Math.abs(j)<6)box(X+j,Y-h+2,1,h*2-3,j<0?shade:col)
   }
   box(X-2,Y-2,5,5,ink);box(X-1,Y-1,3,3,light)
  }
  if(k===32){
   const X=keyframe(9,7,4,10,20,15,10),Y=b+keyframe(-29,-32,-33,-30,-26,-27,-29);
   const butt=keyframe(6,4,-1,16,33,23,8),lift=keyframe(8,6,5,2,-1,2,5);
   limb(butt,hip+lift,X,Y,2,leather);limb(X,Y-6,X,Y,2,gold);
   limb(butt,hip+lift,butt+keyframe(0,0,0,3,4,2,0),hip+lift+2,2,iron);
   for(let j=1;j<26;j++){
    const top=Y+1+Math.round(1.6*Math.sin(j*.24+cycle)),n=Math.max(0,j-15);
    for(let h=0;h<15;h++){
     if(n>1&&Math.abs(h-7)<n*.62)continue;
     box(X-j,top+h,1,1,h===0||h===14?ink:h===1||h===13||Math.abs(j-9)+Math.abs(h-7)===4?gold:h<8?shirt:shade)
    }
   }
   arm(1,b+6,keyframe(7,5,2,14,23,18,9),b+5);arm(4,b+2,X-1,b-4)
  }else if([33,37,40,44].includes(k)){
   const ang=keyframe(-1.14,-1.81,-2.48,-1.06,k===37?.46:.02,.78,-.5);
   const X=Math.cos(ang),Y=Math.sin(ang),len=k===33?29:k===37?22:18;
   const tipX=dx+X*len,tipY=dy+Y*len;
   if(k!==37)arm(a-6,b+7,dx-X*6,dy-Y*6);
   limb(dx-X*10,dy-Y*10,dx,dy,2,boot);arm(dx-6,dy+4,dx,dy);
   if(k===33||k===37){
    limb(dx,dy,tipX,tipY,k===33?4:2,iron);stroke(dx+Y,dy-X,tipX+Y,tipY-X,1,light);
    limb(tipX,tipY,tipX+4*X+2*Y,tipY+4*Y-2*X,1,light);
    limb(dx-5*Y,dy+5*X,dx+5*Y,dy-5*X,2,gold)
   }else{
    limb(dx,dy,tipX,tipY,2,leather);
    if(k===40){
     limb(tipX-6*Y,tipY+6*X,tipX+5*Y,tipY-5*X,6,shadow);
     stroke(tipX-6*Y+3*X,tipY+6*X+3*Y,tipX+6*Y+3*X,tipY-6*X+3*Y,2,light);
     box(tipX-2,tipY-2,4,4,gold)
    }else{
     limb(tipX,tipY,tipX+6*X,tipY+6*Y,7,iron);box(tipX-1,tipY-1,3,3,shadow)
    }
   }
  }else if(k===34){
   const angle=keyframe(1.3,.2,-2.45,-4.94,-6.4,-6.11,-5.3);
   const x1=keyframe(9,7,2,11,17,15,9),y1=b+keyframe(4,-4,-10,-8,-2,4,5);
   arm(x1-6,y1+4,x1,y1);arm(-4,b+6,4,hip);
   limb(x1,y1,x1+Math.cos(angle)*13,y1+Math.sin(angle)*13,1,'#d9a869');
   box(x1+Math.cos(angle)*13-2,y1+Math.sin(angle)*13-2,4,4,ink)
  }else if(k===35){
   const theta=keyframe(-1.2,-.45,-.09,-.16,.15,.35,-.54),X=Math.cos(theta),Y=Math.sin(theta);
   arm(dx-6,dy+5,dx,dy);
   if(![pose.hit,pose.pass,pose.recover,pose.reset].includes(state)){
    limb(dx-X*18,dy-Y*18,dx+16*X,dy+16*Y,1,'#dfad73');
    limb(dx+16*X,dy+16*Y,dx+21*X,dy+21*Y,2,light)
   }
   const sx=block?15:9;arm(1,b+7,sx,b+5);if(!broken)disc(sx,b+5,shirt)
  }else if(k===38){
   const off=Math.round(keyframe(0,0,0,0,5,2,0));
   limb(5,-3,28,-3,3,iron);limb(25,-4,19,-15,2,shadow);
   limb(10,-7,22-off,-24+off,8,'#535865');stroke(8,-9,20-off,-26+off,1,iron);
   limb(18-off,-27+off,25-off,-22+off,3,shadow);
   box(3,-6,8,4,ink);box(5,-5,5,1,gold);
   for(let j=0;j<3;j++)stroke(12-off+j*2,-15+off-j*3,19-off+j*2,-10+off-j*3,1,j===0?gold:iron);
   const X=state===pose.load?-6:state===pose.ram?5:keyframe(6,8,16,21,7,4,5),Y=b+keyframe(6,-3,-8,-3,2,6,5);
   arm(2,b+5,X,Y);arm(4,b+6,13,b+7);
   if(![pose.hit,pose.pass,pose.recover].includes(state)){box(X-2,Y-3,6,7,ink);box(X-2,Y-2,5,2,gold)}
  }else if(k===39){
   const X=keyframe(9,12,14,15,10,9,10),Y=b+keyframe(2,-2,-1,0,-5,0,4);
   limb(-3,b+3,-16,b+12,2,iron);arm(4,b+5,X,Y);limb(X,Y+2,X,Y-4,2,boot);
   limb(X-1,Y-3,X+10,Y-3,2,shadow);box(X,Y-5,3,3,gold)
  }else if(k===41){
   const X=keyframe(12,9,6,15,24,19,13);
   arm(3,b+6,X,b+4);limb(X-10,b+7,X+9,b+1,1,gold);
   for(let j of [-1,0,1])limb(X+5,b+2,X+13,b+1+3*j,1,iron);
   arm(-4,b+6,1,b+6)
  }else if(k===43){
   const Y=b+keyframe(8,2,-5,-6,-6,-2,5);
   arm(6,b+6,14,Y+1);limb(x+5,b-3,32,Y,2,leather);
   for(const X of [15,23,30])box(X,b-5+(Y-b+3)*(X-x-5)/(27-x),2,4,gold);
   if(wind)box(x+5,b-6,3,3,skin);
   arm(a,b+4,x+6,b-2)
  }else if(k===45){
   arm(dx-6,dy+2,dx,dy);
   limb(dx,dy,dx+6,dy-7,2,boot);
   for(let i=0;i<8;i++)box(dx+2-i*.3,dy-8+i,8+Math.floor(i*.7),2,i===6?light:i<2?leather:gold);
   box(dx+5+keyframe(0,2,3,-2,-3,-1,0),dy+1,3,3,ink);
   if(hit||state===pose.pass)for(let j=-1;j<=1;j++)stroke(dx+15,dy-3+j*4,dx+18,dy-3+j*6,1,light);
   const X=block?14:7;arm(3,b+6,X,b+7);if(!broken)disc(X,b+7,'#bd7a38')
  }else if(k===46){
   const X=keyframe(11,12,5,17,23,20,13),Y=b+keyframe(-4,-9,-13,-12,-8,-5,-4);
   arm(4,b+4,X,Y);limb(X,Y,X+2,Y+6,1,gold);
   box(X-3,Y+4,10,13,ink);box(X-2,Y+6,8,9,'#47b4ac');box(X,Y+6,4,8,'#aeffdb');
   box(X-4,Y+4,12,2,gold);box(X-4,Y+15,12,2,gold);arm(-6,b+7,-10,b+9)
  }else if(k===47){
   box(4,b+4,17,13,ink);box(5,b+5,15,11,shirt);
   for(let j=0;j<3;j++)stroke(6+j*5,b+6,10+j*5,b+14,1,gold);
   box(4,b+4,17,3,light);box(5,b+15,15,1,gold);
   for(let j of [-1,1]){
    const X=12+5*j,Y=b-2+Math.round(Math.sin(cycle)*6*j)+keyframe(0,-2,-8,-2,4,1,0);
    const strike=j>0?keyframe(0,-2,-6,5,12,8,2):0;
    arm(j*5,b+3,X-6+strike*.62,Y+3);
    limb(X-6+strike*.62,Y+3,X+strike,Y,1,light);box(X-1+strike,Y-1,3,3,gold)
   }
  }
 }else
 if(k===24||k===31){
  for(let side of (k===24?[1]:[-1,1])){
   const angle=keyframe(-1.33,-1.9,-2.36,-1.24,.08,.68,-.61)+(side===-1?.75:0)+(style?keyframe(0,.37,.62,.3,.18,0,0):0);
   let dx=keyframe(9,5,-2,9,15,13,10)+(side===-1?-12:0),dy=b+keyframe(3,-4,-10,-6,-1,6,3);
   const X=Math.cos(angle),Y=Math.sin(angle),tx=dx+16*X,ty=dy+16*Y;
   arm(dx-6,dy+4,dx,dy);
   if(k===24){
    limb(dx,dy,tx,ty,2,iron);limb(tx,ty,tx+5*X+3*Y,ty+5*Y-3*X,1,light);
    limb(dx-4*Y,dy+4*X,dx+4*Y,dy-4*X,1,gold)
   }else{
    limb(dx-4*X,dy-4*Y,tx,ty,2,leather);
    limb(tx+3*Y,ty-3*X,tx-4*Y,ty+4*X,4,shadow);
    stroke(tx+3*X+4*Y,ty+3*Y-4*X,tx+3*X-5*Y,ty+3*Y+5*X,2,light)
   }
  }
 }else if(k===29||k===30){
  let X=keyframe(11,9,3,7,23,18,12),Y=b+keyframe(-12,-16,-21,-19,-4,-11,-16);
  limb(6,-4,X,Y,2,k===29?leather:shadow);
  arm(5,b+6,Math.round((X+6)/2),b+3);arm(0,b+5,X-5,b);
  if(k===30){
   box(X-5,Y-8,10,8,ink);box(X-4,Y-7,8,5,light);box(X-2,Y-2,5,3,iron);
   box(X-2,Y-5,2,2,ink);box(X+2,Y-5,2,2,ink);box(X+2,Y-5,1,1,'#98f15a');
   limb(X-3,Y-7,X-6,Y-10,1,gold);limb(X+3,Y-7,X+6,Y-10,1,gold)
  }else{
   limb(X-5,Y-4,X+5,Y-4,3,gold);limb(X,Y-10,X,Y,3,gold);box(X-1,Y-6,3,4,light)
  }
 }else if(k===27||k===26){
  const dx=keyframe(9,11,14,14,12,9,9),dy=b+keyframe(3,-2,0,0,-3,2,4);
  arm(5,b+6,dx,dy);limb(dx,dy+2,dx,dy-4,3,leather);
  limb(dx-2,dy-4,dx+(k===27?13:8),dy-4,2,shadow);stroke(dx,dy-5,dx+8,dy-5,1,light);
  if(k===27){limb(dx+6,dy-1,dx+10,dy-2,2,boot);arm(4,b+5,dx+5,dy-1)}
  else{limb(-4,b+6,-16,b+10,1,iron);box(dx-1,dy-5,3,4,gold)}
 }else
 if(k===8||k===18||k===19){
  const rapier=k===8,theta=style||rapier?keyframe(-1.1,-.57,.33,.16,-.12,-.36,-.45):keyframe(-1.1,-1.6,-2.35,-1.13,-.08,.43,-.33),X=Math.cos(theta),Y=Math.sin(theta);
  const dx=keyframe(9,5,-3,9,16,13,11),dy=b+(style||rapier?keyframe(2,3,6,3,0,4,4):keyframe(2,-5,-9,-6,0,5,4));
  arm(dx-6,dy+2,dx,dy);limb(dx,dy,dx+17*X,dy+17*Y,rapier?1:k===18?5:2,rapier?light:k===18?iron:leather);
  limb(dx-4*Y,dy+4*X,dx+4*Y,dy-4*X,1,gold);
  if(k===18){stroke(dx+6*X,dy+6*Y,dx+17*X,dy+17*Y,2,light);box(dx+14*X,dy+14*Y,3,3,'#a53926')}
  if(k===19){
   const X1=dx+16*X,Y1=dy+16*Y;
   box(X1-4,Y1-4,9,9,ink);box(X1-3,Y1-3,7,7,iron);box(X1-1,Y1-3,2,6,gold);
   let hx=state===pose.bash?19:block?13+guardLift:keyframe(11,12,13,9,3,6,10);
   arm(0,b+5,hx,b+7);
   if(!broken&&pattern)crestShield(box,hx,b+6,pattern);
   else if(!broken){
    box(hx-8,b-5,16,25,ink);box(hx-7,b-4,14,23,gold);box(hx-6,b-3,12,21,shade);
    for(let i=-5;i<=5;i+=3)box(hx+i,b-2,2,19,shirt);
    box(hx-5,b+5,11,4,gold);box(hx-1,b-2,3,19,gold);box(hx-2,b+5,5,5,iron)
   }
  }else if(rapier){arm(-4,b+6,-7,b+5);limb(-8,b+4,-2,b-4,1,iron)}
 }else if(k===17||k===23){
  const stone=k===23,h=keyframe(3,0,-9,-11,2,11,6),reach=keyframe(12,11,5,9,19,13,12);
  for(let i of [-1,1]){
   let X=reach+i*(stone?5:3)+(gait?Math.round(Math.sin(cycle)*4*i):0),Y=b+h+i*3;
   if(!stone)Y+=gait?Math.round(Math.cos(cycle)*4*i):keyframe(0,2,-3,0,3,4,1);
   if(stone){
    limb(a,b,X-5,Y+6,8,shadow);limb(X-5,Y+6,X,Y,7,iron);box(X-5,Y-5,11,11,ink);box(X-4,Y-4,9,9,'#69656b');box(X-4,Y-3,9,2,trim);box(X+1,Y,3,5,shadow);
    box(a-8,b-5,13,12,ink);box(a-7,b-4,11,10,shadow);box(a-4,b-2,4,5,trim);box(a-6,b-4,9,1,iron);box(a-6,b+2,2,3,ink);box(X-2,Y-1,1,4,shadow);box(X+2,Y-1,1,4,shadow);
    stroke(X-2,Y-2,X,Y+2,1,hit?light:trim);stroke(X,Y+2,X+3,Y-2,1,hit?light:trim);
    box(a-6,b-6,5,2,iron)
   }else{arm(X-8,Y+4,X,Y);stroke(X,Y,X+4,Y-2,2,skin);box(X+3,Y-1,2,2,light)}
  }
 }else if(k===20||k===21){
  const col=boltColor[k],X=keyframe(12,9,5,9,22,17,13),Y=b+keyframe(-14,-20,-26,-21,-4,-10,-13);
  limb(7,-5,X,Y,2,leather);arm(4,b+6,(7+X)/2,(Y-5)/2);
  limb(X-4,Y-3,X,Y,2,gold);limb(X+4,Y-3,X,Y,2,gold);
  box(X-3,Y-9,7,7,ink);box(X-2,Y-8,5,5,col);box(X-1,Y-9,2,7,light);
  if(hit||wind){box(X-7,Y-6,14,1,light);box(X,Y-13,1,14,light)}
  arm(a-2,b+4,X-5,b-4)
 }else if(k===10&&state!==pose.pull&&state!==pose.jab){
  const dx=keyframe(8,4,-5,6,17,14,10),dy=b+keyframe(3,-7,-12,-14,-6,1,3);
  arm(dx-6,dy+4,dx,dy);arm(3,b+6,7,b+7);
  if(![pose.hit,pose.pass,pose.recover,pose.reset].includes(state)){box(dx-3,dy-5,7,7,ink);box(dx-2,dy-4,4,4,shadow);box(dx,dy-7,2,3,gold);box(dx+1,dy-8,2,2,'#ff8547')}
 }else if((k===9||k>=11&&k<=14)&&state!==pose.pull&&state!==pose.jab){
  const long=k===14,mg=k===12,bow=k===9,loading=state===pose.ram||state===pose.load;
  let dx=hit?-4:0,dy=keyframe(4,2,0,0,-3,0,2)+(loading?5:0),X=dx+(long?33:mg?29:k===13?16:24),Y=b+dy;
  arm(6,b+6,(X+4)/2,Y+1);limb(dx,b,X,Y,mg?5:3,bow?leather:shadow);
  stroke(dx,b-1,X,Y-1,1,bow?gold:iron);arm(1,b+6,loading?13:7,b+1+(loading?7:0));
  if(long){limb(7,b-4,17,b-4,2,ink);box(17,b-5,2,2,trim)}
  if(mg){box(9,b+1,8,7,ink);box(10,b+2,6,5,'#706345');for(let i=0;i<4;i++)box(9+i,b+i*2,3,1,gold)}
  if(k===11){
   limb(10,b+1,13,b+6,2,ink);box(X-9,Y-3,3,2,ink);box(X-2,Y-3,1,2,ink);
   stroke(dx,b-1,dx+7,b-1,2,leather);stroke(X-7,Y,X+3,Y,1,ink)
  }
  if(mg){
   stroke(X-8,Y,X+4,Y,2,ink);box(X-4,Y-2,1,4,iron);
   if(!gait&&state!==pose.load)limb(X-5,Y+2,X,Y+10,1,shadow)
  }
  if(bow){
   limb(X-5,Y-8,X,Y,1,boot);limb(X,Y,X-5,Y+8,1,boot);
   stroke(X-5,Y-8,hit?X-4:5,b,1,light);stroke(X-5,Y+8,hit?X-4:5,b,1,light)
  }
 }else
 if(k===0){
  const angle=(style?keyframe(-1.06,-.45,.27,.07,-.07,-.19,-.36):keyframe(-1.06,-1.8,-2.62,-.62,-.05,.73,-.26))+aim*.28;
  let dx=style?keyframe(9,6,-1,8,18,13,9):keyframe(9,3,-5,8,16,14,11);
  let dy=b+(style?keyframe(5,4,7,5,2,3,5):keyframe(5,-4,-8,-7,0,6,6));
  dy+=aim*2.5;dx-=Math.abs(aim)*1.5;
  if(gait&&!attackPose){dx+=Math.sin(cycle)*3;dy+=Math.cos(cycle)*2}
  arm(dx-6,dy+2,dx,dy);
  let X=Math.cos(angle),Y=Math.sin(angle);
  limb(dx,dy,dx+15*X,dy+15*Y,2,'#e6edf2');stroke(dx,dy,dx+14*X,dy+14*Y,1,light);
  limb(dx-3*Y,dy+3*X,dx+3*Y,dy-3*X,1,gold);
  let sx=state===pose.bash?20:block?14:keyframe(10,11,12,7,2,5,9),sy=b-(block?7+2*guardLift:wind?4:1);
  arm(a+1,b+6,sx,b+4);
  if(shield&&pattern)crestShield(box,sx,sy+8,pattern);
  else if(shield){
   for(let i=-6;i<=6;i++){
    let h=Math.round(Math.abs(i)*.74);
    box(sx+i,sy,1,20-h,ink);if(Math.abs(i)<6)box(sx+i,sy+1,1,17-h,gold);
    if(Math.abs(i)<5)box(sx+i,sy+2,1,15-h,i<0?shade:shirt)
   }
   stroke(sx-4,sy+8,sx,sy+4,1,trim);stroke(sx,sy+4,sx+4,sy+8,1,trim);
   box(sx-1,sy+7,3,3,'#fff4ad');box(sx,sy+9,1,5,gold);
   box(sx-5,sy+1,10,1,light);box(sx-4,sy+3,1,7,trim);
   for(let j of [-4,4])box(sx+j,sy+11,1,1,light)
  }
 }else if(k===1||k===6||k===25){
  let reach=planted?4:keyframe(0,-3,-6,1,9,6,2);
  let tip=b+(planted?-6:state===pose.charge?4:keyframe(gait?-7+Math.round(Math.sin(cycle)*3):rider?-11:-22,-6,style?-14:1,style?-7:0,1,4,-2))+variant;
  let len=(rider?45:k===25?36:31)-aim*aim*1.8;
  if(!rider&&!attackPose&&!gait&&!planted)len-=7;
  tip+=aim*9;
  if(rider)tip+=5;
  arm(6,b+1,12+reach,b+2);limb(-11+reach,b+6,len+reach,tip,1,'#d79a5b');
  limb(len+reach-1,tip,len+reach+5,tip,2,iron);
  stroke(len+reach-1,tip-1,len+reach+5,tip,1,light);box(len+reach-3,tip,2,2,gold);arm(-2,b+6,6+reach,b+4);
  if(k===25){
   limb(len+reach-6,tip-5,len+reach-4,tip+6,4,iron);box(len+reach-6,tip+5,6,2,light);box(len+reach-6,tip-1,3,3,gold)
  }
  if(rider){box(len+reach-4,tip+1,4,8,shirt);box(len+reach-4,tip+1,4,2,trim)}
 }else if(state===pose.pull||state===pose.jab){
  let dx=state===pose.jab?16:2;
  arm(dx-5,b+6,dx,b+1);
  if(k===4){limb(dx-13,b+3,dx+5,b,2,boot);limb(dx+5,b,dx+17,b-1,1,iron)}
  else limb(dx,b+1,dx+10,b-4,2,light)
 }else if(k===2||k===28||k===36){
  if(k===28&&attackPose&&!hit){box(17,b-3,5,4,"#ed7033");box(19,b-5,2,6,gold)}
  limb(-8,b-4,-5,hip,3,boot);
  for(let j=0;j<3;j++)stroke(-11+j*2,b-10+j,-8+j,b-3,1,'#ffe3a3');
  let pull=keyframe(8,5,-3,-4,13,11,10),end=keyframe(12,13,14,14,15,14,13);
  arm(7,b+1,end-1,b);
  stroke(10,b-11,pull,b,1,light);stroke(10,b+11,pull,b,1,light);
  limb(10,b-11,end,b,1,'#d29c55');limb(end,b,10,b+11,1,'#d29c55');
  if(state===pose.load)arm(-7,b+2,-9,b-6);
  else{arm(pull-6,b+3,pull,b);if([pose.raise,pose.coil,pose.ready,pose.drive,pose.swing].includes(state))limb(pull,b,19,b,1,'#eee1bb')}
 }else if(k===4){
  let load=state===pose.load||state===pose.ram,dx=load?8:hit?-5:0,dy=load?12:0;
  let X=load?14:26+dx,Y=load?b-14:b+keyframe(-8,-4,-2,-1,-7,-9,-8);
  arm(7,b+4,load?10:13+dx,b);limb(dx-2,b+dy,(dx+X)/2,(b+dy+Y)/2,3,leather);
  limb((dx+X)/2,(b+dy+Y)/2,X,Y,2,shadow);stroke((dx+X)/2,(b+dy+Y)/2-1,X,Y-1,1,iron);
  if(load){let tip=state===pose.ram?Y-1:Y-9;limb(X,tip,X,Y+4,1,iron);arm(5,b-6,X,tip+3)}
  else arm(1,b+5,6+dx,b)
 }else if(titan||axe){
  const theta=titan?keyframe(-1,-1.77,-2.93,-.76,.18,1.1,-.4):style?keyframe(-1,-1.3,-1.7,-.81,.38,.83,-.4):keyframe(-1,-1.68,-2.53,-1.28,-.08,.65,-.4);
  const dx=keyframe(10,6,-2,10,14,12,11),dy=b+keyframe(1,-8,-11,-9,titan?6:0,titan?9:6,4);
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
  let r=Math.round(keyframe(0,0,0,0,-8,-4,0));
  arm(4,b+5,11,b+8);limb(2,-3,18,-10,3,boot);
  if(state===pose.ram||state===pose.load){
   let push=state===pose.ram?12:0;
   limb(4+push,b+6,32+push,b+4,1,leather);arm(4,b,11+push,b+6)
  }
  limb(8+r,-12,30+r,-16,6,'#424345');stroke(7,-14,30+r,-18,1,'#a99a79');
  box(28+r,-21,4,10,ink);box(29+r,-20,2,8,'#867153');
  for(let i=0;i<3;i++){p.fillStyle=[ink,'#bd9256','#563c26'][i];p.beginPath();p.arc(14,-8,8-i*1.7,0,7);p.fill()}
  for(let i=0;i<6;i++)stroke(14,-8,14+5*Math.cos(i*1.047+cycle/3),-8+5*Math.sin(i*1.047+cycle/3),1,gold);
  box(12,-10,4,4,ink);box(13,-9,2,2,iron);
  for(let j=0;j<2;j++)box(22+r+j*4,-19,2,7,j?gold:shadow);
  box(6+r,-17,5,2,gold)
 }
 return c
}
