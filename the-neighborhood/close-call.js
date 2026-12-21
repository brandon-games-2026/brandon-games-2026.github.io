import * as T from "./three.js";
const { sin, cos, PI, abs, min, max } = Math,
  S = T.MathUtils.smoothstep;

// All three scenes borrow existing surfaces. No extra render of the street.
function canvas(width, height) {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  return c.getContext("2d");
}
function chalkMap() {
  const g = canvas(512, 2048);
  g.textAlign = "center";
  g.textBaseline = "middle";
  const paint = ["#efb58b", "#99d8d5", "#ebe0b6"];
  function line(y, text, sz, color) {
    g.save();
    g.translate(256, y);
    g.rotate(0.038 * sin(y));
    g.font = sz + "px Hand, cursive";
    g.fillStyle = color;
    g.fillText(text, 0, 0, 462);
    g.restore();
  }
  // From the near end, count down to a child's hiding spot.
  line(1880, "HIDE", 162, paint[2]);
  for (let i = 0; i < 5; i++) {
    const y = 1590 - i * 260;
    g.save();
    g.translate(65 * sin(4 * i + 1), 0);
    line(y, String(5 - i), 223, paint[i % 3]);
    g.lineWidth = 6;
    g.strokeStyle = paint[(i + 1) % 3];
    g.beginPath();
    for (let j = 0; j <= 85; j++) {
      const t = j * 0.079 + 1.2 * i;
      g.lineTo(
        256 + 106 * cos(t) + 2 * sin(11 * t),
        y + 119 * sin(t) + 2 * sin(8 * t),
      );
    }
    g.stroke();
    g.restore();
  }
  line(131, "I SEE YOU", 131, paint[0]);
  // Scuff away pigment along the aggregate of the asphalt.
  let seed = 49;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 43000; i++) {
    g.globalAlpha = rand();
    g.fillRect(rand() * 512, rand() * 2048, 1 + rand() * 4, rand() * 6);
  }
  const tex = new T.CanvasTexture(g.canvas);
  tex.anisotropy = 8;
  return tex;
}
function counting({ world, bend, noise, tone, evening }) {
  const time = { value: 0 };
  const ground = new T.Mesh(
    new T.PlaneGeometry(4.2, 27, 4, 25),
    new T.ShaderMaterial({
      uniforms: { bend, clock: time, ink: { value: chalkMap() } },
      transparent: true,
      depthWrite: false,
      vertexShader: `uniform float bend;varying vec2 st;
     void main(){
       vec4 p=modelMatrix*vec4(position,1.);
       p.xz+=bend*(sin(.045*p.zx)-sin(.045*cameraPosition.zx));
       st=uv;gl_Position=projectionMatrix*viewMatrix*p;
     }`,
      fragmentShader: `uniform sampler2D ink;uniform float clock;varying vec2 st;
     void main(){
       vec4 c=texture2D(ink,st);
       float row=clamp(floor((st.y-.029)*7.88),0.,6.);
       float stage=clock-row;
       float front=smoothstep(-.12,.0,stage-.51*st.x);
       float shine=1.-smoothstep(.2,1.5,stage);
       gl_FragColor=vec4(c.rgb*(.42+.49*shine),c.a*front*(1.-smoothstep(8.,9.6,clock)));
     }`,
    }),
  );
  world.add(ground);
  ground.visible = false;
  function tick(e, dt, x, z, along, side, shoes) {
    const { lane: l, t } = e;
    if (!e.origin) {
      // Plant the entire drawing on one paved stretch.
      e.origin = {
        d: min(l.start + 17, 17),
        s: max(-2.2, min(2.2, side * 0.72)),
      };
      const { d, s } = e.origin;
      ground.position.set(
        l.x + d * l.dx + s * l.dz,
        0.082,
        l.z + d * l.dz - s * l.dx,
      );
      ground.rotation.set(-PI / 2, l.angle + PI, 0, "YXZ");
      ground.visible = true;
      e.beat = -1;
    }
    // Stepping on a number makes the next one write faster.
    // Keep the sequence moving even if the player doubles back.
    const k = (e.clock = max(
      e.clock || 0,
      t * 1.27,
      (along - l.start) * 0.296,
    ));
    time.value = k;
    if (k >= e.beat + 1 && e.beat < 6) {
      e.beat++;
      const u = e.origin.d - 11.45 + e.beat * 3.85;
      const out = evening.source(l.x + u * l.dx, l.z + u * l.dz);
      noise(0.39, 0.128, 3180, 0, out);
      noise(0.24, 0.149, 2140, 0.114, out);
      tone(1620 - 98 * e.beat, 0.145, 0.016, 0.08, out);
    }
    if (!e.found && k > 6.42) {
      e.found = true;
      const out = evening.source(x - 1.1 * l.dx, z - 1.1 * l.dz);
      shoes.play(12, 0.71, 1.32, out, 0, 3300);
      noise(0.21, 0.38, 870, 0.025, out);
      tone(73, 0.57, 0.132, 0, out);
    }
    return k > 9.61;
  }
  return {
    tick,
    hide() {
      ground.visible = false;
    },
  };
}

// Keep the same fluorescent circuit, tile coordinates and horizon. Only
// subdivide the roof while the deformation travels through its surface.
function compression({ ceiling, evening, noise, tone }) {
  const original = ceiling.geometry,
    home = ceiling.position.clone(),
    rotation = ceiling.quaternion.clone();
  const nx = 26,
    ny = 100,
    grid = new T.PlaneGeometry(1, 1, nx, ny);
  const p = grid.attributes.position;
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++)
      p.setXYZ(
        j * (nx + 1) + i,
        i === 0 ? -1100 : i === nx ? 1100 : i - 13,
        j === 0 ? 1100 : j === ny ? -1100 : 50 - j,
        0,
      );
  grid.boundingSphere = new T.Sphere(new T.Vector3(), 1650);
  function hide() {
    if (ceiling.geometry !== grid) return;
    ceiling.geometry = original;
    ceiling.position.copy(home);
    ceiling.quaternion.copy(rotation);
  }
  function tick(e, dt, x, z, along, side) {
    const { lane: l, t } = e;
    if (ceiling.geometry !== grid) {
      ceiling.geometry = grid;
      ceiling.position.set(l.x, home.y, l.z);
      ceiling.rotation.set(PI / 2, l.angle, 0, "YXZ");
    }
    const u = l.start + 26;
    // It starts several lamp banks away. The crease catches the walker,
    // hangs just over their head, then recoils back down the block.
    const catchUp = S(t, 0.46, 3.9),
      release = S(t, 5.65, 6.49);
    const center = u + (along + 3 - u) * catchUp - 13 * release;
    const amount = S(t, 0.18, 1.61) * (1 - release);
    for (let j = 1; j < ny; j++) {
      const d = abs(50 - j - center);
      const sag =
        (8.03 + 0.102 * sin(5.5 * t + j * 0.56)) * amount * (1 - S(d, 4, 15));
      for (let i = 1; i < nx; i++)
        p.setZ(j * (nx + 1) + i, sag * (1 - S(abs(i - 13), 4.25, 11.7)));
    }
    p.needsUpdate = true;
    for (const hit of [0.25, 1.32, 2.16, 2.84, 3.28, 3.61, 3.85, 5.89]) {
      if (t < hit || t - dt >= hit) continue;
      const out = evening.source(l.x + l.dx * center, l.z + l.dz * center);
      noise(0.53, 0.33, 533, 0, out);
      noise(0.29, 0.167, 2781, 0.127, out);
      tone(96 - hit * 7, 0.92, 0.169, 0, out);
      tone(270 - hit * 14, 0.52, 0.043, 0.074, out);
    }
    return t > 6.52 || abs(side) > 10 || abs(along) > 44;
  }
  return { tick, hide };
}

// A print in condensation. Draw pressure patches and the gaps at the
// finger joints, then use the mask to wipe the fog in the finishing pass.
function residue() {
  const g = canvas(256, 320);
  g.fillStyle = "white";
  function pad(x, y, w, h, a) {
    g.beginPath();
    g.ellipse(x, y, w, h, a, 0, 2 * PI);
    g.fill();
  }
  g.filter = "blur(1.7px)";
  g.globalAlpha = 0.81;
  // Narrow at the wrist, broken contact through the centre of the palm.
  pad(134, 155, 62, 29, 0.08);
  pad(102, 211, 27, 52, -0.51);
  pad(167, 215, 22, 56, 0.29);
  pad(139, 252, 24, 13, 0.16);
  pad(173, 167, 24, 30, -0.06);
  pad(61, 174, 13, 31, -0.76);
  pad(33, 144, 12, 21, -0.75);
  for (const [x, y, a, r] of [
    [73, 39, -0.19, 11],
    [117, 27, -0.08, 11.6],
    [164, 28, 0.09, 10],
    [207, 61, 0.27, 8.8],
  ]) {
    const span = 130 - y;
    for (const [f, h, w] of [
      [0, 0.159, 1],
      [0.34, 0.129, 0.83],
      [0.69, 0.18, 0.94],
      [1.07, 0.158, 1.3],
    ]) {
      pad(x - f * span * sin(a), y + f * span, w * r, span * h, a);
    }
  }
  g.filter = "none";
  g.globalCompositeOperation = "destination-out";
  for (let j = 0; j < 4800; j++) {
    const x = 128 + 127 * sin(j * 19.11),
      y = 152 + 151 * sin(j * 5.017);
    g.globalAlpha = 0.15 + 0.13 * cos(x + y);
    g.fillRect(x, y, 1.65, 3.7);
  }
  for (let i = 0; i < 26; i++) {
    g.globalAlpha = 0.25;
    g.beginPath();
    g.moveTo(61, 165 + i * 3);
    g.quadraticCurveTo(136, 192 + i * 2, 197, 154 + i * 3);
    g.stroke();
  }
  g.clearRect(0, 0, 256, 4);
  g.clearRect(0, 316, 256, 4);
  return new T.CanvasTexture(g.canvas);
}
export const glassShader = `
 uniform sampler2D pressurePrint;
 uniform float breathAge;
 vec3 fogGlass(vec3 c,vec2 uv,vec2 pixel,float grain){
   float t=breathAge;
   vec2 p=(uv-.5)*vec2(pixel.y/pixel.x,1.);
   float dots=sin(p.x*49.+cos(22.*p.y))*cos(37.*p.y+sin(17.*p.x));
   float edge=length((p+vec2(.21,.07))*vec2(.93,1.17));
   float film=(1.-smoothstep(.06,.63,edge+grain*.096+dots*.029+.039*sin(19.*p.x+6.*p.y)))*smoothstep(0.,1.38,t)*(1.-smoothstep(3.1,5.2,t));
   float drag=smoothstep(2.,3.45,t);
   vec2 h=p+vec2(.23+.043*drag,.23*drag);
   vec2 st=vec2(.5)+mat2(.977,.21,-.21,.977)*h*vec2(2.51,1.97);
   st+=.012*(grain-.5)+.004*vec2(sin(130.*st.y),cos(99.*st.x));
   float print=texture2D(pressurePrint,clamp(st,0.,1.)).a;
   for(int i=1;i<5;i++){
      vec2 q=st-vec2(.05,.086)*float(i)*drag;
      print=max(print,texture2D(pressurePrint,clamp(q,0.,1.)).a*(.71-.094*float(i)));
   }
   print*=smoothstep(1.59,1.67,t);
   vec3 smear=texture2D(colorMap,uv+.019*vec2(grain-.5,.35*dots)).rgb;
   return mix(c,smear*.48+vec3(.19,.26,.24)*(.55+.52*grain+.11*dots),film*(.79-.86*print));
 }
 // Cut the world at a plane across the real road. Its trailing edge
 // remains fixed in world space when the player turns to face it.
 uniform vec4 erasePlane;
 uniform float erasing;
 vec3 eraseStreet(vec3 c,vec3 p,vec3 ray){
   float view=dot(ray.xz,erasePlane.zw);
   float behind=dot(p.xz-erasePlane.xy,erasePlane.zw);
   if(view<=0.)return c;
   vec2 across=vec2(erasePlane.w,-erasePlane.z);
   float distanceToCut=dot(erasePlane.xy-eye.xz,erasePlane.zw)/max(.001,view);
   vec3 edge=eye+ray*distanceToCut;
   float x=dot(edge.xz-erasePlane.xy,across),y=edge.y-.068;
   // The only thing left is the light leaking around the front door.
   // Match the three upper panes, thin jambs and brass lock at home.
   float w=max(abs(x)-.52,abs(y-1.06)-1.06);
   float glow=exp(-65.*abs(w))*.28;
   float bar=abs(x-clamp(floor(x/.273+.5),-1.,1.)*.273);
   float pane=max(bar-.122,abs(y-1.77)-.198);
   float glass=1.-smoothstep(-.008,.008,pane);
   glow+=.56*glass+.083*exp(-11.*max(pane,0.));
   glow+=.26*(1.-smoothstep(.02,.038,length(vec2(x-.424,y-.958))));
   glow+=exp(-40.*abs(y))*(1.-smoothstep(.51,.54,abs(x)));
   float panel=max(abs(abs(x)-.202)-.16,min(abs(y-.38)-.215,abs(y-1.05)-.37));
   glow+=.036*exp(-83.*abs(panel));
   float shadow=1.-smoothstep(.012,.35,w);
   vec3 amber=vec3(1.,.63,.32);
   float mist=smoothstep(-2.3,.16,behind);
   vec3 dark=vec3(.001,.002,.002)+amber*(glow+.014*shadow);
   float span=abs(dot(p.xz-erasePlane.xy,across));
   float pool=(1.-smoothstep(.38,.6,span/(1.+max(0.,-behind)*.63)))*exp(-abs(behind)*1.27);
   float floorLight=pool*(1.-smoothstep(.14,.38,p.y));
   return mix(c,dark,erasing*mist)+amber*floorLight*.31*erasing;
 }`;
export function closeCall(options) {
  const count = counting(options),
    roof = compression(options),
    age = { value: 0 };
  const edge = new T.Vector4(),
    strength = { value: 0 };
  const uniforms = {
    erasePlane: { value: edge },
    erasing: strength,
    pressurePrint: { value: residue() },
    breathAge: age,
  };
  function tick(e, dt, x, z, along, side, shoes, facing) {
    if (e.kind === "counting")
      return count.tick(e, dt, x, z, along, side, shoes);
    if (e.kind === "compression") return roof.tick(e, dt, x, z, along, side);
    if (e.kind === "erasure") {
      const { t, lane: l } = e;
      // Start behind the player. On the first look back, the warm
      // light under the edge rushes up the street, then stops short.
      if (!e.seen && (facing < -0.52 || t > 6)) e.seen = t;
      const r = e.seen ? t - e.seen : 0;
      const reach = 20 - 16.85 * S(r, 0.77, 2.77);
      const u = along - reach;
      if (e.offset === undefined) e.offset = side;
      edge.set(
        l.x + u * l.dx + e.offset * l.dz,
        l.z + u * l.dz - e.offset * l.dx,
        -l.dx,
        -l.dz,
      );
      strength.value = S(t, 0, 0.87) * (1 - S(r, 3.94, 5.1));
      if (t <= dt || (r >= 2.72 && r - dt < 2.72)) {
        const out = options.evening.source(edge.x, edge.y);
        shoes.play(10, 0.72, t <= dt ? 0.94 : 0.52, out, 0, 1200);
        options.tone(73, 0.74, 0.115, 0, out);
      }
      return r > 5.14;
    }
    age.value = e.t;
    if (e.t <= dt) {
      const out = options.evening.source(
        x + sin(e.lane.angle) * 0.52,
        z - 0.18,
      );
      options.noise(1.81, 0.22, 1150, 0, out);
      options.noise(1.09, 0.18, 1790, 0.36, out);
    }
    if (e.t >= 1.61 && e.t - dt < 1.61) {
      const out = options.evening.source(x, z);
      shoes.play(12, 0.73, 0.79, out, 0, 1750);
      options.tone(147, 0.39, 0.088, 0, out);
      options.noise(0.89, 0.14, 1500, 0.51, out);
    }
    return e.t > 5.23;
  }
  return {
    tick,
    uniforms,
    hide() {
      strength.value = 0;
      age.value = 0;
      roof.hide();
      count.hide();
    },
  };
}
