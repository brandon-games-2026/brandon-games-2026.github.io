// Joining is optional. Local flight records never leave this browser.
// The random ownership key is sent only in HTTPS request bodies, never URLs.
const endpoint='https://sunwing-ranks.levelferry2048.chatgpt.site/scores'
const storageKey='sunwing.playerKey'
const $=id=>document.getElementById(id)
const dialog=$('leaderboard')
let token='',best=0,board=null,pending=false,editing=false,syncAgain=false
try{token=localStorage.getItem(storageKey)||''}catch{}

function newKey(){
  const bytes=crypto.getRandomValues(new Uint8Array(32))
  const id=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')
  localStorage.setItem(storageKey,id)
  return id
}

function row(tag,content,style){
  const node=document.createElement(tag)
  node.textContent=content
  if(style)node.className=style
  return node
}

function render(){
  const me=board?.me
  $('rankForm').hidden=!!me && !editing
  $('playerCard').hidden=!me || editing
  $('editOptions').hidden=!editing
  $('join').textContent=editing?'Save':'Join'
  $('nameLabel').textContent=editing?'Change your name':'Add your name'
  $('shareValue').textContent=Math.max(best,me?.score||0).toLocaleString()
  $('rankLabel').textContent=me?'World rank #'+me.rank.toLocaleString():'Global leaderboard'
  if(me){
    $('myRank').textContent='#'+me.rank.toLocaleString()
    $('myName').textContent=me.name
    $('myScore').textContent=me.score.toLocaleString()
  }
  if(!board)return
  $('playerCount').textContent=board.total.toLocaleString()+(board.total===1?' player':' players')
  const list=$('leaders')
  list.replaceChildren()
  for(const player of board.rows){
    const item=document.createElement('li')
    item.className=(player.mine?'mine ':'')+'place'+player.rank
    const name=row('b',player.name)
    name.dir='auto'
    if(player.mine)name.append(row('small','You'))
    item.append(row('span','#'+player.rank.toLocaleString(),'place'),name,
      row('span',player.score.toLocaleString(),'points'))
    list.append(item)
  }
  $('emptyBoard').hidden=board.total!==0
  $('leaderPages').hidden=board.total<=25
  $('previousPage').disabled=!board.offset
  $('nextPage').disabled=board.offset+board.rows.length>=board.total
  $('range').textContent=(board.offset+1)+'–'+(board.offset+board.rows.length)+' of '+board.total
}

function notice(message){
  $('rankMessage').textContent=message
}

async function request(action,offset=0,name){
  if(pending)return
  pending=true
  const writing=action==='remove'||action==='join'
  const controller=new AbortController()
  const timer=setTimeout(()=>controller.abort(),10000)
  for(const el of dialog.querySelectorAll('button:not(#closeBoard)'))el.disabled=true
  notice(writing?'Saving…':'Updating ranks…')
  try{
    const body={action,offset,token:token||undefined}
    if(action==='score'||action==='join')body.score=best
    if(action==='join')body.name=name
    const response=await fetch(endpoint,{
      method:'POST',mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',
      body:JSON.stringify(body),signal:controller.signal
    })
    const data=await response.json()
    if(!response.ok){
      if(response.status===400 && data.error){notice(data.error);return}
      throw Error('Score service unavailable')
    }
    board=data
    if(action==='remove'){
      try{localStorage.removeItem(storageKey)}catch{}
      token=''
      $('playerName').value=''
    }
    if(writing){
      editing=false
      $('playerName').blur()
      $('confirmRemoval').hidden=true
    }
    notice(action==='remove'?'Entry removed. Your flight stats are unchanged.':'')
    if(dialog.open)$('boardView').scrollTop=0
  }catch{
    notice('Could not update the leaderboard. Check your connection and try again.')
  }finally{
    clearTimeout(timer)
    pending=false
    for(const el of dialog.querySelectorAll('button:not(#closeBoard)'))el.disabled=false
    render()
    if(syncAgain){
      syncAgain=false
      if(token)sync()
    }
  }
}

function sync(){
  request(token?'score':'list')
}
function open(){
  editing=false
  $('confirmRemoval').hidden=true
  $('playerName').value=''
  render()
  dialog.showModal()
  $('boardView').scrollTop=0
  sync()
}

export function setupBoard(score){
  if(location.origin!=='https://brandon-games-2026.github.io'){
    const live=()=>window.open('https://brandon-games-2026.github.io/sunwing/#leaderboard','_blank','noopener,noreferrer')
    $('openBoard').onclick=live
    $('resultBoard').onclick=live
    token=''
    return
  }
  best=score
  $('openBoard').onclick=open
  $('resultBoard').onclick=open
  $('closeBoard').onclick=()=>dialog.close()
  dialog.addEventListener('close',()=>{
    if(location.hash==='#leaderboard')history.replaceState(null,'',location.pathname+location.search)
  })
  $('rankForm').onsubmit=e=>{
    e.preventDefault()
    if(pending)return
    const name=$('playerName').value.normalize('NFC').trim().replace(/ +/g,' ')
    if(!/^[\p{L}\p{N}][\p{L}\p{M}\p{N} ._-]{0,15}$/u.test(name)){
      notice('Use 1–16 characters. Start with a letter or number. Spaces, periods, hyphens and underscores are allowed.')
      return
    }
    try{if(!token)token=newKey()}
    catch{notice('Allow browser storage to save your player name.');return}
    request('join',0,name)
  }
  $('rename').onclick=()=>{
    editing=true
    $('playerName').value=board.me.name
    render()
    $('playerName').focus()
    $('playerName').select()
  }
  $('cancelEdit').onclick=()=>{
    editing=false
    $('confirmRemoval').hidden=true
    notice('')
    render()
  }
  $('leaveBoard').onclick=()=>{$('confirmRemoval').hidden=false}
  $('confirmLeave').onclick=()=>request('remove')
  $('cancelLeave').onclick=()=>{$('confirmRemoval').hidden=true}
  $('refreshRanks').onclick=sync
  $('previousPage').onclick=()=>request('list',Math.max(0,board.offset-25))
  $('nextPage').onclick=()=>request('list',board.offset+25)
  window.addEventListener('online',()=>{if(token || dialog.open)sync()})
  if(location.hash==='#leaderboard')open()
  else if(token)sync()
}

export function reportBest(score){
  best=Math.max(score,best)
  if(!token)return
  if(pending)syncAgain=true
  else sync()
}
