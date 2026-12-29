import * as THREE from 'three'

// Bend the distant scenery as a unit. The flight path and collision volume
// are straight in the immediate foreground. This separates successive gates.
export function windRiver(scene){
  const materials=new Set()
  scene.traverse(obj=>{if(obj.isMesh)materials.add(obj.material)})
  for(const mat of materials){
    const prev=mat.onBeforeCompile
    mat.onBeforeCompile=function(shader,renderer){
      prev.call(this,shader,renderer)
      const bend=`
        float run=max(0.,gl_Position.w-10.);
        float curve=sin(.028*cameraPosition.z+1.4-.012*run);
        gl_Position.x+=projectionMatrix[0][0]*curve*min(20.,run*run*.0035);
      `
      if(mat.isShaderMaterial){
        shader.vertexShader=shader.vertexShader.replace('vec4(world,1.);','vec4(world,1.);'+bend)
      }else{
        shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>'+bend)
      }
    }
  }
}

export function makeAtmosphere(scene,sky){
  const dome=new THREE.Mesh(new THREE.SphereGeometry(180,32,16),
    new THREE.ShaderMaterial({
      side:THREE.BackSide,depthWrite:false,uniforms:{sky:{value:sky}},
      vertexShader:`
        varying vec3 ray;
        void main(){
          ray=position;
          gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);
        }`,
      fragmentShader:`
        uniform sampler2D sky;
        varying vec3 ray;
        void main(){
          vec3 d=normalize(ray);
          vec2 p=vec2(.5+atan(d.z,d.x)*.159155,.5+asin(d.y)*.31831);
          vec3 cloud=texture2D(sky,p).rgb*1.58;
          cloud=mix(vec3(.67,.842,.91),cloud,smoothstep(.04,.33,d.y));
          gl_FragColor=vec4(cloud,1.);
          #include <colorspace_fragment>
        }`
    }))
  dome.frustumCulled=false
  dome.renderOrder=10
  scene.add(dome)
  const positions=[]
  for(let i=0;i<135;i++)positions.push(Math.random()*14-7,Math.random()*12,Math.random()*35)
  const dust=new THREE.Points(
    new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(positions,3)),
    new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,uniforms:{t:{value:0}},
      vertexShader:`
        uniform float t;
        varying float a;
        void main(){
          vec3 p=position;
          float z=mod(cameraPosition.z-p.z-t*.32,35.);
          p.z=cameraPosition.z-z;
          p.x+=.6*sin(t*.8+p.y);
          p.y+=.6*cos(t+p.x);
          gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
          gl_PointSize=clamp(45./z,1.,14.);
          a=(.48+.35*sin(position.z*11.+t*2.))*smoothstep(1.,6.,z)*(1.-smoothstep(14.,32.,z));
        }`,
      fragmentShader:`
        varying float a;
        void main(){gl_FragColor=vec4(1.,.97,.78,a*(1.-smoothstep(.08,.5,length(gl_PointCoord-.5))));}`
    }))
  dust.frustumCulled=false
  scene.add(dust)
  return time=>dust.material.uniforms.t.value=time
}

// A soft, precomputed light profile across a narrow curtain of mist. The
// surface is depth-tested against the cliff, birds and pipes like the spray.
export function makeSunlight(scene){
  const data=new Uint8Array(256)
  for(let i=0;i<data.length;i++){
    const x=i/255
    const ray=(c,w)=>Math.exp(-((x-c)**2)/(w*w))
    data[i]=Math.min(255,255*(.45*ray(.24,.066)+.4*ray(.31,.016)
      +.64*ray(.45,.046)+.27*ray(.54,.166)+.34*ray(.63,.019)+.37*ray(.83,.062)))
  }
  const bands=new THREE.DataTexture(data,256,1,THREE.RedFormat)
  bands.magFilter=bands.minFilter=THREE.LinearFilter
  bands.needsUpdate=true
  const geo=new THREE.PlaneGeometry(10,17)
  const p=geo.attributes.position
  for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)*(p.getY(i)<0?1:.65)-p.getY(i)*.73)
  const rays=new THREE.Mesh(geo,new THREE.ShaderMaterial({
    uniforms:{bands:{value:bands}},
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`
      varying vec2 vUv;
      varying float density;
      void main(){
        vUv=uv;
        vec3 world=(modelMatrix*vec4(position,1.)).xyz;
        float z=cameraPosition.z-world.z;
        density=smoothstep(3.,12.,z)*(1.-smoothstep(27.,59.,z));
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      varying vec2 vUv;
      varying float density;
      uniform sampler2D bands;
      void main(){
        float a=texture2D(bands,vec2(vUv.x,.5)).r*density;
        gl_FragColor=vec4(1.,.94,.75,a*.18*smoothstep(0.,.63,vUv.y)*(1.-smoothstep(.69,1.,vUv.y)));
      }`
  }))
  rays.renderOrder=4
  scene.add(rays)
  return distance=>{
    const z=24+52.5*Math.ceil((distance-27)/52.5)
    rays.position.set(-1.4,8.65,-z)
  }
}
