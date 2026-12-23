// A group shares the space around its current opponent. Re-plan six times
// per second using simulation time only, with the front feet claiming first.
const tauCircle=Math.PI*2, approachGroups=[];
function fieldMelee(){return !playback||playback.melee>=17}
function marchingFoot(u){
 return u!==hero&&u.hp>0&&!u.crossing&&!u.air&&u.stun<=0&&u.shaken<=elapsed&&
  (!u.command||u.command==='charge')&&!ranged(u)&&!mount(u.k)&&!huge(u.k)&&u.k!==16&&u.k!==42
}
function wrapPlan(){
 approachGroups.length=0;
 for(const u of units){
  u.pressed=0;u.escapeX=u.escapeY=0;
  if(u.approaches)u.approaches.length=0
 }
 for(const u of units){
  const v=u.target;
  if(!v||!marchingFoot(u)||u.waiting||u.flanking||v.hp<=0||v.crossing||v.air||
    (biome===10&&wallBetween(u,v)))continue;
  const dx=u.x-v.x,dy=u.y-v.y,d=dx*dx+dy*dy;
  if(d>116*116)continue;
  u.gap2=d;
  if(!v.approaches)v.approaches=[];
  if(!v.approaches.length)approachGroups.push(v);
  v.approaches.push(u);
  if(d<55*55)v.pressed++
 }
 for(const v of approachGroups){
  const group=v.approaches;
  if(group.length<2)continue;
  group.sort((a,b)=>a.gap2-b.gap2||a.id-b.id);
  const large=huge(v.k)||mount(v.k);
  const n=large?9:6,arc=tauCircle/n;
  // One edge faces each approach. Offset the edges so a pair never
  // stands directly in front of and behind a short target on screen.
  const phi=((v.id*37%7)-3)*.039;
  let used=0,closed=0,px=0,py=0;
  const cell=Math.floor(v.x/52)+64*Math.floor(v.y/52);
  for(let j=-64;j<=64;j+=64)for(let i=-1;i<=1;i++){
   const block=grid.get(cell+i+j);
   if(!block)continue;
   for(const b of block){
    if(b===v||b.hp<=0||b.air||b.crossing||b.t!==v.t&&b.target===v)continue;
    const x=b.x-v.x,y=b.y-v.y;
    if(x*x+y*y<(large?51:41)**2)closed|=1<<((Math.round((Math.atan2(y,x)-phi)/arc)+n)%n)
   }
  }
  for(const u of group){
   const x=u.x-v.x,y=u.y-v.y,d=Math.sqrt(u.gap2)||1;
   const angle=Math.atan2(y,x),home=Math.round((angle-phi)/arc)+n;
   if(d<55){px-=x/d;py-=y/d}
   let side=(y*Math.sign(x||1)>0?1:-1);
   if(Math.abs(y)<3)side=u.id%2?1:-1;
   const old=u.around===v&&u.arcUntil>elapsed?u.sector:-1;
   const close=d<stats[u.k][2]+(size(v)-1)*11+3;
   let best=Infinity,slot=-1;
   for(let j=0;j<n;j++){
    const h=(home+side*(j%2?1:-1)*Math.ceil(j/2)+n)%n;
    if((used|closed)&(1<<h))continue;
    const a=phi+h*arc;
    const diff=Math.abs(Math.atan2(Math.sin(a-angle),Math.cos(a-angle)));
    const cost=diff-(h===old?.82:0);
    if(cost>=best)continue;
    best=cost;slot=h
   }
   // A fighting front rank never leaves an opponent to orbit a blocked slot.
   if(close&&(slot<0||best>arc*.89))slot=home%n;
   u.around=v;u.arcUntil=elapsed+.19;u.sector=slot;
   if(slot>=0){
    used|=1<<slot;
    const a=phi+slot*arc;
    u.edgeX=Math.cos(a);u.edgeY=Math.sin(a)
   }else{
    // Follow the less crowded shoulder until a place opens.
    const prev=old<0&&u.waitSide&&u.waitUntil>elapsed?u.waitSide:side;
    u.waitSide=prev;u.waitUntil=elapsed+.35
   }
  }
  if(v.pressed>=3){
   const l=Math.hypot(px,py);
   if(l>.5){v.escapeX=px/l;v.escapeY=py/l}
  }
 }
}
function pressStep(u,v,d,dx,dy,reach){
 if(!marchingFoot(u)||u.swing>0||u.flanking||u.waiting||u.lunge||boundBlade(u))return;
 // An isolated guard backsteps out of the crush between blows.
 if(u.pressed>=3&&u.cd>.15&&u.attack<=0&&!u.lockedRow&&u.allies<2&&
   (u.escapeX||u.escapeY)&&d<reach+12){
  u.withdraw=elapsed+.16;
  return [u.escapeX*.53,u.escapeY*.53]
 }
 if(u.around!==v||u.arcUntil<=elapsed||d>118||u.attack>0)return;
 const x=-dx/d,y=-dy/d;
 // Reset outside the next swing. Those in front of the opponent open
 // their stance farther to the side as they recover.
 if(v.pressed>=3&&u.strikes&&u.cd>.29&&d<reach+16&&!u.lockedRow){
  const step=clamp((reach+11-d)/9,-.28,1);
  const sway=clamp(((u.sector<0?x:u.edgeX)-x)*1.25,-.58,.58);
  u.withdraw=elapsed+.16;
  return [x*step+sway,y*step]
 }
 if(u.sector<0){
  if(d<reach+2)return;
  const push=clamp((d-reach-19)/22,-.28,.89);
  return [-x*push-y*u.waitSide*.58,-y*push+x*u.waitSide*.58]
 }
 const cos=x*u.edgeX+y*u.edgeY,sin=x*u.edgeY-y*u.edgeX;
 const side=Math.sign(sin)||1;
 const ring=Math.max(reach-2,(size(u)+size(v))*11+1);
 const turn=Math.abs(sin)>.03||cos<0?side*clamp((1-cos)*2.3+.31,0,1):0;
 if(cos<.79&&d>ring-3){
  const inward=clamp((d-ring-12)/33,-.44,.76);
  return [-x*inward-y*turn,-y*inward+x*turn]
 }
 if(d<reach){
  if(u.stepBack>elapsed||u.cd<.19)return;
  if(Math.abs(sin)>.24)return [-y*sin*.76,x*sin*.76];
  return
 }
 const h=clamp(d-ring,6,36),along=clamp(sin*ring/h,-.82,.82);
 return [-x-y*along,-y+x*along]
}

// A shield carrier under pressure can check one incoming blow. Unlike a
// charge, this only creates space and cannot damage or launch the attacker.
function checkRush(u){
 if(u.pressed<3||!u.shield||!marchingFoot(u)||u.command||u.dug||u.lockedRow||
    u.action>0||u.swing>0||u.attack>0||u.checkAfter>elapsed||boundBlade(u))return false;
 let threat=null,soon=.165;
 for(const a of u.approaches){
  if(a.hp<=0||a.air||a.target!==u||a===hero||a.heavy||a.stun>0||!(a.swing>0&&a.swing<soon))continue;
  const x=a.x-u.x,y=a.y-u.y;
  if(x*x+y*y>33*33||Math.abs(y)>26)continue;
  threat=a;soon=a.swing
 }
 if(!threat)return false;
 const a=threat,x=a.x-u.x,y=a.y-u.y,d=Math.hypot(x,y)||1;
 u.face=x<0?-1:1;u.target=a;u.actionKind=pose.bash;u.action=.22;
 u.brace=.26;u.checkAfter=elapsed+2.65;u.scan=.36;
 a.swing=0;a.cd=Math.max(a.cd,.36);a.stun=.18;
 a.vx+=x/d*121;a.vy+=y/d*121;a.checked=elapsed+.25;
 u.vx-=x/d*18;u.vy-=y/d*18;
 footDust(a,.94);clang((a.x+u.x)*.5,false);
 return true
}
// A small file advances together toward a breach. The offset weakens as
// contact approaches. Fixed orders and scenario routes have precedence.
function fileAdvance(u,v,d,dx,dy,reach){
 if(biome===10||!marchingFoot(u)||u.waiting||u.flanking||u.command||u.q.stance||u.swing>0||
   u.attack>0||u.fill?.until>elapsed||d<reach+4||d>208||units.length<22)return;
 const lane=Math.floor((u.lane+512+u.t*46)/87);
 const wave=Math.sin(lane*4.23+u.t*1.83);
 const advance=clamp((d-reach-4)/47,0,1);
 // The two sides favour different lanes. Followers hold an open shoulder
 // behind an engaged friend instead of steering into their backs.
 const a=u.fileAhead;
 if(a&&a.hp>0&&a.target?.hp>0&&Math.abs(a.x-u.x)<43&&Math.abs(a.y-u.y)<16&&
    (a.swing>0||a.attack>0||a.pressed)){
  const side=Math.sign(u.y-a.y)||Math.sign(wave)||1;
  return [.49*dx/d,.2*dy/d+side*.86,1.05]
 }
 if(u.strikes||d<reach+14)return;
 const flank=(lane+.5)*87-512-u.t*46+wave*18;
 const drift=clamp((flank-u.y)/52,-.68,.68);
 return [dx/d,dy/d*.58+drift*advance,1+wave*.41*advance]
}

// Cosmetic parameters are stable for the life of a fighter. They never
// consume combat randomness, alter collision radii or grant extra reach.
function appearance(u){
 if(mount(u.k)||huge(u.k)||[3,16,38,42,46].includes(u.k))return;
 const h=Math.imul(u.id*2311+u.k*19+u.t*401,0x9e3779b1)>>>0;
 u.stature=.918+(h%17)*.01025;
 u.shoulders=.926+((h>>>9)%13)*.0125;
 u.leadFoot=((h>>>18)%5-2)*.62;
 u.carriage=((h>>>23)%9-4)*.014;
 u.cadence=.91+((h>>>11)%11)*.018;
 u.weaponBias=((h>>>7)%9-4)*.045
}
function bodyProfile(p,u,point,prepare){
 const width=u.shoulders,height=u.stature;
 let lean=0,drop=0;
 if(!u.air&&!u.dead&&u.attack<=0&&!u.swing&&!prepare&&!boundBlade(u)){
  const gait=u.step*Math.PI/4;
  const shuffle=clamp((u.crossFoot-elapsed)/.16||0,0,1);
  const retreat=clamp((u.withdraw-elapsed)/.16||0,0,1);
  const weight=u.walk?Math.sin(gait):Math.sin(elapsed*(2+u.cadence)+u.id);
  lean=u.carriage+weight*.029+shuffle*(u.crossDir||0)*.05;
  drop=shuffle*(.06+.027*Math.cos(2*gait))+retreat*.057;
  if(u.pressed>=3&&u.shield&&u.action<=0)drop+=.035
 }
 p.transform(width,0,-lean,height-drop,0,0);
 // Maintain the original impact point even for short or broad fighters.
 if(point){point[0]/=width;point[1]/=height}
 if(prepare&&prepare.point!==point){prepare.point[0]/=width;prepare.point[1]/=height}
}

function ringOfSteel(){
 const q=(t,k,x,y,n)=>({t,k,x,y,n,s:0});
 return [q(0,5,-52,0,1),q(1,0,85,-13,7),q(1,7,133,-79,4),q(1,1,140,72,4),q(1,19,180,-2,4)]
}

function brokenRanks(){
 const q=(t,k,x,y,n)=>({t,k,x,y,n,s:0});
 return [
  q(0,0,-72,-151,5),q(0,7,-123,-137,4),q(0,19,-61,4,3),q(0,0,-82,154,5),q(0,25,-175,134,4),q(0,1,-211,-41,4),
  q(1,18,115,-153,4),q(1,19,64,8,6),q(1,7,120,-6,3),q(1,31,84,137,3),q(1,33,146,166,4),q(1,1,226,-104,5)]
}

function lastGuard(){
 return [{t:0,k:19,n:1,x:-46,y:0,s:0},{t:1,k:0,n:7,x:80,y:0,s:0}]
}
