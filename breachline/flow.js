// Grid potential from the gate. Rasterize once, then every creature samples
// the same field. A soft shoulder discourages cutting through the verges.
const W=210,H=310,N=W*H
const index=(x,y)=>Math.floor(x/2)+(Math.floor(y/2)+35)*W
const mask=new Uint8Array(N),dist=new Float32Array(N).fill(1e6)
const dx=new Float32Array(N),dy=new Float32Array(N)
function roadAt(x,y){return x>=0&&x<420&&y>=-70&&y<550&&mask[index(x,y)]}
function terrainMask(){
 c=canvas(W,H).getContext('2d');c.scale(.5,.5);c.translate(0,70)
 for(let i=1;i<=3;i++){
 roads([-1,0,-6,-16][i])
 let pixels=c.getImageData(0,0,W,H).data
 for(let j=0;j<N;j++)if(pixels[j*4+3]>120)mask[j]=i
 c.clearRect(0,-70,420,620)
 }
 c=ctx
 return mask.slice()
}
const ground=terrainMask()
function navigation(layout){
 mask.set(ground);dist.fill(1e6)
 // A concrete mounting ring becomes part of the terrain. Leave a soft
 // shoulder so the field turns before a unit touches the emplacement.
 for(let {x,y} of layout){
 for(let v=Math.floor(y/2)-9;v<=Math.floor(y/2)+9;v++)
 for(let u=Math.floor(x/2)-9;u<=Math.floor(x/2)+9;u++){
 let j=u+(v+35)*W,s=(2*u+1-x)**2+(2*v+1-y)**2
 if(mask[j]&&s<18*18)mask[j]=s<14*14?0:1
 }
 }
 const steps=[1,-1,W,-W,W+1,W-1,-W+1,-W-1],q=[],queued=new Uint8Array(N)
 for(let x=179;x<242;x+=2){let j=index(x,544);q.push(j);dist[j]=0}
 for(let k=0;k<q.length;k++){
 let j=q[k];queued[j]=0
 for(let u=0;u<8;u++){
 let n=j+steps[u]
 if(!mask[n]||(u>=4&&(!mask[j+(u%2===0?1:-1)]||!mask[j+Math.sign(steps[u])*W])))continue
 let d=dist[j]+(u<4?1:1.4142)*(mask[n]===1?1.65:1)
 if(dist[n]>d+.0001){dist[n]=d;if(!queued[n]){q.push(n);queued[n]=1}}
 }
 }
 if(dist[index(210,-40)]===1e6)return false
 // Small pockets cut off by the new base are no longer walkable.
 for(let i=0;i<N;i++)if(dist[i]===1e6)mask[i]=0
 for(let i=0;i<N;i++)if(mask[i]){
 let x=0,y=0
 for(let v=-2;v<=2;v++)for(let u=-2;u<=2;u++){
 let b=i+u+v*W,k=mask[b]?Math.max(-3,dist[i]-dist[b]):-3
 x+=u*k;y+=v*k
 }
 let norm=Math.hypot(x,y)||1;dx[i]=x/norm;dy[i]=y/norm
 }
 return true
}
navigation([])
// An 8-unit traffic grid complements the fine terrain field. A backed-up
// pass gets more expensive for the whole column approaching the fork.
const tick=1/30, capacity=4800
const cols=56, cells=cols*82
const cellAt=(x,y)=>((x+8)>>3)+((y+80)>>3)*cols
const open=new Uint8Array(cells), density=new Float32Array(cells)
const traffic=new Uint16Array(cells), cost=new Float32Array(cells)
const driftX=new Float32Array(cells),driftY=new Float32Array(cells)
// Blend in the previous step's local movement. Leaders keep steering
// from the terrain field while following ranks carry turns downstream.
function measureDrift(){
 driftX.fill(0);driftY.fill(0);traffic.fill(0)
 for(let a of units){
 let k=cellAt(a.x,a.y)
 driftX[k]+=a.vx;driftY[k]+=a.vy;traffic[k]++
 }
 for(let i=0;i<cells;i++)if(traffic[i]>1){
 let x=driftX[i],y=driftY[i],norm=Math.sqrt(x*x+y*y)
 let s=Math.min(.34,traffic[i]*.055)/Math.max(1,norm)
 driftX[i]=x*s;driftY[i]=y*s
 }else driftX[i]=driftY[i]=0
}
const potential=new Float32Array(cells), queue=new Int32Array(cells), pending=new Uint8Array(cells)
const ux=new Float32Array(cells),uy=new Float32Array(cells)
const offsets=[1,-1,cols,-cols,cols+1,cols-1,1-cols,-1-cols]
const steps8=[1,-1,W,-W,W+1,W-1,1-W,-1-W]
let refresh=0
function refreshRoads(){
 ux.fill(0);uy.fill(0);open.fill(0)
 for(let y=-68;y<550;y+=8)for(let x=4;x<420;x+=8){
 open[cellAt(x,y)]=roadAt(x,y)
}
 resetTraffic()
}
refreshRoads()
// Commit the layout only if the entrance and all existing ranks still
// have a route. A base built in a swarm displaces nearby bodies locally.
function installLayout(layout){
 const moved=[]
 let valid=navigation(layout)
 if(valid)for(let a of units){
 if(roadAt(a.x,a.y))continue
 let x,y,best=24*24
 for(let v=-24;v<=24;v+=2)for(let u=-24;u<=24;u+=2){
 let d=u*u+v*v
 if(d<best&&roadAt(a.x+u,a.y+v)){best=d;x=a.x+u;y=a.y+v}
 }
 if(x===undefined){valid=false;break}
 moved.push({a,x,y})
 }
 if(!valid){navigation(towers);return false}
 for(let {a,x,y} of moved){a.x=a.x0=x;a.y=a.y0=y}
 towers=layout
 for(let t of towers){t.lock=null;t.scan=0}
 refreshRoads()
 return true
}
function resetTraffic(){
 density.fill(0);refresh=0
}
function route(){

 for(let i=0;i<cells;i++)if(open[i]){
 // Filter over time and space so the fork doesn't flip on every hit.
 let n=(4*traffic[i]+traffic[i-1]+traffic[i+1]+traffic[i-cols]+traffic[i+cols])/8
 density[i]+=(n-density[i])*.56
 cost[i]=1+(open[i]===1?.35:0)+Math.min(3.1,density[i]*density[i]*.035)
 }
 potential.fill(1e6)
 let start=0,end=0
 for(let x=180;x<=244;x+=8){
 let i=cellAt(x,540);potential[i]=0;queue[end++]=i;pending[i]=1
 }
 while(start<end){
 let i=queue[start++%cells];pending[i]=0
 for(let k=0;k<8;k++){
 let j=i+offsets[k]
 if(!open[j])continue
 let p=potential[i]+(cost[i]+cost[j])*(k<4?.5:.7071)
 if(p>=potential[j]-.0001)continue
 potential[j]=p
 if(!pending[j]){pending[j]=1;queue[end++%cells]=j}
 }
 }
 for(let i=0;i<cells;i++)if(open[i]){
 if(potential[i]===1e6){ux[i]=uy[i]=0;continue}
 let x=0,y=0
 for(let k=0;k<8;k++){
 let o=offsets[k],j=i+o
 let slope=open[j]&&potential[j]<1e6?(potential[i]-potential[j])/cost[i]:-.7
 let v=Math.round(o/cols)
 x+=(o-v*cols)*slope;y+=v*slope
 }
 let len=Math.sqrt(x*x+y*y)||1
 ux[i]=x/len;uy[i]=y/len
 }
}

// Buckets are wider than the sum of a boss and an armored unit's radii.
// At most one boss spawns per wave.
const head=new Int32Array(80*110),next=new Int32Array(capacity)
const neighbors=[-81,-80,-79,-1,0,1,79,80,81]
const limit=capacity*9,left=new Int32Array(limit),right=new Int32Array(limit),lambda=new Float32Array(limit)
function crowd(dt){
 measureDrift()
 if(refresh--<=0){route();refresh=5}
 const count=units.length
 for(let i=0;i<count;i++){
 let a=units[i],j=index(a.x,a.y),speed=a.speed*(freeze>0?.15:1)*(a.chill>0?.52:1)
 if(a.fragile>clock)speed*=1-rank('frost_ice')*.05/.52
 if(a.burn>0&&a.burner?.type==='flame'&&rank('flame_slow'))speed*=.75
 a.chill-=dt;a.flash-=dt
 a.x0=a.x;a.y0=a.y
 let u=dx[j],v=dy[j]
 // Bilinear sampling keeps cell boundaries out of the visible stream.
 let gx=(a.x+4)*.125,gy=(a.y+76)*.125,k=(gx|0)+(gy|0)*cols
 let fx=gx-(gx|0),fy=gy-(gy|0)
 let p=(1-fx)*(1-fy),q=fx*(1-fy),s=(1-fx)*fy,t=fx*fy
 let bx=p*ux[k]+q*ux[k+1]+s*ux[k+cols]+t*ux[k+cols+1]
 let by=p*uy[k]+q*uy[k+1]+s*uy[k+cols]+t*uy[k+cols+1]
 let weight=mask[j]===1?.15:.78
 u+=(bx-u)*weight;v+=(by-v)*weight
 let cell=cellAt(a.x,a.y)
 if(mask[j]>1&&u*driftX[cell]+v*driftY[cell]>0){
 u+=driftX[cell];v+=driftY[cell]
 }
 // Resolve local minima using the fine, congestion-free distance map.
 if(++a.check>=36){
 if(dist[j]>a.previous-.6&&freeze<=0)a.repath=44
 a.previous=dist[j];a.check=0
 }
 if(a.repath>0){
 a.repath--
 let b=j
 for(let n=0;n<8;n++){
 let off=steps8[n]
 if(n>=4&&(!mask[j+(n%2===0?1:-1)]||!mask[j+Math.sign(off)*W]))continue
 if(dist[j+off]<dist[b])b=j+off
 }
 u=(b%W)*2+1-a.x;v=2*Math.floor(b/W)-69-a.y
 }
 let scale=speed/(Math.sqrt(u*u+v*v)||1)
 a.vx+=(u*scale-a.vx)*.32;a.vy+=(v*scale-a.vy)*.32
 a.x+=dt*(a.vx+a.kx);a.y+=dt*(a.vy+a.ky)
 }
 // XPBD contact impulses accumulate over both projections. The interior
 // of the horde can compress while a free flank expands into open space.
 head.fill(-1)
 const alpha=.00012/(dt*dt)
 let pairs=0
 for(let i=0;i<count;i++){
 let a=units[i],cell=Math.floor((a.y+90)/6)*80+Math.floor(a.x/6)
 for(let k=0;k<9;k++){
 for(let j=head[cell+neighbors[k]];j>=0;j=next[j]){
 let b=units[j],x=a.x-b.x,y=a.y-b.y,r=a.r+b.r
 if(x*x+y*y>=r*r||pairs>=limit)continue
 left[pairs]=i;right[pairs]=j;lambda[pairs++]=0
 }
 }
 next[i]=head[cell];head[cell]=i
 }
 for(let it=0;it<2;it++){
 for(let k=0;k<pairs;k++){
 let a=units[left[k]],b=units[right[k]],x=a.x-b.x,y=a.y-b.y
 if(!x&&!y)x=.001
 let d=Math.sqrt(x*x+y*y)
 let dl=Math.max(-lambda[k],(a.r+b.r-d-alpha*lambda[k])/(a.inv+b.inv+alpha))
 lambda[k]+=dl
 let u=x*dl/d,v=y*dl/d
 a.x+=u*a.inv;a.y+=v*a.inv;b.x-=u*b.inv;b.y-=v*b.inv
 }
 for(let a of units){
 if(!roadAt(a.x,a.y)){
 // Retain tangential momentum and reflect a fraction of a hard impact.
 // Gentle pressure against a verge should slide, not rattle.
 if(roadAt(a.x0,a.y)){
 a.x=a.x0
 if(Math.abs(a.kx)>12)a.kx*=-.46
 if(Math.abs(a.vx)>20)a.vx*=-.26
 }else if(roadAt(a.x,a.y0)){
 a.y=a.y0
 if(Math.abs(a.ky)>12)a.ky*=-.46
 if(Math.abs(a.vy)>20)a.vy*=-.26
 }else{a.x=a.x0;a.y=a.y0}
 }
 }
 }
 for(let a of units){
 a.vx=.62*a.vx+.38*(a.x-a.x0)/dt
 a.vy=.62*a.vy+.38*(a.y-a.y0)/dt
 a.kx*=.58;a.ky*=.58
 }
}
