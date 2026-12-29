import * as THREE from 'three'
import {spacing,start,makeCourse} from './course.js'

function tube(segments,close){
  const rim=[[.001,2.8,.018],[.87,2.8,.023],[.87,.22,.125],[.88,.07,.29],
    [.93,.008,.64],[1.29,.008,.95],[1.345,.025,1.1],[1.38,.08,1.2],
    [1.38,.77,1],[1.36,.84,1.15],[1.30,.87,1],[1.16,.87,.49],
    [1.16,.88,.46],[1.16,1.03,.92],[1.16,5,1],[1.17,5.01,.66],
    [1.19,5.04,.95],[1.19,5.13,1.1],[1.16,5.15,.9],[1.16,23,.9]]
  const profile=close?rim:[0,3,5,7,8,10,11,13,19].map(i=>rim[i])
  const geo=new THREE.LatheGeometry(profile.map(([x,y])=>new THREE.Vector2(x,y)),segments)
  const shade=new Float32Array(geo.attributes.position.count)
  for(let i=0;i<shade.length;i++)shade[i]=profile[i%profile.length][2]
  geo.setAttribute('shade',new THREE.BufferAttribute(shade,1))
  return geo
}

// Filtered forest reflections are a single texture lookup. Use a small
// highlight on the rolled edges and a darker wet band at the waterline.
function enamel(){
  const forest=new THREE.TextureLoader().load('./assets/reflection.jpg')
  forest.wrapS=THREE.RepeatWrapping
  return new THREE.ShaderMaterial({
    uniforms:{forest:{value:forest}},
    vertexShader:`
      attribute float shade;
      attribute float moving;
      varying vec3 N, eye;
      varying vec4 surface;
      void main(){
        vec3 world=(instanceMatrix*vec4(position,1.)).xyz;
        N=mat3(instanceMatrix)*normal;
        eye=cameraPosition-world;
        surface=vec4(shade,position.y,moving,world.y);
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      varying vec3 N, eye;
      varying vec4 surface;
      uniform sampler2D forest;
      void main(){
        vec3 n=normalize(N),v=normalize(eye);
        vec3 r=reflect(-v,n);
        vec2 uv=vec2(atan(r.x,r.z)*.15915+.5,.45+.39*r.y+.004*surface.w);
        vec3 env=texture2D(forest,uv).rgb;
        float lit=.32+.68*smoothstep(-.64,.91,dot(n,vec3(-.78,.52,.35)));
        float band=abs(abs(surface.y-.422)-.215);
        float gold=surface.z*(1.-smoothstep(.056,.076,band));
        vec3 pigment=mix(vec3(.022,.536,.105),vec3(1.,.708,.117),gold);
        vec3 col=pigment*(.46+.64*lit)+env*vec3(.20,.227,.18);
        float edge=1.-max(0.,dot(n,v));
        col+=.37*edge*edge*env;
        col+=.29*pow(max(dot(r,normalize(vec3(-.78,.41,.53))),0.),48.);
        col+=.17*pow(max(1.-abs(r.x+.81),.0),26.);
        col*=surface.x*(.71+.29*smoothstep(.05,.52,surface.w));
        float fog=smoothstep(15.,96.,eye.z);
        gl_FragColor=vec4(mix(col,vec3(.835,.925,.957),fog),1.);
      }`
  })
}

export function makeGates(scene){
  const course=makeCourse(), mat=enamel()
  const scratch=new THREE.Object3D()
  function batch(geo,count){
    const mesh=new THREE.InstancedMesh(geo,mat,count)
    geo.setAttribute('moving',new THREE.InstancedBufferAttribute(new Float32Array(count),1))
    mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    scene.add(mesh)
    return mesh
  }
  const near=batch(tube(44,true),6), far=batch(tube(18,false),14)
  const arms=batch(tube(12,false).scale(.34,.48,.34),4)
  function place(mesh,x,y,z,angle,moving){
    scratch.position.set(x,y,z)
    scratch.rotation.z=angle
    scratch.updateMatrix()
    mesh.geometry.attributes.moving.setX(mesh.count,moving?1:0)
    mesh.setMatrixAt(mesh.count++,scratch.matrix)
  }
  const batches=[near,far,arms]
  function draw(distance){
    for(const mesh of batches)mesh.count=0
    const first=Math.max(0,Math.ceil((distance-start-6)/spacing))
    for(let i=first;start+spacing*i<distance+95;i++){
      const {center,half,at,amplitude}=course.gate(i,distance)
      const clear=Math.max(0,distance-at-1.5)
      const open=half+clear*clear*.8
      const mesh=at-distance<26?near:far
      place(mesh,0,center+open,-at,0,amplitude)
      place(mesh,0,center-open,-at,Math.PI,amplitude)
      if(i%2===1&&at%105<50&&!amplitude){
        const side=i%4===1?1:-1
        place(arms,side*1.12,center+open+1.54,-at,-side*Math.PI/2,false)
      }
    }
    for(const mesh of batches){
      mesh.visible=mesh.count>0
      mesh.instanceMatrix.needsUpdate=true
      mesh.geometry.attributes.moving.needsUpdate=true
    }
  }
  return {...course,draw}
}
