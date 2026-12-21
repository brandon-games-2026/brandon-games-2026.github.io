import * as T from "./three.js";
const { sin, cos, PI: pi } = Math;

// Each tile is a pair of enamel street blades on an existing lamp standard.
// Only change a blade behind the viewer, including on a very wide screen.
export function corners({ world, bend, pos }) {
  const names = [
    "Wakefield Dr",
    "Laurel Ave",
    "Briar Rd",
    "Mill St",
    "Quarry Ln",
    "Foster St",
    "Oakland Dr",
    "Hawthorn Ln",
    "Dale St",
    "Abbott Dr",
    "Birch Ln",
    "Lake Ave",
    "Willow Rd",
    "Hill St",
    "Evie Ln",
    "Wakefield Dr",
  ];
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 1536;
  const g = canvas.getContext("2d");
  names.forEach((name, i) => {
    const y = i * 96;
    g.fillStyle = "#152928";
    g.fillRect(0, y, 512, 96);
    const grd = g.createLinearGradient(0, y, 0, y + 96);
    grd.addColorStop(0, "#408273");
    grd.addColorStop(1, "#034535");
    g.fillStyle = grd;
    g.fillRect(3, y + 3, 506, 90);
    g.strokeStyle = "#dce3c3";
    g.lineWidth = 3;
    g.strokeRect(9, y + 9, 494, 78);
    g.fillStyle = "#fcfae6";
    g.font = "bold 62px sans-serif";
    g.fillText(name, 26, y + 68, 365);
    g.font = "bold 32px sans-serif";
    g.fillText(i === 0 || i >= 14 ? "315" : String(201 + i * 37), 412, y + 54);
    for (const x of [17, 495]) {
      g.fillStyle = "#879b83";
      g.beginPath();
      g.arc(x, y + 47, 4, 0, pi * 2);
      g.fill();
    }
  });
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const material = new T.ShaderMaterial({
    uniforms: { bend, map: { value: map } },
    vertexShader: `
 uniform float bend;attribute float row;varying vec2 st;varying float fade;
 void main(){
  vec4 p=instanceMatrix*vec4(position,1.);
  st=vec2(uv.x,1.-(row+1.-uv.y)/16.);
  fade=1.-smoothstep(17.,48.,length(cameraPosition.xz-p.xz));
  p.xz+=bend*(sin(.045*p.zx)-sin(.045*cameraPosition.zx));
  gl_Position=projectionMatrix*viewMatrix*p;
 }`,
    fragmentShader: `varying vec2 st;varying float fade;uniform sampler2D map;
 void main(){vec3 c=texture2D(map,st).rgb;gl_FragColor=vec4(mix(vec3(.012,.021,.02),c*vec3(.66,.62,.49),fade),1.);}`,
  });
  const geometry = new T.PlaneGeometry(1.32, 0.248),
    rows = new T.InstancedBufferAttribute(new Float32Array(49 * 4), 1);
  geometry.setAttribute("row", rows);
  const signs = new T.InstancedMesh(geometry, material, 49 * 4);
  const poles = [];
  const stamp = new T.Object3D();
  for (let i = 0; i < 49; i++) {
    const [u, v] = pos(i),
      x = u + 5.4,
      z = v + 5.4;
    poles.push({ i, x, z });
    for (let j = 0; j < 4; j++) {
      const a = (j * pi) / 2;
      stamp.rotation.y = a;
      stamp.position.set(
        x + 0.057 * sin(a),
        2.62 + 0.294 * (j % 2),
        z + 0.057 * cos(a),
      );
      stamp.updateMatrix();
      signs.setMatrixAt(i * 4 + j, stamp.matrix);
    }
  }
  world.add(signs);
  function name(p, a, b) {
    for (let j = 0; j < 4; j++) rows.setX(p.i * 4 + j, j % 2 ? b : a);
    rows.needsUpdate = true;
  }
  function reset() {
    for (const p of poles) {
      name(p, Math.floor(p.i / 7), 7 + (p.i % 7));
      p.known = p.changed = p.loop = false;
    }
  }
  function tick(x, z, yaw, m) {
    for (const p of poles) {
      const dx = p.x - x,
        dz = p.z - z;
      if (Math.abs(dx) > 43 || Math.abs(dz) > 43 || p.changed) continue;
      const dot = -dx * sin(yaw) - dz * cos(yaw),
        d = Math.hypot(dx, dz);
      if (d < 18 && dot > 0.59 * d) p.known = true;
      if (m > 58 && dot < -0.38 * d && d > 3 && p.known) {
        name(p, 0, m < 245 ? 7 : 14);
        p.changed = true;
      } else if (!p.known && m > 310 && d > 34 && !p.loop) {
        p.loop = true;
        name(p, 0, m > 570 ? 14 : 7);
      }
    }
  }
  reset();
  return { tick, reset };
}

// Projection is clipped to existing garage doors. The pictures are drawn
// from the walk's render targets. No camera input or extra scene renders.
export function projections({ world, doors, bend, tapes }) {
  const fade = { value: 0 },
    film = { value: null },
    clock = { value: 0 };
  const material = new T.ShaderMaterial({
    uniforms: { fade, film, clock, bend },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
 uniform float bend; varying vec2 st;varying float range;
 void main(){vec4 p=instanceMatrix*vec4(position,1.);
   range=length(cameraPosition.xz-p.xz);
   p.xz+=bend*(sin(p.zx*.045)-sin(cameraPosition.zx*.045));
   st=uv;gl_Position=projectionMatrix*viewMatrix*p;
 }`,
    fragmentShader: `
 uniform float clock,fade;uniform sampler2D film;varying vec2 st;varying float range;
 void main(){
   vec2 q=st-.5;
   vec3 source=texture2D(film,.5+q*vec2(.96,.99)).rgb;
   float mask=(1.-smoothstep(.22,.52,dot(q,q)))*smoothstep(.001,.016,min(fract(st.y*4.),1.-fract(st.y*4.)));
   vec3 c=mix(source,vec3(dot(source,vec3(.28,.59,.13))),.4)*vec3(1.,.87,.68);
   float rolling=1.-.28*(1.-smoothstep(.0,.11,abs(st.y-fract(clock*.37))));
   gl_FragColor=vec4((c*1.47+.014)*rolling,mask*fade*(1.-smoothstep(22.,44.,range)));
 }`,
  });
  const mesh = new T.InstancedMesh(
    new T.PlaneGeometry(4.59, 2.52, 6, 1),
    material,
    doors.length,
  );
  const stamp = new T.Object3D();
  let n = 0;
  for (const d of doors.slice(2)) {
    stamp.rotation.y = d.angle;
    stamp.position.set(d.a, 1.396, d.b);
    stamp.translateX(-4.3);
    stamp.translateZ(1.318);
    stamp.updateMatrix();
    mesh.setMatrixAt(n++, stamp.matrix);
  }
  mesh.count = n;
  mesh.visible = false;
  world.add(mesh);
  return (time, power, slot = 0) => {
    mesh.visible = power > 0;
    clock.value = time;
    fade.value = power;
    if (mesh.visible) film.value = tapes.photo(slot);
  };
}

// A second, sunken row of windows below the pavement. Cast from the eye
// through the asphalt to two walls and a lower road, with correct parallax
// as the player looks down or steps onto the curb.
export function underpass({ world, bend }) {
  const phase = { value: 0 },
    clock = { value: 0 },
    line = { value: new T.Vector4() };
  const material = new T.ShaderMaterial({
    uniforms: { phase, clock, bend, line },
    transparent: true,
    depthWrite: false,
    vertexShader: `
 uniform float bend;varying vec3 point;
 void main(){
   vec4 p=modelMatrix*vec4(position,1.);
   point=p.xyz;
   p.xz+=bend*(sin(.045*p.zx)-sin(.045*cameraPosition.zx));
   gl_Position=projectionMatrix*viewMatrix*p;
 }`,
    fragmentShader: `
 uniform float phase,clock;uniform vec4 line;varying vec3 point;
 float rect(vec2 p,vec2 halfSize){
   vec2 q=abs(p)-halfSize;float v=max(q.x,q.y);
   return 1.-smoothstep(-.012,.012+min(.055,fwidth(v)),v);
 }
 void main(){
   vec2 axis=line.zw,side=vec2(axis.y,-axis.x);
   vec3 ray=normalize(point-cameraPosition);
   vec2 p=point.xz-line.xy;
   float x=dot(p,side),z=dot(p,axis);
   float dx=dot(ray.xz,side),dz=dot(ray.xz,axis);
   float wall=(4.63-sign(dx)*x)/max(.0001,abs(dx));
   float bottom=16./max(.001,-ray.y);
   float t=min(wall,bottom);
   float along=z+t*dz,down=-ray.y*t;
   float level=floor(down/3.2);
   vec2 w=vec2(fract(along/3.6),fract(down/3.2))-.5;
   vec3 c=vec3(.054,.075,.071)*(.73+.26*smoothstep(.1,.19,abs(w.y)));
   float bank=step(.32,fract(sin(level*31.+floor(along/3.6)*11.)*421.));
   float glass=rect(w,vec2(.288,.322));
   float on=bank*(1.-smoothstep(4.5,4.7,clock-level*.29));
   c*=1.-.93*rect(w,vec2(.32,.358));
   float blind=.69+.31*smoothstep(-.2,.3,cos(w.y*102.));
   c+=vec3(1.,.58,.227)*on*(.009/(.05+dot(w,w))+glass*blind*step(.014,abs(w.x))*step(.014,abs(w.y)));
   c+=vec3(.12,.14,.13)*rect(w-vec2(0.,.36),vec2(.336,.02));
   if(bottom<wall){
     float u=x+t*dx;
     c=vec3(.047,.071,.075)*(.78+.37*cos(along*.85));
     c+=vec3(.48,.33,.12)*step(abs(u),.08)*step(.52,fract(along/5.));
     vec2 car=vec2(u-1.6,mod(along+clock*6.,33.)-16.);
     c*=1.-.86*rect(car,vec2(1.,2.21));
     c+=vec3(.88,.86,.62)*rect(vec2(abs(car.x)-.64,car.y+2.17),vec2(.231,.151));
     c+=vec3(.87,.78,.5)*smoothstep(-12.,-2.,car.y)*step(car.y,-2.)*exp(-.36*car.x*car.x);
   }
   float seam=min(abs(fract(z/3.)-.5),abs(fract(x/3.)-.5));
   c=c*exp(-.048*t)*(.29+.71*smoothstep(.002,.011,seam));
   float edge=(1.-smoothstep(27.,37.,abs(z)))*(1.-smoothstep(2.22,3.57,abs(x)));
   gl_FragColor=vec4(c+vec3(.007,.016,.019),phase*edge);
 }`,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(9.27, 74, 4, 64), material);
  mesh.visible = false;
  mesh.renderOrder = 1;
  world.add(mesh);
  return (lane, t, amount) => {
    mesh.visible = amount > 0.001;
    if (!mesh.visible) return;
    clock.value = t;
    phase.value = amount;
    line.value.set(lane.x, lane.z, lane.dx, lane.dz);
    mesh.position.set(lane.x, 0.077, lane.z);
    mesh.rotation.set(-pi / 2, lane.angle, 0, "YXZ");
  };
}
