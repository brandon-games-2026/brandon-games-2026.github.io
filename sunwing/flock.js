import * as THREE from 'three'

// Small scarlet macaws cruise along the banks. Their wing joints are
// described by the distance of each vertex from the shoulder.
function macaw(){
  const coords=[], colors=[]
  const scarlet=0xef2512, navy=0x083978, blue=0x1286f3, yellow=0xffc717
  function vertex(x,y,z,c){
    coords.push(x,y,z)
    colors.push(...new THREE.Color(c).toArray())
  }
  function oval(x,y,z,w,h,l,c){
    const geo=new THREE.SphereGeometry(1,10,6)
    const p=geo.attributes.position
    for(const i of geo.index.array)
      vertex(x+p.getX(i)*w,y+p.getY(i)*h,z+p.getZ(i)*l,c)
    geo.dispose()
  }
  oval(0,0,0,.11,.113,.3,scarlet)
  oval(0,.071,-.227,.101,.111,.116,0xf43c13)
  oval(0,.054,-.326,.063,.069,.075,0xffe3bb)
  for(const s of [-1,1]){
    oval(s*.082,.069,-.254,.023,.054,.063,0xfff6e2)
    oval(s*.103,.081,-.264,.007,.015,.015,0x121212)
    for(let i=0;i<13;i++){
      const f=i/12, end=.29+.56*f, z=.31-.43*f
      const layers=[[.06,-.14,.04],[.21+.075*f,z*.3,.048],[end*.79,z*.84,.021],[end,z,-.042]]
      for(let j=0;j<3;j++){
        const [x0,z0,y0]=layers[j], [x1,z1,y1]=layers[j+1]
        const w=j===2?.031:.058
        const c=[scarlet,yellow,i<4?navy:blue][j]
        for(const [x,y,d] of [[x0,y0,z0-.047],[x0,y0,z0+.047],[x1,y1,z1+w],
          [x0,y0,z0-.047],[x1,y1,z1+w],[x1,y1,z1-w]]) vertex(s*x,y,d,c)
      }
    }
    for(let j=0;j<4;j++){
      vertex(s*j*.024,0,.14,scarlet)
      vertex(s*(j+1)*.024,0,.14,blue)
      vertex(s*(.015+j*.05),-.08,.95-.115*j,j===0?scarlet:blue)
    }
  }
  const geo=new THREE.BufferGeometry()
  geo.setAttribute('position',new THREE.Float32BufferAttribute(coords,3))
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
  geo.computeVertexNormals()
  const mat=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide})
  const phase={value:0}
  mat.onBeforeCompile=shader=>{
    shader.uniforms.phase=phase
    shader.vertexShader='uniform float phase;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      vec3 transformed=position;
      float r=max(abs(position.x)-.11,0.);
      float a=.18+.77*sin(phase-r*1.03);
      transformed.y+=r*sin(a);
      transformed.x+=sign(position.x)*r*(cos(a)-1.);
    `)
  }
  return {mesh:new THREE.Mesh(geo,mat),phase}
}

export function makeFlock(scene){
  const birds=[macaw(),macaw(),macaw()]
  for(const b of birds)scene.add(b.mesh)
  return (distance,t)=>{
    birds.forEach(({mesh,phase},i)=>{
      const d=distance*.43
      const f=d*.23+i*5.6+t*.71
      const offset=(20+i*16-d%54+54)%54-9
      const side=i===1?-1:1
      mesh.position.set(side*(3.78+.74*Math.cos(f)),6.65+i*.48+.94*Math.sin(f*.71),-distance-offset)
      mesh.rotation.set(.04*Math.sin(f),side*.22*Math.sin(f),.33*Math.sin(f+1))
      mesh.scale.setScalar(Math.min(1.05,(45-offset)*.13))
      phase.value=t*12+i*7.1
    })
  }
}
