// Cost, health, speed, reach, damage, recovery, windup, follow-through.
const companies=['Vanguard','Frontier','Wildlands','Freeblades','Highguard','Hollowfen'];
const recruits=[
 ['Duelist','Dodges one light hit every 3s',3,86,77,30,24,.52,.18,.23],
 ['Crossbowman','Heavy bolt · pierces shields',4,82,52,260,58,2.25,.38,.34],
 ['Grenadier','Lobs bombs over the front line',6,95,42,203,52,3.45,.54,.4],
 ['Rifleman','Fast carbine · close-range jab',5,82,53,252,32,1.28,.21,.29],
 ['MG gunner','Three-round bursts',9,98,37,277,21,2.2,.32,.36],
 ['Medic','Treats nearby allies · sidearm',5,85,56,165,16,1.3,.23,.25],
 ['Sniper','Long rifle · slow, precise shots',8,67,46,386,82,3.3,.68,.39],
 ['Tank','Armored hull · explosive shells',38,635,32,310,68,3.78,.5,.6],
 ['Wolf','Sprints and bites through the flanks',2,54,99,30,18,.57,.17,.21],
 ['Risen','Returns once after falling',2,60,42,26,20,.88,.26,.34],
 ['Orc','Cleaver · enrages when wounded',4,152,52,34,43,1.17,.39,.34],
 ['Warden','Tower shield · mace',5,156,37,30,33,1.06,.31,.36],
 ['Frost mage','Ice shards slow enemies',6,71,44,217,30,1.55,.41,.34],
 ['Tempest','Lightning arcs to two more foes',10,68,40,236,41,2.6,.63,.45],
 ['Drake','Flying fire bursts · splash damage',19,225,76,176,46,2.1,.47,.42],
 ['Colossus','Stone fists · shockwave',24,720,31,52,67,1.85,.74,.56],
 ['Captain','Rallies nearby troops and speeds their attacks',6,147,53,32,32,.85,.23,.34],
 ['Halberdier','Braces and hooks shielded fighters',4,120,48,49,44,1.26,.38,.35],
 ['Dragoon','Mounted pistol · fires while moving',8,129,80,169,31,1.14,.22,.26],
 ['Engineer','Builds cover and repairs armor',6,105,49,182,25,1.69,.32,.26],
 ['Firebow','Flaming arrows burn the ground',7,73,49,227,17,2.17,.55,.32],
 ['Sun priest','Heals nearby troops in waves',7,101,43,154,24,1.51,.36,.39],
 ['Gravebinder','Raises fallen soldiers as Risen',10,84,40,184,28,1.8,.51,.39],
 ['Berserker','Twin axes · strikes faster when hurt',5,148,65,32,26,.61,.21,.25],
 ['Standard bearer','Banner guards allies from missiles',5,136,49,40,24,1.12,.33,.32],
 ['Greatsword','Wide cuts hit up to three foes',6,140,46,43,49,1.48,.52,.46],
 ['Sling runner','Stones slow an enemy for 1s',2,58,67,182,15,1.21,.46,.23],
 ['Javelin hunter','Heavy shafts shatter shields',4,85,59,154,38,1.57,.36,.31],
 ['Horse archer','Wheels away while shooting',7,108,83,207,24,1.42,.41,.29],
 ['Winged hussar','Saber charge · knocks foes aside',9,187,95,42,44,1.2,.36,.32],
 ['Mortar','High shells burst over cover',10,104,26,351,55,4.65,.73,.52],
 ['Line officer','Pistol · speeds nearby shooters',5,90,49,159,26,1.69,.29,.31],
 ['Horned breaker','Rushes in and scatters the line',8,219,54,40,48,1.34,.43,.42],
 ['Marsh jumper','Leaps past the front rank',4,86,66,30,28,.84,.25,.26],
 ['Crawler','Grabs ankles to slow a foe',2,68,47,29,19,.85,.23,.28],
 ['Reed stalker','Poison darts deal lingering damage',4,66,61,171,16,1.44,.31,.28],
 ['Burrower','Tunnels under the enemy line',5,105,48,34,35,1.07,.34,.31],
 ['Bell keeper','Bell restores shields and resolve',5,142,42,35,33,1.26,.41,.37],
 ['Lantern wraith','Leeches life with spectral bolts',7,87,57,174,27,1.69,.4,.31],
 ['Bone drummer','Drum beats speed allied movement',4,89,53,30,19,.87,.2,.22]
];
const shieldHP=k=>k===0?58:k===19?140:k===35?34:k===45?65:0;
const huge=k=>k===5||k===23;
const armor=k=>k===15||k===23;
const mount=k=>k===6||k===26||k===36||k===37||k===15||k===22;
const scaleOf=k=>k===5?2.05:k===23?1.6:k===15?1.27:k===18?1.13:k===19?.91:k===40?1.32:k===44?.82:k===41?.88:1;
const capOf=k=>huge(k)||k===15?8:k===3||k===22||k===38?4:k===6||k===26||k===36||k===37||k===40?2:1;
const boltColor={20:'#61eaff',21:'#d494ff',22:'#ff7a31',29:'#fff19c',30:'#b4ff57'};
const effectsPool=[];
function arc(a,b,color,kind='arc'){
 if(effectsPool.length>=84)effectsPool.shift();
 effectsPool.push({x:a.x,y:a.y,X:b.x,Y:b.y,h:24*size(a),H:19*size(b),color,kind,t:0})
}
function drawMagic(){
 for(const e of effectsPool){
  let [x,y,z]=toScreen(e.x,e.y),[X,Y,Z]=toScreen(e.X,e.Y);
  y-=z*e.h;Y-=Z*e.H;g.globalAlpha=Math.max(0,1-e.t/.48);
  if(e.kind==='heal'||e.kind==='rise'){
   Y-=40*e.t*Z;glow(X,Y,19*Z,e.color+'b0');line(X-5*Z,Y,X+5*Z,Y,e.color,3*Z);line(X,Y-5*Z,X,Y+5*Z,e.color,3*Z)
  }else if(e.kind==='burst'){
   line(x,y-4*z,X,Y,e.color,z*1.4)
  }else{
   let px=x,py=y;
   for(let i=1;i<=9;i++){
    const xx=x+(X-x)*i/9,yy=y+(Y-y)*i/9+(i===9?0:Math.sin(i*17+Math.floor(e.t*25))*10*z);
    line(px,py,xx,yy,e.color,4*z);line(px,py,xx,yy,'#fffbea',1.4*z);px=xx;py=yy
   }
  }
 }
 g.globalAlpha=1
}
function tend(u){
 if(u.k!==13||u.care>elapsed)return;
 u.care=elapsed+.46;
 let patient=null,need=0;
 for(const a of units){
  if(a.t!==u.t||a.hp<=0||armor(a.k)||a.maxHp-a.hp<6||Math.hypot(a.x-u.x,a.y-u.y)>98)continue;
  if(a.maxHp-a.hp>need){patient=a;need=a.maxHp-a.hp}
 }
 if(patient){
  patient.hp=Math.min(patient.maxHp,patient.hp+27);arc(u,patient,'#81ff99','heal');
  u.care=elapsed+2.75;u.say=.7;u.line='Patched up!'
 }
}
function channel(u,v,damage){
 const col=boltColor[u.k];arc(u,v,col);burst(v.x,v.y,16,25,col);
 hurt(v,damage,u);
 if(u.k===29||u.k===30)return;
 if(u.k===20){v.frozen=elapsed+2.35;return}
 let last=v;
 for(let j=0;j<2;j++){
  let closest=null,d=94;
  for(const a of units){
   if(a.t===u.t||a===v||a===last||a.hp<=0)continue;
   const distance=Math.hypot(a.x-last.x,a.y-last.y);
   if(distance<d){d=distance;closest=a}
  }
  if(!closest)break;
  arc(last,closest,col);hurt(closest,damage*(j?.4:.65),u);last=closest
 }
}
function extraStep(dt){
 for(let i=effectsPool.length-1;i>=0;i--)if((effectsPool[i].t+=dt)>.48)effectsPool.splice(i,1);
 for(const u of units){
  if(u.rise&&u.rise<=elapsed){
   u.rise=0;u.dead=0;u.hp=35;u.stun=.28;u.target=null;u.swing=u.attack=0;u.line='Again!';u.say=.7;arc(u,u,'#ccfc74','rise')
  }
  if(u.hp<=0)continue;
  if(u.burstLeft&&elapsed>=u.nextShot){
   u.burstLeft--;u.nextShot+=.105;
   if(u.stun>0||u.block||u.air)continue;
   const target=u.target?.hp>0?u.target:nearest(u);
   if(target){
    const d=Math.hypot(u.x-target.x,u.y-target.y);
    if(d<310){u.face=target.x>u.x?1:-1;fire(u,target,d,true)}
   }
  }
 }
}
