// One audio context for the title and the battlefield. The title uses its own
// loop and a quieter, filtered mix of the preview's actual hits and shots.
let ctx,output,farField,themeBuffer,themeSource,themeGain,themeLoading=false,themeStart=0,themeOffset=0;
let sound=readStore('iv.sound',true);
function prepareSound(){
 if(ctx)return;
 const Context=window.AudioContext||window.webkitAudioContext;
 if(!Context)return;
 try{ctx=new Context()}catch{return}
 output=ctx.createGain();output.connect(ctx.destination);
 farField=ctx.createBiquadFilter();farField.type='lowpass';farField.frequency.value=1550;
 const level=ctx.createGain();level.gain.value=.19;
 farField.connect(level);level.connect(output);
 ctx.onstatechange=syncSound
}
function soundIcon(){
 const active=sound&&ctx?.state==='running';
 const action=active?'Mute sound':'Enable sound';
 const svg='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M2 9H6L12 4V20L6 15H2Z"/><path fill="none" stroke="currentColor" stroke-width="2" d="'+(active?'M15 8Q19 12 15 16M18 4Q26 12 18 20':'M15 9L22 16M22 9L15 16')+'"/></svg>';
 for(const id of ['audio','volume']){
  const button=$(id);
  button.setAttribute('aria-pressed',String(!!active));
  button.title=action;button.setAttribute('aria-label',action);
  button.innerHTML=svg+(id==='volume'&&!active?'<span>Enable sound</span>':'')
 }
}
async function loadTheme(){
 themeLoading=true;
 try{
  const response=await fetch('ironvale-theme.mp3?v=13.1');
  if(!response.ok)throw Error(response.status);
  const bytes=await response.arrayBuffer();
  themeBuffer=await new Promise((resolve,reject)=>ctx.decodeAudioData(bytes,resolve,reject));
  syncSound()
 }catch(error){
  // Keep preview effects working if a slow or offline connection fails.
  console.warn('Menu music unavailable',error)
 }finally{themeLoading=false}
}
function syncSound(){
 const visible=!document.hidden&&!upright.matches;
 if(sound&&visible&&demo&&!ctx)prepareSound();
 soundIcon();
 if(!ctx)return;
 const now=ctx.currentTime;
 output.gain.setTargetAtTime(sound&&visible?1:0,now,.009);
 const wanted=demo&&sound&&settings.menuMusic&&visible;
 if(!wanted){
  if(themeSource){
   themeOffset=(now-themeStart+themeOffset)%themeBuffer.duration;
   themeGain.gain.setTargetAtTime(0,now,.055);
   themeSource.stop(now+.3);themeSource=null
  }
  return
 }
 if(!themeBuffer){
  if(!themeLoading)loadTheme();
  return
 }
 if(themeSource||ctx.state!=='running')return;
 themeSource=ctx.createBufferSource();themeSource.buffer=themeBuffer;themeSource.loop=true;
 themeGain=ctx.createGain();themeGain.gain.value=0;
 themeSource.connect(themeGain);themeGain.connect(output);
 themeGain.gain.setTargetAtTime(.79,now,.12);
 themeStart=now;themeSource.start(now,themeOffset)
}
function unlockSound(){
 if(!sound)return;
 prepareSound();
 if(ctx&&ctx.state!=='running')ctx.resume().catch(()=>{});
}
function setSound(enable){
 sound=enable;putStore('iv.sound',sound);
 if(enable)unlockSound();
 syncSound()
}
function installSound(){
 // Touch browsers may require the end of a gesture before allowing audio.
 // Leave the speaker's first gesture to its own handler so it cannot mute
 // the audio it just unlocked.
 function unlock(e){
  if(!e.target.closest?.('#volume,#audio'))unlockSound()
 }
 for(const event of ['pointerdown','touchend','keydown','click'])document.addEventListener(event,unlock,true);
 document.addEventListener('pointerdown',e=>{
  if(e.target.closest('button')&&ctx?.state==='running')beep(480)
 },true);
 for(const id of ['audio','volume'])$(id).onclick=()=>setSound(!sound||ctx?.state!=='running');
 document.addEventListener('visibilitychange',syncSound);
 upright.addEventListener('change',syncSound);
 window.addEventListener('pageshow',syncSound);
 soundIcon()
}
