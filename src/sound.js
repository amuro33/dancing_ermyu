/* ---------- 소리 ---------- */
let AC,mute=false,beatN=0,nextT=0;
function note(f,t,d,type='square',v=.05,f2){if(!AC||mute)return;const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);
  g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+d)}
const sfx=(f,d=.12,type,v,f2,w=0)=>AC&&note(f,AC.currentTime+w,d,type,v,f2);
const hz=n=>440*2**((n-69)/12),CH=[57,53,48,55],MEL=[0,3,7,12,10,7,3,7,0,7,12,15,12,10,7,3];
setInterval(()=>{if(!AC||document.hidden)return;if(nextT<AC.currentTime)nextT=AC.currentTime+.05;
  while(nextT<AC.currentTime+.2){const n=beatN++,full=G.state=='clear',r=CH[Math.floor(n/16)%4],sp=60/128/4;
    if(G.state=='play'||G.state=='dead'||full){if(n%4==0)note(150,nextT,.13,'sine',full?.28:.14,45);if(n%4==2)note(hz(r-12),nextT,.16,'triangle',.15);
      if(full){if(n%2)note(6500,nextT,.03,'square',.012);if(n%2==0)note(hz(r+12+MEL[(n/2)%16]),nextT,.16,'square',.035);if(n%8==4)for(const k of [0,r==57?3:4,7])note(hz(r+k+12),nextT,.12,'sawtooth',.022)}
      else if(n%8==0)note(hz(r+12+MEL[(n/4)%16]),nextT,.12,'triangle',.05)}
    nextT+=sp}},60);

