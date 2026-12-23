// A tilted ground plane with upright pixel figures. Hit testing inverts this projection.
const biomes=['Pine vale','Black shore','Moon ruins','Ice pass','Cinders'];
const land=canvas(2304,1792),L=land.getContext('2d'),ground=canvas(1,1);
let biome=0,groundKey='',props=[],marks=[],clouds=[],shake=0,tracking=false;
let seed=23;
function rng(){seed=seed*16807%2147483647;return seed/2147483647}
function depth(){return .88}
function projection(y){return 1/Math.max(.4,1-(y-cam.y)*scale*cam.z*depth()*.43/H)}
function toScreen(x,y){
 const s=projection(y)*scale*cam.z;
 return [W/2+(x-cam.x)*s,H/2+(y-cam.y)*s*depth(),s]
}
function project(x,y){
 let s=scale*cam.z*(1+(y/H-.5)*.43);
 return [(x-W/2)/s+cam.x,(y-H/2)/s/depth()+cam.y]
}
function terrain(id){
 biome=id;groundKey='';props=[];seed=371;
 const palette=[
  [[40,66,45],[116,139,70],[165,133,86]],
  [[117,94,77],[210,180,130],[150,118,85]],
  [[22,33,50],[66,91,91],[86,86,102]],
  [[56,85,103],[165,192,206],[98,157,182]],
  [[57,38,42],[137,86,57],[89,66,60]]
 ][id];
 let [lo,hi,dirt]=palette;
 let a=canvas(1152,896),p=a.getContext('2d'),im=p.createImageData(a.width,a.height),d=im.data;
 const ns=Float32Array.from({length:65536},rng);
 function noise(x,y){
  let i=(x|0)+256*(y|0),u=x%1,v=y%1;i&=32767;
  return (ns[i]*(1-u)+ns[i+1]*u)*(1-v)+(ns[i+256]*(1-u)+ns[i+257]*u)*v
 }
 for(let y=0,i=0;y<a.height;y++)for(let x=0;x<a.width;x++){
  let n=noise(x/55,y/56)*.5+noise(x/16,y/15)*.27+noise(x/6,y/6)*.16+noise(x/2,y/2)*.07;
  const grain=12*(rng()-.5)+21*(noise(x/3,y/3)-.5);
  const path=Math.abs(x-570-22*Math.sin(y*.037)-10*Math.cos(y*.067)+4*noise(x/3,y/3));
  let mud=clamp((n-.61)*3.5,0,.83)+clamp((16-path)/7,0,1)*(.54+.35*noise(x/5,y/8));
  mud=clamp(mud,0,1);
  const water=id===1?clamp((435-x+6*Math.sin(y*.09)+9*noise(x/7,y/9))*.12,0,1):0;
  const foam=water>0&&water<.37?70:0;
  const grass=clamp((n-.23)*1.9,0,1);
  for(let j=0;j<3;j++){
   let base=(lo[j]+grass*(hi[j]-lo[j]))*(1-mud)+dirt[j]*mud;
   if(water)base=base*(1-water)+water*([52,123,143][j]+noise(x/2,y/9)*37)+foam;
   d[i++]=base+grain
  }
  d[i++]=255
 }
 p.putImageData(im,0,0);L.drawImage(a,0,0,land.width,land.height);
 L.save();L.translate(1152,896);
 for(let i=0;i<5900;i++){
  let x=Math.round(rng()*1800-900),y=Math.round(rng()*1450-725),c=rng();
  if(id===1&&x<-275){L.fillStyle='#c4f7f633';L.fillRect(x,y,1,3+rng()*23);continue}
  L.fillStyle='#21191338';L.fillRect(x-3,y,7,2);
  for(let j=0;j<3;j++){
   let h=1+(rng()*4|0),X=x+j*(2+rng()*2)-3;
   L.fillStyle=id===1?'#79583955':id===2||id===3?'#91afaa55':id===4?'#ce753844':['#8a963e','#bdba5b','#c6cd7b','#5e7c32'][rng()*4|0];
   L.fillRect(X,y-h,1.6,h);
   if(c<.074&&id!==1){L.fillStyle=c<.046?'#c2afe6':'#ffe39a';L.fillRect(X,y-h,3,2)}
  }
 }
 for(let i=0;i<560;i++){
  let x=rng()*1460-730,y=rng()*1080-540;
  if(Math.abs(y)<158&&Math.abs(x)<305||id===1&&x<-280)continue;
  let k=id===1?'stakes':id===2||id===4?'ruin':id===3?'frost':'pine';
  if(Math.abs(y)<312&&Math.abs(x)<480)k='stone';
  props.push({x,y,k,size:k==='stone'?.2+rng()*.5:.56+rng()*.8,seed:rng()})
 }
 for(let side of [-1,1])for(let sign of [-1,1]){
  let x=side*(id===1?190:238),y=sign*187;
  for(let i=0;i<5;i++)props.push({x:x+side*(i*24),y:y+Math.sin(i)*4,k:id===1?'stakes':'wall',size:.75+rng()*.48,seed:rng()})
  props.push({x:x-side*18,y,k:'flame',size:1,seed:rng()});
  if(id===0)for(let j=0;j<7;j++)props.push({x:x+side*(43+rng()*117),y:y+sign*(25+rng()*41),k:'pine',size:.6+rng()*.63,seed:rng()})
 }
 if(id===2)for(let x of [-155,155])for(let y of [-213,201]){
  props.push({x,y,k:'ruin',size:1.25,seed:.5},{x:x+25,y,k:'flame',size:1,seed:.53})
 }
 L.restore();props.sort((a,b)=>a.y-b.y)
}
const scenery=new Map();
function propSprite(k,v){
 const key=k+v+(biome===3&&k==='stone'?'ice':'');
 if(scenery.has(key))return scenery.get(key);
 const c=canvas(112,144),p=c.getContext('2d');p.translate(56,137);
 function rect(x,y,w,h,col){p.fillStyle=col;p.fillRect(x,y,w,h)}
 function poly(col,...xy){p.fillStyle=col;p.beginPath();for(let j=0;j<xy.length;j+=2)p.lineTo(xy[j],xy[j+1]);p.fill()}
 if(k==='pine'||k==='frost'){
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
  p.fillStyle=['#475b36','#b89b77','#253d47','#68869a','#553438'][biome];p.fillRect(0,0,W,H);
  for(let y=0;y<H;y+=4){
   let [x1,y1]=project(0,y),[x2,y2]=project(W,y+4);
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
 let [x,y,s]=toScreen(o.x,o.y);s*=o.size;
 if(s<=0||x<-55*s||x>W+55*s||y<-12*s||y>H+133*s)return;
 let flame=o.k==='flame';
 ellipse(x+s*5,y,flame?9*s:18*s,6*s,'#14151a55');
 g.drawImage(propSprite(o.k,Math.floor(o.seed*3)),x-56*s,y-137*s,112*s,144*s);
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
