// The reserve is stored separately from both the campaign and the sandbox.
// Battle objects are never serialized. Quitting mid-wave restores muster.
let reserve=readStore('iv.reserve.1',null);
function openDraft(){
 if(!reserve){
  reserve={round:1,lives:3,funds:12,party:[],shop:[],pool:-1};
  refillDraft();
  reserve.shop[0]=offerCard(0);reserve.shop[1]=offerCard(2)
 }
 draftCamp()
}
function offerCard(k){
 const price=Math.max(2,Math.ceil(costs[k]*.60)),veteran=rand()<.06;
 return {k,price:price+(veteran?1:0),rank:+veteran,held:false,variant:Math.floor(rand()*3)}
}
function refillDraft(){
 const r=reserve;
 const pool=names.map((_,i)=>i).filter(k=>r.pool<0||Math.floor(k/8)===r.pool);
 const seen=r.shop.filter(o=>o?.held).map(o=>o.k);
 for(let j=0;j<4;j++){
  if(r.shop[j]?.held)continue;
  let choices=pool.filter(k=>!seen.includes(k));
  const cheap=choices.filter(k=>costs[k]<=6);
  if(cheap.length&&!j)choices=cheap;
  const k=pick(choices);seen.push(k);r.shop[j]=offerCard(k)
 }
}
function draftCamp(){
 const r=reserve;
 // Never strand a company that spent its last silver on a redraw.
 if(!r.party.length&&r.shop.every(a=>a.price>r.funds)){
  const slot=r.shop.findIndex(a=>!a.held);
  r.shop[slot<0?3:slot]={k:0,price:0,rank:0,held:false,variant:0}
 }
 const saved=putStore('iv.reserve.1',r);
 const foe=[0,5,8,13,14,1,7,11,10,15,16,17][(r.round-1)%12];
 const map=[0,6,9,4,8,11,7,3,2,5,1,10][(r.round-1)%12];
 const money=r.funds,full=r.party.length>=6;
 const card=(a,i)=>'<div class="hire"><canvas width="56" height="56"></canvas><div><b>'+names[a.k]+(a.rank?' ★':'')+'</b><small>'+(stats[a.k][0]+a.rank*15)+' HP · '+stats[a.k][2]+' reach</small></div><button data-pin="'+i+'" aria-pressed="'+a.held+'">'+(a.held?'Pinned':'Pin')+'</button><button class="on" data-buy="'+i+'" '+(full||money<a.price?'disabled':'')+'>Hire · '+a.price+'</button></div>';
 const member=(a,i)=>'<button class="member" data-member="'+i+'"><b>'+names[a.k]+(a.rank?' +'+a.rank:'')+'</b><span>'+Math.ceil(a.hp)+' HP</span><i style="width:'+100*a.hp/a.maxHp+'%"></i></button>';
 const body='<div id="draft"><div class="ledger"><b>'+money+' silver</b><span>'+r.lives+' '+(r.lives===1?'life':'lives')+' · '+rosters[foe][0]+' at '+biomes[map]+'</span><select id="pool" aria-label="Group for next draw">'+['All troops',...companies].map((x,i)=>'<option value="'+(i-1)+'" '+(r.pool===i-1?'selected':'')+'>'+x+'</option>').join('')+'</select></div>'+
 '<div class="shop">'+r.shop.map(card).join('')+'</div><div class="ledger"><b>Roster · '+r.party.length+'/6</b><span>'+(saved?'Tap a fighter to heal or train. Pin an offer to keep it.':'Storage unavailable · This run ends when you leave.')+'</span></div><div class="members">'+r.party.map(member).join('')+'</div></div>';
 modal('Free Blades · Wave '+r.round,body,[['Back',survival],['Rules',draftRules],['Redraw · 1',()=>{r.funds--;refillDraft();draftCamp()}],['Fight',()=>draftBattle(foe,map)]]);
 const buttons=$('choices').children;
 buttons[2].disabled=!money||r.shop.every(o=>o.held);
 buttons[3].disabled=!r.party.length;
 $('pool').onchange=e=>{r.pool=+e.target.value;putStore('iv.reserve.1',r)};
 $('draft').querySelectorAll('canvas').forEach((c,i)=>drawIcon(r.shop[i].k,c));
 $('draft').onclick=e=>{
  const b=e.target.closest('button');if(!b||b.disabled)return;
  const {pin,buy,member}=b.dataset;
  if(member!=null)return manageBlade(+member);
  if(pin!=null)r.shop[pin].held=!r.shop[pin].held;
  if(buy!=null){
   const a=r.shop[buy],hp=stats[a.k][0]+a.rank*15;
   r.party.push({...a,maxHp:hp,hp,shield:shieldHP(rigOf(a.k)),kills:0});
   r.funds-=a.price;
   const group=r.pool<0?Math.floor(rand()*companies.length):r.pool;
   r.shop[buy]=offerCard(group*8+Math.floor(rand()*8))
  }
  draftCamp()
 }
}
function draftRules(){
 modal('Free Blades','<p>Build a company of up to six fighters. Silver buys recruits, healing and training. A star marks a trained recruit. The group selector filters future draws. Pinned offers stay until bought or unpinned.</p><p>Win to earn silver. Survivors keep their wounds and weapons. Lose to spend a life and retry with your roster restored. Your camp saves automatically.</p>',[['Back',draftCamp],['Reset run',()=>modal('Retire the company?','<p>This ends your Free Blades run.</p>',[['Cancel',draftCamp],['Retire',()=>{reserve=null;putStore('iv.reserve.1',null);openDraft()}]])]])
}
function manageBlade(i){
 const a=reserve.party[i],refund=Math.floor(a.price/2);
 modal(names[a.k]+' · Rank '+a.rank,'<p>'+roles[a.k]+'</p><p>'+Math.ceil(a.hp)+' / '+a.maxHp+' HP · '+a.kills+' kills · '+reserve.funds+' silver</p><p>Heal restores health and shield. Each rank adds 12% base damage and 15 HP. Maximum rank 5.</p>',[['Back',draftCamp],['Release · +'+refund,()=>{reserve.party.splice(i,1);reserve.funds+=refund;draftCamp()}],['Heal · 1',()=>{a.hp=a.maxHp;a.shield=shieldHP(rigOf(a.k));reserve.funds--;draftCamp()}],['Train · 3',()=>{a.rank++;a.maxHp+=15;a.hp+=15;reserve.funds-=3;draftCamp()}]]);
 const btn=$('choices').children;
 btn[2].disabled=reserve.funds<1||a.hp>=a.maxHp&&a.shield>=shieldHP(rigOf(a.k));
 btn[3].disabled=reserve.funds<3||a.rank>=5
}
function draftBattle(foe,map){
 leaveTitle();
 const r=reserve;
 wave={draft:true,number:r.round,saved:squads,map:biome};
 const squad=r.party.map((a,i)=>({t:0,k:a.k,x:stats[a.k][2]>100?-191:-99,y:[-27,27,-81,81,-135,135][i],n:1,s:1,rank:a.rank,veterans:[a],blade:i}));
 squads=[...squad,...muster(1,Math.min(196,4+2*r.round),foe)];
 terrain(map);start();paused=true;updateUI();message('Wave '+r.round+' · Position your fighters, then tap Play')
}
function draftResult(count){
 const r=reserve,win=count>0,round=r.round,reward=4+Math.min(5,Math.floor(round/2));
 if(win){
  const team=[];
  for(const u of units)if(!u.t&&u.q.blade!=null&&u.hp>0){
   const a=r.party[u.q.blade];
   team.push({...a,k:u.regiment??u.k,regiment:u.regiment,carried:u.k,hp:u.hp,maxHp:u.maxHp,shield:u.shield,outfit:u.outfit,practice:u.practice,professional:u.professional,kills:a.kills+u.kills})
  }
  r.party=team;
  r.round++;r.funds+=reward;refillDraft()
 }else{r.lives--;r.funds+=2}
 const over=r.lives<=0;
 if(over)reserve=null;
 putStore('iv.reserve.1',reserve);
 const recap=()=>modal(over?'Company lost':win?'Wave '+round+' cleared':'Regroup',over?'<p>You survived '+(round-1)+' waves.</p>':win?'<p>'+r.party.length+' fighters return to camp. You earned '+reward+' silver.</p>':'<p>Roster restored. You gained 2 silver and have '+r.lives+' '+(r.lives===1?'life':'lives')+' left.</p>',[['Menu',titleScreen],['Report',()=>showReport(recap)],[over?'New run':'Camp',()=>{deploy();openDraft()}]]);
 recap()
}
