import * as THREE from 'three'

const V = THREE.Vector3
const PI = Math.PI
const {sin, cos, pow, abs, max} = Math

// A single mipmapped vane. Barbs sweep away from a raised pale shaft.
// The darker outer edge and branching gaps describe overlapping feathers.
function vaneMap(random) {
  const w = 64, h = 256
  const pixels = new Uint8Array(w*h)
  const barbs = Array.from({length:128},() => random()-.5)
  for (let y=0;y<h;y++) {
    const v = y/h
    for (let x=0;x<w;x++) {
      const u = (x+.5)*2/w-1
      const r = abs(u)
      const row = v*51-r*(2.8+v)+u*.2+.17*sin(v*19+r*2)
      const grain = barbs[Math.floor(row)+8]
      const gap = .5+.5*sin(2*PI*row)
      const shaft = max(0,1-r/(.126-.07*v))
      const shadow = .193*pow(r,3)+.131*max(0,u)
      const ridge = .03*cos(11*r+3)-.065*max(0,1-r*3)
      const detail = (.045*grain-.044*gap-.21*pow(gap,8)*max(0,grain*2))*r
      const value = 1.035+.23*shaft+ridge-shadow+detail+(random()-.5)*.032
      pixels[y*w+x] = Math.min(255,Math.round(value*206))
    }
  }
  const map = new THREE.DataTexture(pixels,w,h,THREE.RedFormat)
  map.generateMipmaps = true
  map.minFilter = THREE.LinearMipmapLinearFilter
  map.magFilter = THREE.LinearFilter
  map.needsUpdate = true
  return map
}

// Both wings bend in a single draw call. The arm and hand have different
// stroke phases and the flexible trailing edge lags behind the wrist.
const vertexShader = `
  attribute vec3 tint;
  varying vec3 shade;
  varying vec2 coord;
  uniform vec3 stroke;
  uniform vec3 wrist;
  uniform vec3 canopy;
  void main(){
    vec3 p = position;
    shade = tint;
    coord = vec2(uv.x*.5+.5,uv.y);
    #ifdef WING
      float side = sign(p.x);
      float reach = abs(p.x)-.32;
      float bend = clamp((reach-.33)/.46,0.,1.);
      float hand = bend*(reach-.33-.23*bend);
      float arm = reach-hand;
      float drag = (p.z+.18)*stroke.z;
      vec2 tip = arm*stroke.xy + hand*wrist.xy;
      p.xy += vec2(side*(tip.x-reach),tip.y);
      p.y -= drag*(.48*arm+hand);
      p.x += side*drag*tip.y*.4;
      p.z += wrist.z*(hand+.18*arm);
      // Light wraps around the thin vanes on a high upstroke.
      float tilt = mix(stroke.y,wrist.y,smoothstep(.4,.78,reach));
      shade *= .996 + .08*tilt*side - .055*tilt*tilt;
      shade += vec3(.033,.042,.075)*smoothstep(.62,1.,uv.y);
    #elif defined(TAIL)
      p.y += stroke.y * (p.z-.38);
      p.x *= stroke.z;
      p.x += stroke.x * (p.z-.38);
    #else
      vec3 n = normalMatrix*normal;
      float sun = dot(n,vec3(-.48, .82, .32));
      shade *= .945 + .144*sun;
      float rim = 1.-abs(n.z);
      shade += vec3(.09, .134, .174)*rim*rim*max(.0,n.y+.55);
    #endif
    // Broad patches of shade travel from beak to tail.
    float d = dot(vec3(p.x,p.z,1.),canopy);
    shade *= mix(vec3(.82,.847,.95),vec3(1.),smoothstep(.0,1.7,d*d));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.);
  }
`

const fragmentShader = `
  varying vec3 shade;
  varying vec2 coord;
  uniform sampler2D vane;
  void main() {
    vec3 c = shade;
    #if defined(WING) || defined(TAIL)
      c *= texture2D(vane,coord).r*(255./206.);
    #endif
    gl_FragColor = sRGBTransferEOTF(vec4(clamp(c,0.,1.),1.));
    #include <colorspace_fragment>
  }
`

function batch(kind, uniforms) {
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
      defines:{[kind]:1}, uniforms:{...uniforms,stroke:{value:stroke}},
      vertexShader, fragmentShader, side:THREE.DoubleSide
    })
    return new THREE.Mesh(geo,mat)
  }
  return {stroke, vertex, indices, build, size: () => positions.length/3}
}

export function makeBird() {
  const group = new THREE.Group()

  let seed = 551
  const random = () => ((seed = Math.imul(seed,1664525)+1013904223 >>> 0)/4294967296)

  const wrist = new V(), canopy = new V()
  const uniforms = {vane:{value:vaneMap(random)}, wrist:{value:wrist}, canopy:{value:canopy}}
  const body = batch('DOWN',uniforms), wings = batch('WING',uniforms), tail = batch('TAIL',uniforms)

  // Tapered down lying in the direction of the feather tract. Keep the
  // surface normals smooth across the fluff, especially around the silhouette.
  function plumage(center, radii, count, isHead) {
    const downLength = isHead ? .038 : .065
    function color(n, light) {
      const back = Math.max(0,n.y)
      const yellow = (isHead ? .812 : .832) + .045*back - .035*max(n.z,0)
      // Diffuse occlusion between mantle and head, and above the tail.
      const shade = isHead ? .81+.19*max(0,n.y)
        : 1-.178*pow(max(0,n.z),5)*max(0,1-abs(n.y+.19))
      light *= shade*(1-.063*max(0,-n.y))
      return [light*1.065,light*yellow,light*(.088+.142*back)]
    }
    const shell = new THREE.SphereGeometry(1,24,17)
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
      // Only the visible hemisphere and silhouette need individual tufts.
      if (dir.z < -.42 || (isHead && dir.y < -.2)) continue
      const p = dir.clone().multiply(radii).add(center)
      const n = dir.clone().divide(radii).normalize()
      const tangent = new V(.51*(random()-.5),-.29+.26*(random()-.5),1)
      tangent.addScaledVector(n,-n.dot(tangent)).normalize()
      const across = new V().crossVectors(n,tangent).multiplyScalar(downLength*(.14+.26*random()))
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
  plumage(new V(0,0,0),new V(.50,.464,.61),6840,false)
  plumage(new V(0,.186,-.435),new V(.39,.378,.375),3370,true)
  group.add(body.build())

  // Cross sections run along the rachis. Convex vanes taper at their tips.
  function feather(mesh,base,tip,width,side,arch,brightness,layer) {
    const delta = tip.clone().sub(base)
    const normal = new V(delta.z,0,-delta.x).normalize()
    const variation = (.942+random()*.105)*brightness
    const profile = [0,.21,.46,.72,.9,.974,.995,1]
    for(let i=0;i<profile.length;i++) {
      const t = profile[i]
      const span = width * Math.sqrt(1-pow(t,9)) * (.57+.466*sin(2.42*t))
      const core = base.clone().lerp(tip,t)
      core.y += arch*sin(t*PI)
      const occlusion = mesh===tail
        ? .74+.26*THREE.MathUtils.smoothstep(t,.29,.88)
        : (.76+.24*THREE.MathUtils.smoothstep(core.x,.34,.71))
          *(1-(layer===2 ? .03 : .185)*max(0,1-abs(t-.577)*5))
      const light = variation*(.823+.21*t+.072*sin(PI*t))*occlusion
      for(let j=-1;j<=1;j++) {
        const point = core.clone().addScaledVector(normal,span*j)
        point.y += delta.x*span*j*.88
        point.y += (1-abs(j))*.34*span
        point.x *= side
        const v = mesh.vertex(point,[1.175*light,(.843+layer*.009)*light,(.139+.11*t+.053*layer)*light],j,t)
        if(i>0 && j>-1) mesh.indices.push(v-4,v-3,v-1,v-3,v,v-1)
      }
    }
  }

  for(const side of [-1,1]) {
    for(let layer=0;layer<3;layer++) {
      const count = [18,21,16][layer]
      const size = [1,.63,.37][layer]
      for(let i=count-1;i>=0;i--) {
        const f = i/(count-1)
        const end = pow(max(0,(f-.48)/.52),1.7)
        const base = new V(.30+.74*f,.052+.072*sin(PI*f)+.017*layer,-.28+.095*f)
        const tip = new V(.455+1.081*f+.064*end,-.305+.15*f+.151*end,.525-.094*f-.269*end)
        tip.lerp(base,1-size)
        tip.y += .052*layer + .01*random()
        tip.z += .026*random()
        feather(wings,base,tip,[.054+.01*end,.052+.014*end,.058+.01*end][layer],side,.085*size,1-.035*end,layer)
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


  let lastTime = 0, arm = 0, hand = 0, twist = 0
  const tailPose = new V()
  function update(time,flapAge=Infinity,verticalSpeed=0,distance=-group.position.z) {
    const age = Math.min(2,flapAge)
    const drive = Math.exp(-age*4.1)
    const phase = time*14.4+.43*sin(time*2.9)
    const glide = sin(phase)*.354+.07*sin(time*2.4)
    // The shoulder lifts before each powered downstroke. The hand catches
    // up as the wings extend, then sweeps aft on recovery.
    const beat = age*20+.18
    const lift = .184+.009*verticalSpeed
    const armTarget = lift+(1-drive)*glide+drive*.87*sin(beat)
    const handTarget = lift-.065+(1-drive)*.53*sin(phase-.83)+drive*1.15*sin(beat-.93)
    const twistTarget = (1-drive)*.25*cos(phase)+drive*.51*cos(beat)
    const dt = time-lastTime
    const mix = dt<=0 ? 1 : 1-Math.exp(-dt*35)
    arm += (armTarget-arm)*mix
    hand += (handTarget-hand)*mix
    twist += (twistTarget-twist)*mix
    const sweep = max(0,twist)
    wings.stroke.set(cos(arm),sin(arm),twist)
    wrist.set(cos(hand)*(1-.30*sweep),sin(hand),sweep*.76-.035)
    tail.stroke.lerp(tailPose.set(
      -.038*sin(time*2.54),
      .047*sin(phase-.87)+.007*verticalSpeed,
      1+.049*cos(phase)+.115*drive
    ),mix)
    canopy.set(.55*cos(distance*.13),-.83,5.6*cos(distance*.12+.4*sin(distance*.17)))
    face.visible = abs(group.rotation.y)>.51 || abs(group.rotation.x)>.78
    lastTime = time
  }
  update(0,Infinity,0)
  return {group,update}
}
