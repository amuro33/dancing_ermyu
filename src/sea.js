/* 2·3스테이지: 카메라가 기둥을 돌아도 수평선과 섬은 같은 방향에 남는다. */
function createSea(){
  const group=new T.Group();
  scene.add(group);
  const pixels=new Uint8Array(256*256);
  for(let i=0;i<pixels.length;i++)pixels[i]=hash(i%256,i>>8)*256;
  const noise=new T.DataTexture(pixels,256,256,T.RedFormat);
  noise.wrapS=noise.wrapT=T.RepeatWrapping;
  noise.magFilter=noise.minFilter=T.LinearFilter;
  noise.needsUpdate=true;
  const time={value:0},summer={value:false},island={value:false};
  const sky=new T.Mesh(new T.SphereGeometry(40,48,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{grain:{value:noise},time,summer,island},
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
      }`,
    fragmentShader:`
      varying vec3 ray;
      uniform sampler2D grain;
      uniform float time;
      uniform bool summer,island;
      float n(vec2 p){
        vec2 f=fract(p);
        return texture2D(grain,(floor(p)+f*f*(3.-2.*f)+.5)/256.).r;
      }
      float layers(vec2 p){
        return .54*n(p)+.27*n(p*2.13)+.13*n(p*4.37)+.06*n(p*9.1);
      }
      void main(){
        vec3 d=normalize(ray);
        vec2 dir=normalize(d.xz);
        float y=d.y+(summer?.004:.032);
        vec3 sun=normalize(vec3(summer?.22:-.34,summer?.245:.17,-1.));
        float glare=max(0.,dot(d,sun));
        vec3 c;
        if(y>=0.){
          c=mix(vec3(.29,.72,.89),vec3(.003,.092,.42),smoothstep(-.045,.37,y));
          if(island)c=mix(vec3(.61,.93,1.),vec3(.018,.40,.89),smoothstep(-.03,.44,y));
          // 구름층
          vec2 p=dir*9.+vec2(time*.026,0.);
          float h=layers(p);
          vec2 q=p*3.+vec2(0.,y*19.);
          float billow=layers(q);
          float shape=(h-.54)*.24+(billow-.48)*.21-abs(y-.092);
          float cloud=smoothstep(-.012,.012,shape);
          vec3 white=mix(vec3(.19,.42,.64),vec3(.84,.98,1.),smoothstep(.01,.16,y+.08*(billow-.5)));
          c=mix(c,white,cloud);
          c+=vec3(1.,.80,.52)*(pow(glare,44.)*.09+pow(glare,450.)*.25+1.1*smoothstep(.99964,.99972,glare));
          // 멀리 겹쳐 보이는 섬과 해안선
          float farHill=max(0.,layers(dir*12.)-.40)*.18;
          float hill=max(0.,layers(dir*7.+32.)-.51)*.28;
          if(summer){hill*=.35;farHill*=.48;}
          c=mix(c,vec3(.11,.34,.50),smoothstep(y,y+.002,farHill));
          vec3 land=mix(vec3(.012,.11,.16),vec3(.06,.26,.22),layers(dir*64.+y*14.));
          c=mix(c,land,smoothstep(y,y+.0015,hill));
        }else{
          float depth=-y*(summer?2.3:1.);
          float z=1./(depth+.018);
          vec2 p=dir*z;
          float swell=layers(p*1.6+vec2(time*.16,0.));
          float ripples=n(p*5.3+time*.27+2.*swell);
          float wave=swell*.64+ripples*.36;
          c=mix(vec3(.013,.135,.33),vec3(.008,.64,.65),smoothstep(.0,.32,depth));
          if(island)c=mix(vec3(.01,.29,.66),vec3(.045,.86,.74),smoothstep(.0,.22,depth));
          c*=.62+.72*wave;
          c+=vec3(.025,.19,.17)*smoothstep(.49,.57,wave);
          float crest=smoothstep(.72,.78,wave);
          c+=vec3(.32,.65,.8)*crest;
          float path=pow(max(0.,dot(dir,normalize(sun.xz))),86.);
          c+=vec3(1.,.92,.70)*path*(.045+1.25*smoothstep(.61,.73,wave));
          c=mix(vec3(.22,.56,.75),c,smoothstep(0.,.02,depth));
        }
        // 수평선 가까이에 떠 있는 작은 돛단배
        float angle=atan(dir.x,-dir.y);
        float x=mod(angle+.24,1.570796)-.5;
        float v=y+.023+.001*sin(1.8*time);
        if(!island&&abs(x)<.03&&v>-.008&&v<.057){
          if(v<0.&&abs(x)<.027+v*.8)c=vec3(.016,.051,.087);
          if(v>.002&&x>0.&&x<(.057-v)*.34)c=vec3(1.,.94,.8);
          if(v>.004&&x<-.002&&x>-.002-(.046-v)*.4)c=vec3(.88,.37,.12);
        }
        gl_FragColor=vec4(c,1.);
      }`
  }));
  sky.frustumCulled=false;
  sky.renderOrder=-10;
  group.add(sky);
  // 물 위의 밝은 원형 단
  const platform=new T.Group();group.add(platform);
  const stone=std('#91c8cf',.56,.04,{envMapIntensity:.2});
  const edge=std('#238d9c',.31,.18,{envMapIntensity:.35});
  for(const [r,y,h,mat] of [[1.25,-.07,.14,stone],[1.27,-.15,.04,edge],[1.52,-.24,.14,stone],[1.54,-.33,.06,edge]]){
    mesh(new T.CylinderGeometry(r,r,h,96),mat,platform,0,y).receiveShadow=true
  }
  const light=new T.HemisphereLight('#d3f4ff','#78c6df',.64);
  group.add(light);
  return {group,time,summer,island,platform,noise}
}
let sea,shore,isle;
function setScenery(stage){
  const ocean=stage>=0;
  if(ocean&&!sea)sea=createSea();
  if(sea){
    sea.group.visible=ocean;
    sea.platform.visible=stage===1;
    sea.summer.value=stage!==1;sea.island.value=stage===0
  }
  if(stage===0&&!isle)isle=createBeach(true);
  if(isle)isle.visible=stage===0;
  if(stage===2&&!shore)shore=createBeach();
  if(shore)shore.visible=stage===2;
  stageG.visible=curtain.visible=houseLights.visible=!ocean;
  for(const beam of beams)beam.visible=!ocean;
  key.intensity=ocean?115:150;
  document.body.classList.toggle('ocean',ocean);
  fill.color.set(ocean?'#ddf6ff':'#ffe9d8')
}
