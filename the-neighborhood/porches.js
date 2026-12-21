import * as T from "./three.js";

// Metres from the porch centreline and street grade. The latch and
// hand use the same centre on the animated and instanced doors.
export const entry = {
  half: 0.52,
  bottom: 0.222,
  height: 2.12,
  hingeZ: 0.044,
  lockedZ: 0.121,
  knobX: 0.424,
  knobY: 0.958,
  knobZ: 0.115,
};
export const panelRows = [
  [0.38, 0.436],
  [1.052, 0.742],
];

// The occupied side of the door never comes into view. Locked doors are
// instanced together, but each hinge has its own timing in street space.
export function porches(world, doors, unlocked, bend) {
  const wave = { value: new T.Vector4(0, 0, -1, 0) };
  const attrs = [],
    colors = [],
    types = [];
  function box(x, y, z, w, h, d, color, type = 0) {
    add(new T.BoxGeometry(w, h, d).translate(x, y, z), color, type);
  }
  function add(shape, color, type) {
    const g = shape.toNonIndexed();
    const c = new T.Color(color);
    for (let i = 0; i < g.attributes.position.count; i++) {
      const p = g.attributes.position;
      attrs.push(p.getX(i), p.getY(i), p.getZ(i));
      colors.push(c.r, c.g, c.b);
      types.push(type);
    }
  }
  const { half, bottom, height, knobX, knobY } = entry;
  const z = entry.lockedZ;
  box(0, bottom + height / 2, z, 2 * half, height, 0.056, 0xffffff);
  for (const x of [-0.203, 0.203]) {
    for (const [y, h] of panelRows) {
      box(x, bottom + y, z + 0.034, 0.345, h, 0.014, 0x71655a);
      box(x, bottom + y, z + 0.046, 0.31, h - 0.039, 0.014, 0xfff4de);
    }
  }
  // The glazing, recess and latch are attached to the moving leaf.
  box(0, bottom + 1.77, z + 0.036, 0.831, 0.465, 0.019, 0x55392d);
  for (const x of [-0.273, 0, 0.273])
    box(x, bottom + 1.77, z + 0.05, 0.245, 0.396, 0.014, 0xffdda3, 3);
  // Batch the brass with the leaf so even a locked knob stays under the hand.
  const brass = (y, offset, r, d, color) =>
    add(
      new T.CylinderGeometry(r, r, d, 10)
        .rotateX(Math.PI / 2)
        .translate(knobX, bottom + y, z + offset),
      color,
      1,
    );
  for (const y of [knobY, knobY + 0.173]) {
    brass(y, 0.04, 0.044, 0.024, 0x956336);
    brass(y, 0.055, 0.034, 0.008, 0xc5985c);
  }
  brass(knobY + 0.173, 0.069, 0.027, 0.024, 0xb38a4e);
  box(
    knobX,
    bottom + knobY + 0.173,
    z + 0.083,
    0.008,
    0.023,
    0.005,
    0x211b16,
    1,
  );
  brass(knobY, 0.078, 0.017, 0.046, 0x966f42);
  add(
    new T.SphereGeometry(0.036, 8, 5).translate(
      knobX,
      bottom + knobY,
      z + entry.knobZ,
    ),
    0xd7ac6e,
    1,
  );
  brass(knobY, entry.knobZ + 0.034, 0.014, 0.004, 0x946431);
  // Only the light behind the door stays in the frame.
  box(0, bottom + height / 2, 0.072, 2 * half, height, 0.006, 0xffecc3, 2);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(attrs, 3));
  geometry.setAttribute("pigment", new T.Float32BufferAttribute(colors, 3));
  geometry.setAttribute("kind", new T.Float32BufferAttribute(types, 1));
  const common = `
 uniform vec4 wave;
 uniform float bend;
 varying float open;
 varying vec3 local;
 vec4 projectDoor(vec3 p){
   vec4 point=instanceMatrix*vec4(p,1.);
   point.xz+=bend*(sin(point.zx*.045)-sin(cameraPosition.zx*.045));
   return projectionMatrix*viewMatrix*point;
 }
 float hinge(){
   vec2 at=instanceMatrix[3].xz;
   float range=distance(at,wave.xy);
   float t=wave.z-max(0.,46.-range)*.040;
   return wave.w*smoothstep(4.,8.,distance(at,cameraPosition.xz))*
     (1.-smoothstep(45.,51.,range))*smoothstep(0.,.76,t)*(1.-smoothstep(4.18,4.41,t));
 }`;
  const wood = new T.ShaderMaterial({
    uniforms: { wave, bend },
    vertexShader:
      common +
      `
 attribute vec3 pigment;
 attribute float kind;
 varying vec3 enamel;
 varying float panel;
 void main(){
   open=hinge();
   local=position;
   vec3 p=position;
   if(kind!=2.){
     float a=open*.89;
     p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*(p.xz-vec2(-${half},${z}))+vec2(-${half},${z});
   }
   enamel=pigment*(kind<.5?instanceColor:vec3(1.));
   panel=kind;
   gl_Position=projectDoor(p);
 }`,
    fragmentShader: `
 varying float panel,open;
 varying vec3 local,enamel;
 uniform vec4 wave;
 void main(){
   vec3 c=enamel*(.62+.39*local.y*.5)*mix(1.,.23,wave.w);
   if(panel>2.5)c=enamel*(.61-.42*wave.w)*(1.-.52*open);
   else if(panel>1.5)c=vec3(1.4,1.05,.54)*open*(.42+.58*smoothstep(.1,1.68,local.y));
   gl_FragColor=vec4(c,1.);
 }`,
  });
  const beam = new T.ShaderMaterial({
    uniforms: { wave, bend },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    vertexShader:
      common +
      `
 void main(){
   open=hinge();
   float s=position.y+.5;
   local=vec3(position.x,s,0.);
   gl_Position=projectDoor(vec3(.29+s*.57+position.x*(.76+s*5.34),s<.109?.23:s<.462?.106:s<.61?.151:.078,.22+18.25*s));
 }`,
    fragmentShader: `
 varying float open;
 varying vec3 local;
 void main(){
   float width=.31*open;
   float edge=1.-smoothstep(width-.023,width+.06+.17*local.y,abs(local.x));
   float light=edge*open*pow(1.-local.y,1.51);
   gl_FragColor=vec4(1.,.68,.31,light*.97);
 }`,
  });
  const lots = doors.filter((d) => !d.pivot);
  const panels = new T.InstancedMesh(geometry, wood, lots.length);
  const shafts = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1, 1, 42),
    beam,
    lots.length,
  );
  for (const mesh of [panels, shafts]) {
    if (mesh === panels) mesh.setColorAt(0, new T.Color());
    mesh.frustumCulled = false;
    world.add(mesh);
  }
  shafts.renderOrder = 1;
  // Avoid submitting every hinge and light shaft in the maze from bed.
  let cellX = Infinity,
    cellZ = Infinity;
  const m = new T.Matrix4(),
    color = new T.Color();
  function cull(x, z, hidden) {
    panels.visible = !hidden;
    if (hidden || (Math.abs(x - cellX) < 12 && Math.abs(z - cellZ) < 12))
      return;
    cellX = x;
    cellZ = z;
    let n = 0;
    for (const d of lots) {
      if (Math.abs(d.a - x) > 91 || Math.abs(d.b - z) > 91) continue;
      m.makeRotationY(d.angle).setPosition(d.a, 0, d.b);
      panels.setMatrixAt(n, m);
      panels.setColorAt(n, color.set(d.paint));
      shafts.setMatrixAt(n++, m);
    }
    panels.count = shafts.count = n;
    panels.instanceMatrix.needsUpdate =
      panels.instanceColor.needsUpdate =
      shafts.instanceMatrix.needsUpdate =
        true;
  }
  // Chalk worn through to the concrete, painted along the walk of each
  // house that can be entered. The numbers end at Evie's pickup time.
  const pad = document.createElement("canvas");
  pad.width = 256;
  pad.height = 1024;
  const g = pad.getContext("2d");
  g.lineWidth = 6;
  g.strokeStyle = "#f1ddc7";
  g.textAlign = "center";
  g.font = "76px Hand";
  let j = 1;
  for (const [i, n] of [1, 2, 1, 2, 1, 2, 1].entries()) {
    for (let k = 0; k < n; k++) {
      const x = 128 + (k - (n - 1) * 0.5) * 104,
        y = 950 - i * 112;
      g.save();
      g.translate(x, y);
      g.rotate(0.036 * Math.sin(j * 3.6));
      g.strokeRect(-51, -54, 102, 108);
      g.fillStyle = j % 2 ? "#f9cf83" : "#c7e5ea";
      g.fillText(j++, 0, 25);
      g.restore();
    }
  }
  g.strokeStyle = g.fillStyle = "#ffafa1";
  g.beginPath();
  g.arc(128, 215, 106, Math.PI, 2 * Math.PI);
  g.stroke();
  g.fillText("3:15", 128, 187);
  let seed = 17;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 28000; i++)
    g.fillRect(256 * rnd(), 1024 * rnd(), rnd() * 4, rnd() * 5);
  const map = new T.CanvasTexture(pad);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const chalk = new T.InstancedMesh(
    new T.PlaneGeometry(1.39, 5.56),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { map: { value: map }, bend },
      vertexShader: `varying vec2 st;uniform float bend;
   void main(){ st=uv; vec4 p=instanceMatrix*vec4(position,1.);
   p.xz+=bend*(sin(p.zx*.045)-sin(cameraPosition.zx*.045));
   gl_Position=projectionMatrix*viewMatrix*p; }`,
      fragmentShader: `varying vec2 st;uniform sampler2D map;void main(){vec4 c=texture2D(map,st);gl_FragColor=vec4(c.rgb*.62,c.a*.88);}`,
    }),
    unlocked.length,
  );
  unlocked.forEach((id, i) => {
    const d = doors[id];
    chalk.setMatrixAt(
      i,
      new T.Matrix4()
        .makeRotationY(d.angle)
        .setPosition(d.a, 0, d.b)
        .multiply(new T.Matrix4().makeTranslation(0, 0.117, 5.96))
        .multiply(new T.Matrix4().makeRotationX(-Math.PI / 2)),
    );
  });
  chalk.renderOrder = 2;
  world.add(chalk);
  let meters, next, age, waiting;
  function reset() {
    meters = 0;
    next = 31;
    age = -1;
    waiting = 0;
    wave.value.set(0, 0, -1, 0);
    shafts.visible = chalk.visible = false;
  }
  function tick(dt, x, z, yaw, step, failed, free, blackout, level, play) {
    const v = wave.value;
    v.w = T.MathUtils.clamp(level * 1.6, 0, 1);
    chalk.visible = failed;
    if (!free || blackout || x > 446) {
      if (age >= 0) next = meters + 60;
      age = -1;
      v.z = -1;
      shafts.visible = false;
      return;
    }
    meters += step;
    waiting = Math.max(0, waiting - dt);
    if (age < 0 && meters >= next && !waiting) {
      const watching = lots
        .filter((d) => {
          const dx = d.a - x,
            dz = d.b - z,
            r = Math.hypot(dx, dz);
          return (
            r > 12 &&
            r < 48 &&
            dx * Math.sin(d.angle) + dz * Math.cos(d.angle) < -5 &&
            -(dx * Math.sin(yaw) + dz * Math.cos(yaw)) > r * 0.39
          );
        })
        .sort(
          (a, b) => Math.hypot(a.a - x, a.b - z) - Math.hypot(b.a - x, b.b - z),
        );
      if (!watching.length) {
        waiting = 0.57;
        return;
      }
      age = 0;
      v.set(x, z, 0, 1);
      shafts.visible = true;
      for (const d of watching.slice(0, 3)) {
        const delay = (46 - Math.hypot(d.a - x, d.b - z)) * 0.04;
        play(d.a, d.b, Math.max(0.01, delay), false);
      }
    }
    if (age < 0) return;
    const last = age;
    v.z = age += dt;
    if (last < 5.12 && age >= 5.12)
      play(x - 8 * Math.sin(yaw), z - 8 * Math.cos(yaw), 0, true);
    if (age > 6.4) {
      age = v.z = -1;
      shafts.visible = false;
      next = meters + 176 + 100 * Math.random();
    }
  }
  reset();
  return {
    tick,
    reset,
    cull,
    get active() {
      return age >= 0;
    },
  };
}
