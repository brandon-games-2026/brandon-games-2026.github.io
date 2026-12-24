// Grid potential from the gate. Rasterize once, then every creature samples
// the same field. A soft shoulder discourages cutting through the verges.
const W=210,H=310,N=W*H
const index=(x,y)=>Math.floor(x/2)+(Math.floor(y/2)+35)*W
const mask=new Uint8Array(N),dist=new Float32Array(N).fill(1e6)
const dx=new Float32Array(N),dy=new Float32Array(N)
function roadAt(x,y){return x>=0&&x<420&&y>=-70&&y<550&&mask[index(x,y)]}
function navigation(){
 c=canvas(W,H).getContext('2d');c.scale(.5,.5);c.translate(0,70)
 for(let i=1;i<=3;i++){
 roads([-1,0,-6,-16][i])
 let pixels=c.getImageData(0,0,W,H).data
 for(let j=0;j<N;j++)if(pixels[j*4+3]>120)mask[j]=i
 c.clearRect(0,-70,420,620)
 }
 c=ctx
 const steps=[1,-1,W,-W,W+1,W-1,-W+1,-W-1],q=[],queued=new Uint8Array(N)
 for(let x=179;x<242;x+=2){let j=index(x,544);q.push(j);dist[j]=0}
 for(let k=0;k<q.length;k++){
 let j=q[k];queued[j]=0
 for(let u=0;u<8;u++){
 let n=j+steps[u]
 if(!mask[n])continue
 let d=dist[j]+(u<4?1:1.4142)*(mask[n]===1?1.65:1)
 if(dist[n]>d+.0001){dist[n]=d;if(!queued[n]){q.push(n);queued[n]=1}}
 }
 }
 for(let i=0;i<N;i++)if(mask[i]){
 let x=0,y=0
 for(let v=-2;v<=2;v++)for(let u=-2;u<=2;u++){
 let b=i+u+v*W,k=mask[b]?Math.max(-3,dist[i]-dist[b]):-3
 x+=u*k;y+=v*k
 }
 let norm=Math.hypot(x,y)||1;dx[i]=x/norm;dy[i]=y/norm
 }
}
navigation()
const head=new Int32Array(100*150),next=new Int32Array(6000)
const neighbors=[-101,-100,-99,-1,0,1,99,100,101]
function crowd(dt){
 let count=units.length
 for(let i=0;i<count;i++){
 let a=units[i],j=index(a.x,a.y),speed=a.speed*(freeze>0?.15:1)*(a.chill>0?.52:1)
 a.chill-=dt;a.flash-=dt
 a.x0=a.x;a.y0=a.y
 let u=dx[j],v=dy[j]
 // Three entry corridors. Infantry keep their initial flank until
 // they clear the first mesa, then converge under the shared potential.
 if(a.y<98){
 let flank=a.lane<145?0:a.lane>267?2:1
 let target=flank===0?65:flank===1?225:354
 let lateral=Math.max(-1,Math.min(1,(target-a.x)*.035))
 let weight=Math.max(0,Math.min(.94,(98-a.y)/32))
 u=u*(1-weight)+lateral*weight;v=v*(1-weight)+(.98-.42*Math.abs(lateral))*weight
 }
 // Escape a stationary point at a corner by descending the discrete
 // potential until the agent is clear of the wall.
 if(++a.check>=60){
 a.repath=dist[j]>a.previous-1?48:0
 a.previous=dist[j];a.check=0
 }
 if(a.repath>0){
 a.repath--
 let b=j
 for(let off of [1,-1,-W,W,1+W,W-1,-W+1,-W-1])if(dist[j+off]<dist[b])b=j+off
 let tx=(b%W)*2+1-a.x,ty=2*Math.floor(b/W)-69-a.y,sz=Math.sqrt(tx*tx+ty*ty)||1
 u=tx/sz;v=ty/sz
 }
 a.vx+=(u*speed-a.vx)*.26
 a.vy+=(v*speed-a.vy)*.26
 a.x+=dt*a.vx;a.y+=dt*a.vy
 }
 // Unilateral distance constraints. Lambda accumulates for the two
 // projections of each contact before resetting at the next timestep.
 head.fill(-1)
 const alpha=.000055/(dt*dt)
 let pairs=0
 for(let i=0;i<count;i++){
 let a=units[i],cell=Math.floor((a.y+90)/4.5)*100+Math.floor(a.x/4.5)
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
 let d=Math.sqrt(x*x+y*y)||.001
 let dl=Math.max(-lambda[k],(a.r+b.r-d-alpha*lambda[k])/(a.inv+b.inv+alpha))
 lambda[k]+=dl
 let u=x*dl/d,v=y*dl/d
 a.x+=u*a.inv;a.y+=v*a.inv;b.x-=u*b.inv;b.y-=v*b.inv
 }
 for(let a of units){
 if(!roadAt(a.x,a.y)){
 if(roadAt(a.x0,a.y))a.x=a.x0
 else if(roadAt(a.x,a.y0))a.y=a.y0
 else{a.x=a.x0;a.y=a.y0}
 }
 }
 }
 for(let a of units){
 a.vx=.54*a.vx+.46*(a.x-a.x0)/dt
 a.vy=.54*a.vy+.46*(a.y-a.y0)/dt
 }
}
const limit=32000,left=new Int32Array(limit),right=new Int32Array(limit),lambda=new Float32Array(limit)

