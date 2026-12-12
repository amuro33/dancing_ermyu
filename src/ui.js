/* ---------- 입력 ---------- */
let held=[],cutHeld=false,joy=null,tap=null;
const KEY={ArrowRight:0,KeyD:0,ArrowLeft:1,KeyA:1,ArrowUp:2,KeyW:2,ArrowDown:3,KeyS:3};
const wants=()=>joy||(tap?[tap,...held]:held).map(k=>DIRS[KEY[k]]);
addEventListener('keydown',e=>{
  if(e.code in KEY){e.preventDefault();if(!e.repeat)tap=e.code,held=[e.code,...held.filter(k=>k!=e.code)]}
  else if(e.code=='Space'&&G.state=='play'){e.preventDefault();cutHeld=true}
  else if(e.repeat)return;
  else if(e.code=='KeyP'||e.code=='Escape')pause();else if(e.code=='KeyM')$('mute').click()});
addEventListener('keyup',e=>{held=held.filter(k=>k!=e.code);if(e.code=='Space')cutHeld=false});
const drop=()=>{held=[];tap=null;cutHeld=false;joy=null;$('cut').classList.remove('on')};
addEventListener('blur',()=>{drop();if(G.state=='play')pause()});
$('cut').onpointerdown=e=>{e.preventDefault();$('cut').setPointerCapture(e.pointerId);cutHeld=true;$('cut').classList.add('on')};
$('cut').onpointerup=$('cut').onpointercancel=()=>{cutHeld=false;$('cut').classList.remove('on')};
const st=$('stick'),kn=st.firstElementChild;
const joyMove=e=>{const r=st.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,l=Math.hypot(x,y)||1,k=Math.min(1,40/l);kn.style.transform=`translate(${x*k}px,${y*k}px)`;
  if(l<14){joy=null;return}const h=DIRS[x>0?0:1],v=DIRS[y<0?2:3];joy=Math.abs(x)>Math.abs(y)?(Math.abs(y)>l*.38?[h,v]:[h]):(Math.abs(x)>l*.38?[v,h]:[v])};
st.onpointerdown=e=>{e.preventDefault();st.setPointerCapture(e.pointerId);joyMove(e)};st.onpointermove=e=>{if(st.hasPointerCapture(e.pointerId))joyMove(e)};
st.onpointerup=st.onpointercancel=()=>{joy=null;kn.style.transform=''};

/* ---------- 화면 UI ---------- */
let toastT;
function toast(s){const t=$('toast');t.textContent=s;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),1300)}
function panel(h,p,a,b){$('eh').textContent=h;$('ep').textContent=p;$('go').textContent=a;$('alt').textContent=b;$('end').hidden=false}
function mode(){syncMusic();shell.material.opacity=G.state=='title'?.7:1;document.body.classList.toggle('play',G.state=='play'||G.state=='dead');document.body.classList.toggle('clear',G.state=='clear');
  const t=G.state=='title';document.body.classList.toggle('title',t);$('title').hidden=!t||pageNow=='home';$('select').hidden=!t||pageNow!='home';$('hud').hidden=G.state=='title';$('map').hidden=$('pause').hidden=!(G.state=='play'||G.state=='dead')}
function hud(){const s=STAGES[G.stage];$('sname').textContent=`${G.stage+1}. ${s.name}`;$('left').textContent=G.state=='clear'?0:need();$('score').textContent=G.score.toLocaleString();$('hearts').innerHTML=[0,1,2,3,4].map(k=>`<i class="${k<G.lives?'':'x'}"></i>`).join('');$('hearts').setAttribute('aria-label','목숨 '+G.lives)}
function begin(stage,fresh){if(fresh)G.score=0;G.lives=5;reset(stage);G.state='play';view();$('end').hidden=true;drop();mode();hud();mapBase();camA=0;document.activeElement?.blur();G.ready=1.3;toast('READY')}
/* 메인화면: 첫 화면, 선택, 조작법, 내 모델 */
let pageNow='home',sel=0,opened=0,waveT=0;try{opened=clamp(+localStorage.dancecut_open||0,0,STAGES.length-1)}catch{}
const unlock=n=>{opened=Math.max(opened,Math.min(n,STAGES.length-1));try{localStorage.dancecut_open=opened}catch{}};
function page(p){pageNow=p;for(const d of document.querySelectorAll('[data-page]'))d.hidden=d.dataset.page!=p;stageList();$('who').textContent=(model?.name||'마네킹')+' 공략';let b=0;try{b=+localStorage.dancecut_best||0}catch{}$('best').textContent=b?'최고 점수 '+b.toLocaleString():'';view()}
function stageList(){$('stages').innerHTML=STAGES.map((s,k)=>`<button id="s${k}" aria-pressed="${k==sel}" ${k>opened?'disabled':''}><i style="background:repeating-linear-gradient(90deg,${s.line} 0 1px,transparent 1px 25%),repeating-linear-gradient(${s.line} 0 1px,transparent 1px 50%),${s.base}"></i>${s.name}<br>${k>opened?'잠김':'목표 '+s.goal+'%'}</button>`).join('')}
$('stages').onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;sel=+b.id.slice(1);stageList();$(b.id).focus();title(true)};
for(const b of document.querySelectorAll('[data-go]'))b.onclick=()=>{page(b.dataset.go);if(b.dataset.go=='home')$('c'+cur).focus();if(b.dataset.go=='pick')$('start').focus()};
/* 캐릭터 선택: 올려놓으면 앞으로 나오고, 누르면 확정 */
let cur=0,goT=0;
function card(){const c=CAST[cur];$('cname').textContent=c.name;$('cdesc').textContent=c.desc;$('pickgo').textContent=c.model?c.name+' 공략하기':c.fail?'다시 불러오기':'불러오는 중';$('pickgo').disabled=!c.model&&!c.fail}
function act(k){const c=CAST[k];c.a=0;c.hit=false;if(c.model?.anim)play(c.model,c.model.anim.act,.2,true);if(k==0)[0,4,7,12].forEach((n,i)=>sfx(hz(76+n),.3,'sine',.07,0,i*.09))}
function choose(k,again){if(goT)return;const ch=cur!=k;cur=k;for(const i of [0,1])$('c'+i).classList.toggle('on',i==k);card();if((ch||again)&&CAST[k].model&&!(CAST[k].a<ACTS[k].len*.6&&!ch))act(k)}
function audio(){AC=AC||new (window.AudioContext||window.webkitAudioContext)();AC.resume()}
function confirmCast(k){if(goT)return;const c=CAST[k];if(!c.model){if(c.fail)fetchCast(k);return}audio();choose(k);if(k===0)prepareErmyu();
  [0,7,12].forEach((n,i)=>sfx(hz(60+n),.35,'sawtooth',.06,0,i*.05));$('select').classList.add('go');goT=setTimeout(()=>{goT=0;$('select').classList.remove('go');if(G.state!='title')return;pageNow='pick';useModel(c.model);page('pick');$('start').focus()},calm?150:800)}
for(const k of [0,1]){const b=$('c'+k);b.onfocus=()=>{if(b.matches(':focus-visible'))choose(k)};b.onclick=()=>{audio();if(CAST[k].fail){choose(k);fetchCast(k)}else choose(k,true)};b.ondblclick=()=>confirmCast(k)}
$('pickgo').onclick=()=>confirmCast(cur);
const picking=()=>G.state=='title'&&pageNow=='home';
// 선택 화면과 무대 사이에서 보일 것들을 바꾼다
function view(){const d=picking(),t=G.state=='title';if(t)$('toast').classList.remove('on');key.angle=d?.2:.34;key.penumbra=d?.8:.55;if(!d){key.target.position.set(0,1.3,0);key.position.set(3.2,7.4,5.2);shock.visible=false}doll.root.visible=!d&&!model;
  for(const c of CAST)if(c.model){c.model.holder.visible=d||c.model==model;if(!d)tint(c.model,1)}if(own)own.holder.visible=!d&&own==model;
  if(d){shards.count=0;bits.length=0}else if(t){idle()}if(t)shell.visible=grid.visible=rails.visible=net.visible=!d;if(t)mode()}
addEventListener('keydown',e=>{if(G.state!='title')return;
  if(e.key=='Enter'||e.code=='Space'){
    if(e.repeat){e.preventDefault();return}
    if(picking()&&(e.target==document.body||e.target.matches('.side,#pickgo'))){
      e.preventDefault();confirmCast(cur);return
    }
  }
  if(e.key=='Escape'){page('home');$('c'+cur).focus();return}if(picking()&&(KEY[e.code]===0||KEY[e.code]===1)){const k=KEY[e.code]?0:1;$('c'+k).focus();choose(k);return}const d={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key];if(!d)return;
  const l=[...document.querySelectorAll('#title button:not(:disabled),#select button:not(:disabled)')].filter(b=>b.offsetParent),i=l.indexOf(document.activeElement);l[i<0?(d>0?0:l.length-1):mod(i+d,l.length)]?.focus()});
// 패널이 물결처럼 떼어졌다 다시 덮인다
function wave(t,first){const thr=calm?.62:.56+.34*Math.sin(t*.45),gone=[];let ch=first;S.pc.forEach((c,p)=>{const o=c.y<.2||c.y>topY*FACE()||c.y/topY+c.x*.22>thr?1:0;if(o!=G.own[S.pf[p][0]]){ch=true;for(const f of S.pf[p])G.own[f]=o;if(o)gone.push(...S.pf[p])}});
  if(ch){sync();if(!first&&gone.length)burst(gone,14,.6)}}
function title(keep){G.state='title';if(gameErmyu&&model===gameErmyu)setModel(CAST[0].model);reset(sel);clearActors();hero.visible=false;$('end').hidden=true;G.own.fill(0);wave(waveT,true);
  if(!keep)pageNow='home';page(pageNow)}
function pause(){if(G.state=='play'){G.state='pause';panel('일시정지','잠깐 쉬어가요.','계속하기','처음으로');mode()}else if(G.state=='pause'){G.state='play';$('end').hidden=true;drop();mode();document.activeElement?.blur()}}
$('start').onclick=async()=>{
  audio();
  if(model&&model===CAST[0].model){
    const start=$('start');start.disabled=true;start.textContent='에르뮤 준비 중';
    const m=await prepareErmyu();
    start.disabled=false;start.textContent='공략 시작';
    if(pageNow!='pick'||G.state!='title'||model!==CAST[0].model)return;
    if(!m){toast('에르뮤를 불러오지 못했어요. 다시 시도하세요');return}
    setModel(m)
  }
  begin(sel,true)
};
$('go').onclick=()=>{if(G.state=='pause')pause();else if(G.state=='over')begin(G.stage,true);else if(G.stage<STAGES.length-1){sel=G.stage+1;begin(sel)}else{title()}};
$('alt').onclick=()=>{if(G.state=='clear'){G.dance=(G.dance+1)%danceCount();G.t=2}else{title()}};
$('pause').onclick=pause;$('mute').onclick=()=>{mute=!mute;syncMusic();$('mute').textContent=mute?'소리 켜기':'소리 끄기'};

const mc=$('map').getContext('2d'),mb=document.createElement('canvas');mb.width=400;mb.height=260;
const mx=(p,front)=>front?100+p.x*78:300-p.x*78,my=p=>250-p.y*78; // 왼쪽은 앞모습, 오른쪽은 뒷모습
function mapBase(){const g=mb.getContext('2d');g.fillStyle='#0b0305';g.fillRect(0,0,400,260);g.lineWidth=1;
  for(const own of [1,0])for(let f=0;f<S.F;f++)if(G.own[f]==own){const a=S.fn[f].z>=0;g.fillStyle=g.strokeStyle=G.free[f]?'#8d7f78':own?'#e6d3c5':STAGES[G.stage].base;g.beginPath();S.faces[f].forEach((v,k)=>g[k?'lineTo':'moveTo'](mx(S.pos[v],a),my(S.pos[v])));g.closePath();g.fill();g.stroke()}
  g.strokeStyle=STAGES[G.stage].line;g.globalAlpha=.6;g.beginPath();for(const k of S.lines){const e=S.edges[k],a=S.fn[e.f[0]].z>=0;g.moveTo(mx(S.pos[e.a],a),my(S.pos[e.a]));g.lineTo(mx(S.pos[e.b],a),my(S.pos[e.b]))}g.stroke();g.globalAlpha=1;
  g.fillStyle='#f6ead9';g.font='22px "IBM Plex Sans KR",sans-serif';g.fillText('앞',8,26);g.fillText('뒤',368,26)}
function minimap(){mc.drawImage(mb,0,0);const dot=(p,n,c,r)=>{mc.fillStyle=c;mc.beginPath();mc.arc(mx(p,n.z>=0),my(p),r,0,TAU);mc.fill()};
  mc.strokeStyle='#ff8a5c';mc.lineWidth=4;mc.beginPath();G.trail.forEach((v,k)=>{const a=S.nor[v].z>=0,b=k&&S.nor[G.trail[k-1]].z>=0;mc[k&&a==b?'lineTo':'moveTo'](mx(S.pos[v],a),my(S.pos[v]))});mc.stroke();
  for(const o of items)dot(S.fc[o.f],S.fn[o.f],'#fff',4);for(const b of bugs)dot(S.pos[b.n],S.nor[b.n],'#b04dff',6);for(const f of foes)dot(f.p,S.fn[f.f],f.boss?'#ff2744':'#ff8a1f',f.boss?10:6);dot(ppos(_pp),pnor(_pn),'#0b0305',10);dot(_pp,_pn,'#fff0cf',7)}

/* ---------- 루프 ---------- */
let zoom=1;try{zoom=clamp(+localStorage.dancecut_zoom||1,.6,1.6)}catch{}
const setZoom=z=>{zoom=clamp(z,.6,1.6);try{localStorage.dancecut_zoom=zoom}catch{}};
addEventListener('wheel',e=>{if(G.state=='play'||G.state=='dead')setZoom(zoom*Math.exp(-e.deltaY*.001))},{passive:true});
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey)return;if(e.key=='='||e.key=='+')setZoom(zoom*1.1);else if(e.key=='-')setZoom(zoom/1.1)});
$('full').hidden=!document.fullscreenEnabled;$('full').onclick=async()=>{$('full').blur();try{document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen()}catch{toast('이 화면에서는 전체 화면을 쓸 수 없어요')}};
document.addEventListener('fullscreenchange',()=>$('full').textContent=document.fullscreenElement?'창으로':'전체 화면');
let camA=0,camY=1.6,camD=6,offX=0,offY=0,W=0,Hh=0;const cp=new V3(),look=new V3();
function size(){W=innerWidth;Hh=innerHeight;ren.setSize(W,Hh,false);comp.setPixelRatio(ren.getPixelRatio());comp.setSize(W,Hh);cam.aspect=W/Hh}
addEventListener('resize',size);size();
function update(dt,now){
  G.t+=dt;
  if(G.state=='play'&&G.ready>0){G.ready-=dt;return}
  if(G.state=='play'){
    pl.inv-=dt;fx.freeze-=dt;fx.fast-=dt;const old=Math.ceil(G.time);G.time-=dt;if(G.time<10&&Math.ceil(G.time)!=old)sfx(880,.06);
    step(dt);
    if(G.state=='play'&&fx.freeze<=0){for(const f of foes)moveFoe(f,dt);for(const b of bugs)moveBug(b,dt)}
    if(G.state=='play'&&G.time<=0)over('시간 초과');
  }else if(G.state=='dead'&&G.t>1.1){if(G.lives<=0)over('게임 오버');else{pl.n=pl.to=pl.last;pl.prev=-1;pl.code=null;pl.mv=false;pl.t=0;pl.inv=2.5;G.state='play'}}
}
function draw(dt,now){
  const hot=G.state=='clear';beams.forEach((b,k)=>{const q=calm?0:now*(hot?1.1:.25)+k*1.3;b.rotation.set(.32*Math.sin(q)-b.position.z*.06,0,.32*Math.cos(q*.8)+b.position.x*.06);b.material.opacity=hot?.2:.09});
  rims.forEach((l,k)=>l.intensity=hot&&!calm?150+60*Math.sin(now*BPS*Math.PI/2+k*Math.PI):hot||G.state=='title'?170:70);
  const hp=ppos(new V3()),hn=pnor(new V3()),flash=G.state=='dead'||(pl.inv>0&&G.state=='play'&&Math.floor(now*10)%2);
  if(G.state=='clear'){dance(G.dance,G.t);hero.position.set(1.2,.5+Math.abs(Math.sin(G.t*BPS*Math.PI))*.25,.9);hero.rotation.set(0,.3,Math.sin(G.t*BPS*Math.PI)*.3);hero.scale.setScalar(1.6);hero.children.forEach(o=>o.visible=true);ghost.visible=ringM.visible=false}
  else if(G.state!='title'){stick(hero,hp,hn,.04,now*1.5);hero.scale.setScalar(G.state=='dead'?Math.max(.01,1.25-G.t*1.5):1.25);hero.visible=true;hero.children.forEach(o=>{if(o!=ghost&&o!=ringM)o.visible=!flash||G.state=='dead'});ghost.visible=ringM.visible=true;ringM.material.color.set(fx.shield?'#35e09a':'#fff0cf').multiplyScalar(2);ringM.scale.setScalar(fx.shield?1.2:1)}
  const e=1-Math.exp(-dt*14);for(const f of foes){f.s=f.s?f.s.lerp(f.p,e):f.p.clone();unitv(f.n.lerp(S.fn[f.f],e));stick(f.m,f.s,f.n,f.boss?.08:.05,now*(f.boss?1.2:2));f.m.scale.setScalar(1+.04*Math.sin(now*9))}
  for(const b of bugs)stick(b.m,_a.copy(S.pos[b.n]).lerp(S.pos[b.to],Math.min(1,b.t)),S.nor[b.to],.04,now*5);
  for(const o of items){stick(o.m,S.fc[o.f],S.fn[o.f],.08);o.m.rotateY(now*2)}
  wire.count=0;if(G.trail.length&&G.state!='clear'){const t=G.trail;for(let k=1;k<t.length;k++)bar(wire,S.pos[t[k-1]],S.nor[t[k-1]],S.pos[t[k]],S.nor[t[k]],.016,.014);bar(wire,S.pos[t.at(-1)],S.nor[t.at(-1)],hp,hn,.016,.014)}wire.instanceMatrix.needsUpdate=true;
  for(let k=bits.length;k--;){const b=bits[k];b.t-=dt;b.v.y-=(b.g??6)*dt;b.p.addScaledVector(b.v,dt);b.r.x+=b.w*dt;if(b.t<=0)bits.splice(k,1)}
  shards.count=bits.length;bits.forEach((b,k)=>{M.compose(b.p,_q.setFromEuler(b.r),_s.setScalar(Math.min(1,b.t*3)));shards.setMatrixAt(k,M);shards.setColorAt(k,tmpC.set(b.c))});shards.instanceMatrix.needsUpdate=true;if(shards.instanceColor)shards.instanceColor.needsUpdate=true;
  for(const m of [CAST[0].model,CAST[1].model,gameErmyu,own])if(m?.anim&&m.holder.visible)tick(m,dt,now);
  // 카메라
  const tall=cam.aspect<1,wide=cam.aspect>1.15;let ta,ty,td,ly,ox=0,oy=0,lx=0,lz=0;
  if(picking()){const d=cur?1:-1,q=1-Math.exp(-dt*6);ta=d*.16+(calm?0:Math.sin(now*.25)*.05);ly=goT?2.2:1.62;ty=goT?2.2:1.85;lx=d*(goT?tall?.32:.95:tall?.02:.18);lz=goT?.5:0;td=goT?(tall?4.6:2.9):tall?Math.max(7.4,2.5/cam.aspect/.6887):Math.max(7.1,5.4/cam.aspect/.6887);oy=goT?0:tall?.13:.12;
    key.target.position.lerp(_a.set(d*(tall?.32:.95),1.2,.5),q);key.position.lerp(_a.set(d*.95+1.6,7.4,5.4),q);
    CAST.forEach((c,i)=>{const e=i?1:-1,on=cur==i,m=c.model;c.s=(c.s??0)+((on?1:0)-(c.s??0))*q;c.hx=e*(tall?.78-.46*c.s:1.12-.2*c.s);c.hz=tall?-1.2+1.6*c.s:-.55+1.1*c.s;if(!m)return;
      const o={y:0,r:0,z:0,s:0};c.a=(c.a??99)+dt;if(!calm&&!m.clips.length&&c.a<ACTS[i].len)ACTS[i].f(c,c.a,o);
      if(m.clips.length&&!m.anim){const k=m.clips[0];if(m.now!=k){m.mixer.clipAction(k).play();m.now=k}m.mixer.setTime(on&&!calm?c.a%k.duration:0)}
      const br=calm?0:Math.sin(now*1.9+i*2)*.005;m.holder.position.set(c.hx,o.y,c.hz);m.holder.rotation.set(0,-e*(.1+.14*(1-c.s))+o.r,o.z);m.holder.scale.set(1-(o.s+br)*.4,1+o.s+br,1-(o.s+br)*.4);tint(m,.3+.7*c.s);
      const l=$('c'+i).firstElementChild;cp.set(c.hx,3.25,c.hz).project(cam);l.style.transform=`translate(${clamp((cp.x+1)/2*W,50,W-50)}px,${Math.max(38,(1-cp.y)/2*Hh)}px) translate(-50%,-100%)`});
    shockT+=dt;shock.visible=shockT<.6;shock.scale.setScalar(.3+shockT*4.5);shock.material.opacity=Math.max(0,1-shockT/.6)}
  else if(G.state=='title'){if(!calm&&now-(title.at||0)>.15){title.at=now;waveT+=.15;wave(waveT)}const c=true;ta=calm?.3:.12+Math.sin(now*.3)*.45;ty=c?1.9:1.6;ly=c?1.85:1.62;td=tall?(c?9.4:8.6):c?5:5.5;if(tall)oy=c?.27:.2;else ox=-.2}
  else if(G.state=='clear'){ta=calm?0:Math.sin(G.t*.5)*.5;ty=1.3;ly=1.55;td=tall?8.4:6.6;oy=tall?.07:.1}
  else{const c=_a.copy(S.cam[pl.n]).lerp(S.cam[pl.to],pl.t);ta=Math.hypot(c.x,c.z)>.25?Math.atan2(c.x,c.z):camA;lx=hp.x*.6;lz=hp.z*.6;ly=.35+hp.y*.85;ty=ly+.12+Math.max(0,c.y)*1.5;td=(tall?4:3)/zoom}
  const k=1-Math.exp(-dt*5),da=mod(ta-camA+Math.PI,TAU)-Math.PI;camA+=da*k;camY+=(ty-camY)*k;camD+=(td-camD)*k;look.y+=(ly-look.y)*k;look.x+=(lx-look.x)*k;look.z+=(lz-look.z)*k;offX+=(ox-offX)*k;offY+=(oy-offY)*k;
  cam.position.set(look.x+Math.sin(camA)*camD,Math.max(.12,camY),look.z+Math.cos(camA)*camD);if(G.state=='dead'&&!calm)cam.position.y+=Math.sin(now*60)*.05*Math.max(0,.5-G.t);
  if(picking()&&shockT<.3&&!calm)cam.position.y+=Math.sin(now*70)*.035*(1-shockT/.3);cam.lookAt(look);cam.setViewOffset(W,Hh,offX*W,offY*Hh,W,Hh);fill.position.copy(cam.position);
  comp.render();
  if(G.state=='play'||G.state=='dead'){const t=Math.max(0,Math.ceil(G.time));$('time').textContent=t;minimap()}
}
if(matchMedia('(pointer:coarse)').matches)$('keys').innerHTML='<dt>왼쪽 패드</dt><dd>이동</dd><dt>긋기 버튼</dt><dd>누른 채 이동하면 선 긋기 시작</dd><dt>되돌아가기</dt><dd>긋던 선을 거꾸로 밟으면 취소</dd>';
fitShell();choose(0);title();camY=1.5;look.y=1.55;
let prev=performance.now();
let slow=0,seen=0;
function loop(ms){const raw=ms-prev;if(raw<200){seen++;if(raw>24)slow++;if(seen>=90){if(slow>55&&ren.getPixelRatio()>.75){ren.setPixelRatio(Math.max(.75,ren.getPixelRatio()*.75));size()}seen=slow=0}}const dt=clamp((ms-prev)/1000,0,.05);prev=ms;if(G.state!='pause')update(dt,ms/1000);draw(G.state=='pause'?0:dt,ms/1000);requestAnimationFrame(loop)}
requestAnimationFrame(loop);
(async()=>{await fetchCast(0);await fetchCast(1);$('c'+cur).focus({focusVisible:false});})();
window.proto={CAST,choose,ren,confirmCast,G,T,doll,dance,turn,take,get model(){return model},get pl(){return pl},get zoom(){return zoom},get S(){return S},get TE(){return TE},get bugs(){return bugs},get foes(){return foes},get fx(){return fx},update,draw,begin,win,pct,hold(d,c){held=d;cutHeld=c},set time(t){G.time=t}};
