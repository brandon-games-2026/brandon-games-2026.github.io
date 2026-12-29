import * as THREE from 'three'

const V = THREE.Vector3
const PI = Math.PI
const {sin, cos, pow, abs, max} = Math

// The overlapping remiges bend around the shoulder and wrist in one draw.
// A late wrist stroke makes the longest primaries trail behind the elbow.
const vertexShader = `
  attribute vec3 tint;
  varying vec3 shade;
  varying vec2 coord;
  uniform vec3 stroke;
  void main(){
    vec3 p = position;
    shade = tint;
    coord = uv;
    #ifdef WING
      shade *= .80+.20*smoothstep(.38,.65,abs(p.x));
      shade *= 1.-.10*max(0.,1.-abs(p.z-.19)*9.);
      shade += vec3(.032,.04,.059)*smoothstep(.28,.56,p.z);
      float side = sign(p.x);
      float reach = abs(p.x)-.32;
      float wrist = max(0.,reach-.56);
      float arm = reach-wrist;
      float drag = p.z+.15;
      float a = stroke.x - stroke.z*drag*.14;
      float b = a + stroke.y;
      p.xy = vec2(side*(.32+arm*cos(a)+wrist*cos(b)),p.y+arm*sin(a)+wrist*sin(b));
      p.z += .10*wrist*sin(b) + .08*reach*stroke.z;
      shade *= .99 + .07*sin(a) - .017*side;
    #elif defined(TAIL)
      shade *= .73+.27*smoothstep(.56,.94,p.z);
      p.y += stroke.y * (p.z-.38);
      p.x *= stroke.z;
    #else
      vec3 n = normalize(normalMatrix*normal);
      float sun = dot(n,normalize(vec3(-.5, .93, .44)));
      shade *= .92 + .127*sun;
      shade *= .934 + .066*smoothstep(-.4,.0,n.y);
      shade *= 1.-.16*smoothstep(.08,.38,p.z)*smoothstep(.28,.63,p.z)*max(0.,1.-abs(p.y+.1)*5.);
      shade *= 1.-.16*(1.-smoothstep(.34,.56,p.y))*(1.-smoothstep(-.4,-.2,p.z));
      shade += vec3(.07, .09, .13)*pow(max(0.,1.-abs(n.z)),2.)*max(.0,n.y+.55);
    #endif
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.);
  }
`

const fragmentShader = `
  varying vec3 shade;
  varying vec2 coord;
  void main() {
    vec3 c = shade;
    #if defined(WING) || defined(TAIL)
      float w = abs(coord.x);
      float barb = coord.y*49.-w*2.;
      float aa = 1.-smoothstep(.22,.67,fwidth(barb));
      c *= 1. + .036*sin(6.283*barb)*aa - .157*smoothstep(.48,1.,w);
      c += vec3(.08,.074,.07)*(1.-smoothstep(.018,.14,w))*(1.-coord.y*.75);
    #endif
    gl_FragColor = sRGBTransferEOTF(vec4(clamp(c,0.,1.),1.));
    #include <colorspace_fragment>
  }
`

function batch(kind) {
  const positions = [], normals = [], tints = [], uvs = [], indices = []
  const stroke = new V()
  function vertex(p, color, u=0, v=0, n=p){
    positions.push(p.x,p.y,p.z)
    normals.push(n.x,n.y,n.z)
    tints.push(...color)
    uvs.push(u,v)
    return positions.length/3 - 1
  }
  function build() {
    const geo = new THREE.BufferGeometry()
    for(const [name, data, size] of [['position',positions,3],['normal',normals,3],['tint',tints,3],['uv',uvs,2]]) {
      geo.setAttribute(name, new THREE.Float32BufferAttribute(data,size))
    }
    geo.setIndex(indices)
    // The BufferGeometry owns the typed data after baking.
    positions.length = normals.length = tints.length = uvs.length = indices.length = 0
    const mat = new THREE.ShaderMaterial({
      defines:{[kind]:1}, uniforms:{stroke:{value:stroke}},
      vertexShader, fragmentShader, side:THREE.DoubleSide
    })
    return new THREE.Mesh(geo,mat)
  }
  return {stroke, vertex, indices, build, size: () => positions.length/3}
}

export function makeBird() {
  const group = new THREE.Group()
  const body = batch('DOWN'), wings = batch('WING'), tail = batch('TAIL')
  let seed = 551
  const random = () => ((seed = Math.imul(seed,1664525)+1013904223 >>> 0)/4294967296)

  // Tapered down lying in the direction of the feather tract. Keep the
  // surface normals smooth across the fluff, especially around the silhouette.
  function plumage(center, radii, count, isHead) {
    const downLength = isHead ? .037 : .061
    function color(n, light) {
      const back = Math.max(0,n.y)
      const yellow = (isHead ? .812 : .832) + .045*back - .035*max(n.z,0)
      return [light*1.07,light*yellow,light*(.088+.142*back)]
    }
    const shell = new THREE.SphereGeometry(1,36,24)
    const start = body.size()
    for(let i=0;i<shell.attributes.position.count;i++) {
      const n = new V().fromBufferAttribute(shell.attributes.position,i)
      body.vertex(n.clone().multiply(radii).add(center),color(n,.97),0,0,n)
    }
    for(const idx of shell.index.array) body.indices.push(start+idx)
    shell.dispose()

    for(let i=0;i<count;i++) {
      const y = (i+.5)*2/count-1, r = Math.sqrt(1-y*y)
      const a = i*2.399963 + .11*random()
      const dir = new V(r*cos(a),y,r*sin(a))
      const p = dir.clone().multiply(radii).add(center)
      const n = dir.clone().divide(radii).normalize()
      const tangent = new V(.51*(random()-.5),-.29+.26*(random()-.5),1)
      tangent.addScaledVector(n,-n.dot(tangent)).normalize()
      const across = new V().crossVectors(n,tangent).multiplyScalar(downLength*(.12+.25*random()))
      const tip = p.clone().addScaledVector(tangent,downLength*(.52+random()*.75))
        .addScaledVector(n,downLength*(.1+.29*random()))
      const root = p.addScaledVector(n,-.005)
      const light = .893 + .14*random()
      const k = body.vertex(root.clone().sub(across),color(n,light),0,0,n)
      body.vertex(root.clone().add(across),color(n,light),0,0,n)
      body.vertex(tip,color(n,light+.1),0,0,n)
      body.indices.push(k,k+1,k+2)
    }
  }
  plumage(new V(0,0,0),new V(.50,.464,.61),8600,false)
  plumage(new V(0,.186,-.435),new V(.39,.378,.375),4500,true)
  group.add(body.build())

  // Cross sections run along the rachis. Convex vanes taper at their tips.
  function feather(mesh,base,tip,width,side,arch,brightness,layer) {
    const delta = tip.clone().sub(base)
    const normal = new V(delta.z,0,-delta.x).normalize()
    const variation = (.942+random()*.105)*brightness
    const profile = [0,.15,.32,.5,.66,.8,.9,.97,.993,1]
    for(let i=0;i<profile.length;i++) {
      const t = profile[i]
      const span = width * Math.sqrt(1-pow(t,9)) * (.57+.466*sin(2.42*t))
      const core = base.clone().lerp(tip,t)
      core.y += arch*sin(t*PI)
      const light = variation*(.81+.215*t+.055*sin(PI*t))
      for(let j=-1;j<=1;j++) {
        const point = core.clone().addScaledVector(normal,span*j)
        point.y += delta.x*span*j*.88
        point.y += (1-abs(j))*.34*span
        point.x *= side
        const v = mesh.vertex(point,[1.175*light,(.838+layer*.006)*light,(.105+.126*t+.038*layer)*light],j,t)
        if(i>0 && j>-1) mesh.indices.push(v-4,v-3,v-1,v-3,v,v-1)
      }
    }
  }

  for(const side of [-1,1]) {
    for(let layer=0;layer<3;layer++) {
      const count = [18,23,19][layer]
      const size = [1,.62,.35][layer]
      for(let i=count-1;i>=0;i--) {
        const f = i/(count-1)
        const end = pow(max(0,(f-.48)/.52),1.7)
        const base = new V(.30+.74*f,.052+.072*sin(PI*f)+.017*layer,-.28+.095*f)
        const tip = new V(.455+1.081*f+.064*end,-.305+.15*f+.151*end,.525-.094*f-.269*end)
        tip.lerp(base,1-size)
        tip.y += .052*layer + .01*random()
        tip.z += .026*random()
        feather(wings,base,tip,[.055+.014*end,.051+.015*end,.057+.01*end][layer],side,.085*size,1-.035*end,layer)
      }
    }
  }
  group.add(wings.build())

  for(let i=-5;i<=5;i++) {
    const f = i/5
    feather(tail,new V(.067*f,-.005-.02*abs(f),.335),
      new V(.328*f,-.456+.11*f*f,1.059-.122*f*f),.057,1,.034,1,0)
  }
  group.add(tail.build())

  const face = new THREE.Group()
  for(const side of [-1,1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(.056,12,10),new THREE.MeshPhongMaterial({color:0x251208,shininess:22}))
    eye.position.set(side*.323,.232,-.64)
    face.add(eye)
  }
  const bill = new THREE.Mesh(new THREE.ConeGeometry(.105,.245,12),new THREE.MeshPhongMaterial({color:0xef7908}))
  bill.rotation.x=-PI/2
  bill.position.set(0,.122,-.87)
  face.add(bill)
  group.add(face)

  const armPose = new V(), tailPose = new V()
  let lastTime = 0
  function update(time,flapAge=Infinity,verticalSpeed=0) {
    const phase = time*15
    const beat = Math.exp(-flapAge*5)
    const glide = .166+sin(phase)*.31+.106*sin(time*3)
    const thrust = Number.isFinite(flapAge) ? sin(flapAge*23)*beat : 0
    // Filtering the tap impulse preserves the pose when a second flap comes
    // midway through a stroke. Time is in seconds and can rewind on restart.
    const dt = time-lastTime
    const mix = dt<=0 ? 1 : 1-Math.exp(-dt*42)
    wings.stroke.lerp(armPose.set(
      glide+.56*thrust+.013*verticalSpeed,
      -.125-.375*cos(phase)-.42*beat,
      cos(phase)+thrust
    ),mix)
    tail.stroke.lerp(tailPose.set(0,.052*sin(phase-.5)+.008*verticalSpeed,1+.055*cos(phase)+.11*beat), mix)
    lastTime = time
  }
  update(0,Infinity,0)
  return {group,update}
}
