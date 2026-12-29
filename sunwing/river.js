import * as THREE from 'three';

// RG encodes gradients of a periodic wave spectrum, B is turbulent flow noise.
// All effects share the same tile. The shader palette is specified in sRGB.
const common = `
  uniform float t;
  uniform sampler2D flow;
  varying vec2 vUv;
  varying vec3 world;
  float noise(vec2 p) {return texture2D(flow, p).b;}
  float fog() {return smoothstep(18.,124.,cameraPosition.z-world.z);}
`;
const water = `
  float rock(vec2 p,vec2 center,float size) {
    return 1.-smoothstep(.62,1.6,length((p-center)*vec2(1.,.75))/size);
  }
  void main(){
    vec2 p=world.xz;
    vec2 current=p-vec2(0.,t*1.8);
    vec3 a=texture2D(flow,current*.081).rgb-.5;
    vec3 b=texture2D(flow,current.yx*.155+vec2(t*.083,t*.035)).grb-.5;
    vec3 c=texture2D(flow,p*.035).rgb-.5;
    float boiling=noise(current*.032+0.05*a.xy);
    float bank=abs(p.x);
    float rapids=smoothstep(.47,.87,c.b+.5+.18*(boiling-.5));
    vec2 g=(a.xy*.66+b.xy*.36+c.xy*.28)*(.45+rapids*.72);
    vec3 N=normalize(vec3(g.x,1.,g.y));
    vec3 V=normalize(cameraPosition-world);
    vec3 R=reflect(-V,N);
    float fresnel=.06+.72*pow(1.-max(dot(N,V),.0),3.);

    // Vertical reflections of the tree line, broken up by short ripples.
    float sky=smoothstep(.24,.39,R.y-abs(R.x)*.78+c.b*.11);
    vec3 reflection=mix(vec3(.09,.18,.12)+vec3(.2,.3,.18)*(c.b+b.b+.25),
                        vec3(.8,.94,1.),sky);

    float shore=smoothstep(3.,9.,bank+c.b*6.);
    float light=smoothstep(-.56,.23,c.b+.46*boiling-.07-shore*.45);
    vec3 bed=mix(vec3(.024,.26,.32),vec3(.18,.84,.83),light);
    bed=mix(bed,vec3(.27,.39,.32),shore*.7);
    bed+=(c.b+a.b*.3)*vec3(.18,.22,.15);
    vec3 col=mix(bed,reflection,fresnel);

    vec2 q=vec2(p.x,mod(p.y+19.+8.25,16.5)-8.25);
    if(p.y<-10.75){
      float shadow=1.-smoothstep(.7,1.38,length(q-vec2(.64,-.55)));
      float tube=1.-smoothstep(.95,1.3,length((q+g*.94)*vec2(1.,.6)-vec2(0.,1.05)));
      col=mix(col,vec3(.04,.29,.12),tube*.7);
      col*=1.-shadow*.53;
    }

    // Localized bow waves around stones, pipe feet and waterfall pools.
    vec2 tile=vec2(p.x,mod(p.y+17.,33.)-17.);
    float surge=rock(tile,vec2(4.,-7.),1.15)+rock(tile,vec2(-5.3,2.),1.42)
             +rock(tile,vec2(5.5,9.),1.54)+rock(tile,vec2(-3.9,-12.5),.8);
    col*=1.-.45*surge;
    float pool=length(vec2((p.x+6.)*1.38,mod(p.y+80.5,105.)-52.5));
    surge+=1.12*(1.-smoothstep(1.6,7.,pool));
    if(p.y<-10.75) surge+=1.-smoothstep(.12,.76,abs(length(q)-1.18));
    float spray=rapids*.52+surge*.446+boiling*.48+a.b*.44+b.b*.29;
    float bubbles=smoothstep(.53,.93,spray)*.62+smoothstep(.69,.75,spray)*.33;
    col=mix(col,vec3(.88,.99,1.)*(.72+.16*light+.2*a.b+.13*boiling),bubbles);
    float sun=max(dot(R,normalize(vec3(-.37,.46,-.85))),0.);
    col+=vec3(1.,.97,.89)*(.18*pow(sun,26.)+.98*pow(sun,430.));
    gl_FragColor=vec4(mix(col,vec3(.835,.925,.957),fog()),1.);
  }`;

const falls = `
  void main(){
    // Stretch the water as it accelerates down the cliff.
    vec2 p=vec2(vUv.x,sqrt(max(0.,1.-vUv.y))-.28*t);
    p.x+=.033*(1.-vUv.y)*noise(p*2.);
    float sheets=noise(vec2(p.x*.95,p.y*.91));
    float streams=noise(vec2(p.x*3.3,p.y*1.52+.055*t));
    float veil=noise(vec2(p.x*.45,p.y*1.1));
    float width=smoothstep(.02,.24,.5-abs(vUv.x-.5)+.18*(veil-.5));
    float density=sheets*.56+streams*.44;
    float opacity=width*smoothstep(.18,.62,density+.11*(1.-vUv.y))*(1.-fog());
    vec3 color=mix(vec3(.48,.59,.62),vec3(1.,1.,.98),smoothstep(.22,.63,density));
    color+=.09*(1.-vUv.y);
    gl_FragColor=vec4(mix(color,vec3(.835,.925,.957),fog()),opacity*smoothstep(-.08,.84,world.y));
  }`;

const mist = `
  void main(){
    float d=length(2.*vUv-1.);
    if(d>1.) discard;
    vec2 p=vUv*.48+vec2(world.z*.07,-t*.093);
    float density=noise(p)*.76+noise(p*2.6+vec2(.13*t,.24*t))*.24;
    float amount=1.-smoothstep(.0,1.,d+.44*(.5-density));
    gl_FragColor=vec4(.97,.995,1.,smoothstep(0.,.42,world.y)*amount*(.22+.56*density)*(1.-fog()));
  }`;

const bow = `
  void main(){
    float d=length((vUv-vec2(.5,0.))*vec2(2.,1.));
    vec3 rgb=(d-vec3(.861,.823,.79))*31.;
    vec3 bands=exp(-rgb*rgb);
    float alpha=smoothstep(0.,.19,vUv.y)*smoothstep(3.,17.,cameraPosition.z-world.z);
    gl_FragColor=vec4(bands,alpha*.24*(1.-fog()));
  }`;

export function makeRiver(scene) {
  const flow = new THREE.TextureLoader().load('./assets/river.png');
  flow.wrapS = flow.wrapT = THREE.RepeatWrapping;
  const uniforms = {flow:{value:flow}, t:{value:0}};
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
  const surface = new THREE.Mesh(new THREE.PlaneGeometry(27,166,1,70), material(water,false));
  surface.rotation.x=-Math.PI/2;
  scene.add(surface);

  const stone = new THREE.IcosahedronGeometry(1,3);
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
  const rockMap = new THREE.TextureLoader().load('./assets/canyon-rock.jpg');
  rockMap.colorSpace=THREE.SRGBColorSpace;
  const rocks = new THREE.InstancedMesh(stone,new THREE.MeshLambertMaterial({
    map:rockMap,color:0xafb4ae,vertexColors:true
  }),72);
  rocks.frustumCulled=false;
  scene.add(rocks);
  const points = [[4,-7,1.15],[-5.3,2,1.42],[5.5,9,1.54],[-3.9,-12.5,.8]];
  const dummy=new THREE.Object3D();

  const curtain=new THREE.PlaneGeometry(9,19,38,34);
  const vertices=curtain.attributes.position;
  for(let i=0;i<vertices.count;i++) {
    const u=vertices.getX(i),v=vertices.getY(i),h=(v+9.5)/19;
    vertices.setXYZ(i,-5.22-5.1*h*h-.56*u+.055*Math.sin(u*5)+.02*Math.sin(u*11),
                    v+9.2,u*(1.18-.38*h));
  }
  const waterfall = new THREE.InstancedMesh(curtain,material(falls),4);
  waterfall.frustumCulled=false;
  waterfall.renderOrder=1;
  scene.add(waterfall);
  const spray = new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),material(mist),40);
  spray.frustumCulled=false;
  spray.renderOrder=2;
  scene.add(spray);
  const rainbow=new THREE.Mesh(new THREE.PlaneGeometry(31,15.5), material(bow));
  rainbow.material.blending=THREE.AdditiveBlending;
  rainbow.renderOrder=3;
  scene.add(rainbow);

  let lastRow;
  return (distance,time)=>{
    uniforms.t.value=time;
    surface.position.z=-distance-72;
    const row=Math.floor(distance/33);
    if(row!==lastRow){
      lastRow=row;
      for(let i=0;i<24;i++){
        const [x,z,s]=points[i%4];
        const section = row-1+Math.floor(i/4);
        const id = section*4+i%4;
        dummy.position.set(x,-.15,z-33*section);
        dummy.rotation.set(Math.sin(id)*.19,1.24*id,0);
        dummy.scale.set(s*.87,s*.57,s);
        dummy.updateMatrix();
        rocks.setMatrixAt(i,dummy.matrix);
        for(let j=0;j<2;j++) {
          const phi=id*23+j*3.7;
          dummy.position.set(x+s*1.22*Math.sin(phi),-.08,z-33*section+s*1.09*Math.cos(phi));
          dummy.scale.set(s*.87,s*.57,s).multiplyScalar(.35+.13*Math.cos(phi));
          dummy.updateMatrix();
          rocks.setMatrixAt(24+i+j*24,dummy.matrix);
        }
      }
      rocks.instanceMatrix.needsUpdate=true;
    }
    dummy.rotation.set(0,0,0);
    for(let i=0;i<2;i++) {
      const z=-28-105*(Math.floor((distance+65)/105)+i);
      for(let j=0;j<2;j++) {
        dummy.position.set(-.73*j,-.7*j,z-.61*j);
        dummy.scale.set(1,1,1-.24*j);
        dummy.updateMatrix();
        waterfall.setMatrixAt(i*2+j,dummy.matrix);
      }
      for(let j=0;j<20;j++){
        const phase=j*13.57+time;
        const drift=.5+.5*Math.sin(time*.7+j*5.21);
        const size=2.5+3.2*drift+2*Math.sin(j)**2;
        dummy.position.set(-5.1+1.15*Math.cos(j*8)+drift*1.5-2.04*Math.sin(j*5),
                            drift*2+.36*Math.sin(phase),
                            z+3.75*Math.sin(j*5)+Math.sin(phase));
        dummy.scale.set(size*1.23,size*(1.1-drift*.48),1);
        dummy.updateMatrix();
        spray.setMatrixAt(i*20+j,dummy.matrix);
      }
    }
    spray.instanceMatrix.needsUpdate=waterfall.instanceMatrix.needsUpdate=true;
    rainbow.position.set(0,6.45,-90-210*Math.floor((distance+120)/210));
  };
}
