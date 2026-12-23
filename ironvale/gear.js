// A weapon changes the moves used by the fighter, never their health or identity.
const rangedKit={2:18,4:12,9:14,11:28,12:60,14:14,28:17,35:7};
const sidearm=k=>k===4||k===35?1:8;
const canSwap=k=>!!rangedKit[k]||footBlade(k);
let looseHorses=[];
function kitInit(a,v){
 a.rounds=v?.rounds??rangedKit[a.k];a.practice=v?.practice||0;
 a.professional=v?.professional??!!rangedKit[a.k];
}
function equip(a,k,rounds){
 a.k=k;a.rounds=rounds??rangedKit[k];a.swing=a.attack=a.reload=a.burstLeft=0;
 a.bind=a.lunge=a.strike=null;a.close=a.prone=a.layLow=false;a.cd=.47;a.scan=0;
 a.pickup=elapsed+.39;a.actionKind=pose.duck;a.action=.39;
 if(a===hero){
  $('attack').classList.remove('primed');$('attack').textContent=ranged(a)?'Fire':'Strike'
 }
}
function stash(a,k=a.k){
 if(!canSwap(k)||drops.length>=230||a.rounds===0)return;
 drops.push({k,rounds:a.rounds,x:a.x+6*a.face,y:a.y+4})
}
function pickup(a,drop){
 const old=a.k;
 if(drop.shield){a.shield=drop.shield;a.actionKind=pose.duck;a.action=.35;return}
 if(a.shield){drops.push({shield:a.shield,x:a.x,y:a.y});a.shield=0}
 a.outfit??=old;stash(a);equip(a,drop.k,drop.rounds);
 if(drop.artillery){a.outfit=undefined;a.bailed=true;a.cd=2;a.line='Gun ready!';a.say=1;logEvent('Captured artillery',a.t);return}
 a.say=.95;a.line=rangedKit[a.k]?'Armed!':'New blade!';
 logEvent(names[old]+' #'+a.id+' took '+names[a.k]+' gear',a.t)
}
function nearbyGear(u,max,auto){
 let best=max*max,slot=-1;
 for(let i=0;i<drops.length;i++){
  const b=drops[i];if(b.shield?(!shieldHP(u.k)||u.shield):(!canSwap(u.k)||auto&&!rangedKit[b.k]&&!(b.artillery&&!u.bailed&&u.id%3===0)))continue;
  const d=(u.x-b.x)**2+(u.y-b.y)**2;
  if(d<best&&(biome!==10||!wallBetween(u,b))){slot=i;best=d}
 }
 return slot
}
function looseWeapon(u){
 if(u===hero||u.scanLoot>0||!drops.length||!footBlade(u.k)||u.swing>0)return false;
 u.scanLoot=.24;
 const index=nearbyGear(u,23,true);
 if(index<0)return false;
 pickup(u,drops.splice(index,1)[0]);return true
}
function dryWeapon(u){
 if(!rangedKit[u.k]||u.rounds>0||u.attack>0||u.swing>0)return false;
 u.outfit??=u.k;equip(u,sidearm(u.k));u.say=1;u.line='Out of ammo!';return true
}
function kitPanel(){
 if(!hero||playback)return;
 const a=hero,index=nearbyGear(a,40,false),item=drops[index],still=paused;
 paused=true;updateUI();
 const done=()=>{paused=still;updateUI()};
 modal('Equipment · '+names[a.k],'<p>'+(a.rounds!=null?a.rounds+' shots left. ':'')+'Pick up gear within 40 paces. Dropping a primary weapon draws your backup. Lying prone protects you while stationary.</p>',[
 ['Back',done],[item?'Take '+(item.shield?'shield':names[item.k]+' gear'):'No gear nearby',()=>{gearChange(a,0,index);done()}],
 [(a.k===3||a.k===38)?'Leave gun':'Drop weapon',()=>{gearChange(a,1);done()}],
 [horse(a.k)?'Dismount':a.layLow?'Stand up':'Go prone',()=>{gearChange(a,2);done()}]]);
 const b=$('choices').children;b[1].disabled=!item;b[2].disabled=a.k!==3&&a.k!==38&&(!canSwap(a.k)||a.k===8);
 b[3].disabled=!horse(a.k)&&![4,11,12,14].includes(a.k)
}
function gearArt(d,x,y,z){
 if(d.artillery){drawnGun(x,y,z,d.k===38);return true}
 if(d.shield){
  ellipse(x,y,8*z,6*z,ink);ellipse(x,y,7*z,5*z,'#ab854e');ellipse(x,y,4*z,3*z,'#58616a')
 }else if(!rangedKit[d.k]){
  const len=braceWeapon(d.k)?17:10;
  line(x-len*z,y+3*z,x+len*z,y-3*z,ink,4*z);line(x-len*z,y+3*z,x+len*z,y-3*z,'#bc915c',2*z);
  line(x,y,x+len*z,y-3*z,'#ede7d6',2*z)
 }else return false;
 weaponGlint(x+5*z,y-2*z,z);return true
}
function unseat(u,impact){
 const k=u.k;
 looseHorses.push({k,t:u.t,x:u.x,y:u.y,face:u.face,dir:u.id%2?1:-1,variant:u.variant,at:elapsed});
 u.outfit=undefined;u.momentum=0;u.rideThrough=0;
 equip(u,({6:1,26:11,36:2,37:0})[k]);u.shield=0;
 u.say=.9;u.line='On foot!';
 if(impact){u.air=14;u.vh=26;u.stun=.43;u.flightDir=-u.face}
}
function ridersStep(dt){
 for(const a of looseHorses){
  a.x+=a.face*dt*109;a.y+=dt*a.dir*(41+24*Math.sin((elapsed-a.at)*4))
 }
 while(looseHorses.length&&elapsed-looseHorses[0].at>5)looseHorses.shift()
}
function ridersArt(){
 for(const a of looseHorses){
  const [x,y,z]=toScreen(a.x,a.y);
  g.save();g.translate(x,y);g.scale(a.face*z,z);g.globalAlpha=clamp(5-(elapsed-a.at),0,1);
  g.drawImage(sprite(a.k,a.t,Math.floor((elapsed-a.at)*17)%8,pose.rest,a.variant,false,a.k,0,0,0,false,true),-36,-71);g.restore()
 }
}
function proneArt(u){
 const recoil=u.attack>0?Math.round(4*u.attack/returnTime[u.k]):0;
 const step=u.walk?Math.round(Math.sin(u.step*.785)*4):0;
 const load=u.cd>.28&&u.reload>0&&u.attack<=0,body=u.pattern?fabrics[u.pattern.dye]:cloth[u.t];
 const limb=(x,y,X,Y,w,c)=>{line(x,y,X,Y,ink,w+2);line(x,y,X,Y,c,w)};
 const b=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
 const skin=['#fac398','#cb8969','#b27454'][u.variant];
 for(let j of [-1,1]){
  const knee=-18+step*j,ankle=-28+step*j;
  limb(-11,-6,knee,-5+j,4,j<0?'#565446':dark[u.t]);limb(knee,-5+j,ankle,-4+j,3,'#675844');
  b(ankle-3,-7+j,5,7,ink);b(ankle-2,-6+j,3,4,'#5d4432')
 }
 limb(-13,-7,2,-11,9,body);b(-14,-12,3,10,'#493126');b(-11,-10,2,6,colors[u.t]);
 b(-8,-17,10,7,ink);b(-7,-16,8,6,'#705e3f');b(-7,-16,8,2,'#a39368');
 b(2,-20,11,12,ink);b(4,-18,8,8,skin);b(10,-15,2,2,ink);
 b(1,-22,12,6,ink);b(3,-23,8,2,ink);b(2,-21,10,4,body);
 b(0,-18,15,2,ink);b(3,-21,7,1,colors[u.t]);
 const tilt=load?-2:0;
 limb(2-recoil,-10,24-recoil,-10+tilt,3,'#905838');limb(17-recoil,-11+tilt,32-recoil,-11+tilt,1,'#bcc5b9');
 b(29-recoil,-13+tilt,2,4,ink);b(14-recoil,-10+tilt,4,6,ink);
 limb(-1,-11,6+step,-3,4,body);limb(6+step,-3,load?12:17-recoil,load?-6:-9,3,skin)
}
function loader(u){
 const dead=u.hp<=u.maxHp*.43,cycle=clamp(1-u.cd/stats[u.k][4],0,1);
 g.save();g.translate(-17,dead?0:-5);g.scale(.82,.82);
 if(dead){g.globalAlpha=.45;g.rotate(-1.54)}
 const lift=cycle>.46&&cycle<.82;
 g.drawImage(sprite(4,u.t,-1,lift?pose.load:pose.duck,1,false,4,0,0,0,true),-36,-71);
 if(!dead){
  const x=lift?13+Math.sin((cycle-.46)*8.6)*12:3;
  line(-2,-17,x,-13,ink,6);line(-2,-17,x,-13,cloth[u.t],4);
  ellipse(x,-13,4,4,'#242424');ellipse(x-1,-14,1.4,1.4,'#989799')
 }
 g.restore()
}
function abandonGun(u){
 drops.push({artillery:true,x:u.x,y:u.y,k:u.k});
 logEvent(names[u.k]+' #'+u.id+' abandoned the gun',u.t);
 u.outfit=u.k;u.bailed=true;equip(u,8);u.retreat=1.15;u.say=.88;u.line='Leave the gun!'
}
function drawnGun(x,y,z,mortar){
 g.save();g.translate(x,y);g.scale(z,z);
 line(-13,-3,13,-10,'#35271b',6);line(-13,-4,12,-11,'#a67945',3);
 const X=mortar?12:28,Y=mortar?-25:-15;
 line(3,-10,X,Y,ink,9);line(4,-11,X,Y-1,'#61666a',5);
 ellipse(5,-7,8,8,ink);ellipse(5,-7,6,6,'#a17241');ellipse(5,-7,4,4,'#433224');
 for(let i=0;i<6;i++)line(5,-7,5+Math.cos(i*1.047)*6,-7+Math.sin(i*1.047)*6,'#c48c55',1);
 ellipse(5,-7,2,2,gold);g.restore();weaponGlint(x+X*z,y+Y*z,z)
}
