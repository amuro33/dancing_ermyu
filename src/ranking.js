/* Firebase 웹 앱 공개 설정. 쓰기 권한은 database.rules.json에서 제한한다. */
const firebaseOptions={
  apiKey:'AIzaSyCZV1KRA0klyAVtUx1KF8TbE7MCype-GNQ',
  projectId:'startg-e3f11',appId:'1:1035479213837:web:841ac46d86e468d50b3244',
  databaseURL:'https://startg-e3f11-default-rtdb.asia-southeast1.firebasedatabase.app'
};
let nickname='',login,pending=null,queue=Promise.resolve(),rankView=0;
const dialogOpen=()=>$('entry').open||$('board').open;
async function authenticate(){
  const base='https://www.gstatic.com/firebasejs/11.10.0/';
  const [app,auth]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js')]);
  const session=auth.getAuth(app.getApps()[0]||app.initializeApp(firebaseOptions));
  await session.authStateReady();
  return session.currentUser||(await auth.signInAnonymously(session)).user
}
function player(){
  return login??=authenticate().catch(err=>{login=null;throw err})
}
async function scores(user,list=false,record){
  const params=new URLSearchParams({auth:await user.getIdToken()});
  if(list){params.set('orderBy','"score"');params.set('limitToLast','10')}
  const path=list?'scores':'scores/'+user.uid;
  const response=await fetch(firebaseOptions.databaseURL+'/'+path+'.json?'+params,{
    cache:'no-store',signal:AbortSignal.timeout(9000),
    method:record?'PUT':'GET',body:record?JSON.stringify(record):undefined
  });
  if(!response.ok)throw Error('Ranking '+response.status);
  return response.json()
}
// Serialize updates so skipping the clear panel cannot race a later score.
function syncPersonal(){
  queue=queue.catch(()=>{}).then(async()=>{
    const user=await player(),previous=await scores(user),candidate=pending;
    let best=previous;
    if(candidate&&candidate.score>(previous?.score||0))best=candidate;
    if(best&&(best!==previous||previous.name!==nickname)){
      best=await scores(user,false,{...best,name:nickname})
    }
    if(candidate===pending)pending=null;
    G.best=Math.max(G.best,best?.score||0);
    return {user,best}
  });
  queue.catch(()=>{if(pending)toast('순위 저장 대기 중 · 전체 순위에서 재시도')});
  return queue
}
function recordScore(){
  if(!nickname||G.score<=0)return;
  G.best=Math.max(G.best,G.score);
  if(G.score>(pending?.score||0))pending={score:G.score,stage:G.stage+1};
  try{localStorage.dancecut_best=G.best}catch{}
  syncPersonal()
}
function askNickname(){
  if($('nick').value)$('notice').textContent='닉네임과 최고 점수가 공개돼요. 이름을 바꾸면 기존 기록에도 적용돼요.'
  $('entry').showModal();$('nick').select()
}
try{$('nick').value=localStorage.dancecut_nick||'';G.best=Number(localStorage.dancecut_best)||0}catch{}
$('entry').oncancel=e=>{if(!nickname)e.preventDefault()};
$('join').onsubmit=e=>{
  e.preventDefault();
  const name=$('nick').value.normalize('NFC').trim();
  if(!/^[가-힣a-zA-Z0-9_]{1,10}$/.test(name)){
    $('notice').textContent='한글 완성형, 영문, 숫자, _ 만 1~10자로 입력해 주세요.';
    $('nick').focus();return
  }
  nickname=name;
  try{localStorage.dancecut_nick=name}catch{}
  $('entry').close();$('c'+cur).focus();drop();syncPersonal()
};
$('editNick').onclick=()=>{
  if(goT)return;
  $('nick').value=nickname;$('joinButton').textContent='저장하기';
  $('notice').textContent='기존 최고 기록의 닉네임도 함께 변경돼요.';
  askNickname()
};
async function showRanks(){
  if(goT)return;
  const view=++rankView,status=$('rankStatus'),rows=$('records');
  if(!$('board').open)$('board').showModal();
  rows.replaceChildren();status.textContent='순위를 불러오는 중…';
  $('personal').textContent=nickname+' · 이 브라우저 최고 '+G.best.toLocaleString()+'점';
  const timeout=setTimeout(()=>{if(view===rankView)status.textContent='연결이 늦어지고 있어요. 잠시 후 새로고침해 주세요.'},10000);
  try{
    const {user,best}=await syncPersonal();
    const results=Object.entries(await scores(user,true)||{}).sort((a,b)=>b[1].score-a[1].score);
    if(view!==rankView)return;
    status.textContent=results.length?'':'첫 기록에 도전해 보세요!';
    $('personal').textContent=nickname+' · '+(best?'내 최고 '+best.score.toLocaleString()+'점':'아직 기록이 없어요');
    let rank=0;
    results.forEach(([uid,item],i)=>{
      if(!i||results[i-1][1].score!==item.score)rank=i+1;
      const row=rows.insertRow();
      if(user.uid===uid)row.className='mine';
      for(const value of [rank,item.name,item.stage,item.score.toLocaleString()])row.insertCell().textContent=value
    })
  }catch{
    if(view===rankView)status.textContent='전체 순위 연결 실패 · 새로고침으로 다시 시도해 주세요.'
  }finally{clearTimeout(timeout)}
}
$('showRank').onclick=$('endRank').onclick=$('refreshRank').onclick=showRanks;
function closeRanks(){
  rankView++;$('board').close();
  if(G.state==='title'){
    document.activeElement?.blur();
    $('c'+cur).focus()
  }else $('go').focus()
}
$('closeRank').onclick=closeRanks;
$('board').oncancel=e=>{e.preventDefault();closeRanks()};
addEventListener('online',()=>{if(nickname&&pending)syncPersonal()});
askNickname();
