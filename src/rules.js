/* ---------- 게임 규칙: 점(n), 변(e), 칸(f)으로 된 표면 그물 위에서 동작 ---------- */
const safe=e=>G.line[e]||S.edges[e].f.some(f=>G.own[f]),nodeSafe=n=>S.nb[n].some(x=>safe(x.e));
const DIRS=[[1,0],[-1,0],[0,1],[0,-1]];
let pl={n:0,to:0,e:0,t:0,mv:false,inv:0,last:0,prev:-1,code:null,mom:new V3()},foes=[],bugs=[],items=[],fx={},TE=new Set(),start0=0;
const ppos=o=>o.copy(S.pos[pl.n]).lerp(S.pos[pl.mv?pl.to:pl.n],pl.t),pnor=o=>unitv(o.copy(S.nor[pl.n]).lerp(S.nor[pl.mv?pl.to:pl.n],pl.t));

function paint(){const s=STAGES[G.stage];setScenery(G.stage);S.col=S.pf.map((_,p)=>new T.Color(s.base).offsetHSL(0,0,(hash(p,3)-.5)*.04));for(const o of items)S.col[S.pan[o.f]].set(s.item);
  grid.material.color.set(s.line);key.color.set(s.light);for(const l of rims)l.color.set(s.rim);for(const b of beams)b.material.color.set(s.light);strip.material.color.set(s.rim).multiplyScalar(3)}
function sync(){
  const a=S.geo.attributes.color;for(let f=0;f<S.F;f++){const c=S.col[S.pan[f]],o=G.own[f]?0:1;for(let k=0;k<6;k++)a.setXYZW(f*6+k,c.r,c.g,c.b,o)}a.needsUpdate=true;
  grid.count=rails.count=net.count=0;for(const k of S.lines){const e=S.edges[k],n=e.f.reduce((m,f)=>m+G.own[f],0),o=G.line[k]||n&&n<e.f.length?rails:n?net:grid;bar(o,S.pos[e.a],S.nor[e.a],S.pos[e.b],S.nor[e.b],o==rails?.012:o==net?.005:.007,.004)}
  for(const o of [grid,rails,net])o.instanceMatrix.needsUpdate=true;if(G.state!='title')mapBase()}
const cleared=()=>S.pf.reduce((m,l)=>m+G.own[l[0]],0)-start0,total=()=>S.pf.length-start0,pct=()=>cleared()/total()*100;
const need=()=>Math.max(0,Math.ceil(total()*STAGES[G.stage].goal/100)-cleared());
const open=p=>{for(const f of S.pf[p])G.own[f]=G.free[f]=1}; // free: 처음부터 열린 안전지대
const nearest=(list,p)=>{let b=0,m=1e9;list.forEach((q,k)=>{const d=q.distanceToSquared(p);if(d<m){m=d;b=k}});return b};

function clearActors(){for(const o of [...foes,...bugs,...items])scene.remove(o.m);foes=[];bugs=[];items=[]}
function addFoe(boss,p,sp,r,m){let f=0,near=1e9;S.fc.forEach((c,k)=>{const q=c.distanceToSquared(p);if(!G.own[k]&&q<near){near=q;f=k}});const d=new V3(rnd(-1,1),rnd(-1,1),rnd(-1,1));foes.push({boss,f,p:S.fc[f].clone(),n:S.fn[f].clone(),d,sp,r,m});slide(foes.at(-1))}
function reset(stage){
  G.stage=stage;const s=STAGES[stage];G.own.fill(0);G.free.fill(0);G.line.fill(0);start0=0;let lo=1e9;for(const c of S.fc)lo=Math.min(lo,c.y);
  // 발과 얼굴은 처음부터 열려 있는 안전지대
  S.pc.forEach((c,p)=>{if(c.y<lo+.17||c.y>topY*FACE()){open(p);start0++}});
  clearActors();G.trail=[];TE.clear();G.time=s.time;fx={freeze:0,fast:0,shield:false};bits.length=0;
  // 시작점: 발목 앞쪽의 안전한 경계
  let b=-1,m=1e9;for(let n=0;n<S.N;n++){if(S.pos[n].y>topY*.4||!nodeSafe(n)||S.nb[n].every(x=>safe(x.e)))continue;const p=S.pos[n],d=Math.abs(p.x-S.ax[0])-p.z+p.y;if(d<m){m=d;b=n}}
  pl={n:Math.max(0,b),to:0,e:0,t:0,mv:false,inv:2,last:Math.max(0,b),prev:-1,code:null,mom:new V3()};pl.to=pl.n;
  addFoe(true,new V3(0,topY*.62,-1),s.boss,1.4,critter('#ff1f3d',.12,8));
  for(let k=0;k<s.small;k++)addFoe(false,new V3(k%2?1:-1,rnd(.4,.9)*topY,k%3-1),s.boss*.8,.8,critter('#ff8a1f',.065,0));
  const safeN=[];for(let n=0;n<S.N;n++)if(nodeSafe(n)&&S.pos[n].distanceTo(S.pos[pl.n])>.3)safeN.push(n);
  for(let k=0;k<s.bugs;k++){const n=safeN[Math.floor(Math.random()*safeN.length)]??pl.n;bugs.push({n,to:n,prev:-1,t:1,m:critter('#b04dff',.06,4)})}
  ['freeze','fast','shield'].forEach((type,k)=>{const m=new T.Group();mesh(new T.OctahedronGeometry(.05),glow(['#3aa0ff','#ffd23a','#35e09a'][k],3),m);mesh(new T.TorusGeometry(.085,.007,8,32),brass,m);ahead(m);scene.add(m);
    let p,n=0;do p=Math.floor(Math.random()*S.pf.length);while(n++<300&&(G.own[S.pf[p][0]]||items.some(o=>S.pan[o.f]==p)));const f=S.pf[p][nearest(S.pf[p].map(f=>S.fc[f]),S.pc[p])];items.push({type,f,m})});
  paint();sync();idle();shell.visible=grid.visible=rails.visible=net.visible=hero.visible=true}

function finish(){
  for(const e of TE)G.line[e]=1;G.trail=[];TE.clear();wire.count=0;
  const seen=new Uint8Array(S.F),q=[foes[0].f];seen[q[0]]=1;
  while(q.length){const f=q.pop();for(const e of S.fe[f])if(!G.line[e])for(const g of S.edges[e].f)if(!G.own[g]&&!seen[g]){seen[g]=1;q.push(g)}}
  const got=[];for(let f=0;f<S.F;f++)if(!G.own[f]&&!seen[f]){G.own[f]=1;got.push(f)}
  pl.last=pl.n;
  if(got.length){const cnt=new Set(got.map(f=>S.pan[f])).size,mul=1+Math.floor(cnt/total()*20);G.score+=cnt*100*mul;burst(got,220);
    if(mul>1)toast(cnt+'패널 ×'+mul);if(cnt>=6&&model?.anim)play(model,model.anim.react,.2,true);[0,4,7,12].slice(0,1+mul).forEach((n,k)=>sfx(hz(72+n),.15,'square',.06,0,k*.06));
    foes=foes.filter(f=>{if(f.boss||!G.own[f.f])return true;scene.remove(f.m);G.score+=1000;toast('추격 드론 파괴 +1000');return false});
    items=items.filter(o=>{if(!G.own[o.f])return true;scene.remove(o.m);sfx(900,.25,'sine',.15,1800);
      if(o.type=='freeze'){fx.freeze=4;toast('적 정지!')}else if(o.type=='fast'){fx.fast=7;toast('가속!')}else{fx.shield=true;toast('방어막!')}return false});
  }else sfx(hz(76),.1);
  sync();hud();if(pct()>=STAGES[G.stage].goal)win()}

function hurt(){
  if(G.state!='play'||pl.inv>0)return;
  if(fx.shield){fx.shield=false;pl.inv=1.5;toast('방어막이 막았다!');sfx(300,.3,'sine',.2,900);return}
  G.lives--;G.state='dead';G.t=0;sfx(420,.5,'sawtooth',.12,60);G.trail=[];TE.clear();hud()}
function win(){G.state='clear';if(model?.ermyu&&G.stage+1<STAGES.length)prepareErmyu(G.stage+1);G.t=0;G.dance=model?.anim?.opening??G.stage%3;const bonus=Math.round(G.time)*20+Math.round((pct()-STAGES[G.stage].goal)*100);G.score+=Math.max(0,bonus);
  const rest=[];for(let f=0;f<S.F;f++)if(!G.own[f])rest.push(f);burst(rest,500,1.6);shell.visible=grid.visible=rails.visible=net.visible=false;wire.count=0;clearActors();
  hero.visible=true;toast(STAGES[G.stage].name+' 클리어!');[0,4,7,12,16].forEach((n,k)=>sfx(hz(72+n),.3,'square',.07,0,k*.09));mode();hud();
  try{G.best=Math.max(G.score,+localStorage.dancecut_best||0);localStorage.dancecut_best=G.best}catch{G.best=G.score}
  const clearedStage=G.stage;
  setTimeout(()=>{if(G.state!='clear'||G.stage!==clearedStage)return;const last=G.stage==STAGES.length-1;panel(last?'모든 스테이지 클리어!':STAGES[G.stage].name+' 클리어!',`점수 ${G.score.toLocaleString()} · 최고 ${G.best.toLocaleString()}`,last?'처음으로':'다음 스테이지','춤 바꾸기')},1800)}
function over(why){G.state='over';mode();panel(why,`패널 ${need()}개가 남았어요. 점수 ${G.score.toLocaleString()}`,'이 스테이지 다시','처음으로')}

/* 화면에서 누른 방향에 가장 가까운 변을 고른다. 같은 키를 누르고 있으면 가던 방향을 이어 굽은 면도 돌아간다 */
const _w=new V3(),_d=new V3(),_r=new V3(),_u=new V3();
function pick(dir){const n=S.nor[pl.n],same=pl.code===dir;_r.setFromMatrixColumn(cam.matrixWorld,0);_u.setFromMatrixColumn(cam.matrixWorld,1);
  _w.set(0,0,0).addScaledVector(_r,dir[0]).addScaledVector(_u,dir[1]);_w.addScaledVector(n,-_w.dot(n));
  if(!same&&_w.length()>.15)_w.normalize();
  const ahead=S.nb[pl.n].filter(x=>x.to!=pl.prev);let best=null,bs=same&&ahead.length==1?-.9:.4;for(const x of S.nb[pl.n]){if(same&&x.to==pl.prev&&!(G.trail.length&&pl.back))continue;
    _d.copy(S.pos[x.to]).sub(S.pos[pl.n]);unitv(_d.addScaledVector(n,-_d.dot(n)));let s=_w.dot(_d)+(same?.75*pl.mom.dot(_d):0);if(G.trail.length>1&&x.to==G.trail.at(-2))s-=.15;if(s>bs){bs=s;best=x}}
  return best}
// 선 중간에서 옆으로 누르면, 그 방향으로 꺾을 수 있는 가장 가까운 갈림길 쪽으로 한 칸 보낸다
function assist(dir){_r.setFromMatrixColumn(cam.matrixWorld,0);_u.setFromMatrixColumn(cam.matrixWorld,1);let best=null,bd=9;
  for(const x of S.nb[pl.n]){if(G.trail.length&&x.to==G.trail.at(-2))continue;let from=pl.n,at=x.to;
    for(let k=1;k<bd;k++){const n=S.nor[at];_w.set(0,0,0).addScaledVector(_r,dir[0]).addScaledVector(_u,dir[1]);_w.addScaledVector(n,-_w.dot(n));if(_w.length()>.15)_w.normalize();
      if(S.nb[at].some(y=>y.to!=from&&_w.dot(unitv(_d.copy(S.pos[y.to]).sub(S.pos[at])))>.5)){best=x;bd=k;break}
      const nx=S.nb[at].filter(y=>y.to!=from);if(nx.length!=1)break;from=at;at=nx[0].to}}
  return best}
function step(dt){
  let d=dt*(fx.fast>0?1.5:1)*(G.trail.length?10:12)*.068/S.h;
  while(d>0){
    if(!pl.mv){let x=null,code=null;for(const w of wants()){x=pick(w);if(x){code=w;break}}if(!x&&!tap&&wants().length)x=assist(wants()[0]);tap=null;if(!x){if(!held.length&&!joy)pl.code=null;return}
      pl.code=code;pl.to=x.to;pl.e=x.e;pl.mv=true;pl.t=0;pl.back=G.trail.length>1&&G.trail.at(-2)==x.to;
      // 미점령 영역에 들어가는 첫 변부터 자동으로 선을 긋는다.
      if(!G.trail.length&&!safe(x.e)){G.trail=[pl.n];pl.last=pl.n}}
    const m=Math.min(d,1-pl.t);pl.t+=m;d-=m;
    if(pl.t>=1-1e-6){pl.prev=pl.n;pl.mom.copy(S.pos[pl.to]).sub(S.pos[pl.n]);pl.n=pl.to;pl.mv=false;pl.t=0;const n=S.nor[pl.n];unitv(pl.mom.addScaledVector(n,-pl.mom.dot(n)));
      if(G.trail.length){if(pl.back){TE.delete(pl.e);G.trail.pop();if(G.trail.length==1)G.trail=[]}
        else{TE.add(pl.e);const loop=G.trail.includes(pl.n);G.trail.push(pl.n);if(loop||nodeSafe(pl.n)) /* 안전지대나 자기 선에 닿으면 닫힌다 */ {finish();return}if(G.trail.length%3==0)sfx(500+G.trail.length*6,.04,'square',.025)}}}}}

const _t=new V3(),_c=new V3(),_pp=new V3(),_pn=new V3();
function slide(f){const n=S.fn[f.f],c=S.fc[f.f];unitv(f.d.addScaledVector(n,-f.d.dot(n)));f.p.addScaledVector(n,-_t.copy(f.p).sub(c).dot(n)*.6);if(f.p.distanceTo(c)>S.h*1.3)f.p.copy(c)}
function moveFoe(f,dt){
  f.d.applyAxisAngle(S.fn[f.f],rnd(-1,1)*dt*9);if(f.boss&&G.trail.length&&Math.random()<dt*.22*G.stage)f.d.copy(ppos(_pp)).sub(f.p);slide(f);
  const w=f.sp*dt*.068,n=Math.ceil(w/S.h/.3),q=w/n;
  for(let k=0;k<n;k++){_c.copy(f.p);f.p.addScaledVector(f.d,q);let g=f.f,ge=-1,m=f.p.distanceToSquared(S.fc[g]);
    for(const e of S.fe[f.f])for(const x of S.edges[e].f){const d=f.p.distanceToSquared(S.fc[x]);if(d<m){m=d;g=x;ge=e}}
    if(g!=f.f){if(G.line[ge]||G.own[g]){const E=S.edges[ge];_t.copy(S.pos[E.b]).sub(S.pos[E.a]).cross(S.fn[f.f]).normalize();f.d.addScaledVector(_t,-2*f.d.dot(_t)).applyAxisAngle(S.fn[f.f],rnd(-.3,.3));f.p.copy(_c).lerp(S.fc[f.f],.08)}
      else{if(TE.has(ge))hurt();f.f=g}}
    slide(f)}
  if(G.trail.length){const hit=(p,n,r)=>n.dot(S.fn[f.f])>.1&&p.distanceTo(f.p)<r*.068;
    if(hit(ppos(_pp),pnor(_pn),f.r+.3)||G.trail.some((v,x)=>x&&hit(S.pos[v],S.nor[v],f.r*.7)))hurt()}}
function moveBug(b,dt){b.t+=dt*(3.2+G.stage)*.068/S.h;
  if(b.t>=1){b.t=0;const prev=b.n;b.n=b.to;let o=S.nb[b.n].filter(x=>safe(x.e)),f=o.filter(x=>x.to!=prev);if(f.length)o=f;if(!o.length)return;
    const P=ppos(_pp);if(Math.random()<.4)o.sort((x,y)=>S.pos[x.to].distanceToSquared(P)-S.pos[y.to].distanceToSquared(P));else o.sort(()=>Math.random()-.5);b.to=o[0].to}
  if(_c.copy(S.pos[b.n]).lerp(S.pos[b.to],b.t).distanceTo(ppos(_pp))<.06&&S.nor[b.n].dot(pnor(_pn))>0)hurt()}

