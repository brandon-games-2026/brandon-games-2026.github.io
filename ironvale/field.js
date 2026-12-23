// A tilted ground plane with upright pixel figures. Hit testing inverts this projection.
const biomes=['Pine Vale','Black Shore','Moon Ruins','Ice Pass','Cinders','Sun Arena','Mill Fields','Rain Farm','Thorn Graves','Glowfen','High Keep','Red Ridge','Three Fords','The Cut'];
const land=canvas(2304,1792),L=land.getContext('2d'),ground=canvas(1,1);
let biome=0,groundKey='',props=[],marks=[],clouds=[],shake=0,tracking=false;
let seed=23;
function rng(){seed=seed*16807%2147483647;return seed/2147483647}
function depth(){return .88}
function projection(y){return 1/Math.max(.4,1-(y-cam.y)*scale*cam.z*depth()*.43/H)}
function toScreen(x,y){
 y-=heightAt(x,y);
 const s=projection(y)*scale*cam.z;
 return [W/2+(x-cam.x)*s,H/2+(y-cam.y)*s*depth(),s]
}
function project(x,y){
 const [a,b]=groundPoint(x,y);
 if(!hills.length)return [a,b];
 // The slopes never fold over. Solve the same height equation for touch input.
 let lo=b,hi=b+80;
 for(let i=0;i<15;i++){
  const mid=(lo+hi)*.5;
  if(mid-heightAt(a,mid)<b)lo=mid;else hi=mid
 }
 return [a,(lo+hi)*.5]
}
function groundPoint(x,y){
 let s=scale*cam.z*(1+(y/H-.5)*.43);
 return [(x-W/2)/s+cam.x,(y-H/2)/s/depth()+cam.y]
}
function terrain(id){
 biome=id;hills=mission?.c.hills||relief[id]||[];groundKey='';props=[];seed=371+id*109;
 const palette=[
  [[40,66,45],[116,139,70],[165,133,86]],
  [[117,94,77],[210,180,130],[150,118,85]],
  [[22,33,50],[66,91,91],[86,86,102]],
  [[56,85,103],[165,192,206],[98,157,182]],
  [[51,38,43],[152,96,65],[85,65,58]],
  [[165,111,62],[237,198,126],[171,116,67]],
  [[87,77,39],[183,155,70],[109,77,48]],
  [[23,35,45],[80,107,95],[83,66,60]],
  [[31,28,55],[98,97,118],[85,78,94]],
  [[16,30,48],[58,122,115],[70,75,106]],
  [[56,66,46],[146,156,81],[149,114,76]],
  [[64,66,45],[161,159,78],[161,102,66]],[[37,63,45],[146,158,83],[159,121,69]],[[49,44,34],[128,112,75],[112,85,55]]
 ][id];
 let [lo,hi,dirt]=mission?.c.palette||palette;
 let a=canvas(1152,896),p=a.getContext('2d'),im=p.createImageData(a.width,a.height),d=im.data;
 const ns=Float32Array.from({length:65536},rng);
 function noise(x,y){
  let i=(x|0)+256*(y|0),u=x%1,v=y%1;i&=32767;
  return (ns[i]*(1-u)+ns[i+1]*u)*(1-v)+(ns[i+256]*(1-u)+ns[i+257]*u)*v
 }
 for(let y=0,i=0;y<a.height;y++)for(let x=0;x<a.width;x++){
  let n=noise(x/55,y/56)*.5+noise(x/16,y/15)*.27+noise(x/6,y/6)*.16+noise(x/2,y/2)*.07;
  const grain=12*(rng()-.5)+21*(noise(x/3,y/3)-.5);
  const X=x*2-1152,Y=y*2-896;
  let r=Y+X*.16-23*Math.sin(X*.012),path=Math.abs(r);
  let mud=clamp((n-.61)*2.6,0,.74);
  if(mission?.c.historic==='thermopylae')mud+=clamp((32-Math.abs(Y-10*Math.sin(X/79))+grain*.5)/23,0,1)*.76;
  else if(mission?.c.historic==='agincourt')mud=churned(X,Y)?.59+.36*noise(x/9,y/8):mud;
  else if(mission?.c.historic==='gettysburg')mud+=clamp((25-Math.abs(X-turnpike(Y)))/7,0,1)*.92;
  else if(id===10) mud+=clamp((48-Math.abs(Y+15*Math.sin(X/96)))/22,0,.77);
  else if(id===11) mud+=clamp((19-Math.abs(X-136-44*Math.sin(Y/72)))/16,0,.67);
  else if(id===0){
   path=Math.min(path,Math.abs(X-Y*.55+64+13*Math.cos(.026*Y))*.92);
   mud+=clamp((25-path+grain*.43)/13,0,1)*(.54+.35*noise(x/5,y/8))
  }else if(id===1) mud+=clamp((X-123)/244,0,.58);
  else if(id===4) mud+=clamp((46-Math.abs(Y))/8,0,.92);
  else if(id===5) mud=.09+noise(x/48,y/48)*.15;
  else if(id===6) mud=fieldMud(X,Y)*.76+mud*.4;
  else if(id===7) mud+=clamp((32-Math.min(Math.abs(X+90),Math.abs(r)))/21,0,.64);
  else if(id===8) mud+=clamp((37-Math.abs(Y+7*Math.sin(X/85)))/14,0,.84);
  else if(id===2||id===9) mud+=.42*clamp((117-Math.abs(Math.hypot(X,Y)-124)*4)/62,0,1);
  mud=clamp(mud,0,1);
  const sea=id===1?coast(Y)-X:0;
  const water=id===1?clamp((sea+grain*.35)/23,0,1):0;
  const foam=water>0&&water<.24?65:0;
  const grass=clamp((n-.23)*1.9,0,1);
  const light=id===0?Math.sin(X*.019+Y*.015)*6:id===5?12-31*clamp((Math.hypot(X*.52,Y)-158)/82,0,1):0;
  for(let j=0;j<3;j++){
   let base=(lo[j]+grass*(hi[j]-lo[j]))*(1-mud)+dirt[j]*mud;
   if(water)base=base*(1-water)+water*([28,100,126][j]+noise(x/2,y/9)*28+46*Math.exp(-sea/102))+foam;
   d[i++]=base+grain+light
  }
  d[i++]=255
 }
 p.putImageData(im,0,0);L.drawImage(a,0,0,land.width,land.height);
 L.save();L.translate(1152,896);
 dressField(id);
 L.restore();if(hills.length)raiseGround();props.sort((a,b)=>a.y-b.y)
}
const scenery=new Map();
function propSprite(k,v){
 const key=k+v+(biome===3&&k==='stone'?'ice':'');
 if(scenery.has(key))return scenery.get(key);
 const c=canvas(112,144),p=c.getContext('2d');p.translate(56,137);
 function rect(x,y,w,h,col){p.fillStyle=col;p.fillRect(x,y,w,h)}
 function poly(col,...xy){p.fillStyle=col;p.beginPath();for(let j=0;j<xy.length;j+=2)p.lineTo(xy[j],xy[j+1]);p.fill()}
 if(frontierProp(k,v,rect,poly)||paintHistoricProp(k,v,rect,poly)||paintLandmark(k,v,p,rect,poly)){}
 else if(k==='pine'||k==='frost'){
  rect(-5,-62,10,63,'#352920');rect(-2,-62,5,62,'#60412a');
  let hue=[['#122c29','#1b4837','#36603b','#678846'],['#192e27','#285337','#46773f','#92a952'],['#12242a','#183b33','#23534a','#55805b']][v];
  if(k==="frost")hue=["#1b3546","#466478","#718da5","#e4f6ff"];
  for(let j=0;j<4;j++){
   let w=36-j*6,b=-15-j*21;
   poly(hue[0],0,b-50,-w,b-6,-w*.5,b,0,b+4,w,b-7);
   poly(hue[1],0,b-50,-w,b-8,-w*.6,b-12,0,b,w,b-8);
   poly(hue[2],0,b-50,-w,b-8,-w*.6,b-12,0,b,-4,b-15,11,b-9);
   poly(hue[3],0,b-50,-w+2,b-10,-w*.47,b-20,-w*.2,b-16)
  }
 }else if(k==='stone'){
  poly(biome===3?'#3a4c59':'#443e37',-16,0,-9,-11,4,-15,14,-5,12,1,0,4);
  poly(biome===3?'#d3e8f2':'#888a78',-16,-1,-9,-11,4,-15,0,-4);
  poly(biome===3?'#819ba8':'#646457',0,-4,4,-15,14,-5,12,1)
 }else if(k==='stakes'){
  for(let i of [-1,1]){
   poly('#332b29',-20*i,-1,14*i,-36,19*i,-32,-13*i,2);
   poly('#6f5140',-20*i,-1,14*i,-36,15*i,-34,-17*i,0)
  }
  rect(-6,-21,11,7,'#241d1c');rect(-5,-20,9,2,'#c89855')
 }else if(k==='flame'){
  rect(-4,-26,8,26,'#493126');rect(-3,-25,2,25,'#ab7545');
  poly('#241e22',-11,-31,11,-31,6,-21,-6,-21);rect(-10,-29,20,2,gold)
 }else{
  let n=k==='ruin'?6+v:2;
  for(let j=0;j<n;j++){
   let x=-13+(j%2)*2,y=-10*j;
   rect(x,y-10,26,11,'#363634');rect(x+1,y-9,24,9,j%2?'#716c60':'#696963');
   rect(x+19,y-9,6,9,'#454744');rect(x+1,y-9,18,1,'#a6a08a')
  }
  rect(-14,-10*n-4,30,5,'#a6a290');rect(-13,-10*n-3,9,5,'#737342')
 }
 scenery.set(key,c);return c
}
// Reflect edge strips when a tall phone reveals more than a full terrain tile.
function groundStrip(p,x,y,w,h,dx,dw,row){
 const reflect=(x,n)=>n-Math.abs(((x%(2*n))+2*n)%(2*n)-n);
 let sy=clamp(reflect(y,land.height),0,land.height-h);
 if(x>=0&&x+w<=land.width){p.drawImage(land,x,sy,w,h,dx,row,dw,4);return}
 let midpoint=reflect(x,land.width),flip=reflect(x+1,land.width)<midpoint;
 let span=Math.min(w,flip?midpoint:land.width-midpoint);
 if(span<.001)span=Math.min(w,land.width);
 let target=span/w*dw;
 p.save();p.translate(dx+(flip?target:0),row);p.scale(flip?-1:1,1);
 p.drawImage(land,flip?midpoint-span:midpoint,sy,span,h,0,0,target,4);p.restore();
 if(span<w-.001)groundStrip(p,x+span,y,w-span,h,dx+target,dw-target,row)
}
function drawGround(){
 const key=[W,H,cam.x,cam.y,cam.z,biome].join();
 if(key!==groundKey){
  groundKey=key;
  if(ground.width!==W||ground.height!==H){ground.width=W;ground.height=H}
  let p=ground.getContext('2d');
  p.fillStyle=['#475b36','#b89b77','#253d47','#68869a','#553438','#c19567','#877439','#384a51','#463955','#153242','#555635','#846443','#405236','#574b39'][biome];p.fillRect(0,0,W,H);
  for(let y=0;y<H;y+=4){
   let [x1,y1]=groundPoint(0,y),[x2,y2]=groundPoint(W,y+4);
   groundStrip(p,1152+x1,896+y1,x2-x1,y2-y1,0,W,y)
  }
 }
 g.imageSmoothingEnabled=true;g.drawImage(ground,0,0,W,H);g.imageSmoothingEnabled=false;
}
function glow(x,y,r,color){
 const gradient=g.createRadialGradient(x,y,0,x,y,r);
 gradient.addColorStop(0,color);gradient.addColorStop(1,color.slice(0,7)+'00');
 g.fillStyle=gradient;g.fillRect(x-r,y-r,r*2,r*2)
}
function drawProp(o,time){
 if(o.life<=0||biome===10&&o.k==='rampart'&&o.x===gateX&&!wallBand(o.y))return;

 let [x,y,s]=toScreen(o.x,o.y);s*=o.size;
 if(s<=0||x<-79*s||x>W+79*s||y<-15*s||y>H+155*s)return;
 const opacity=g.globalAlpha;if(o.occupant)g.globalAlpha=.26;
 if(!demo&&o.y>=0&&o.tall&&units.some(u=>u.hp>0&&Math.abs(o.x-u.x)<o.width*o.size+12&&o.y-u.y>-25&&o.y-u.y<o.tall*o.size))g.globalAlpha*=o.k==='tower'||o.k==='rampart'?.60:.23;
 let flame=o.k==='flame';
 ellipse(x+s*5,y,flame?9*s:(o.width||18)*s,6*s,'#14151a55');
 g.drawImage(propSprite(o.k,Math.floor(o.seed*3)),x-56*s,y-137*s,112*s,144*s);
 if(o.anim)animateLandmark(o,x,y,s,time);
 g.globalAlpha=opacity;
 if(flame){
  const blue=biome===2;
  glow(x,y-34*s,42*s,blue?'#54e6ffbd':'#ff8623bd');
  for(let i=0;i<6;i++){
   let t=(time*.002+o.seed+i/6)%1;
   g.fillStyle=t>.57?blue?'#71bdff':'#ff7722':blue?'#ddffff':'#fff29e';
   g.fillRect(x+s*(-4+t*5+3*Math.sin(time*.01+i)),y-s*(34+t*14),(8-6*t)*s,(9-5*t)*s)
  }
 }
}
