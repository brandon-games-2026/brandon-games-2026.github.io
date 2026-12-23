// A campaign checkpoint belongs to the camp, so a reload never destroys a sandbox.
let expedition=null,run=readStore('iv.road',null),hall=readStore('iv.hall',[]);
const paths=[
 [['Thornwood',0,0,0,3],['Frost Gate',3,2,1,4]],
 [['Ballast Bay',1,1,1,5],['Ember Ridge',4,5,2,6]],
 [['Old Abbey',8,11,0,7],['Three Towers',6,10,2,8]],
 [['Ford patrol',12,20,2,9],['The Cut',13,26,1,10]],
 [['Crown of Dawn',5,12,0,12],['Crown of Dusk',9,9,2,12]]
];
const origins=[
 ['Gold Pennant',24,[0,25,2,24],'Guards, halberdiers, archers and a captain.'],
 ['Smoke Patrol',27,[11,27,8,13],'Riflemen, engineers, duelists and a medic.'],
 ['Hollow Moon',30,[17,30,16,28],'Risen, a gravebinder, wolves and firebows.']
];
const callNames=['Ada','Fen','Orin','Kit','Sable','Ota','Rue','Bram','Syl','Lark','Nyx','Wren','Pip','Etta','Rook','Rin','Ivo','Kato','Juno','Mira','Arlo','Ash','Vale','Sol','Pax','Lev'];
function readStore(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
function putStore(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}}
function checkpoint(){if(demo)campaignLabel();if(!putStore('iv.road',run)&&run)run.unsaved=true}
function iconMarkup(k){return '<canvas data-troop="'+k+'" width="56" height="56"></canvas>'}
function icons(){for(const c of $('copy').querySelectorAll('[data-troop]'))drawIcon(+c.dataset.troop,c)}
function campModal(title,html,buttons){
 modal(title,'<div id="road">'+html+'</div>',buttons);icons()
}
function beginRoad(){
 const html='<p>Win five battles before losing three. Survivors keep their weapons and wounds.</p><div class="origins">'+origins.map(([label,k,,text],i)=>'<button data-origin="'+i+'">'+iconMarkup(k)+'<strong>'+label+'</strong><span>'+text+'</span></button>').join('')+'</div>';
 campModal('CHOOSE YOUR COMPANY',html,[['Back'],['Hall of Fame',honors]]);
 for(const b of $('copy').querySelectorAll('[data-origin]'))b.onclick=()=>newRoad(+b.dataset.origin)
}
function companyPanel(){run?routePanel():beginRoad()}
function companySquad(k,n=Math.max(1,Math.min(7,Math.round(16/costs[k])))){
 const members=[];
 for(let i=0;i<n;i++){
  const id=run.next++;
  members.push({id,callsign:callNames[id%callNames.length]+(id>=callNames.length?' '+(1+Math.floor(id/callNames.length)):''),k,
   variant:id%3,hp:stats[k][0],maxHp:stats[k][0],shield:shieldHP(rigOf(k)),score:0})
 }
 return {k,members,rank:0,kills:0,stance:0,n}
}
function newRoad(origin){
 run={origin,stage:0,lives:3,supply:5,next:0,past:[],squads:[],offers:[],losses:0,kills:0,legend:null};
 run.squads=origins[origin][2].map(k=>companySquad(k));
 newOffers();checkpoint();routePanel()
}
function newOffers(){
 const pool=[0,1,2,3,4,6,7,8,9,10,11,12,13,14,16,17,18,19,20,21,24,25,26,27,28,29,30,31,...names.slice(32).map((_,i)=>i+32)];
 if(run.stage>=2)pool.push(5,15,22,23);
 const held=run.offers.filter(o=>o.pin);
 run.offers=held.slice();
 while(run.offers.length<3){
  const k=pick(pool.filter(k=>!run.offers.some(o=>o.k===k)));
  run.offers.push({k,cost:costs[k]>15?6:3})
 }
}
function bannerText(){
 return '<div class="campbar"><b>'+origins[run.origin][0]+'</b><span>'+run.squads.reduce((s,q)=>s+q.members.length,0)+' troops</span><span>'+run.supply+' supply</span><span>'+run.lives+' '+(run.lives===1?'try':'tries')+'</span></div>'
}
function routePanel(){
 const stage=run.stage;
 const rows=paths[stage].map(([name,map,r,stance,pay],i)=>'<button class="roadChoice" data-fork="'+i+'"><canvas width="178" height="67"></canvas><span><strong>'+name+'</strong><small>'+rosters[r][0]+' · '+tactics[stance]+'</small><b>'+(stage===4?'Final battle':'Win +'+pay+' supply')+'</b></span></button>').join('');
 campModal('THE LONG ROAD  ·  '+(stage+1)+' / 5',bannerText()+'<canvas id="routeMap" width="610" height="95"></canvas><div class="forks">'+rows+'</div><div class="fine">'+(run.unsaved?'Saving unavailable in this browser.':'Choose your next battle or visit camp. Progress saves in this browser.')+'</div>',[['Close'],['Hall of Fame',honors],['Camp',camp]]);
 drawRoad();
 for(const b of $('copy').querySelectorAll('[data-fork]')){
  const i=+b.dataset.fork;
  const c=paths[stage][i];paintCard(b.firstChild,{art:[origins[run.origin][1],[0,4,1,5,8,6,11,15,16,23,25,30,24][c[2]]],map:c[1],sky:skyColors[c[1]]},stage+i);
  b.onclick=()=>{ $('veil').hidden=true;march(i) }
 }
}
function drawRoad(){
 const p=$('routeMap').getContext('2d');
 p.imageSmoothingEnabled=false;
 let grad=p.createLinearGradient(0,0,0,95);grad.addColorStop(0,'#242d34');grad.addColorStop(.65,'#546450');grad.addColorStop(1,'#263029');
 p.fillStyle=grad;p.fillRect(0,0,610,95);
 const tile=(x,y,w,h,c)=>{p.fillStyle=c;p.fillRect(Math.round(x),Math.round(y),w,h)};
 for(let x=0;x<610;x+=2){
  let h=13+13*Math.cos(x*.041)+6*Math.sin(x*.113);
  tile(x,34-h,2,Math.max(0,h),'#3b4649');tile(x,33-h,2,3,'#657475')
 }
 for(let n=0;n<107;n++){
  const x=n*53%613,y=19+n*89%78,s=2+n%3;
  for(let j=0;j<3;j++){tile(x-s-j,y+j*4,2*(s+j),5,'#1a342e');tile(x-s-j,y+j*4,s+j,2,'#487054')}
 }
 for(let y=0;y<95;y+=2){let x=323+Math.sin(y*.084)*14;tile(x,y,27,2,'#264957');tile(x+4,y,18,2,'#538392')}
 for(let j=0;j<5;j++){
  let x=83+j*116;
  for(let side of [-1,1]){
   const used=j<run.stage&&run.past[j]===(side+1)/2,active=j===run.stage;
   for(let d=-58;d<58;d+=4){
    const y=47+side*(1-Math.abs(d)/58)*24;
    tile(x+d,y-2,4,6,'#29261c');tile(x+d,y,3,2,used?'#7bf2db':active?'#ffdd7b':'#b1a176')
   }
   const y=47+side*24;
   for(let w=9;w>0;w--)tile(x-w,y-9+w,2*w,18-2*w+1,w>=7?'#121819':used?'#65d7c9':active?'#ffd57c':'#7c8176');
   tile(x-2,y-2,4,4,'#342c26')
  }
 }
 const x=25+run.stage*116;
 tile(x-2,18,4,36,ink);tile(x-1,17,2,37,gold);tile(x+1,18,16,11,cloth[0]);tile(x+1,18,15,2,colors[0]);tile(x+5,22,5,4,gold)
}
function camp(){
 const rows=run.squads.map((q,i)=>'<button class="campSlot" data-squad="'+i+'">'+iconMarkup(q.k)+'<span>'+names[q.k]+'<small>'+q.members.length+'/'+q.n+' · '+tactics[q.stance]+'</small><i><em style="width:'+Math.round(q.members.reduce((s,m)=>s+m.hp/m.maxHp,0)*100/q.n)+'%"></em></i></span><b>'+'★'.repeat(q.rank)+'</b></button>');
 while(rows.length<6)rows.push('<button class="vacant" data-hire>+ Recruit</button>');
 campModal('CAMP',bannerText()+'<div class="campGrid">'+rows.join('')+'</div><div class="fine">Tap a squad to manage it. Stars add 12% damage each. Rest heals everyone by 35 HP.</div>',[['Map',routePanel],['Recruits',offers],['Rest · 2',()=>{if(run.supply>=2){run.supply-=2;for(const q of run.squads)heal(q,35);checkpoint()}camp()}]]);
 $('choices').lastChild.disabled=run.supply<2||run.squads.every(q=>q.members.every(m=>m.hp>=m.maxHp&&m.shield>=shieldHP(rigOf(m.k))));
 for(const b of $('copy').querySelectorAll('[data-squad]'))b.onclick=()=>manage(+b.dataset.squad);
 for(const b of $('copy').querySelectorAll('[data-hire]'))b.onclick=offers
}
function heal(q,hp){
 for(const m of q.members){m.hp=Math.min(m.maxHp,m.hp+hp);m.shield=shieldHP(rigOf(m.k))}
}
function manage(i){
 const q=run.squads[i];
 const missing=q.n-q.members.length,price=Math.ceil(2*missing/q.n);
 const people=q.members.map(m=>'<div>'+m.callsign+' · '+names[m.k]+'<small>'+Math.ceil(m.hp)+' HP · '+m.score+' KO</small></div>').join('');
 campModal(names[q.k]+' · '+q.kills+' KO',bannerText()+'<div class="people">'+people+'</div><div class="fine">Treat wounds and repair shields, refill the squad or train it to earn a star.</div><div class="minirow"><button id="orders">Orders · '+tactics[q.stance]+'</button><button id="refill">'+(missing?'Refill +'+missing+' · '+price:'Full squad')+'</button><button id="disband">Dismiss</button></div>',
 [['Back',camp],['Treat · 1',()=>{run.supply--;heal(q,9999);checkpoint();manage(i)}],['Train · 2',()=>{run.supply-=2;q.rank++;checkpoint();manage(i)}]]);
 $('choices').children[1].disabled=run.supply<1||q.members.every(m=>m.hp>=m.maxHp&&m.shield>=shieldHP(rigOf(m.k)));
 $('choices').children[2].disabled=run.supply<2||q.rank>=3;
 $('orders').onclick=()=>{q.stance=(q.stance+1)%3;checkpoint();manage(i)};
 $('refill').disabled=!missing||run.supply<price;
 $('refill').onclick=()=>{run.supply-=price;q.members.push(...companySquad(q.k,missing).members);checkpoint();manage(i)};
 $('disband').disabled=run.squads.length===1;
 $('disband').onclick=()=>modal('DISMISS SQUAD','<p>Release the entire squad for 1 supply? Their ranks and weapons will be lost.</p>',[['Back',()=>manage(i)],['Dismiss',()=>{run.squads.splice(i,1);run.supply++;checkpoint();camp()}]])
}
function offers(){
 const cards=run.offers.map((o,i)=>'<div class="offer">'+iconMarkup(o.k)+'<strong>'+names[o.k]+' ×'+Math.max(1,Math.min(7,Math.round(16/costs[o.k])))+'</strong><span>'+roles[o.k]+'</span><div><button class="'+(o.pin?'on':'')+'" data-pin="'+i+'">'+(o.pin?'Held':'Hold')+'</button><button data-buy="'+i+'" '+(run.supply<o.cost||run.squads.length>=6?'disabled':'')+'>Hire · '+o.cost+'</button></div></div>').join('');
 campModal('RECRUITS',bannerText()+'<div class="origins">'+cards+'</div><div class="fine">'+(run.squads.length>=6?'Company full. Dismiss a squad in camp to make room.':'Tap Hold to keep a recruit available through rerolls and battles.')+'</div>',[['Camp',camp],['Reroll · 1',()=>{run.supply--;newOffers();checkpoint();offers()}]]);
 $('choices').lastChild.disabled=run.supply<1||run.offers.every(o=>o.pin);
 for(let b of $('copy').querySelectorAll('[data-pin]'))b.onclick=()=>{let o=run.offers[b.dataset.pin];o.pin=!o.pin;checkpoint();offers()};
 for(let b of $('copy').querySelectorAll('[data-buy]'))b.onclick=()=>{let [o]=run.offers.splice(+b.dataset.buy,1);run.supply-=o.cost;run.squads.push(companySquad(o.k));checkpoint();camp()}
}
function march(i){
 leaveTitle();
 const [name,map,r,stance,pay]=paths[run.stage][i];
 expedition={saved:squads,map:biome,name,i,pay,stage:run.stage};
 const lanes=[0,-102,102];
 const roster=run.squads.slice().sort((a,b)=>stats[a.k][2]-stats[b.k][2]);
 const tide=roster.map((q,j)=>({x:-144-Math.floor(j/3)*126,y:lanes[j%3],s:1,n:q.members.length,k:q.k,t:0,stance:q.stance,rank:q.rank,veterans:q.members}));
 const enemy=muster(1,[30,44,60,78,84][run.stage],r,stance);
 if(run.stage===4)enemy.push({x:135,y:163,s:1,n:1,t:1,k:i?23:5});
 squads=[...tide,...enemy];if(biome!==map)terrain(map);start()
}
function roadResult(win){
 const exp=expedition;
 const kills=units.filter(a=>!a.t).reduce((s,a)=>s+a.kills,0);
 let losses=0;
 if(win){
  for(const q of run.squads){
   q.members=q.members.filter(m=>{
    const u=units.find(a=>a.veteran===m);if(!u)return false;
    m.score+=u.kills;q.kills+=u.kills;
    if(!run.legend||m.score>run.legend.score)run.legend={name:m.callsign,k:u.k,score:m.score};
    if(u.hp<=0){losses++;return false}
    Object.assign(m,{hp:Math.min(u.maxHp,u.hp+18),maxHp:u.maxHp,k:u.k,regiment:u.regiment,outfit:u.outfit,practice:u.practice,professional:u.professional,shield:u.shield});
    return true
   })
  }
  run.kills+=kills;run.losses+=losses;
  run.squads=run.squads.filter(q=>q.members.length);
  if(!run.squads.length)run.squads.push(companySquad(0));
  run.past.push(exp.i);run.stage++;run.supply+=exp.pay;newOffers()
 }else{run.lives--;run.supply+=2}
 const finished=run.stage===5||!run.lives;
 let result=win?'Lost '+losses+' · '+kills+' KO · +'+exp.pay+' supply. Survivors recovered 18 HP.':'The company regrouped at the last camp with 2 extra supply. '+run.lives+' tries left.';
 if(finished){
  hall.unshift({origin:run.origin,wins:run.stage,veterans:run.squads.flatMap(q=>q.members).map(m=>({name:m.callsign,k:m.k,score:m.score})).sort((a,b)=>b.score-a.score),legend:run.legend,kills:run.kills,losses:run.losses});hall=hall.slice(0,12);putStore('iv.hall',hall);
  result=origins[run.origin][0]+' · '+run.stage+' victories · '+run.kills+' KO · '+run.losses+' fallen.';run=null
 }
 checkpoint();
 const summary=()=>modal(finished?(win?'CROWN CLAIMED':'MARCH ENDED'):win?'ROAD SECURED':'RETREAT','<p><b>'+exp.name+'</b></p><p>'+result+'</p>',[['Sandbox',deploy],['Report',()=>showReport(summary)],[finished?'Hall of Fame':'Camp',()=>{deploy();finished?honors():camp()}]]);summary()
}
function honors(){
 const records=hall.map(h=>'<p><b>'+origins[h.origin][0]+' · '+h.wins+'/5</b> · '+h.kills+' KO · '+h.losses+' fallen<br>'+(h.legend?'Champion · '+h.legend.name+' the '+names[h.legend.k]+' · '+h.legend.score+' KO':'No survivors')+(h.veterans?.length?'<details><summary>'+h.veterans.length+' veterans</summary>'+h.veterans.map(v=>v.name+' · '+names[v.k]+' · '+v.score+' KO').join('<br>')+'</details>':'')+'</p>').join('');
 const buttons=[['Back',companyPanel]];
 if(run)buttons.push(['Retire',()=>modal('RETIRE COMPANY','<p>End this campaign and release the current company?</p>',[['Back',honors],['Retire',()=>{run=null;checkpoint();beginRoad()}]])]);
 modal('HALL OF FAME',records||'<p>Complete a march to record your champions here.</p>',buttons)
}
