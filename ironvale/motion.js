'use strict';
// A moving hand, elbow and weapon sit over the cached body. Weapon lengths are in
// sprite pixels. Only a committed strike needs this layer.
const arms={
 0:['sword',16],1:['spear',30],5:['maul',19],6:['lance',41],
 7:['axe',18],8:['foil',20],18:['cleaver',19],19:['mace',16],
 24:['sabre',21],25:['hook',32],31:['twins',16],33:['great',31],
 37:['sabre',23],40:['maul',20],41:['fork',19],44:['spade',21]
};
const handBow=k=>k===2||k===28||k===36;
const gunLengths={4:27,11:27,12:33,13:16,14:34,26:21,27:25,39:22};
const blend=(a,b,t)=>a+(b-a)*t;
function ease(t){t=clamp(t,0,1);return t*t*(3-2*t)}
function chest(k){
 return horse(k)?35:k===16||k===42?10:k===22?36:k===41?16:21
}
function lockStrike(u,v){
 // Snapshot the actual contact. Retargeting after a kill must not drag a blade
 // across to an unrelated soldier during the follow-through.
 const face=v.x===u.x?u.face:Math.sign(v.x-u.x);
 u.strike={face,x:v.x,y:v.y,h:chest(v.k)*figureSize(v),size:figureSize(v),blocked:false,at:elapsed};
}
function strikePose(u,state){
 return boundBlade(u)||(arms[u.k]||u.close)&&!u.dead&&!u.air&&!u.crossing&&(
  u.swing>0||u.attack>0||u.lunge||u.missUntil>elapsed)&&
  ![pose.flinch,pose.duck,pose.guard,pose.kick,pose.bash].includes(state)
}
function facing(u){
 return u.strike&&u.attack>returnTime[u.k]*.19&&!u.swing&&!u.dead&&!u.air&&!u.block?u.strike.face:u.face
}
function localContact(u,x,y,s,face){
 const v=u.lunge?.v||(u.swing>0?u.target:u.strike);
 if(!v)return [stats[u.k][2],-21,false];
 const [X,Y,S]=toScreen(v.x,v.y),end=v===u.strike;
 const h=end?v.h:chest(v.k)*figureSize(v);
 const blocked=end?v.blocked:v.shield>0&&(v.block||v.brace>0);
 const off=(end?v.size:figureSize(v))*(blocked?12:3);
 return [Math.max(4,(X-x)*face/s-off*S/s),clamp((Y-y-h*S)/s,-65,14),blocked]
}
// Draw the grip and blade as a single rigid object. The elbow folds to take up
// the distance on short strikes. Long shafts slide through the forward hand.
function swingWeapon(p,u,socket,point,prepare){
 const k=u.k,team=u.t,[type,len]=u.close?['knife',12]:arms[k];
 const [sx,sy,skin]=socket,[tx,ty,stopped]=point;
 const thrust=type==='knife'||type==='foil'||type==='spear'||type==='lance'||type==='fork'||type==='hook'||(k===0||k===19)&&u.style;
 const pole=type==='spear'||type==='lance'||type==='hook'||type==='fork';
 const big=k===5||k===40||k===33;
 const two=big||pole||k===7||k===44;
 const bronze='#bc773c',steel='#a6baca',shine='#fff5d7',belt='#714332',tint=colors[team];
 const bind=boundBlade(u),lowCut=u.cut===2&&!thrust&&!big;
 const time=prepare&&!prepare.attacking&&!(u.swing>0)?-1:swingClock(u);
 // Time zero is the same tick that resolves damage and any deflection.
 const wind=ease((time+1)/.46),drive=ease((time+(thrust?.45:.52))/(thrust?.45:.52));
 const follow=ease((time-.105)/.395),back=ease((time-.39)/.61);
 const d=Math.hypot(tx-sx,ty-sy)||1,theta=Math.atan2(ty-sy,Math.max(1,tx-sx));
 const aim=clamp(theta,-1.49,1.39);
 const rest=pole?k===6?-.15:u.walk?-.29:-.68:type==='knife'?-.42:-1.05;
 const start=lowCut?.72:u.cut===1&&!thrust?-2.78:thrust?aim+(k===25&&u.style?-.39:.11):big?-2.48:k===37?-1.86:type==='twins'&&u.style?-1.72:-2.19;
 let angle=blend(blend(blend(rest,start+(u.weaponBias||0)*(thrust?.5:1),wind),aim,drive)+(stopped?(lowCut?.51:-.53):lowCut?-.92:thrust?.12:big?.87:.68)*follow,rest,back);
 // In a tight press, slide the grip along a pole. Short blades may
 // foreshorten a little, but keep their silhouette and strike with the edge.
 const range=pole?clamp(d-8,6,len):clamp(d-3,len*.81,len);
 const ext=clamp(d-range,pole?1:two?-3:-5,big?19:16);
 const holdX=pole?7:two?10:9,holdY=sy+4;
 let gx=blend(blend(blend(holdX,thrust?sx+1:lowCut?sx+3:sx-3,wind),sx+ext*Math.cos(aim),drive)+(stopped?-5:thrust?-2:1)*follow,holdX,back);
 let gy=blend(blend(blend(holdY,thrust?sy+6:lowCut?sy+7:sy-12,wind),sy+ext*Math.sin(aim),drive)+(stopped?-4:lowCut?-8:thrust?2:7)*follow,holdY,back);
 let length=blend(len,range,drive*(1-back));
 if(bind||prepare){
  const t=prepare?0:(elapsed-u.bind.at)/u.bind.duration,release=ease((t-.56)/.44);
  const [crossX,crossY]=prepare?prepare.point:point;
  const into=prepare?prepare.weight:1;
  // Above the shoulders, meet on the upper third of each edge. Long
  // weapons pivot more vertically so they clear the other fighter's head.
  const span=pole?clamp(crossX+7,10,len):len;
  const along=Math.min(span*(pole?.74:.71),Math.max(7,-crossY-11));
  const crossing=-Math.acos(clamp((crossX-3)/along,.26,.83));
  const tilt=crossing+.048*Math.sin(t*14)+(u.bind?.lead?.23:-.19)*release;
  const dstX=crossX-Math.cos(tilt)*along,dstY=crossY-Math.sin(tilt)*along;
  gx=blend(gx,blend(dstX,holdX,release),into);gy=blend(gy,blend(dstY,holdY,release),into);
  angle=blend(angle,blend(tilt,rest,release),into);length=blend(length,blend(span,len,release),into)
 }
 // Keep the lowest edge of a heavy head just clear of the earth on the downswing.
 const floor=big||type==='axe'||type==='spade'?-7:-2;
 const edge=gy+length*Math.sin(angle);
 if(edge>floor){
  gy-=Math.min(6,edge-floor);
  if(Math.abs(angle)<1.55)angle=Math.min(angle,Math.asin(clamp((floor-gy)/length,-1,1)))
 }
 const c=Math.cos(angle),s=Math.sin(angle);
 // Keep both elbows inside their reach, including high and end-on strikes.
 const reach=Math.hypot(gx-sx,gy-sy),limit=big?19:16;
 if(reach>limit){gx=sx+(gx-sx)*limit/reach;gy=sy+(gy-sy)*limit/reach}
 const grip=pole?10:7;
 const rear=Math.min(grip,Math.max(1,17-((sx-gx)*c+(sy-gy)*s)));
 function box(x,y,w,h,col){p.fillStyle=col;p.fillRect(Math.round(x),Math.round(y),w,h)}
 function stroke(x,y,X,Y,width,col){
  p.strokeStyle=col;p.lineWidth=width;p.beginPath();p.moveTo(Math.round(x),Math.round(y));p.lineTo(Math.round(X),Math.round(Y));p.stroke()
 }
 function shaft(x,y,X,Y,w,col){stroke(x,y,X,Y,w+2,ink);stroke(x,y,X,Y,w,col)}
 function arm(X,Y,far){
  const dx=X-sx,dy=Y-sy,L=Math.hypot(dx,dy)||1;
  const bend=Math.min(8,Math.sqrt(Math.max(1,78-L*L*.25)));
  const ex=(sx+X)*.5-(dy/L)*bend*(far?.67:1),ey=(sy+Y)*.5+Math.abs(dx/L)*bend;
  const width=big?4:3;
  shaft(sx,sy,ex,ey,width,far?dark[team]:cloth[team]);
  shaft(ex,ey,X,Y,width,k===5||k===33||k===37?steel:skin);
  stroke(ex,ey,blend(ex,X,.38),blend(ey,Y,.38),width,belt);
  box(X-2,Y-2,5,5,ink);box(X-1,Y-1,3,3,bronze)
 }
 p.save();p.lineCap='square';
 if(two)arm(gx-c*rear,gy-s*rear,true);
 else if(type==='twins'||type==='foil'){
  const bx=sx-8+follow*7,by=sy+6-wind*4+drive*5;
  arm(bx,by,true);
  shaft(bx,by,bx-7,by-11,2,type==='twins'?bronze:steel);
  if(type==='twins')shaft(bx-11,by-9,bx-4,by-13,3,steel)
 }
 // A short edge highlight follows the actual arc instead of a generic ring.
 if(!bind&&!prepare&&!thrust&&time>-.39&&time<.32){
  const r=length-1;
  p.save();p.translate(gx,gy);
  const end=angle,trail=(lowCut?-1:1)*(stopped&&time>.06?-.38:.78);
  p.globalAlpha*=.53*(1-Math.abs(time)*2.3);
  for(let j=0;j<4;j++){
   const a=end-trail*j/4,b=a-trail/4;
   stroke(Math.cos(a)*r,Math.sin(a)*r,Math.cos(b)*r,Math.sin(b)*r,2.4-j*.43,shine);
   p.globalAlpha*=.71
  }
  p.restore()
 }
 arm(gx,gy,false);
 p.save();p.translate(Math.round(gx),Math.round(gy));p.rotate(angle);
 const L=Math.round(length);
 if(pole){
  const tail=type==='lance'?15:12;
  shaft(-tail-(len-L),0,L-3,0,2,'#be8248');box(-tail-(len-L),-1,4,2,gold);
  shaft(L-6,0,L,0,2,steel);box(L-5,-1,5,1,shine);
  box(L-9,-2,2,4,gold);
  if(type==='hook'){
   shaft(L-8,-4,L-6,6,4,steel);box(L-9,5,6,2,shine);box(L-11,-6,5,2,steel)
  }else if(type==='fork'){
   for(let j of [-1,1])shaft(L-6,0,L-1,j*4,1,shine)
  }else if(type==='lance'){
   for(let j=0;j<9;j++){const h=1+Math.sin(j*.48+time*6)*1.5;box(L-9-j,h,1,8-j*.61,cloth[team]);box(L-9-j,h,1,1,tint)}
  }
 }else if(['axe','twins','maul','mace','spade'].includes(type)){
  shaft(two?-10:-4,0,L,0,2,bronze);
  if(type==='maul'||type==='mace'){
   const r=type==='maul'?7:4;
   shaft(L-1,-r,L-1,r,r+1,'#697891');box(L-4,-r,6,r*2,steel);
   box(L-3,-r-1,2,2*r+2,gold);box(L-4,-2,5,5,dark[team]);box(L-3,-1,3,3,tint);
   box(L+2,-r,1,2*r,shine)
  }else if(type==='spade'){
   shaft(L-6,0,L,0,6,steel);box(L-3,-3,2,6,shine)
  }else{
   for(let j=-3;j<7;j++){let w=3+Math.max(0,Math.floor(j*.5));box(L-w-1,j-1,2*w+2,3,ink);box(L-w,j,2*w,1,j>3?shine:steel)}
   box(L-2,-2,4,4,bronze)
  }
 }else{
  const width=type==='great'||type==='cleaver'?4:type==='foil'?1:2;
  shaft(two?-8:-4,0,1,0,2,belt);
  shaft(0,0,L,0,width,steel);box(2,-Math.ceil(width/2),L-2,1,shine);
  if(type==='sabre')shaft(L-3,0,L+2,-2,1,shine);
  shaft(0,-4,0,4,1,gold);box(-2,-1,3,3,belt)
 }
 // Knuckles in front of the haft anchor both hands during a slide.
 for(let hand=0;hand<(two?2:1);hand++){
  const h=hand?-rear:0;
  box(h-2,-2,4,5,ink);box(h-1,-1,2,3,hand?'#92512e':'#c2824a');
  box(h-1,-2,2,1,big?steel:'#f5c58a')
 }
 p.restore();
 if((k===0||k===19)&&u.shield>0){
  // The shield opens for the swing and comes across the chest on recovery.
  const h=k===19?25:20,w=k===19?15:13,X=blend(10,3,drive*(1-back)),Y=sy+7;
  arm(X,Y,true);
  for(let i=0;i<w;i++){
   const edge=Math.round(X-w*.5+i),cut=k===19?0:Math.round(Math.abs(i-w/2)*.8);
   box(edge,Y-h*.5,1,h-cut,ink);
   if(i&&i<w-1)box(edge,Y-h*.5+1,1,h-2-cut,gold);
   if(i>1&&i<w-2)box(edge,Y-h*.5+2,1,h-4-cut,i<w*.5?dark[team]:cloth[team])
  }
  if(k===0){
   stroke(X-4,Y,X,Y-4,1,tint);stroke(X,Y-4,X+4,Y,1,tint);
   box(X,Y+1,1,5,gold);box(X-1,Y-1,3,3,shine);box(X-5,Y-9,10,1,shine)
  }else{
   box(X-1,Y-10,2,20,gold);box(X-5,Y-2,10,4,gold);box(X-3,Y-2,6,4,steel)
  }
  if(u.pattern)crestShield(box,X,Y,u.pattern)
 }
 box(sx-3,sy-2,6,5,cloth[team]);box(sx-3,sy-2,6,1,big?shine:tint);
 p.restore()
}
// The line of fire uses the same depth and hill projection as the battlefield.
// The barrel rises on the approach, holds level for the shot, then kicks back.
function aimShot(k,x,y){
 const theta=Math.atan2(y+(horse(k)?41:26),Math.max(12,x));
 return clamp(theta,-1.16,1.16)-(handBow(k)?.32:k===9?.065:0)
}
// Keep the original line used by collision checks. Only the visible projectile
// and exhaust leave the tip of the posed weapon.
function shotOrigin(u,v,x,h){
 const k=u.k,s=figureSize(u),face=u.strike.face;
 if(u.prone)return {x:u.x+face*31*s,h:10*s};
 if(!gunLengths[k]&&!handBow(k)&&k!==9)return {x,h};
 const dx=Math.abs(v.x-u.x)-3*figureSize(v);
 const dy=(v.y-heightAt(v.x,v.y)-u.y+heightAt(u.x,u.y))*depth()-u.strike.h;
 const a=aimShot(k,dx/s,dy/s),len=gunLengths[k]||(k===9?25:18);
 const lift=[13,26,27,39].includes(k)?2:0;
 return {x:u.x+face*s*(len*Math.cos(a)+lift*Math.sin(a)),
  h:s*((horse(k)?41:26)-len*Math.sin(a)+lift*Math.cos(a))}
}
function shotWeapon(p,u,socket,point){
 const k=u.k,[sx,sy,skin]=socket,[tx,ty]=point, bow=handBow(k),cross=k===9;
 const pre=u.swing>0?clamp(1-u.swing/windTime[k],0,1):1;
 const post=u.swing>0?0:clamp(1-u.attack/returnTime[k],0,1);
 const kick=u.swing>0?0:Math.sin(Math.min(1,post/.15)*Math.PI/2)*(1-ease(post/.61));
 const draw=ease(pre/.79)*(1-ease(post/.89));
 const pivot=horse(k)?-39:-24;
 const theta=aimShot(k,tx,ty);
 const angle=blend(k===4?-.32:.16,theta,draw)-kick*(bow?.06:.14);
 const x=bow?0:-3*kick,y=pivot-2*draw;
 const team=u.t,steel='#aebec6',light='#fff1cc',oak='#ad693e',stock='#603c34';
 function box(X,Y,w,h,col){p.fillStyle=col;p.fillRect(Math.round(X),Math.round(Y),w,h)}
 function segment(X,Y,A,B,w,col){
  p.strokeStyle=col;p.lineWidth=w;p.beginPath();p.moveTo(X,Y);p.lineTo(A,B);p.stroke()
 }
 function rod(X,Y,A,B,w,col){segment(X,Y,A,B,w+2,ink);segment(X,Y,A,B,w,col)}
 function hand(h,v,elbow){
  const X=x+h*Math.cos(angle)-v*Math.sin(angle),Y=y+h*Math.sin(angle)+v*Math.cos(angle);
  const ex=(sx+X)/2+elbow,ey=(sy+Y)/2+Math.min(7,Math.max(1,8-Math.abs(X-sx)*.25));
  rod(sx,sy,ex,ey,3,cloth[team]);rod(ex,ey,X,Y,3,skin);box(X-2,Y-1,4,3,stock)
 }
 p.save();p.lineCap='square';
 if(bow){
  const pull=u.swing<=0?blend(14,7,ease(post)):blend(6,-4,draw);
  const bend=u.swing<=0?2:2+draw*4,grip=13+2*draw;
  hand(grip,0,0);hand(pull,1,-6);
  p.translate(x,y);p.rotate(angle);
  for(const sign of [-1,1]){
   segment(pull,0,grip-bend,sign*12,1,light);
   rod(grip,0,grip-1,sign*6,2,stock);
   rod(grip-1,sign*6,grip-bend,sign*12,1,'#e6ab56')
  }
  if(u.swing>0){
   rod(pull,0,pull+22,0,1,light);box(pull+1,-2,4,4,colors[team]);
   if(k===28){box(pull+20,-2,5,5,'#fa602b');box(pull+21,-1,3,3,'#fff691')}
  }
 }else{
  const len=gunLengths[k]||25,pistol=[13,26,27,39].includes(k);
  hand(pistol?11:len*.55,2,-1);
  if(!pistol||k===27)hand(pistol?8:6,1,-4);
  p.translate(x,y);p.rotate(angle);
  if(pistol){
   rod(10,4,11,-1,3,oak);rod(10,-2,len,-2,2,steel);
   box(10,-4,4,4,gold);box(len-1,-4,2,4,ink)
  }else{
   rod(0,0,len-1,0,k===12?4:2,k===4||cross?oak:'#47515a');
   box(0,-1,len,1,steel);box(1,-1,8,3,stock);
   if(cross){
    for(let a of [-1,1]){
     rod(len-5,a*9,len,0,1,stock);
     segment(len-5,a*9,post>0?len-4:5,0,1,light)
    }
    if(u.swing>0)box(6,-2,len,1,light)
   }else{
    box(len-2,-2,3,4,ink);box(len-8,-3,2,2,ink);
    if(k===4){box(len-12,0,10,1,oak);box(7,-3,2,3,gold)}
    if(k===11)rod(10,2,12,6,2,stock);
    if(k===14){rod(8,-4,18,-4,2,ink);box(18,-5,2,2,colors[team])}
    if(k===12){
     box(9,2,8,6,ink);box(10,2,6,5,'#938157');
     for(let j=0;j<5;j++)box(9+j,1+2*j,3,1,gold);
     rod(len-8,2,len-4,9,1,steel)
    }
   }
  }
  if(!cross&&kick>.5){
   const r=kick*(k===4?11:7);
   box(len,pistol?-4:-2,r,4,'#ffac3b');box(len,pistol?-3:-1,r+3,2,'#fff4cd')
  }
 }
 p.restore()
}
function riggedShot(u,state){
 return !u.close&&!u.dead&&!u.air&&(u.swing>0||u.attack>0)&&
   (handBow(u.k)||gunLengths[u.k]||u.k===9)&&
   ![pose.guard,pose.flinch,pose.duck,pose.bash,pose.kick].includes(state)
}
// The boot that bears the weight stays on the ground. Knees are solved from
// the moving pelvis and the two sole positions, independent of the arm poses.
function strikeStep(p,u,phase,bind,steel,prepare){
 const k=u.k,heavy=k===5||k===33||k===40||k===7,quick=u.close||k===8||k===31;
 const lift=ease((phase+1)/.41),go=ease((phase+.59)/.54);
 const retract=ease((phase-.18)/.75),release=ease((phase-.51)/.46);
 const into=bind?1-ease(((elapsed-u.bind.at)/u.bind.duration-.56)/.44):prepare?prepare.weight:0;
 const weight=lift*(1-go)*(1-into),push=bind?into:blend(go*(1-retract),1,into),land=bind?into:blend(go*(1-release),1,into);
 const clash=bind?Math.sin((elapsed-u.bind.at)*Math.PI/u.bind.duration):0;
 const stride=blend((quick?6:heavy?4:5)+(u.leadFoot||0)*.6,1,into);
 const stopped=u.strike?.blocked&&phase>0;
 const give=stopped?Math.sin(ease(phase/.52)*Math.PI):0;
 // Drive the feet with distance travelled while the torso follows the
 // weapon clock. A player can reverse the stride without rewinding a cut.
 const run=u.walk&&!bind&&mobileAttack(u)?clamp(Math.hypot(u.mx,u.my)/25,0,1):0;
 const hipX=(push*stride-weight*(heavy?3:2)-give*3-clash*1.6)*(1-run*.55);
 const hipY=-17+weight*(u.cut===2?3:1)+push*(heavy?4:2.8)+clash*1.7+run*Math.cos(u.step*Math.PI/2);
 const lean=-(heavy?.31:.18)*weight+(u.carriage||0)*(1-push)+blend(u.cut===2?.11:.235,.046,into)*push-.13*give;
 const shoe=clamp(((u.plantX??u.x??0)-(u.x||0))*(u.face||1)/figureSize(u),-3,3)*(1-release);
 const base=5+shoe+(u.leadFoot||0);
 function rod(x,y,X,Y,w,col){
  p.strokeStyle=ink;p.lineWidth=w+2;p.beginPath();p.moveTo(x,y);p.lineTo(X,Y);p.stroke();
  p.lineWidth=w;p.strokeStyle=col;p.stroke()
 }
 function foot(front){
  const step=front?land:weight;
  const cycle=(u.step/8+(front?0:.5))%1;
  const footX=8-32*Math.min(cycle,1-cycle);
  const liftY=cycle>.5?Math.sin((cycle-.5)*Math.PI*2)*(heavy?4:6):0;
  const toe=blend(front?base+step*(stride+2):-5+shoe-2*weight-push*2,footX+hipX*.5,run);
  const rise=blend(front?Math.sin(step*Math.PI)*3.4:push*1.6,liftY,run);
  const yy=-3-rise,dx=toe-hipX,dy=yy-hipY;
  const len=Math.max(1,Math.hypot(dx,dy)),bend=Math.sqrt(Math.max(1,68-len*len*.25));
  const kneeX=hipX+dx*.5+dy/len*bend,kneeY=hipY+dy*.5-dx/len*bend;
  rod(hipX,hipY,kneeX,kneeY,4,front?cloth[u.t]:dark[u.t]);
  rod(kneeX,kneeY,toe,yy,3,steel?'#55616a':'#583727');
  p.fillStyle=ink;p.fillRect(toe-2,yy-2,5,5);p.fillRect(toe-2,yy,8,3);
  p.fillStyle='#825035';p.fillRect(toe-1,yy,6,2);
  if(front){p.fillStyle=steel?'#c6d2cd':colors[u.t];p.fillRect(kneeX-2,kneeY-1,4,2)}
 }
 p.save();p.lineCap='round';foot(false);foot(true);p.restore();
 p.translate(hipX,hipY);p.rotate(lean);p.translate(0,17);
 return [hipX,hipY,lean]
}
function bodyTarget(point,body){
 const [dx,dy,a]=body,c=Math.cos(a),s=Math.sin(a);
 const x=point[0]-dx,y=point[1]-dy;
 return [c*x+s*y,c*y-s*x-17,point[2]]
}
function swingClock(u){
 if(boundBlade(u))return 0;
 if(u.lunge)return -.16;
 if(u.swing>0)return -clamp(u.swing/(u.wind||(u.close?.16:windTime[u.k])),0,1);
 if(u.missUntil>elapsed&&u.attack<=0)return 1-(u.missUntil-elapsed)/.21;
 return clamp(1-u.attack/returnTime[u.k],0,1)
}

function troopFrame(p,u,time,state,point,s,prepare){
 if(prepare&&!point)point=prepare.point;
 if(u.stature)bodyProfile(p,u,point,prepare);
 const k=u.k,melee=prepare||strikePose(u,state),shoot=riggedShot(u,state);
 const rig=(melee||shoot)&&!!point;
 const legs=k===22&&!u.dead?Math.floor(time*.012+u.id)%8:u.walk&&!u.dead?Math.floor(u.step):-1;
 const idle=!u.walk&&!u.dead&&(k===32||k===47)?Math.floor(time*.009+u.id)%8:0;
 const active=rig&&melee&&!mount(k)&&k!==16&&k!==42&&k!==46;
 const img=sprite(k,u.t,active?-1:legs,active?pose.rest:state,u.variant,!!shieldHP(k)&&!u.shield,u.outfit,u.style,rig?0:u.aim||0,idle,rig,false,u.pattern,active);
 if(active){
  p.save();
  const body=strikeStep(p,u,swingClock(u),boundBlade(u),k<=1||k===5||k===19||k===33,prepare);
  if(prepare)prepare.point=bodyTarget(prepare.point,body);
  point=bodyTarget(point,body)
 }
 p.drawImage(img,-36,-71);
 if(rig&&img.socket){
  if(melee)swingWeapon(p,u,img.socket,point,prepare);
  else shotWeapon(p,u,img.socket,point)
 }
 if(active)p.restore();
 if(!u.dead)accents(p,u,time,state,s)
}
function accents(p,u,time,state,s){
 const k=u.k,t=u.t;
 if(u.swing>0&&!u.close&&(boltColor[k]||k===46||k===10||k===22)){
  const energy=1-u.swing/windTime[k],col=boltColor[k]||(k===46?'#8cffd9':'#feb956');
  const X=k===22?18:k===10?-1:k===46?12:9,Y=k===22?-45:k===10?-40:k===46?-31:-50;
  p.fillStyle=col;
  for(let i=0;i<4;i++){
   const a=energy*3+i*1.57,r=14-9*energy;
   p.fillRect(Math.round(X+r*Math.cos(a)),Math.round(Y+r*Math.sin(a)),2,2)
  }
 }
 if(s>.61&&u.wardUntil>elapsed&&u.brace>0){
  p.strokeStyle=colors[t];p.lineWidth=1.4;p.beginPath();p.arc(0,-22,18,-1.3,1.1);p.stroke()
 }
}

// One short drill for the field guide, using the actual battle poses and timing.
// It owns no units, targeting state or random numbers from the live battle.
function drill(k,t,seconds,variant=0){
 const outfit=k;k=rigOf(k);
 const pre=windTime[k],post=returnTime[k],period=2.16+pre+post;
 const beat=seconds%period,dt=beat-.84-pre;
 const u={k,t,outfit,id:k+1,variant,style:Math.floor(seconds/period)%2,shield:shieldHP(k),
  step:beat*13%8,walk:beat<.62,swing:beat>=.84?Math.max(0,-dt):0,
  attack:dt>=0?Math.max(0,post-dt):0,cd:dt>=post?Math.max(0,post+1.12-dt):0,
  reload:1.12,action:0,brace:0,block:shieldHP(k)>0&&dt>post+.89,dead:0};
 return [u,seconds*1000,stance(u,seconds*1000),[stats[k][2]/scaleOf(k),-21/scaleOf(k),false]]
}
