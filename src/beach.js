/* 한여름 해변. 물가의 젖은 모래와 포말은 같은 파도 위치를 사용한다. */
const beachProps=[];
function createBeach(island=false){
  const beach=new T.Group();
  scene.add(beach);
  const sand=std(island?'#ffe9b6':'#ffdb96',.94,0,{envMapIntensity:.12});
  sand.onBeforeCompile=shader=>{
    shader.uniforms.tide=sea.time;
    shader.uniforms.grain={value:sea.noise};
    shader.vertexShader='varying vec2 beachUV;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n beachUV=position.xy;');
    shader.fragmentShader=`
      varying vec2 beachUV;
      uniform float tide;
      uniform sampler2D grain;
      float sandNoise(vec2 p){return texture2D(grain,p/256.).r;}
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=beachUV;
      float r=length(p);
      float fine=sandNoise(p*195.);
      float drift=sandNoise(p*1.8);
      float bank=${island?4.45:5.2}+.38*sin(p.x*1.3+p.y)+.18*drift;
      float edge=r-bank+.33*sin(tide*1.3+p.x*.45)+.1*sandNoise(p*5.+tide*.35);
      vec3 dry=diffuseColor.rgb*(.82+.21*fine+.09*drift);
      vec3 wet=vec3(.50,.315,.15)*(.96+.12*fine);
      vec3 shoreColor=mix(dry,wet,smoothstep(-.64,-.22,r-bank));
      float wash=smoothstep(-.045,.04,edge);
      shoreColor=mix(shoreColor,vec3(.035,.56,.53),wash*(.32+.68*smoothstep(0.,.84,edge)));
      float bubbles=sandNoise(p*32.+tide*.4);
      float foam=1.-smoothstep(.025,.12+.14*bubbles,abs(edge-.07));
      shoreColor=mix(shoreColor,vec3(1.16,1.2,1.1),foam*(.54+.46*bubbles));
      diffuseColor.rgb=shoreColor;
      totalEmissiveRadiance+=vec3(.27,.38,.37)*foam;
      diffuseColor.a=1.-smoothstep(.28,1.12,edge);
    `)
  };
  sand.transparent=true;
  const ground=mesh(new T.CircleGeometry(7,128),sand,beach,0,-.018);
  ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;ground.castShadow=false;
  ground.renderOrder=-2;
  const paint=color=>std(color,.74,0,{side:T.DoubleSide,envMapIntensity:.24});
  const cream=paint('#fffae2'),red=paint('#ff382e'),blue=paint('#0099bb'),yellow=paint('#ffba12'),wood=paint('#be773b');
  function prop(a,r,portraitAngle){
    const g=new T.Group();g.position.set(Math.sin(a)*r,0,-Math.cos(a)*r);
    g.rotation.y=-a;beach.add(g);beachProps.push({g,a,r,portraitAngle});return g
  }
  function shade(g,x,z,w,h){
    const o=mesh(new T.CircleGeometry(1,32),new T.MeshBasicMaterial({color:'#663226',transparent:true,opacity:.22,depthWrite:false}),g,x,-.009,z);
    o.rotation.x=-Math.PI/2;o.scale.set(w,h,1);o.castShadow=false
  }
  function umbrella(g,color){
    const pole=new T.Group();g.add(pole);pole.rotation.z=-.14;
    mesh(new T.CylinderGeometry(.022,.025,1.96,12),wood,pole,0,.98);
    for(let j=0;j<12;j++){
      const geo=new T.SphereGeometry(1,8,10,j*TAU/12,TAU/12,0,1.42);
      const canopy=mesh(geo,j%2?cream:color,pole,0,1.36);
      canopy.scale.set(1.04,.55,1.04)
    }
    mesh(new T.SphereGeometry(.054,12,8),cream,pole,0,1.93);
    shade(g,-.3,-.15,1.13,.93);
    const towel=new T.Group();g.add(towel);towel.position.set(-.22,0,.65);towel.rotation.y=.32;
    mesh(new T.BoxGeometry(1.65,.01,.73),color,towel);
    for(const x of [-.73,-.64,.64,.73])mesh(new T.BoxGeometry(.045,.012,.73),cream,towel,x);
    const ball=new T.Group();g.add(ball);ball.position.set(-.94,.256,1.07);ball.rotation.z=.52;
    for(let j=0;j<8;j++)mesh(new T.SphereGeometry(.26,8,16,j*TAU/8,TAU/8),[cream,red,cream,blue,cream,yellow,cream,blue][j],ball);
    shade(g,-1.02,1.04,.31,.235)
  }
  function palm(g){
    const path=new T.QuadraticBezierCurve3(new V3(0,-.05,0),new V3(.08,1.7,0),new V3(.8,2.82,0));
    mesh(new T.TubeGeometry(path,18,.105,10,false),wood,g);
    const bark=paint('#8d5026');
    for(let k=1;k<17;k++){
      const pt=path.getPoint(k/17),band=mesh(new T.CylinderGeometry(.108,.115,.045,9),bark,g);
      band.position.copy(pt);band.quaternion.setFromUnitVectors(UP,path.getTangent(k/17))
    }
    const greens=['#168742','#62b636','#248943','#80c838'].map(paint);
    for(let j=0;j<13;j++){
      const leaf=new T.PlaneGeometry(1,1,2,24),pos=leaf.attributes.position;
      for(let k=0;k<pos.count;k++){
        const t=Math.floor(k/3)/24,s=k%3-1;
        const width=.28*Math.pow(Math.sin(Math.PI*t),.65)*(k%6<3?1:.7);
        pos.setXYZ(k,s*width,(j%3*.34+.88)*t-(j%2?1.88:1.25)*t*t-Math.abs(s)*width*.6,t*(1.55+.45*hash(j,1)))
      }
      leaf.computeVertexNormals();
      const o=mesh(leaf,greens[j%4],g,.8,2.82);o.rotation.y=j*2.4
    }
    for(let j=0;j<3;j++)mesh(new T.SphereGeometry(.135,10,8),bark,g,.8+.16*Math.cos(j*2.1),2.7,.16*Math.sin(j*2.1));
    shade(g,0,0,.52,.31)
  }
  if(island){
    const stone=paint('#8b8278'),lightStone=paint('#c5b6a0'),jade=paint('#34ab58'),lime=paint('#a7d745');
    for(let i=0;i<5;i++){
      const a=-.79+i*TAU/5;
      const group=prop(a,3.6,a*.74);
      const tree=new T.Group();group.add(tree);
      tree.scale.set(i%2?-.78:.85,i%2?.76:.95,.89);
      palm(tree);
      for(let j=0;j<6;j++){
        const r=.16+.34*hash(j,i),x=(j-2.5)*.37;
        const rock=mesh(new T.DodecahedronGeometry(r,0),j%2?stone:lightStone,group,x,.1,-.23+hash(i,j)*.42);
        rock.rotation.set(j,.2*i,j*.5);rock.scale.y=.72;
        shade(group,x,0,r*1.1,r*.85)
      }
      for(let j=0;j<18;j++){
        const blade=mesh(new T.SphereGeometry(1,7,5),j%2?jade:lime,group,j%2?.61:-.55,.23,.24);
        blade.scale.set(.085,.27+hash(i,j)*.38,.08);
        blade.rotation.order='YXZ';blade.rotation.set(.48+hash(j,i),j*2.4,0)
      }
    }
  }else for(let i=0;i<3;i++){
    umbrella(prop(.68+i*TAU/3,4.08,.39+i*TAU/3),[red,blue,yellow][i]);
    palm(prop(-.83+i*TAU/3,4.27,-.54+i*TAU/3))
  }
  return beach
}
// 이동하는 카메라와 플레이어 사이에 소품이 들어오지 않게 한다.
function updateBeach(camera){
  const portrait=cam.aspect<.85;
  for(const prop of beachProps){
    const {g,a,r,portraitAngle}=prop;if(!g.parent.visible)continue;
    if(prop.portrait!==portrait){
      const angle=portrait?portraitAngle:a;
      g.position.set(Math.sin(angle)*r,0,-Math.cos(angle)*r);
      g.rotation.y=-angle;g.scale.setScalar(portrait?.72:1);
      prop.portrait=portrait
    }
    g.visible=g.position.x*camera.x+g.position.z*camera.z<0
  }
}
