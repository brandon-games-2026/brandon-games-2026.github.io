import * as THREE from 'three'

export const spacing = 16.5, start = 19
const count = 9

// Revolve a hollow tube with a rolled rim, inset shadow and raised collar.
function pipeGeometry(){
  const profile = [
    [.001, 2.8, .018], [.87, 2.8, .023], [.87, .22, .125], [.88,.07,.29],
    [.93,.008,.64], [1.29, .008,.95], [1.345,.025,1.1], [1.38,.08,1.2],
    [1.38,.77,1], [1.36,.84,1.15], [1.30,.87,1], [1.16,.87,.49],
    [1.16,.88,.46], [1.16,1.03,.92], [1.16,5,1], [1.17,5.01,.66],
    [1.19,5.04,.95],[1.19,5.13,1.1],[1.16,5.15,.9],[1.16,23,.9]
  ]
  const geo = new THREE.LatheGeometry(profile.map(([x,y])=>new THREE.Vector2(x,y)),48)
  const colors = []
  for(let i=0;i<geo.attributes.position.count;i++){
    const l=profile[i%profile.length][2]
    colors.push(l,l,l)
  }
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
  return geo
}

export function makeGates(scene){
  const mat = new THREE.MeshPhongMaterial({color:0x13b023,vertexColors:true,shininess:63,specular:0x8ecca0})
  // Glossy enamel catches long highlights from the sky above the ravine.
  mat.onBeforeCompile = shader=>{
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 r = reflect(-normalize(vViewPosition),normal);
      float shine=pow(max(0., 1.-abs(r.x+.76)),18.)*.35+
                  pow(max(0., 1.-abs(r.x-.62)),30.)*.2;
      float sky=smoothstep(-.6,.5,r.y);
      outgoingLight += vec3(.78,.96,1.)*(shine*(sky+.14)+.095*sky*sky)*vColor.g;
      #include <opaque_fragment>`)
  }
  const geo=pipeGeometry()
  const support=pipeGeometry()
  support.scale(.34,.48,.34)
  const gates=Array.from({length:count},()=>{
    const top=new THREE.Mesh(geo,mat), bottom=new THREE.Mesh(geo,mat)
    bottom.rotation.z=Math.PI
    const branch=new THREE.Mesh(support,mat)
    branch.position.y=1.54
    top.add(branch)
    scene.add(top,bottom)
    return {top,bottom,branch}
  })
  let heights=[]
  function reset(){
    heights=[5.65,6.3,5.25,4.4,5.7,6.9]
  }
  function gate(i){
    while(i>=heights.length){
      const previous=heights.at(-1)
      const rise=(Math.random()<.5?-1:1)*(.55+Math.random()*1.05)
      heights.push(previous+rise>8 || previous+rise<3.45 ? previous-rise : previous+rise)
    }
    return {center:heights[i],half:Math.max(1.82,2.46-i*.019),at:start+i*spacing}
  }
  function draw(distance){
    const first=Math.max(0,Math.ceil((distance-start-7)/spacing))
    gates.forEach(({top,bottom,branch},k)=>{
      const {center,half,at}=gate(first+k)
      // Ease the tubes out of the camera path once the tail is clear.
      const clear=Math.max(0,distance-at-1.6)
      const open=half+clear*clear*.7
      const side=(first+k)%4===1?1:-1
      branch.visible=(first+k)%2===1 && at%105<50
      branch.rotation.z=-side*Math.PI/2
      branch.position.x=side*1.12
      top.position.set(0,center+open,-at)
      bottom.position.set(0,center-open,-at)
    })
  }
  reset()
  return {reset,gate,draw}
}
