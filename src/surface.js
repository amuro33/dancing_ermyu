/* ---------- 놀이판: 캐릭터를 감싸는 매끈한 기둥. 칸이 반듯해서 누른 방향으로 곧게 움직인다 ---------- */
let topY=3,S=null; // S: {h,N,F,pos,nor,cam,nb,edges,faces,fe,fc,fn,pan,pf,pc,lines}
const unitv=v=>{const l=v.length();return l>1e-9?v.divideScalar(l):v.set(0,1,0)},FACE=()=>model?.face||.83;
const CN=36,RN=20,axis={value:new T.Vector2()}; // 둘레와 높이의 칸 수. 패널 하나는 2x2칸
function tubeOf(pts){
  const lo=.06,hi=topY*FACE()+.2,med=a=>{a.sort((x,y)=>x-y);return a[a.length>>1]||0},xs=[],zs=[];for(let k=0;k<pts.length;k+=3)if(pts[k+1]>.6&&pts[k+1]<hi){xs.push(pts[k]);zs.push(pts[k+2])}
  const cx=med(xs)*.7,cz=med(zs)*.7,row=Array.from({length:RN+1},()=>[]);for(let k=0;k<pts.length;k+=3){const j=Math.round((pts[k+1]-lo)/(hi-lo)*RN);if(j>=0&&j<=RN)row[j].push(Math.hypot(pts[k]-cx,pts[k+2]-cz))}
  let rad=row.map(a=>{a.sort((x,y)=>x-y);return clamp((a[Math.floor(a.length*.9)]||.5)+.08,.6,.88)});for(let it=0;it<8;it++)rad=rad.map((q,j)=>(rad[Math.max(0,j-1)]+q*2+rad[Math.min(RN,j+1)])/4);
  const pos=[],nor=[],cam=[],faces=[],pan=[],V=(i,j)=>j*CN+mod(i,CN);
  for(let j=0;j<=RN;j++)for(let i=0;i<CN;i++){const a=i/CN*TAU,x=Math.sin(a),z=Math.cos(a),sl=(rad[Math.min(RN,j+1)]-rad[Math.max(0,j-1)])/(2*(hi-lo)/RN);pos.push(new V3(cx+x*rad[j],lo+(hi-lo)*j/RN,cz+z*rad[j]));nor.push(new V3(x,-sl,z).normalize());cam.push(new V3(x,0,z))}
  for(let j=0;j<RN;j++)for(let i=0;i<CN;i++){faces.push([V(i,j),V(i+1,j),V(i+1,j+1),V(i,j+1)]);pan.push((j>>1)*(CN/2)+(i>>1))}
  const N=pos.length,F=faces.length,map=new Map(),edges=[],fe=faces.map((w,f)=>w.map((a,k)=>{const b=w[(k+1)%4],id=Math.min(a,b)*N+Math.max(a,b);let e=map.get(id);if(e==null){e=edges.length;map.set(id,e);edges.push({a,b,f:[]})}edges[e].f.push(f);return e}));
  const fc=faces.map(w=>w.reduce((m,v)=>m.add(pos[v]),new V3()).multiplyScalar(.25)),fn=faces.map(w=>unitv(pos[w[2]].clone().sub(pos[w[0]]).cross(pos[w[3]].clone().sub(pos[w[1]]))));
  const pf=Array.from({length:CN*RN/4},()=>[]);pan.forEach((p,f)=>pf[p].push(f));const pc=pf.map(l=>l.reduce((m,f)=>m.add(fc[f]),new V3()).divideScalar(l.length));
  const nb=pos.map(()=>[]),lines=[];edges.forEach((e,k)=>{if(e.f.length==2&&pan[e.f[0]]==pan[e.f[1]])return;lines.push(k);nb[e.a].push({to:e.b,e:k});nb[e.b].push({to:e.a,e:k})});
  const geo=new T.BufferGeometry(),P=[],Q=[];for(const w of faces)for(const k of [0,1,2,0,2,3]){P.push(...pos[w[k]].toArray());Q.push(...nor[w[k]].toArray())}
  geo.setAttribute('position',new T.Float32BufferAttribute(P,3));geo.setAttribute('normal',new T.Float32BufferAttribute(Q,3));geo.setAttribute('color',new T.BufferAttribute(new Float32Array(F*24),4));
  return {h:(hi-lo)/RN,N,F,pos,nor,cam,nb,edges,faces,fe,fc,fn,pan,pf,pc,lines,geo,ax:[cx,cz]}}
// 깊이만 앞으로 당긴다: 기둥 밖으로 나온 팔이나 치마가 선과 플레이어를 가리지 않게. cull이면 뒤쪽 선은 감춘다
const near=(m,B,cull)=>{m.onBeforeCompile=sh=>{sh.uniforms.uAx=axis;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform vec2 uAx;').replace('#include <project_vertex>',`#include <project_vertex>
  {vec4 nq=projectionMatrix*vec4(mvPosition.xy,mvPosition.z+${B.toFixed(3)},1.);gl_Position.z=nq.z/nq.w*gl_Position.w;${cull?'vec3 ip=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;if(dot(ip.xz-uAx,cameraPosition.xz-ip.xz)<0.)gl_Position=vec4(2.,2.,2.,1.);':''}}`)};m.customProgramCacheKey=()=>'near'+B+!!cull;return m};
const ahead=g=>{g.traverse(o=>{if(o.isMesh&&o!=ghost)o.material=near(o.material.clone(),.55)});return g};
const shell=new T.Mesh(new T.BufferGeometry(),near(new T.MeshStandardMaterial({vertexColors:true,transparent:true,depthWrite:false,roughness:.38,envMapIntensity:.6}),.45));shell.renderOrder=4;shell.frustumCulled=false;scene.add(shell);
function fitShell(){
  if(model?.shell)({S,topY}=model.shell);else{const pts=sample(model?model.holder:doll.root);topY=0;for(let k=1;k<pts.length;k+=3)topY=Math.max(topY,pts[k]);S=tubeOf(pts);if(model)model.shell={S,topY}}
  shell.geometry=S.geo;axis.value.set(...S.ax);G.own=new Uint8Array(S.F);G.free=new Uint8Array(S.F);G.line=new Uint8Array(S.edges.length)}
const _x=new V3(),_y=new V3(),_m=new T.Matrix4(),UP=new V3(0,1,0),_q=new T.Quaternion();
function stick(obj,p,n,h,spin=0){ // 표면에 붙이고 바깥을 보게
  obj.position.copy(p).addScaledVector(n,h);_x.crossVectors(Math.abs(n.y)>.95?_y.set(0,0,-1):UP,n).normalize();_y.crossVectors(n,_x);obj.quaternion.setFromRotationMatrix(_m.makeBasis(_x,_y,n));if(spin)obj.rotateZ(spin)}
/* 막대(경계선, 긋는 선)와 파편 */
const inst=(g,m,n)=>{const o=new T.InstancedMesh(g,m,n);o.count=0;o.frustumCulled=false;scene.add(o);return o},unit=new T.BoxGeometry(1,1,1);
const grid=inst(unit,near(glow('#35d6e6'),.47,1),12000),rails=inst(unit,near(glow('#ffffff',1.6),.48,1),9000),net=inst(unit,near(new T.MeshBasicMaterial({color:'#fff',transparent:true,opacity:.16,depthWrite:false}),.47,1),12000),
      wire=inst(unit,near(glow('#ff5a3c',4),.5,1),3000),shards=inst(new T.BoxGeometry(.06,.06,.004),new T.MeshStandardMaterial({roughness:.6}),900);
const _a=new V3(),_b=new V3(),_s=new V3(),Z=new V3(0,0,1),M=new T.Matrix4();
function bar(o,p,pn,q,qn,w,h){if(o.count>=o.instanceMatrix.count)return;_a.copy(p).addScaledVector(pn,h);_b.copy(q).addScaledVector(qn,h);const d=_b.clone().sub(_a),l=d.length();
  if(l<1e-5)return;_q.setFromUnitVectors(Z,d.divideScalar(l));M.compose(_a.add(_b).multiplyScalar(.5),_q,_s.set(w,w,l+w*.6));o.setMatrixAt(o.count++,M)}
const bits=[],tmpC=new T.Color();
function burst(cells,max,pow=1){const st=Math.max(1,cells.length/max);for(let k=0;k<cells.length&&bits.length<900;k+=st){const f=cells[Math.floor(k)];
  bits.push({p:S.fc[f].clone(),v:S.fn[f].clone().multiplyScalar(rnd(.8,2.2)*pow).add(new V3(rnd(-.4,.4),rnd(.2,1.5),rnd(-.4,.4))),r:new T.Euler(rnd(0,6),rnd(0,6),0),w:rnd(-9,9),t:rnd(.7,1.5),c:STAGES[G.stage].base})}}

