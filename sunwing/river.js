import * as THREE from 'three';

// RG encodes gradients of a periodic wave spectrum, B is turbulent flow noise.
// All effects share the same tile. The shader palette is specified in sRGB.
const common = `
  uniform float t;
  uniform sampler2D flow;
  varying vec2 vUv;
  varying vec3 world;
  float noise(vec2 p) {return texture2D(flow, p).b;}
  float fog() {return smoothstep(15.,96.,cameraPosition.z-world.z);}
`;
const water = `
  // Baked gravel, ambient occlusion and standing waves around river rocks.
  uniform sampler2D riverbed, forest;
  void main(){
    vec2 p=world.xz;
    vec2 current=p-vec2(0.,t*1.8);
    vec3 a=texture2D(flow,current*.081).rgb-.5;
    vec3 b=texture2D(flow,current.yx*.162+vec2(t*.079,t*.033)).grb-.5;
    vec3 c=texture2D(flow,p*.035).rgb-.5;
    float boiling=noise(current*.032+.035*a.xy);
    float rapids=smoothstep(-.04,.38,c.b+.2*(boiling-.5));
    vec2 g=(a.xy*.64+b.xy*.3+c.xy*.25)*(.39+rapids*.72);
    vec3 N=normalize(vec3(g.x,1.,g.y));
    vec3 V=normalize(cameraPosition-world);
    vec3 R=reflect(-V,N);
    float f=max(1.-dot(N,V),.0);
    float fresnel=.093+.78*f*f*f;

    // Broken reflections of sky and foliage between the canyon walls.
    vec2 canopy=vec2(.5+R.x*.56, .48+.65*R.y-.35*abs(R.x));
    vec3 reflection=texture2D(forest,canopy).rgb*vec3(.82,1.,.95);
    vec3 bed=texture2D(riverbed,(p+g*.58)*vec2(.04545,.030303)+.5).rgb;
    float sunlit=clamp(bed.g+c.b*.49+.16*(boiling-.5),0.,1.);
    vec3 deep=mix(vec3(.018,.165,.24),vec3(.118,.83,.811),sunlit);
    vec3 shallows=vec3(1.24,.94,.63)*bed.r*sunlit+vec3(.02,.19,.18)*sunlit;
    float shore=smoothstep(1.8,6.7,abs(p.x)+c.b*5.);
    vec3 col=mix(mix(deep,shallows,shore*.79),reflection,fresnel);

    float surge=bed.b;
    // Reflections, shadows and breaking water near the tubes.
    if(p.y<-10.75){
      vec2 q=vec2(p.x,mod(p.y+27.25,16.5)-8.25);
      vec2 delta=q-vec2(.73,-.55);
      float shadow=1.-smoothstep(.4,2.4,dot(delta,delta));
      vec2 refl=(q+g*1.56)*vec2(1.,.47)-vec2(0.,1.03);
      float tube=1.-smoothstep(.93,1.91,dot(refl,refl));
      col=mix(col,vec3(.04,.29,.12),tube*.72);
      col*=1.-shadow*.56;
      surge+=1.-smoothstep(.2,2.7,abs(dot(q,q)-1.75));
    }
    vec2 pool=vec2((p.x+6.)*1.32,mod(p.y+80.5,105.)-52.5);
    surge+=1.18*(1.-smoothstep(1.8,45.,dot(pool,pool)));
    float spray=rapids*.43+surge*.4+boiling*.5+a.b*.47+b.b*.34;
    float bubbles=smoothstep(.52,.93,spray)*.68+smoothstep(.73,.79,spray)*.3;
    col=mix(col,vec3(.9,.99,1.)*(.62+.23*sunlit+.22*a.b+.19*boiling+.16*b.b),bubbles);
    float sun=max(dot(R,normalize(vec3(-.37,.46,-.85))),0.);
    col+=vec3(1.,.97,.86)*(.2*pow(sun,28.)+1.4*pow(sun,500.));
    gl_FragColor=vec4(mix(col,vec3(.835,.925,.957),fog()),1.);
  }`;

const falls = `
  void main(){
    // A stationary edge and accelerating sheets share turbulent spray detail.
    vec2 p=vec2(vUv.x,sqrt(max(0.,1.-vUv.y))-.32*t);
    vec3 veil=texture2D(flow,p*vec2(.65,1.9)).rgb-.5;
    p.x+=.044*(1.-vUv.y)*veil.b;
    vec3 jets=texture2D(flow,p*vec2(2.8,1.57)+vec2(0.,.057*t)).rgb-.5;
    float sheet=noise(vec2(vUv.x*.85,vUv.y*.06));
    float streak=veil.b*.37+jets.b*.47+jets.g*.12;
    float width=smoothstep(.0,.27,.5-abs(vUv.x-.5)+.24*veil.b);
    float density=streak+sheet*.56+.19;
    float opacity=width*smoothstep(.09,.5,density+.13*(1.-vUv.y))*(1.-fog());
    vec3 color=mix(vec3(.32,.46,.53),vec3(.99,.997,1.),smoothstep(.16,.63,density));
    color+=.065*(1.-vUv.y)+.08*veil.g;
    gl_FragColor=vec4(mix(color,vec3(.835,.925,.957),fog()),opacity*smoothstep(-.08,.84,world.y));
  }`;

const mist = `
  void main(){
    vec2 uv=2.*vUv-1.;
    vec2 p=vUv*.52+vec2(world.z*.07,-t*.093);
    vec3 cloud=texture2D(flow,p).rgb;
    float amount=1.-smoothstep(.0,1.,dot(uv,uv)+.58*(.5-cloud.b));
    float opacity=smoothstep(.0,.67,world.y)*amount*(.38+.42*cloud.b)*(1.-fog());
    gl_FragColor=vec4(vec3(.94,.987,1.)+.13*(cloud.g-.5),opacity);
  }`;

const bow = `
  void main(){
    float d=length((vUv-.5)*2.);
    vec3 rgb=(d-vec3(.861,.823,.79))*31.;
    vec3 bands=exp(-rgb*rgb);
    float alpha=smoothstep(.5,.6,vUv.y)*smoothstep(3.,17.,cameraPosition.z-world.z);
    gl_FragColor=vec4(bands,alpha*.24*(1.-fog()));
  }`;

export function makeRiver(scene) {
  const flow = new THREE.TextureLoader().load('./assets/river.png');
  flow.wrapS = flow.wrapT = THREE.RepeatWrapping;
  const riverbed = new THREE.TextureLoader().load('./assets/riverbed.jpg');
  riverbed.wrapT = THREE.RepeatWrapping;
  const forest = new THREE.TextureLoader().load('./assets/reflection.jpg');
  forest.wrapS=THREE.RepeatWrapping;
  const uniforms = {forest:{value:forest},flow:{value:flow}, riverbed:{value:riverbed}, t:{value:0}};
  function material(fragment, transparent = true) {
    return new THREE.ShaderMaterial({
      uniforms, transparent, depthWrite:!transparent, side: THREE.DoubleSide,
      forceSinglePass:true,
      vertexShader: common + `
        void main(){
          vUv=uv;
          vec4 w=vec4(position,1.);
          #ifdef USE_INSTANCING
            w=instanceMatrix*w;
          #endif
          world=(modelMatrix*w).xyz;
          gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
        }`,
      fragmentShader:common+fragment
    });
  }
  const surface = new THREE.Mesh(new THREE.PlaneGeometry(24,112,1,30), material(water,false));
  surface.rotation.x=-Math.PI/2;
  scene.add(surface);

  const stone = new THREE.IcosahedronGeometry(1,2);
  const pos = stone.attributes.position;
  const color = new THREE.BufferAttribute(new Float32Array(pos.count*3),3);
  for (let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const scale=1+.13*Math.sin(x*5+z*3)*Math.cos(y*6-z);
    pos.setXYZ(i,x*scale,y*scale,z*scale);
    stone.attributes.uv.setXY(i,x*.39+.5,z*.34+y*.29+.5);
    const shade=.35+.65*THREE.MathUtils.smoothstep(y,0,.72);
    color.setXYZ(i,shade,shade,shade);
  }
  stone.setAttribute("color",color);
  stone.computeVertexNormals();
  // Skip submerged faces before instancing, including the small stones.
  const visible=[];
  for(let i=0;i<pos.count;i+=3){
    if(Math.max(pos.getY(i),pos.getY(i+1),pos.getY(i+2))>-.12) visible.push(i,i+1,i+2);
  }
  stone.setIndex(visible);
  const rockMap = new THREE.TextureLoader().load('./assets/canyon-rock.jpg');
  rockMap.colorSpace=THREE.SRGBColorSpace;
  const rocks = new THREE.InstancedMesh(stone,new THREE.MeshLambertMaterial({
    map:rockMap,color:0xafb4ae,vertexColors:true
  }),48);
  rocks.frustumCulled=false;
  scene.add(rocks);
  const points = [[4,-7,1.15],[-5.3,2,1.42],[5.5,9,1.54],[-3.9,-12.5,.8]];
  const dummy=new THREE.Object3D();

  const curtain=new THREE.PlaneGeometry(9,19,11,9);
  const vertices=curtain.attributes.position;
  for(let i=0;i<vertices.count;i++) {
    const u=vertices.getX(i),v=vertices.getY(i),h=(v+9.5)/19;
    vertices.setXYZ(i,-5.22-5.1*h*h-.56*u+.055*Math.sin(u*5)+.02*Math.sin(u*11),
                    v+9.2,u*(1.18-.38*h));
  }
  const waterfall = new THREE.InstancedMesh(curtain,material(falls),2);
  waterfall.frustumCulled=false;
  waterfall.renderOrder=1;
  scene.add(waterfall);
  const spray = new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),material(mist),7);
  spray.frustumCulled=false;
  spray.renderOrder=2;
  scene.add(spray);
  const rainbow=new THREE.Mesh(new THREE.RingGeometry(.68,1,40,1,0,Math.PI), material(bow));
  rainbow.material.blending=THREE.AdditiveBlending;
  rainbow.scale.setScalar(15.5);
  rainbow.renderOrder=3;
  scene.add(rainbow);

  let lastRow, lastFall;
  return (distance,time)=>{
    uniforms.t.value=time;
    surface.position.z=-distance-48;
    const row=Math.floor((distance+12)/16.5);
    if(row!==lastRow){
      lastRow=row;
      let n=0;
      const first=Math.floor(distance/33)-1;
      for(let section=first;section<=first+5;section++) {
        for(let i=0;i<4;i++) {
          const [x,z,s]=points[i];
          const wz=z-33*section, id=section*4+i;
          const depth=-wz-(row*16.5-12);
          if(depth<-10 || depth>115)continue;
          dummy.rotation.set(Math.sin(id)*.19,1.24*id,0);
          dummy.position.set(x,-.15,wz);
          dummy.scale.set(s*.87,s*.57,s);
          dummy.updateMatrix();
          rocks.setMatrixAt(n++,dummy.matrix);
          const phi=id*23;
          dummy.position.set(x+s*1.22*Math.sin(phi),-.08,wz+s*1.09*Math.cos(phi));
          dummy.scale.multiplyScalar(.42+.13*Math.cos(phi));
          dummy.updateMatrix();
          rocks.setMatrixAt(n++,dummy.matrix);
        }
      }
      rocks.count=n;
      rocks.instanceMatrix.needsUpdate=true;
      dummy.rotation.set(0,0,0);
    }

    // The waterfall interval exceeds the fog distance, so only one is live.
    const z=-28-105*Math.floor((distance+67)/105);
    if(z!==lastFall) {
      lastFall=z;
      for(let j=0;j<2;j++) {
        dummy.position.set(-.73*j,-.7*j,z-.61*j);
        dummy.scale.set(1,1,1-.24*j);
        dummy.updateMatrix();
        waterfall.setMatrixAt(j,dummy.matrix);
      }
      waterfall.instanceMatrix.needsUpdate=true;
    }
    spray.visible=waterfall.visible=distance+z>-93;
    if(spray.visible) {
      for(let j=0;j<7;j++){
        const phase=j*13.57+time;
        const drift=.5+.5*Math.sin(time*.7+j*5.21);
        const size=3.7+2.3*drift;
        dummy.position.set(-4.98+1.1*Math.cos(j*8)+drift*1.5-1.91*Math.sin(j*5),
                            .25+drift*1.57+.43*Math.sin(phase),
                            z+3.45*Math.sin(j*5)+Math.sin(phase));
        dummy.scale.set(size*1.39,size*(1.12-drift*.4),1);
        dummy.updateMatrix();
        spray.setMatrixAt(j,dummy.matrix);
      }
      spray.instanceMatrix.needsUpdate=true;
    }
    rainbow.position.set(0,-1.3,-90-210*Math.floor((distance+120)/210));
    rainbow.visible=distance+rainbow.position.z>-92;
  };
}
