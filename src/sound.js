/* ---------- 소리 ---------- */
let AC,mute=false;
function note(f,t,d,type='square',v=.05,f2){if(!AC||mute)return;const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);
  g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+d)}
const sfx=(f,d=.12,type,v,f2,w=0)=>AC&&note(f,AC.currentTime+w,d,type,v,f2);
const hz=n=>440*2**((n-69)/12);
const bgm=$('bgm');
bgm.volume=.4;
function syncMusic(){
  if(mute||document.hidden||!['play','dead','clear'].includes(G.state)){
    bgm.pause();
    if(G.state==='title'||G.state==='over')bgm.currentTime=0;
    return
  }
  if(bgm.paused)bgm.play().catch(e=>{
    if(e.name!=='AbortError')console.warn('배경음악 재생 실패',e)
  })
}
document.addEventListener('visibilitychange',syncMusic);
