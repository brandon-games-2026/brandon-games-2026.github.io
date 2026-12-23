// Both browsers generate their own armies from a compact set of validated
// choices. No remote HTML, executable content or user-provided unit data.
let peer=null;
function closePeer(){
 const old=peer;peer=null;if(old)old.close()
}
function peerRoom(other=null){
 const sets=rosters.map(a=>a[0]),locked=!!other;
 modal('Peer battle','<div class="pairForm">'+selectBox('Your army','armySelect',sets,locked?2:0)+selectBox('Orders','planSelect',tactics,0)+
 selectBox('Field','terrainSelect',biomes,other?.map??12)+selectBox('Mode','playSelect',['Versus','Allies vs AI'],other?.mode??0)+'</div><p>'+(locked?'Challenged by '+sets[other.army]+'. Choose your force, then share the match link back.':'Draft on two phones. Each army gets 96 points. Share a challenge link or connect live. Both players watch the same automatic battle with independent cameras.')+'</p>',locked?[
 ['Back',warRoom],['Accept',()=>matchLink(other,readDraft())]]:[
 ['Back',warRoom],['Create link',()=>linkView(readDraft())],['Live · Beta',()=>connectMenu(readDraft())]]);
 $('terrainSelect').disabled=$('playSelect').disabled=locked
}
function readDraft(){
 return {army:+$('armySelect').value,plan:+$('planSelect').value,map:+$('terrainSelect').value,mode:+$('playSelect').value,seed:1+Math.floor(Math.random()*9999999)}
}
function isDraft(a){
 return !!a&&['army','plan','map','mode','seed'].every(k=>Number.isInteger(a[k])&&a[k]>=0)&&a.army<rosters.length&&a.plan<tactics.length&&a.map<biomes.length&&a.mode<2&&a.seed>0&&a.seed<=9999999
}
const draftText=a=>[a.army,a.plan,a.map,a.mode,a.seed].join('.');
function draftLink(a,b){
 return location.href.split(/[?#]/)[0]+'?battle=peer&draft='+draftText(a)+(b?'~'+draftText(b):'')
}
async function copyText(btn){
 const link=$('peerOut');if(!link)return;
 link.select();link.setSelectionRange(0,link.value.length);
 try{await navigator.clipboard.writeText(link.value);btn.textContent='Copied'}catch{btn.textContent='Select and copy'}
}
function linkView(a,b){
 modal(b?'Battle ready':'Challenge link','<p>'+(b?'Send this match link back so both of you can watch.': 'Send this link to a friend. They choose an army and return the completed match link.')+'</p><textarea readonly class="peerCode" id="peerOut"></textarea>',[['Back',warRoom],['Copy link',null],...(b?[['Play',()=>peerFight(a,b)]]:[])]);
 $('peerOut').value=draftLink(a,b);
 const btn=$('choices').children[1];btn.onclick=()=>copyText(btn)
}
function matchLink(a,b){linkView(a,b)}
function openPeerLink(){
 const halves=(new URLSearchParams(location.search).get('draft')||'').split('~');
 const [a,b]=halves.map(code=>{const [army,plan,map,mode,seed]=code.split('.').map(Number);return {army,plan,map,mode,seed}});
 if(!isDraft(a)||b&&!isDraft(b))return peerRoom();
 if(b)return peerFight(a,b);
 peerRoom(a)
}
function peerFight(a,b){
 if(!isDraft(a)||!isDraft(b))return;
 leaveTitle();
 sharedSeed=a.seed+b.seed*37;randomState=sharedSeed;rules={morale:true,sight:false,barricades:false};
 const left=muster(0,96,a.army,a.plan),right=muster(a.mode?0:1,96,b.army,b.plan);
 if(a.mode){
  for(const q of left)q.y=q.y*.61-164;
  for(const q of right)q.y=q.y*.61+164;
  right.push(...muster(1,192,pick([0,1,2,9,13,14,20,24]),0))
 }
 temporary([...left,...right],a.map);
 message(a.mode?'Both command Tide · Tap Play':'Host is Tide · Guest is Ember · Tap Play')
}
// Manual offer / answer exchange. The game never asks for camera or microphone.
function connectMenu(mine){
 closePeer();
 modal('Live connection','<p>Host sends an offer code. Guest pastes it here and sends an answer back. Host pastes the answer. Keep this tab open. Both armies then deploy.</p><p>WebRTC uses Google STUN to find a direct route. Network addresses can be visible to the other player. Only exchange codes with a friend. Use a challenge link if your network blocks direct connections.</p><textarea class="peerCode" id="peerIn" placeholder="Guest · paste host offer"></textarea>',[['Back',()=>peerRoom()],['Host',()=>connectLive(mine)],['Join',()=>connectLive(mine,$('peerIn').value.trim()||'invalid')]])
}
async function connectLive(mine,offer){
 const host=!offer;
 let conn;
 const fail=()=>{
  if(!conn||peer===conn){
   closePeer();modal('Connection unavailable','<p>Check the code or try a challenge link on this network.</p>',[['Back',()=>peerRoom()],['Create link',()=>linkView(mine)]])
  }
 };
 try{
  conn=peer=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});
  const listen=channel=>{
   channel.onopen=()=>channel.send(JSON.stringify(mine));
   channel.onmessage=evt=>{
    if(peer!==conn)return;
    try{
     const theirs=JSON.parse(evt.data);if(!isDraft(theirs))return fail();
     peer=null;setTimeout(()=>conn.close(),2500);
     $('veil').hidden=true;
     if(host)peerFight(mine,theirs);else peerFight(theirs,mine);
     paused=false;updateUI()
    }catch{fail()}
   }
  };
  if(host)listen(conn.createDataChannel('draft'));else conn.ondatachannel=e=>listen(e.channel);
  const back=()=>{closePeer();peerRoom()};
  modal('Connecting','<p>Preparing a connection code…</p>',[['Cancel',back]]);
  if(!host)await conn.setRemoteDescription({type:'offer',sdp:atob(offer)});
  await conn.setLocalDescription(host?await conn.createOffer():await conn.createAnswer());
  if(conn.iceGatheringState!=='complete')await new Promise(resolve=>{
   conn.onicegatheringstatechange=()=>{if(conn.iceGatheringState==='complete')resolve()};setTimeout(resolve,5500)
  });
  if(peer!==conn)return;
  if(!conn.localDescription.sdp.includes('a=candidate:'))return fail();
  const join=async()=>{
   try{
    const sdp=atob($('peerIn').value.trim());
    modal('Connecting','<p>Waiting for your friend…</p>',[['Cancel',back]]);
    await conn.setRemoteDescription({type:'answer',sdp});setTimeout(()=>{if(peer===conn)fail()},18000)
   }catch{fail()}
  };
  modal(host?'Host offer':'Guest answer','<p>Copy this code and send it to your friend.</p><textarea class="peerCode" readonly id="peerOut"></textarea>'+(host?'<textarea class="peerCode" id="peerIn" placeholder="Paste guest answer"></textarea>':'<p>Waiting for the host to enter your answer…</p>'),[['Cancel',back],['Copy code',null],...(host?[['Connect',join]]:[])]);
  $('peerOut').value=btoa(conn.localDescription.sdp);
  const btn=$('choices').children[1];btn.onclick=()=>copyText(btn);
  conn.onconnectionstatechange=()=>{if(conn.connectionState==='failed')fail()}
 }catch{fail()}
}
