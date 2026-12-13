const $=id=>document.getElementById(id), V3=T.Vector3;
const C=48,R=54,TAU=Math.PI*2, calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const mod=(a,n)=>((a%n)+n)%n, rnd=(a,b)=>a+Math.random()*(b-a), clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const wrapD=d=>mod(d+C/2,C)-C/2, hash=(i,j)=>Math.abs(Math.sin(i*12.9+j*78.2)*43758)%1, sst=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};

/* ---------- 스테이지 데이터 ---------- */
const STAGES=[
 {name:'진주빛 무인도',intro:'햇살 가득한 무인도의',accent:'#ffed99',goal:70,time:150,boss:5,small:1,bugs:0,base:'#2b3b94',item:'#a12a4c',line:'#35d6e6',light:'#ffe9d6',rim:'#ff2744',rough:.62},
 {name:'아이스 새틴',intro:'파도 위를 걷는',accent:'#81f5ff',goal:75,time:150,boss:6.5,small:2,bugs:1,base:'#5f9fc0',item:'#e9f7ff',line:'#0b3a6b',light:'#eef6ff',rim:'#2f8cff',rough:.28},
 {name:'블랙 골드',intro:'한여름 해변의',accent:'#ffda79',goal:80,time:170,boss:8,small:3,bugs:2,base:'#231d2b',item:'#a8741f',line:'#ffbf4d',light:'#fff0d8',rim:'#ff8a1f',rough:.35},
];
const G={state:'title',stage:0,score:0,lives:5,time:0,ready:0,own:null,line:null,trail:[],dance:0,t:0,best:0};

/* ---------- 장면: 벨벳 커튼, 황동, 대리석 ---------- */
const cv=$('view'), ren=new T.WebGLRenderer({canvas:cv,powerPreference:'high-performance'});
ren.setPixelRatio(Math.min(devicePixelRatio,2)); ren.shadowMap.enabled=true; ren.shadowMap.type=T.PCFSoftShadowMap;
ren.toneMapping=T.ACESFilmicToneMapping; ren.toneMappingExposure=1;
const scene=new T.Scene(), cam=new T.PerspectiveCamera(38,1,.1,60);
scene.background=new T.Color('#0a0204'); scene.fog=new T.Fog('#0a0204',14,30);
const mesh=(g,m,p,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;p.add(o);return o};
const std=(color,roughness=.5,metalness=0,o={})=>new T.MeshStandardMaterial({color,roughness,metalness,...o});
const glow=(c,k=1)=>new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k)});
{ // 반사용 조명실
  const e=new T.Scene(),box=(c,k,w,h,x,y,z)=>{const b=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),side:T.DoubleSide}));b.position.set(x,y,z);b.lookAt(0,0,0);e.add(b)};
  e.background=new T.Color('#170709');box('#fff1dc',9,3,6,-6,4,5);box('#fff1dc',5,2,7,7,3,3);box('#ff5a4a',4,3,6,5,2,-6);box('#ffcf96',4,3,5,-6,1,-5);box('#ffffff',7,5,2,.01,8,0);
  const pm=new T.PMREMGenerator(ren);scene.environment=pm.fromScene(e,.03).texture;pm.dispose()}
const brass=std('#c99443',.24,1),marble=std('#12090b',.2,.2,{envMapIntensity:.5});
const stageG=new T.Group();scene.add(stageG);
{ const cyl=(r,h,m,y)=>{const o=mesh(new T.CylinderGeometry(r,r,h,96),m,stageG,0,y);o.receiveShadow=true;return o};
  cyl(1.75,.16,marble,-.08);cyl(1.79,.05,brass,-.1);cyl(2.5,.16,marble,-.24);cyl(2.54,.05,brass,-.27);
  const f=mesh(new T.CircleGeometry(17,64),std('#1b0a0d',.5,0,{envMapIntensity:.08}),stageG,0,-.33);f.rotation.x=-Math.PI/2;f.receiveShadow=true}
const strip=mesh(new T.TorusGeometry(1.8,.014,8,128),glow('#ff2744',3),stageG,0,-.015);strip.rotation.x=Math.PI/2;strip.castShadow=false;
const houseLights=new T.Group();scene.add(houseLights);
let curtain;
{ // 주름 커튼과 바닥 조명
  const g=new T.CylinderGeometry(15,15,14,900,1,true),p=g.attributes.position;
  for(let k=0;k<p.count;k++){const a=Math.atan2(p.getX(k),p.getZ(k)),r=15+.35*Math.sin(a*70)+.14*Math.sin(a*163+1);p.setX(k,Math.sin(a)*r);p.setZ(k,Math.cos(a)*r)}
  g.computeVertexNormals();curtain=mesh(g,std('#7a0c1c',.85,0,{side:T.BackSide,envMapIntensity:.25}),scene,0,6.4);curtain.castShadow=false;
  for(let k=0;k<8;k++){const a=(k+.5)/8*TAU,l=new T.PointLight('#ff7a48',26,9,1.8);l.position.set(Math.sin(a)*12.8,.2,Math.cos(a)*12.8);houseLights.add(l)}}
const key=new T.SpotLight('#ffe2bd',150,18,.34,.55,1.9);key.position.set(3.2,7.4,5.2);key.target.position.set(0,1.3,0);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0004;key.shadow.normalBias=.02;scene.add(key,key.target);
const rims=[-1,1].map(s=>{const l=new T.SpotLight('#ff2744',170,18,.4,.7,1.9);l.position.set(4.6*s,5.2,-5);l.target.position.set(0,1.5,0);scene.add(l,l.target);return l});
const fill=new T.PointLight('#ffe9d8',9,12,1.6);scene.add(fill);
const beams=[];{const c=document.createElement('canvas');c.width=4;c.height=128;const g=c.getContext('2d'),q=g.createLinearGradient(0,0,0,128);q.addColorStop(0,'#777');q.addColorStop(1,'#000');g.fillStyle=q;g.fillRect(0,0,4,128);const t=new T.CanvasTexture(c);
  for(let k=0;k<5;k++){const geo=new T.ConeGeometry(1.1,9,40,1,true);geo.translate(0,-4.5,0);const m=new T.Mesh(geo,new T.MeshBasicMaterial({map:t,color:'#ff9a5c',transparent:true,opacity:.1,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false}));
    const a=k/5*TAU+.6;m.position.set(Math.sin(a)*5.5,9,Math.cos(a)*5.5);scene.add(m);beams.push(m)}}
//@sea
const comp=new EffectComposer(ren,new T.WebGLRenderTarget(2,2,{type:T.HalfFloatType,samples:4}));comp.addPass(new RenderPass(scene,cam));comp.addPass(new UnrealBloomPass(new T.Vector2(2,2),.35,.5,1));comp.addPass(new OutputPass());

/* ---------- 기준 뼈대: 춤 동작은 여기서 계산해 모델 뼈에 옮긴다 ---------- */
const THIGH=.72;
const doll=(()=>{
  const root=new T.Group(),J={root},body=std('#2a2226',.34,.25),J0=(n,p,x,y,z=0)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return J[n]=g};
  const limb=(r1,r2,l,p)=>mesh(new T.CylinderGeometry(r1,r2,l,20),body,p,0,-l/2),ball=(r,p,y=0)=>mesh(new T.SphereGeometry(r,20,16),brass,p,0,y);
  J0('hips',root,0,1.56);mesh(new T.SphereGeometry(.22,24,18),body,J.hips).scale.set(1,.7,.7);
  J0('torso',J.hips,0,.17);const t=mesh(new T.CylinderGeometry(.25,.17,.6,32),body,J.torso,0,.3);t.scale.z=.65;
  for(const [s,n] of [[1,'L'],[-1,'R']]){
    const l=J0('l'+n,J.hips,.12*s,0);ball(.08,l);limb(.1,.07,THIGH,l);const k=J0('k'+n,l,0,-THIGH);ball(.07,k);limb(.07,.045,THIGH,k);const f=J0('f'+n,k,0,-THIGH);mesh(new T.BoxGeometry(.09,.08,.24),body,f,0,-.06,.06);
    const a=J0('a'+n,J.torso,.31*s,.6);ball(.07,a);limb(.06,.045,.48,a);const e=J0('e'+n,a,0,-.48);ball(.048,e);limb(.045,.03,.45,e);ball(.04,e,-.48)}
  J0('head',J.torso,0,.8);mesh(new T.SphereGeometry(.16,28,20),body,J.head,0,.26).scale.y=1.35;
  scene.add(root);return J})();
let model=null; // 불러온 GLB
const dk=()=>model?model.spread:.17;
function legs(k,s=0){ // 무릎 굽힘: 발은 바닥에
  doll.hips.position.y=1.56-2*THIGH*(1-Math.cos(k));
  for(const n of 'LR'){doll['l'+n].rotation.set(-k,0,s);doll['k'+n].rotation.set(2*k,0,0);doll['f'+n].rotation.set(-k,0,-s)}}
function pose0(){legs(0);doll.hips.position.x=0;doll.root.rotation.set(0,0,0);doll.root.position.y=0;
  for(const n of ['hips','torso','head'])doll[n].rotation.set(0,0,0);
  doll.aL.rotation.set(0,0,dk());doll.aR.rotation.set(0,0,-dk());doll.eL.rotation.set(0,0,0);doll.eR.rotation.set(0,0,0)}
const BPS=128/60;
const DANCES=[
 b=>{const s=Math.sin(b*Math.PI),p=Math.abs(s);legs(.1+.3*(1-p));doll.root.position.y=p*.04;
  doll.aL.rotation.set(-.25,0,2.2+.35*s);doll.aR.rotation.set(-.25,0,-2.2+.35*s);doll.eL.rotation.set(-.3,0,.5+.3*s);doll.eR.rotation.set(-.3,0,-.5+.3*s);
  doll.torso.rotation.z=.1*s;doll.head.rotation.z=-.12*s;doll.hips.rotation.y=.22*Math.sin(b*Math.PI/2)},
 b=>{const s=Math.sin(b*Math.PI);legs(.2+.1*Math.cos(b*TAU),-.07*s);doll.hips.position.x=.1*s;doll.torso.rotation.set(.04,.25*s,-.07*s);
  for(const [n,q,d] of [['L',0,1],['R',Math.PI,-1]]){doll['a'+n].rotation.set(-.6+.25*Math.sin(b*TAU+q),0,.6*d);doll['e'+n].rotation.set(-1.2+.4*Math.cos(b*TAU+q),0,-.3*d)}
  doll.head.rotation.set(.05*Math.cos(b*TAU),.2*s,.07*s)},
 b=>{const bar=mod(b,8),s=bar%2<1?1:-1,q=Math.min(1,(bar%1)*4);legs(.08+.24*(1-q));
  const up=s>0?'L':'R',dn=s>0?'R':'L';doll['a'+up].rotation.set(-.2,0,s*(1+1.2*q));
  doll['a'+dn].rotation.set(-.1,0,-s*.8);doll['e'+dn].rotation.set(0,0,s*1.2);
  doll.hips.rotation.z=-.05*s*q;doll.head.rotation.set(-.08*q,.3*s*q,0);
  if(bar>=6){const k=(bar-6)/2;doll.root.rotation.y=TAU*k*k*(3-2*k);doll.root.position.y=.1*Math.sin(Math.PI*k)}},
];

/* ---------- GLB 모델 ---------- */
const BONES={hips:['hips','hip','pelvis'],torso:['spine','spine01','spine1'],head:['head']};
for(const [s,S,k] of [['l','left','L'],['r','right','R']]){const w=(id,...a)=>BONES[id+k]=a.flatMap(x=>[S+x,x+S,x+s,s+x]);
  w('a','arm','upperarm');w('e','forearm','lowerarm');w('h','hand');w('l','upleg','upperleg','thigh');w('k','leg','lowerleg','calf','shin');w('f','foot')}
const ORDER=['hips','torso','head','aL','eL','aR','eR','lL','kL','fL','lR','kR','fR'],NEXT={aL:'eL',eL:'hL',aR:'eR',eR:'hR',lL:'kL',kL:'fL',lR:'kR',kR:'fR'};
const wq=o=>o.getWorldQuaternion(new T.Quaternion()),wp=o=>o.getWorldPosition(new V3()),DOWN=new V3(0,-1,0);
function restore(){for(const [o,p,q,s] of model.rest){o.position.copy(p);o.quaternion.copy(q);o.scale.copy(s)}model.holder.position.set(0,0,0);model.holder.scale.setScalar(1);model.holder.rotation.set(0,0,0);model.holder.updateMatrixWorld(true)}
function bind(){ // 뼈 이름을 찾아 기준 뼈대와 연결
  if(model.anim){model.map={};return}
  restore();const m=model.map={};
  model.holder.traverse(o=>{if(!o.isBone)return;const n=o.name.toLowerCase().replace(/mixamorig\d*/,'').replace(/[^a-z0-9]/g,'');for(const k in BONES)if(!m[k]&&BONES[k].includes(n)){m[k]=o;break}});
  model.rig=!!(m.hips&&m.aL&&m.aR&&m.lL&&m.lR);if(!model.rig)return;
  model.q0={};model.align={};for(const k of ORDER)if(m[k]){model.q0[k]=wq(m[k]);const a=new T.Quaternion(),c=m[NEXT[k]];
    if(c)a.setFromUnitVectors(wp(c).sub(wp(m[k])).normalize(),DOWN);model.align[k]=a}
  model.hip0=wp(m.hips);model.legK=m.kL&&m.fL?(wp(m.lL).distanceTo(wp(m.kL))+wp(m.kL).distanceTo(wp(m.fL)))/(2*THIGH):1}
function retarget(){doll.root.updateMatrixWorld(true);const m=model.map;
  for(const k of ORDER)if(m[k]){const b=m[k],d=wq(doll[k]).multiply(model.align[k]).multiply(model.q0[k]);b.quaternion.copy(wq(b.parent).invert().multiply(d));
    if(k=='hips'){const t=model.hip0.clone();t.x+=doll.hips.position.x;t.y+=(doll.hips.position.y-1.56)*model.legK+doll.root.position.y;b.parent.worldToLocal(t);b.position.copy(t)}
    b.updateMatrixWorld(true)}}
// 반 바퀴 도는 동작을 반대 방향에서 한 번 더 이어서 제자리로 돌아온다.
function loopTurn(source){
  const clip=source.clone(),half=source.duration+.14;
  const rotation=new T.Quaternion().setFromAxisAngle(new V3(0,1,0),Math.PI);
  for(const track of clip.tracks){
    const times=track.times,values=track.values;
    const second=values.slice();
    if(track.name.endsWith('Hips.position')){
      // 무대 중앙에 맞춰 수평 보폭만 줄이고 상하 움직임은 유지한다.
      for(const axis of [0,2]){
        const center=(values[axis]+values[values.length-3+axis])/2;
        for(let j=axis;j<values.length;j+=3){
          values[j]=(values[j]-center)*.42;
          second[j]=-values[j]
        }
      }
    }else if(track.name.endsWith('Hips.quaternion')){
      const q=new T.Quaternion();
      for(let j=0;j<values.length;j+=4)q.fromArray(values,j).premultiply(rotation).toArray(second,j)
    }
    track.times=new Float32Array([...times,...times.map(t=>t+half),2*half]);
    track.values=new Float32Array([...values,...second,...values.slice(0,values.length/times.length)])
  }
  clip.duration=2*half;
  return clip
}
/* GLB에 들어 있는 동작: 이름으로 역할을 나눈다 (대기, 선택 액션, 반응, 춤) */
function roles(m,ermyu){const f=q=>m.clips.filter(c=>q.test(c.name)),w=f(/wave|greet|hello/i),d=f(/danc|tightrope/i);let i=f(/idle|stand/i)[0];const jump=f(/^Happy_jump_f$/i)[0],walk=f(/^Walking$/i)[0],run=f(/^Running$/i)[0];
  const turn=f(/^Walk_Turn_Right_Female$/i)[0];
  const hiphop=f(/^Hip_Hop_Dance_2$/i)[0];
  if(ermyu&&hiphop&&turn&&w.length&&walk&&run){
    const idle=T.AnimationUtils.subclip(hiphop,'idle',0,1,30);idle.duration=1;
    // 3스테이지는 기존 대기 자세만 유지하고 클리어 시 걷기로 시작한다.
    m.anim={idle,react:w[0],dances:[walk,loopTurn(turn),...w,run],opening:0};
  }else if(ermyu&&i&&turn&&w.length&&walk&&run){
    m.anim={idle:i,react:w[0],dances:[loopTurn(turn),...w,walk,run],opening:0};
  }else if(ermyu&&jump&&walk&&run){
    // 인게임 에르뮤는 점프 직전의 선 자세로 대기한다.
    const idle=T.AnimationUtils.subclip(jump,'idle',0,1,30);idle.duration=1;
    m.anim={idle,react:walk,dances:[jump,walk,run],opening:0};
  }else{
    if(!i&&!w.length)return;
    if(!i){i=T.AnimationUtils.subclip(w.at(-1),'idle',0,2,30);i.duration=1} // 대기 동작이 없으면 손 흔들기의 첫 자세로 선다
    m.anim={idle:i,act:w[1]||w[0]||d[0]||i,react:w.find(c=>c.duration>1)||i,dances:d.length?[...d,...w.slice(1,2)]:w.length?w:[i]};
  }
  m.anim.walk=walk;
  m.alive=[];m.holder.traverse(o=>{if(o.isBone&&/(Spine1|Head)$/.test(o.name))m.alive.push({o,q:new T.Quaternion(),head:/Head$/.test(o.name)})})}
function play(m,clip,fade=.25,once=false){if(m.cur==clip&&!once)return;const a=m.mixer.clipAction(clip),b=m.act;a.reset().setLoop(once?T.LoopOnce:T.LoopRepeat,once?1:Infinity);a.clampWhenFinished=true;a.setEffectiveWeight(1).play();if(b&&b!=a){if(fade)a.crossFadeFrom(b,fade,false);else b.stop()}m.act=a;m.cur=clip;m.once=once}
const _e=new T.Euler(),_aq=new T.Quaternion();
function tick(m,dt,t){if(m.live)for(const b of m.alive)b.o.quaternion.copy(b.q);m.mixer.update(dt);if(m.once&&m.act.time>m.cur.duration-.3)play(m,m.anim.idle,.3);
  for(const b of m.alive){b.q.copy(b.o.quaternion);b.o.quaternion.multiply(_aq.setFromEuler(calm?_e.set(0,0,0):b.head?_e.set(.03*Math.sin(t*1.3),.09*Math.sin(t*.7),.04*Math.sin(t*.9)):_e.set(.02*Math.sin(t*1.9),.04*Math.sin(t*.8),.03*Math.sin(t*1.1))))}m.live=true}
function stand(m){m.mixer.stopAllAction();m.act=m.cur=null;m.live=m.once=false;play(m,m.anim.idle,0);m.mixer.update(0);m.holder.updateMatrixWorld(true)}
// 3스테이지의 첫 동작은 캐릭터별 춤 목록과 무관하게 걷기로 고정한다.
let clearClips=[];
function startClearMotion(){
  const anim=model?.anim;
  if(!anim){G.dance=G.stage%3;return}
  clearClips=anim.dances;
  G.dance=anim.opening??G.stage%3;
  if(G.stage===2&&anim.walk){
    clearClips=[anim.walk,...anim.dances.filter(clip=>clip!==anim.walk)];
    G.dance=0
  }
  dance(G.dance,0)
}
const danceCount=()=>model?.anim?clearClips.length:3+(model?model.clips.length:0);
function apply(){if(!model)return;restore();
  if(model.rig)retarget();else{{const dip=1.56-doll.hips.position.y;model.holder.position.set(doll.hips.position.x*1.6,doll.root.position.y*2.5,0);model.holder.rotation.set(0,doll.root.rotation.y+doll.hips.rotation.y*1.6+doll.torso.rotation.y,doll.torso.rotation.z*.8+doll.hips.rotation.z);model.holder.scale.set(1+dip*.12,1-dip*.3,1+dip*.12)}}}
function idle(){if(model?.anim){restore();stand(model);return}pose0();for(const [n,s] of [['L',1],['R',-1]]){doll['l'+n].rotation.z=.07*s;doll['f'+n].rotation.z=-.07*s}apply()}
function dance(k,t){if(model?.anim){play(model,clearClips[k%clearClips.length],.35);return}if(k>=3&&model&&model.clips[k-3]){restore();model.mixer.stopAllAction();model.mixer.clipAction(model.clips[k-3]).play();model.mixer.setTime(t);return}
  pose0();DANCES[k%3](t*BPS);apply()}

/* 리깅 없는 T포즈 모델에 간단한 뼈와 가중치를 심는다. 좌표는 키 3, 정면 +z 기준 */
function autorig(norm,half){
  const L={hip:1.58,spine:1.72,neck:2.46,sh:[.2,2.33],el:half*.5,wr:half*.83,leg:.1,knee:.9,ank:.2},rig=new T.Group(),B=[],j=(n,p,x,y)=>{const b=new T.Bone();b.name=n;b.userData.w=[x,y];b.position.set(x-(p?p.userData.w[0]:0),y-(p?p.userData.w[1]:0),0);(p||rig).add(b);B.push(b);return b};
  const hip=j('Hips',null,0,L.hip),sp=j('Spine',hip,0,L.spine);j('Head',sp,0,L.neck);
  for(const [s,S] of [[1,'Left'],[-1,'Right']]){const a=j(S+'Arm',sp,L.sh[0]*s,L.sh[1]),e=j(S+'ForeArm',a,L.el*s,L.sh[1]),h=j(S+'Hand',e,L.wr*s,L.sh[1]);const l=j(S+'UpLeg',hip,L.leg*s,L.hip),k=j(S+'Leg',l,L.leg*s,L.knee),f=j(S+'Foot',k,L.leg*s,L.ank)}
  // 0 hips 1 spine 2 head | L: 3 arm 4 fore 5 hand 6 upleg 7 leg 8 foot | R: 9..14
  const out=new T.Group();out.add(rig);rig.updateMatrixWorld(true);const sk=new T.Skeleton(B),v=new V3();norm.updateMatrixWorld(true);
  norm.traverse(o=>{if(!o.isMesh)return;const g=o.geometry.clone().applyMatrix4(o.matrixWorld),p=g.attributes.position,n=p.count,si=new Uint16Array(n*4),sw=new Float32Array(n*4);
    for(let q=0;q<n;q++){v.fromBufferAttribute(p,q);const w=new Float32Array(15),ax=Math.abs(v.x),o=v.x>0?3:9;
      // 팔: 축에서 가까울수록 강하게, 망토와 머리카락은 몸통에 남긴다
      const da=Math.hypot(v.y-L.sh[1],v.z),arm=sst(L.sh[0]-.06,L.sh[0]+.12,ax)*(1-sst(.1,.75,da));
      const fo=sst(L.el-.08,L.el+.08,ax),ha=sst(L.wr-.05,L.wr+.05,ax);w[o]=arm*(1-fo);w[o+1]=arm*fo*(1-ha);w[o+2]=arm*fo*ha;let r=1-arm;
      const hd=sst(L.neck-.06,L.neck+.1,v.y)*(1-sst(.36,.6,Math.hypot(v.x,v.z)))*r;w[2]=hd;r-=hd;
      const side=sst(-.035,.035,v.x),dl=Math.hypot(ax-L.leg,v.z),leg=r*(1-sst(L.hip-.42,L.hip-.02,v.y))*(1-sst(.15,.34,v.y<.5?0:dl));
      const kn=1-sst(L.knee-.09,L.knee+.09,v.y),ft=1-sst(L.ank-.05,L.ank+.06,v.y);
      for(const [b,f] of [[6,side],[12,1-side]]){w[b]+=leg*f*(1-kn);w[b+1]+=leg*f*kn*(1-ft);w[b+2]+=leg*f*kn*ft}r-=leg;
      const tr=sst(L.spine-.18,L.spine+.14,v.y);w[0]+=r*(1-tr);w[1]+=r*tr;
      const top=[...w.keys()].sort((a,b)=>w[b]-w[a]).slice(0,4),sum=top.reduce((a,b)=>a+w[b],0)||1;top.forEach((b,d)=>{si[q*4+d]=b;sw[q*4+d]=w[b]/sum})}
    g.setAttribute('skinIndex',new T.BufferAttribute(si,4));g.setAttribute('skinWeight',new T.BufferAttribute(sw,4));
    const s=new T.SkinnedMesh(g,o.material);out.add(s);s.bind(sk,new T.Matrix4())});
  return out}

// 양팔을 옆으로 뻗은 자세인지: 팔 끝이 양쪽 다 어깨 높이에 있어야 한다
function tpose(p,b,s,half){const cx=(b.min.x+b.max.x)/2,r=[[1e9,-1e9],[1e9,-1e9]];for(let k=0;k<p.length;k+=3){const x=(p[k]-cx)*s,y=(p[k+1]-b.min.y)*s;if(Math.abs(x)>half*.85){const q=r[x>0?0:1];q[0]=Math.min(q[0],y);q[1]=Math.max(q[1],y)}}return half>.9&&r.every(q=>q[0]>1.9&&q[1]<2.65)}
async function parse(buf,ermyu=false){
    const bm=window.createImageBitmap;window.createImageBitmap=undefined; // blob fetch가 막힌 환경에서도 텍스처를 읽게
    let g;try{g=await new GLTFLoader().parseAsync(buf,'')}finally{window.createImageBitmap=bm}
    const holder=new T.Group();let norm=new T.Group(),skinned=false,n=0;holder.add(norm);norm.add(g.scene);
    g.scene.traverse(o=>{if(o.isMesh){n++;skinned=skinned||o.isSkinnedMesh}});if(!n)throw Error('no mesh');
    let p;const measure=()=>{p=sample(holder);const b=new T.Box3(),v=new V3();for(let k=0;k<p.length;k+=3)b.expandByPoint(v.set(p[k],p[k+1],p[k+2]));return b};
    const b=measure(),s=3/(b.max.y-b.min.y);if(!isFinite(s))throw Error('bad size');
    norm.scale.setScalar(s);norm.position.set(-(b.min.x+b.max.x)/2*s,-b.min.y*s,-(b.min.z+b.max.z)/2*s);holder.updateMatrixWorld(true);
    const half=(b.max.x-b.min.x)/2*s;let auto=false;
    if(!skinned&&tpose(p,b,s,half)){const r=autorig(norm,half);holder.remove(norm);norm=r;holder.add(norm);auto=true}
    holder.traverse(o=>{if(o.isLight||o.isCamera)o.visible=false;if(o.isMesh){o.castShadow=o.receiveShadow=true;o.frustumCulled=false;for(const m of [o.material].flat()){m.envMapIntensity=.7;if(m.map)m.map.anisotropy=8}}});
    const m={holder,norm,auto,spread:auto?.6:.45,clips:g.animations.filter(a=>a.duration>.2),rest:[],base:norm.position.clone(),turn:0,mats:[]};
    holder.traverse(o=>{if(o!=holder)m.rest.push([o,o.position.clone(),o.quaternion.clone(),o.scale.clone()]);if(o.isMesh)for(const a of [o.material].flat())if(a.color&&!m.mats.some(q=>q[0]==a))m.mats.push([a,a.color.clone()])});
    m.mixer=new T.AnimationMixer(g.scene);roles(m,ermyu);if(m.anim)stand(m);holder.visible=false;scene.add(holder);return m}
const tint=(m,k)=>{for(const [a,c] of m.mats)a.color.copy(c).multiplyScalar(k*(m.lum||1))};
function setModel(m){if(model&&model!=m)model.holder.visible=false;model=m;tint(m,1);m.holder.visible=true;if(!m.map)bind();idle();fitShell()}
function useModel(m){setModel(m);title(true)}
// 선택 화면의 고정 포즈와 인게임 리깅 모델은 별도로 보관한다.
const ermyuVariants=['Pearl-Refined','ermyu-stage2','ermyu-stage3'].map(file=>({url:'models/'+file+'.glb'}));
const ermyuFor=stage=>ermyuVariants[stage];
function prepareErmyu(stage=0){
  const variant=ermyuFor(stage);
  return variant.load??=fetch(variant.url).then(async r=>{
    if(!r.ok)throw Error(r.status);
    const m=await parse(await r.arrayBuffer(),true);
    variant.model=Object.assign(m,{name:CAST[0].name,face:CAST[0].face,ermyu:true});
    return variant.model
  }).catch(e=>{console.error(e);variant.load=null;return null})
}
let own=null; // 직접 넣은 모델
async function loadGLB(buf){const b=$('start'),say=t=>{b.disabled=!!t||!own;$('load').textContent=t};say('모델 준비 중');await new Promise(r=>setTimeout(r,30));
  try{const m=await parse(buf);if(own){scene.remove(own.holder);own.shell?.S.geo.dispose();own.holder.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const a of [o.material].flat()){for(const k in a)if(a[k]&&a[k].isTexture)a[k].dispose();a.dispose()}}})}own=m;m.name='내 모델';useModel(m)}
  catch(e){console.error(e);toast('이 GLB는 읽지 못했어요')}say('')}
function turn(){ // 모델이 옆이나 뒤를 볼 때
  if(!model)return;model.turn++;model.shell?.S.geo.dispose();model.shell=null;const r=model.rest.find(r=>r[0]==model.norm),a=model.turn*Math.PI/2,Y=new V3(0,1,0);r[2].setFromAxisAngle(Y,a);r[1].copy(model.base).applyAxisAngle(Y,a);bind();refit()}
function refit(){idle();fitShell();title(true)}
/* 공략할 두 사람 */
const CAST=[{name:'에르뮤',desc:'은빛 정원의 요정',url:'models/elf-web.glb',face:.82},{name:'움찡',desc:'파스텔 박쥐 공주',url:'models/punk-web.glb',face:.79,lum:.95}];
const HOSTED={'models/elf-web.glb':'/_blob/959ee91b709241eb14e7b778caf0d322','models/punk-web.glb':'/_blob/bcef81ff571629fc0d2b1b4640121112'};
async function fetchCast(k){const c=CAST[k],say=t=>$('c'+k).querySelector('span').textContent=t;c.fail=false;$('c'+k).disabled=true;$('c'+k).classList.remove('fail');card();
  try{let r=location.hostname=='localhost'?null:await fetch(HOSTED[c.url]).catch(()=>null);if(!r||!r.ok)r=await fetch(c.url);if(!r.ok)throw Error(r.status);const rd=r.body.getReader(),ch=[];let n=0;for(;;){const {done,value}=await rd.read();if(done)break;ch.push(value);n+=value.length;say('불러오는 중 '+(n/1e6).toFixed(1)+'MB')}
    const b=new Uint8Array(n);n=0;for(const x of ch){b.set(x,n);n+=x.length}const m=await parse(b.buffer);Object.assign(m,{name:c.name,face:c.face,lum:c.lum||1,s:0,x:0,out:0});c.model=m;say(c.name);view();if(cur==k)act(k)}
  catch(e){console.error(e);c.fail=true;say(c.name+' 다시 불러오기');$('c'+k).classList.add('fail')}
  $('c'+k).disabled=false;card()}
$('glb').onclick=()=>$('file').click();$('turn').onclick=turn;
const take=async f=>{if(!f||goT||$('load').textContent)return;if(!/\.glb$/i.test(f.name)){toast('GLB 파일만 넣을 수 있어요');return}if(G.state!='title')title(true);page('model');await loadGLB(await f.arrayBuffer())};
$('file').onchange=e=>{take(e.target.files[0]);e.target.value=''};
addEventListener('dragover',e=>{e.preventDefault();if(dialogOpen())return;$('drop').hidden=false});addEventListener('dragleave',e=>{if(!e.relatedTarget)$('drop').hidden=true});
addEventListener('drop',e=>{e.preventDefault();if(dialogOpen())return;$('drop').hidden=true;take(e.dataTransfer.files[0])});

/* 선택 화면 연출: 꽃잎, 착지 충격파 */
const shock=new T.Mesh(new T.RingGeometry(.9,1,72),new T.MeshBasicMaterial({color:new T.Color('#ff7ab8').multiplyScalar(2.2),transparent:true,depthWrite:false,blending:T.AdditiveBlending}));shock.rotation.x=-Math.PI/2;shock.visible=false;scene.add(shock);let shockT=9;
const petal=(p,v,c,g,t)=>{if(bits.length<500)bits.push({p,v,c,g,t,r:new T.Euler(rnd(0,6),rnd(0,6),0),w:rnd(-7,7)})};
const ease=x=>x*x*(3-2*x);
/* 캐릭터별 액션. 리깅된 GLB에 애니메이션이 있으면 그것을 대신 재생한다 */
const ACTS=[
 {len:1.7,f(c,t,o){const p=t/1.7;o.y=.24*Math.sin(Math.PI*p);o.r=TAU*ease(p);o.z=.05*Math.sin(TAU*p); // 떠올라 한 바퀴 돌며 꽃잎을 흩날린다
   if(p<.8){c.em=(c.em||0)+1;for(let k=0;k<2;k++){const a=t*9+k*Math.PI,q=.75+.2*Math.sin(t*5);petal(new V3(c.hx+Math.sin(a)*q,.2+p*2.6,c.hz+Math.cos(a)*q),new V3(Math.cos(a)*1.1,rnd(.2,.9),-Math.sin(a)*1.1),['#f4fffb','#8fe6da','#ffd9e4'][c.em++%3],1.1,rnd(1,1.9))}}}},
 {len:1.15,f(c,t,o){const a=.22,b=.72; // 웅크렸다 뛰어올라 쿵 하고 찍는다
   if(t<a)o.s=-.1*ease(t/a);else if(t<b){const q=(t-a)/(b-a);o.y=.45*4*q*(1-q);o.s=.06*(1-q);o.z=-.07*Math.sin(Math.PI*q);o.r=-.3*Math.sin(Math.PI*q)}
   else{const q=(t-b)/(1.15-b);o.s=-.13*Math.exp(-q*4)*Math.cos(q*9);if(!c.hit){c.hit=true;shock.position.set(c.hx,.02,c.hz);shockT=0;sfx(95,.4,'sine',.35,38);sfx(260,.12,'square',.05,90);
     for(let k=0;k<46;k++){const g=rnd(0,TAU),w=rnd(1.2,3);petal(new V3(c.hx,.1,c.hz),new V3(Math.sin(g)*w,rnd(.8,3.2),Math.cos(g)*w),['#ff8fc4','#7aa8ff','#2a1d33'][k%3],5,rnd(.6,1.2))}}}}}];

/* ---------- 껍질: 모델/* ---------- 껍질: 모델 표면을 점으로 훑어 윤곽에 맞춘다 ---------- */
function sample(root,fine){const out=[];root.updateMatrixWorld(true);const a=new V3(),b=new V3(),c=new V3();
  root.traverse(o=>{if(!o.isMesh)return;if(o.isSkinnedMesh)o.skeleton.update();const g=o.geometry,ix=g.index,n=g.attributes.position.count,w=new Float32Array(n*3);
    for(let k=0;k<n;k++){o.getVertexPosition(k,a);a.applyMatrix4(o.matrixWorld).toArray(w,k*3)}
    if(!fine){for(let k=0;k<n*3;k++)out.push(w[k]);return}
    const cnt=ix?ix.count:n;for(let k=0;k+2<cnt;k+=3){[a,b,c].forEach((v,d)=>v.fromArray(w,(ix?ix.getX(k+d):k+d)*3));
      const s=clamp(Math.ceil(Math.max(a.distanceTo(b),b.distanceTo(c),c.distanceTo(a))/.05),1,12);
      for(let x=0;x<=s;x++)for(let y=0;y<=s-x;y++){const p=x/s,q=y/s,r=1-p-q;out.push(a.x*p+b.x*q+c.x*r,a.y*p+b.y*q+c.y*r,a.z*p+b.z*q+c.z*r)}}});return out}
//@surface
/* ---------- 플레이어와 추격 드론 ---------- */
function critter(col,r,spikes){const g=new T.Group(),steel=std('#1a1416',.25,.9);
  mesh(new T.IcosahedronGeometry(r*.72,0),steel,g);mesh(new T.SphereGeometry(r*.34,20,14),glow(col,5),g,0,0,r*.5);mesh(new T.TorusGeometry(r*.95,r*.07,10,40),steel,g);
  for(let k=0;k<spikes;k++){const a=k/spikes*TAU,c=mesh(new T.ConeGeometry(r*.13,r*.7,4),steel,g,Math.sin(a)*r*1.25,Math.cos(a)*r*1.25);c.rotation.z=-a}
  mesh(new T.TorusGeometry(r*.78,r*.035,8,40),glow(col,3),g,0,0,r*.12);scene.add(g);return ahead(g)}
const hero=new T.Group();scene.add(hero);
const bunny=new T.Group();hero.add(bunny);
bunny.position.z=.028;
let bunnyMotion=null;
const bunnyReady=new GLTFLoader().loadAsync('models/bunny.glb').then(({scene:body,animations})=>{
  body.traverse(o=>{
    if(!o.isMesh)return;
    o.frustumCulled=false;
    const original=o.material;
    o.material=near(new T.MeshBasicMaterial({map:original.map}),.55);
    original.dispose()
  });
  const mixer=new T.AnimationMixer(body);
  // 별도 대기 동작이 없어 걷기의 한 자세에서 달리기로 부드럽게 전환한다.
  const idle=mixer.clipAction(T.AnimationClip.findByName(animations,'Walking')).play();
  idle.time=.25;idle.paused=true;
  const run=mixer.clipAction(T.AnimationClip.findByName(animations,'Running')).setEffectiveWeight(0).play();
  mixer.update(0);
  body.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(body,true);
  const scale=.145/(bounds.max.y-bounds.min.y);
  body.position.addScaledVector(bounds.getCenter(new V3()),-1);
  bunny.scale.setScalar(scale);
  bunny.add(body);
  bunnyMotion={mixer,idle,run,weight:0}
}).catch(e=>console.warn('사과토끼를 불러오지 못했습니다.',e));
const stride=new V3(),rightAxis=new V3();
function animateBunny(dt){
  if(!bunnyMotion||!hero.visible||G.state==='pause')return;
  const m=bunnyMotion,moving=G.state==='play'&&pl.mv;
  const blend=1-Math.exp(-dt*22);
  m.weight+=((moving?1:0)-m.weight)*blend;
  m.idle.setEffectiveWeight(1-m.weight);
  m.run.setEffectiveWeight(m.weight);
  m.run.timeScale=fx.fast>0?1.5:1;
  m.run.paused=m.weight<.001;
  m.mixer.update(dt);
  // 정지하면 마지막으로 지나온 변을 기준으로 바라보던 방향을 유지한다.
  let facing=0;
  if(G.state==='play'&&(moving||pl.prev>=0)){
    const from=moving?pl.n:pl.prev,to=moving?pl.to:pl.n;
    stride.copy(S.pos[to]).sub(S.pos[from]).normalize();
    if(stride.y>.5)facing=Math.PI;
    else if(stride.y>-.5)facing=.8*stride.dot(rightAxis.set(1,0,0).applyQuaternion(hero.quaternion))
  }
  const turn=mod(facing-bunny.rotation.y+Math.PI,TAU)-Math.PI;
  bunny.rotation.y+=turn*blend
}
