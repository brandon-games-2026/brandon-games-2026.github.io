import * as T from "./three.js";

// Keep the light pools fixed in the floor plan, including when a house faces west.
export const intoRoom = { value: new T.Matrix4() };
export const daylightThroughBlinds = { value: 1 };
export const spot = { value: new T.Vector4() },
  bulb = { value: new T.Color() };
export const hasSofa = (level) =>
  [0, 1, 2, 3, 4, 7, 10, 11, 12, 14, 18, 19, 22, 23].includes(level);
export function roomLight(shader, visitor) {
  shader.uniforms.visitLamp = spot;
  shader.uniforms.visitColor = bulb;
  shader.uniforms.visitor = visitor;
  shader.uniforms.intoRoom = intoRoom;
  shader.uniforms.morningLight = daylightThroughBlinds;
  shader.vertexShader =
    "uniform mat4 intoRoom;\n" +
    shader.vertexShader.replace("lot=p.xyz;", "lot=(intoRoom*p).xyz;");
  shader.fragmentShader =
    "uniform vec4 visitLamp; uniform vec3 visitColor; uniform vec4 visitor;uniform float morningLight;\n" +
    shader.fragmentShader.replace(
      /if\(bend>0\.\)\{[\s\S]*?#include <opaque_fragment>/,
      `
   vec3 q=lot;
   float edge=min(6.-abs(q.x),5.-abs(q.z));
   if(q.z<0.)edge=min(edge,abs(q.x));
   float skirting=1.-smoothstep(.04,.54,q.y);
   float side=1.-smoothstep(.1,.94,edge);
   float upper=smoothstep(2.52,3.05,q.y);
   float occlusion=1.-.26*side-.18*upper-.28*skirting-.15*side*upper;
   vec3 light=vec3(.91,.91,.92);
   if(q.z<.0 && q.x>0.){
     vec3 bulb=(q-vec3(2.,2.54,-4.46))*vec3(.62,1.,1.);
     light=vec3(.78,.97,1.08)+vec3(1.64,1.83,1.88)/(1.+1.65*dot(bulb,bulb));
   }else if(q.x>1.9 && q.z>2.3){
     vec2 strip=q.yz-vec2(1.94,4.28);
     light+=vec3(2.7,1.96,1.12)/(1.+6.*dot(strip,strip));
   }else{
     vec3 lamp=q-vec3(-4.9,1.55,4.18);
     light+=vec3(2.75,1.49,.6)/(1.+2.6*dot(lamp,lamp));
   }
   // Bands of low morning sun coming through the slats.
   float win=q.x+.37*(q.z+4.84)+2.24;
   float h=q.y+.345*(q.z+4.84);
   float shade=(1.-smoothstep(.71,.94,abs(win)))*(1.-smoothstep(.63,.86,abs(h-1.75)));
   float bands=smoothstep(-.6,.22,cos(49.*h));
   light+=morningLight*shade*(.06+.47*bands)*vec3(1.78,1.22,.72);
   vec3 diffuseWindow=q-vec3(-2.35,1.8,-4.54);
   light+=morningLight*vec3(.46,.65,.88)/(1.+.4*dot(diffuseWindow,diffuseWindow));
   if(q.x<0. && q.z<0.){
     light*=vec3(.84,.89,.97);
     vec3 base=q-vec3(-3.114,1.13,-4.474);
     light+=vec3(.69,.34,.12)/(1.+9.*dot(base,base));
     // Soft contact shadows under the ceramic lamp, radio, books and card.
     if(abs(q.y-.7625)<.0015){
       vec2 delta=q.xz-vec2(-3.033,-4.023);
       vec2 radio=abs(mat2(.81,-.586,.586,.81)*delta)-vec2(.16,.071);
       float d=length(max(radio,0.));
       d=min(d,max(0.,length(base.xz)-.076));
       d=min(d,length(max(vec2(0.),abs(q.xz-vec2(-2.595,-4.39))-vec2(.127,.158))));
       d=min(d,length((q.xz-vec2(-2.575,-3.989))*vec2(.8,1.15)));
       light*=1.-.84*exp(-23.*d);
     }
   }
   if(visitor.x==0. && morningLight>0.){
     // Indirect amber light, soft-edged slats, and cool fill in the shadows.
     vec3 d=q-vec3(-3.114,1.246,-4.474);
     float spread=1./(1.+6.8*dot(d,d));
     vec2 front=vec2(q.x,q.z-4.83);
     float spill=exp(-.31*dot(front,front));
     float path=1.-smoothstep(.56,1.33,abs(q.x+.19*(q.z-4.83)));
     float panes=.55+.45*smoothstep(.03,.12,abs(fract(2.46*q.x+.31*q.z)-.5));
     float sun=shade*(.22+.82*bands)+.58*spill+
       path*panes*smoothstep(.6,4.1,q.z)*(1.-smoothstep(.14,.62,q.y));
     light+=morningLight*(vec3(1.54,.84,.29)*sun+vec3(2.1,.93,.31)*spread);
     if(q.x<0. && q.z<0.){
       float window=exp(-.61*dot(diffuseWindow,diffuseWindow));
       light+=vec3(1.01,.84,.48)*window*morningLight;
       float shadow=1.-smoothstep(.78,1.08,abs(q.x+4.59));
       if(q.y<.085 && q.z<-2.21)light*=1.-.65*shadow*smoothstep(2.24,2.61,-q.z);
     }
     if(q.x>0. && q.z<0.) light+=vec3(.32,.34,.35);
     if(q.z>0. && q.x<-1.2)light+=vec3(.52,.365,.215)/(1.+.17*dot(q.xz-vec2(-3.,2.5),q.xz-vec2(-3.,2.5)));
   }
   if(visitor.x>0.){
     float stage=visitor.x;
     float meal=stage==1.?1.:0.;
     float tv=stage==2.?1.:0.;
     vec3 normalDay=light;
     vec3 pool=q-vec3(-2.35+visitor.z,1.86,2.13);
     float cone=1.-smoothstep(.4,1.24+.58*max(0.,-pool.y),length(pool.xz));
     float shade=1.-smoothstep(.15,.57,pool.y);
     float lit=visitor.y;
     vec3 base=vec3(.081,.13,.153)*(.26+.74*lit);
     light=base+light*vec3(.12,.096,.079)*(.29+lit*.71);
     light+=vec3(4.6,2.32,.84)*cone*shade*meal*(.08+lit)/(1.+dot(pool,pool));
     vec3 screen=q-vec3(2.45,1.31,1.57);
     light+=vec3(.45,1.06,1.37)*tv*(1.31-.36*lit)/(1.+.86*dot(screen,screen));
     vec3 lamp=q-vec3(-4.94,1.71,4.4);
     light+=vec3(2.38,1.19,.38)*lit/(1.+1.76*dot(lamp,lamp));
     vec3 vanity=q-vec3(2.,2.41,-4.52);
     light+=vec3(.51,1.,1.27)*lit*1.82/(1.+dot(vanity,vanity));
     vec3 shower=q-vec3(5.18,2.13,-3.81);
     light+=vec3(.36,.56,.54)*(.39+.61*lit)/(1.+1.28*dot(shower,shower));
     vec3 alarm=q-vec3(-3.,1.1,-4.18);
     light+=vec3(2.48,.71,.18)/(1.+2.2*dot(alarm,alarm));
     if(stage>=6. && stage!=23.) {
       // Cold spill disappears beyond the pool of light. The far end
       // of the house falls into shadow before the foreground does.
       light*=mix(vec3(.28,.43,.47),vec3(.95,.98,1.),lit);
     }
     vec3 delta=q-visitLamp.xyz;
     light+=visitColor*visitLamp.w/(1.+dot(delta,delta));
     if(stage==5.){
       float stripe=smoothstep(-.4,.3,cos((q.y+.31*q.x)*38.));
       light+=vec3(1.,.65,.31)*stripe*visitLamp.w*.37*(1.-smoothstep(1.1,1.6,abs(q.z-.12*q.x-2.81)));
     }
     if(stage==23.) light=mix(light,normalDay,lit);
     vec3 leak=q-vec3(0.,1.12,4.84);
     light+=mix(vec3(.21,.32,.39),vec3(1.78,.81,.27),visitor.w)*
       (1.-smoothstep(.58,1.32+.17*abs(leak.z),abs(leak.x)))/(1.+.21*dot(leak,leak));
   }
   outgoingLight*=light*occlusion;
   #include <opaque_fragment>`,
    );
}

export function houseTextures(tex) {
  let seed = 127;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function paint(name, draw, n = 512) {
    const c = document.createElement("canvas");
    c.width = c.height = n;
    const ctx = c.getContext("2d");
    draw(ctx, n);
    const t = new T.CanvasTexture(c);
    t.wrapT = t.wrapS = T.RepeatWrapping;
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    tex[name] = t;
  }
  paint("linen", (c, n) => {
    c.fillStyle = "#fffaf3";
    c.fillRect(0, 0, n, n);
    for (let i = 0; i < n; i++) {
      c.fillStyle = "rgba(52,34,17," + 0.16 * random() + ")";
      c.fillRect(i, 0, 1, n);
      c.fillRect(0, i, n, 1);
    }
  });
  paint("veneer", (c, n) => {
    c.fillStyle = "#f5ede4";
    c.fillRect(0, 0, n, n);
    for (let y = 0; y < n; y++) {
      c.strokeStyle = "rgba(66,31,3," + random() * 0.24 + ")";
      c.beginPath();
      for (let x = 0; x <= n; x += 4)
        c.lineTo(
          x,
          y +
            6 * Math.sin(x * 0.016 + y * 0.038) +
            3 * Math.cos(x * 0.04 + y * 0.056),
        );
      c.stroke();
    }
  });
  paint("rug", (c, n) => {
    c.fillStyle = "#783828";
    c.fillRect(0, 0, n, n);
    for (const d of [6, 15, 40, 45, 51]) {
      c.lineWidth = d === 15 ? 6 : 3;
      c.strokeStyle = "#d9af7b";
      c.strokeRect(d, d, n - 2 * d, n - 2 * d);
    }
    function motif(x, y, r, col) {
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(x - r, y);
      c.lineTo(x, y - r);
      c.lineTo(x + r, y);
      c.lineTo(x, y + r);
      c.fill();
    }
    for (let i = 0; i < 17; i++)
      for (let j = 0; j < 17; j++) {
        const x = 64 + 24 * i,
          y = 64 + 24 * j;
        motif(x, y, (i + j) % 2 ? 3 : 6, (i + j) % 2 ? "#c89161" : "#433234");
      }
    for (const [r, col] of [
      [151, "#c88b5c"],
      [144, "#283e42"],
      [117, "#cea36c"],
      [111, "#7a392b"],
      [76, "#ac6946"],
      [56, "#283e42"],
      [23, "#d5af81"],
    ])
      motif(256, 256, r, col);
    for (let y = 0; y < n; y += 2) {
      c.fillStyle = "rgba(18,5,0,.16)";
      c.fillRect(0, y, n, 1);
    }
  });
  for (let k = 0; k < 3; k++)
    paint("print" + k, (c, n) => {
      const sky = c.createLinearGradient(0, 0, 0, n);
      const colors = [
        ["#374f5f", "#f8d799", "#51727b"],
        ["#784840", "#f3ad77", "#49433d"],
        ["#424e46", "#ded1a6", "#59777a"],
      ][k];
      sky.addColorStop(0, colors[0]);
      sky.addColorStop(0.5, colors[1]);
      sky.addColorStop(1, colors[2]);
      c.fillStyle = sky;
      c.fillRect(0, 0, n, n);
      c.fillStyle = "#ffecc4";
      c.beginPath();
      c.arc(179 + k * 85, 176, 34, 0, 7);
      c.fill();
      for (let i = 0; i < 4; i++) {
        c.fillStyle = ["#8f8474", "#5b645c", "#3d5051", "#223637"][i];
        c.beginPath();
        c.moveTo(0, 324 + i * 5);
        for (let x = 0; x <= n; x += 2)
          c.lineTo(
            x,
            202 +
              i * 29 +
              45 * Math.sin(k + 0.011 * x + i * 2) +
              16 * Math.sin(0.039 * x + i) +
              random() * 10,
          );
        c.lineTo(n, 324 + i * 5);
        c.fill();
      }
      for (let i = 0; i < 630; i++) {
        c.fillStyle = i % 3 ? "#ffeecd54" : "#26383b60";
        c.fillRect(
          random() * n,
          340 + random() * 172,
          random() * 70,
          random() * 3,
        );
      }
      for (let i = 0; i < 28; i++) {
        const x = random() * n,
          y = 485 + random() * 40,
          h = 50 + Math.pow(Math.abs(x - 256) / 256, 3) * 300 * random();
        c.fillStyle = "#192a27";
        for (let j = 0; j < 60; j++)
          c.fillRect(
            x - j * 0.66,
            y - h + (j * h) / 60,
            j * 1.32,
            8 + random() * 7,
          );
      }
    });
}

// All static details join the same instanced batches as the house.
export function furnish({ part: b, block, shadow, level, family = false }) {
  const ivory = 0xeee7d5,
    brass = 0xb58851,
    walnut = 0x68412d,
    dark = 0x342b26;
  const wood = (x, y, z, w, h, d, c = walnut) =>
    b(x, y, z, w, h, d, c, "veneer");
  const cylinder = (x, y, z, w, h, c, type = "") =>
    b(x, y, z, w, h, w, c, type, "pole");
  function plant(x, y, z, s) {
    cylinder(x, y + 0.108 * s, z, 0.232 * s, 0.216 * s, 0x955638);
    cylinder(x, y + 0.204 * s, z, 0.256 * s, 0.051 * s, 0xb97b56);
    cylinder(x, y + 0.232 * s, z, 0.221 * s, 0.009 * s, 0x332419);
    for (let j = 0; j < 13; j++) {
      const a = j * 2.4,
        l = s * (0.27 + 0.026 * (j % 5)),
        r = 0.1 * s;
      b(
        x + r * Math.sin(a),
        y + (0.32 + 0.018 * (j % 4)) * s,
        z + r * Math.cos(a),
        0.113 * s,
        l,
        0.036 * s,
        [0x395a36, 0x68804a, 0x587342][j % 3],
        "",
        "round",
        1.08 * Math.cos(a),
        a * 0.22,
        -1.05 * Math.sin(a),
      );
    }
  }
  function art(x, y, z, w, h, angle, id, memory = null) {
    const facing = Math.sin(angle),
      along = Math.cos(angle);
    b(x, y, z, w, h, 0.057, walnut, "veneer", "box", 0, angle);
    b(
      x + facing * 0.032,
      y,
      z + along * 0.032,
      w - 0.065,
      h - 0.065,
      0.023,
      ivory,
      "",
      "box",
      0,
      angle,
    );
    b(
      x + facing * 0.047,
      y,
      z + along * 0.047,
      w - 0.168,
      h - 0.168,
      0.017,
      0xffffff,
      family && z > 4
        ? ["kitePrint", "ourPlace", "bikePrint"][id]
        : family && x < -5
          ? "seaside"
          : family && angle < 0
            ? "wildflowers"
            : memory === null
              ? "print" + (level > 1 ? 1 : id)
              : "still" + memory,
      "box",
      0,
      angle,
    );
  }
  const book = (x, y, z, w, col) => {
    b(x, y, z, w, 0.051, 0.218, col);
    b(x, y, z - 0.008, w - 0.012, 0.036, 0.219, 0xe6d2ab);
  };
  // Moldings, door casings and switches.
  for (let s of [-1, 1]) {
    wood(s * 5.9, 2.98, 0, 0.11, 0.14, 9.86, ivory);
    wood(0, 2.98, s * 4.86, 11.9, 0.14, 0.14, ivory);
    wood(3.91 * s, 2.96, 0, 4.09, 0.16, 0.235, ivory);
  }
  for (const x of [-2.89, -0.948, 0.083, 2.3])
    wood(x, 1.23, 0.0, 0.103, 2.46, 0.263, ivory);
  for (const x of [-1.92, 1.19]) {
    b(x, 2.74, 0, x < 0 ? 2.04 : 2.22, 0.66, 0.15, 0xd4c4aa, "concrete");
    wood(x, 2.435, 0, x < 0 ? 2.04 : 2.3, 0.115, 0.263, ivory);
  }
  for (const x of [-3.17, -0.59, 2.61]) {
    b(x, 1.21, 0.095, 0.112, 0.173, 0.035, ivory);
    b(x, 1.213, 0.121, 0.037, 0.062, 0.028, 0xb1a58d);
  }
  bedding(b, family);
  art(-4.637, 2.208, -4.865, 1.447, 0.836, 0, 0, level >= 2 ? 0 : null);
  art(-0.122, 1.912, -3.57, 1.04, 1.03, -Math.PI / 2, 2);
  wood(-2.176, 0.943, -4.713, 2.012, 0.07, 0.315, ivory);
  b(
    -2.19,
    1.782,
    -4.855,
    1.87,
    1.606,
    0.05,
    level ? 0x555d54 : family ? 0xffe8bc : 0xb0b6ad,
    "lit",
  );
  for (let j = 0; j < 15; j++)
    b(
      -2.19,
      1.037 + j * 0.106,
      -4.773,
      1.87,
      0.071,
      0.068,
      level ? 0x625944 : 0xd4c7b0,
      "",
      "box",
      -0.26,
    );
  for (const s of [-1, 1]) {
    wood(-2.19 + s * 0.908, 1.789, -4.77, 0.091, 1.685, 0.108, ivory);
    b(-2.19 + s * 0.956, 1.706, -4.692, 1, 1, 1, 0x416058, "linen", "drape");
    for (let j = 0; j < 2; j++)
      b(
        -2.19 + s * (0.56 + j * 0.026),
        1.775,
        -4.711,
        0.006,
        1.603,
        0.006,
        0x766854,
      );
  }
  b(-2.19, 2.692, -4.661, 2.291, 0.043, 0.045, dark);
  b(-2.168, 0.044, -2.107, 1.193, 0.02, 2.08, 0xe3d4b9, "rug");
  plant(-0.746, 1.012, -4.056, 0.875);
  book(-0.82, 1.05, -3.109, 0.305, 0x365053);
  book(-0.803, 1.106, -3.11, 0.277, 0x963e2c);

  // Bath. A tiled floor, vanity with inset panels, towels and bath mat.
  b(3, 0.022, -2.5, 5.85, 0.012, 4.86, 0xc4cec4, "tile");
  for (let i = 1; i < 12; i++)
    b(i * 0.5, 0.03, -2.5, 0.009, 0.002, 4.89, 0x8e9b94);
  for (let i = 1; i < 10; i++)
    b(3, 0.03, -i * 0.5, 5.88, 0.002, 0.009, 0x8e9b94);
  b(3, 0.705, -4.889, 5.8, 1.409, 0.055, 0x92aba2, "tile");
  b(3, 1.413, -4.85, 5.8, 0.055, 0.065, 0x405f58);
  b(5.064, 0.048, -2.202, 1.469, 0.031, 0.791, 0x486f71, "linen");
  b(2, 0.044, -3.333, 1.427, 0.018, 0.64, 0x4d6e6a, "linen");
  for (const x of [1.525, 2.475]) {
    wood(x, 0.46, -3.87, 0.911, 0.698, 0.05, 0x41605d);
    wood(x, 0.46, -3.836, 0.782, 0.564, 0.03, 0x567571);
    b(x + Math.sign(2 - x) * 0.29, 0.695, -3.795, 0.14, 0.026, 0.043, brass);
  }
  b(2, 0.881, -4.39, 2.151, 0.064, 1.055, ivory);
  b(2, 1.828, -4.779, 1.506, 1.286, 0.057, 0x32433e);
  b(2, 1.828, -4.741, 1.423, 1.207, 0.029, 0x91a5a4);
  b(2, 2.565, -4.71, 1.489, 0.114, 0.173, brass);
  for (let i = 0; i < 4; i++)
    b(
      1.46 + 0.36 * i,
      2.561,
      -4.611,
      0.133,
      0.133,
      0.133,
      0xfff6cf,
      level ? "wick" : "lit",
      "round",
    );
  b(3.785, 1.758, -4.704, 1.023, 0.037, 0.057, brass);
  for (const [i, col] of [0x5b837d, 0xb98b58].entries()) {
    b(3.546 + i * 0.48, 1.432, -4.693, 0.431, 0.717, 0.073, col, "linen");
    b(3.546 + i * 0.48, 1.153, -4.653, 0.431, 0.039, 0.009, ivory);
  }
  for (const [i, col] of [0x586e66, 0xebcf94, 0x9a5942].entries()) {
    const x = 2.65 + i * 0.115;
    cylinder(x, 1.012, -4.492, 0.094, 0.193, col);
    cylinder(x, 1.126, -4.492, 0.057, 0.05, dark);
    cylinder(x, 1.032, -4.492, 0.096, 0.056, ivory);
  }
  plant(1.126, 0.917, -4.589, 0.71);
  // Galley kitchen.
  b(4.114, 1.435, 4.745, 3.482, 1.104, 0.072, 0x92a499, "tile");
  b(4.115, 1.87, 4.322, 3.292, 0.017, 0.128, 0xffdf9e, level ? "wick" : "lit");
  for (let j = 0; j < 4; j++) {
    const x = 2.86 + 0.82 * j;
    wood(x, 0.447, 3.65, 0.64, 0.617, 0.037, 0x637770);
    wood(x, 2.357, 4.116, 0.628, 0.626, 0.035, 0x99927a);
  }
  // Refrigerator, notes and a short shelf of crockery.
  wood(1.743, 1.046, 4.328, 1.036, 2.052, 1.036, 0xb1afa0);
  block(1.743, 4.328, 1.036, 1.036);
  b(1.743, 0.749, 3.786, 1.025, 1.408, 0.124, 0xe4dfc9);
  b(1.743, 1.769, 3.786, 1.025, 0.592, 0.124, 0xe4dfc9);
  for (const y of [1.111, 1.698])
    b(2.146, y, 3.682, 0.043, 0.34, 0.085, 0x645e53);
  for (let i = 0; i < 3; i++) {
    const x = 1.52 + 0.181 * i,
      y = 1.836 - 0.277 * i;
    b(
      x,
      y,
      3.713,
      0.209,
      0.249,
      0.009,
      i === 1 ? 0xf1dd90 : 0xf8eed4,
      "",
      "box",
      0,
      0,
      i * 0.09 - 0.13,
    );
    b(
      x,
      y + 0.096,
      3.696,
      0.043,
      0.043,
      0.029,
      i === 1 ? 0xaf463c : 0x577b78,
      "",
      "round",
    );
    if (family)
      b(
        x,
        y,
        3.701,
        0.2,
        0.242,
        1,
        0xffffff,
        ["bikePrint", "pickupSlip", "ourPlace"][i],
        "plane",
        0,
        Math.PI,
        i * 0.09 - 0.13,
      );
    else
      for (let j = 0; j < 5; j++)
        b(
          x,
          y + 0.044 - 0.026 * j,
          3.702,
          0.119 - 0.022 * (j % 3),
          0.006,
          0.006,
          0x756754,
        );
  }
  for (let j = 0; j < 2; j++) {
    wood(5.749, 1.54 + j * 0.496, 1.99, 0.343, 0.055, 2.482);
    for (let i = 0; i < 5; i++) {
      const z = 1.093 + 0.325 * i,
        y = 1.59 + j * 0.496;
      cylinder(
        5.746,
        y + 0.135,
        z,
        0.21,
        0.268,
        [0xa35839, 0x556d68, 0xe7d7af][(i + j) % 3],
      );
      cylinder(5.746, y + 0.283, z, 0.218, 0.034, walnut);
    }
  }
  plant(5.7, 2.082, 2.948, 0.878);
  plant(5.531, 0.939, 4.478, 0.89);
  b(4.01, 0.045, 2.954, 3.01, 0.017, 0.93, 0xc5ad92, "rug");
  // Living room and entryway.
  for (let j = 0; j < 3; j++)
    art(-3.2 + j * 0.78, 1.846, 4.711, 0.667, 0.868, Math.PI, j);
  wood(-1.47, 0.825, 4.45, 1.272, 0.08, 0.747);
  wood(-1.47, 0.557, 4.061, 1.141, 0.31, 0.049, 0x885337);
  b(-1.47, 0.557, 4.012, 0.22, 0.026, 0.071, brass);
  plant(-1.923, 0.874, 4.552, 0.791);
  book(-1.063, 0.898, 4.425, 0.252, 0x7e3323);
  if (hasSofa(level)) {
    for (const s of [-1, 1]) {
      b(-5.007, 0.555, 2.5 + s * 1.274, 1.145, 0.445, 0.183, 0x5c746d, "linen");
      b(
        -4.995,
        0.779,
        2.5 + s * 0.867,
        0.332,
        0.508,
        0.547,
        s === 1 ? 0xc69352 : 0xa9523e,
        "linen",
        "round",
        s * 0.27,
        0,
        0.286,
      );
    }
    art(
      -5.865,
      1.991,
      2.48,
      2.17,
      1.231,
      Math.PI / 2,
      level % 3,
      level ? Math.min(level - 1, 2) : null,
    );
  }
  block(-4.937, 4.409, 0.39, 0.39);
  block(-3.637, 4.402, 0.323, 0.323);
  cylinder(-4.937, 0.075, 4.409, 0.426, 0.102, dark);
  cylinder(-4.937, 0.991, 4.409, 0.039, 1.83, brass);
  cylinder(
    -4.937,
    1.801,
    4.409,
    0.538,
    0.418,
    level > 3 ? 0x89937b : 0xffdb88,
    level ? "wick" : "lit",
  );
  plant(-3.637, 0.032, 4.402, 1.518);
  if (!level) {
    wood(-2.989, 0.463, 2.34, 0.855, 0.083, 1.68);
    block(-2.989, 2.34, 0.855, 1.68);
    for (const s of [-1, 1])
      for (const t of [-1, 1])
        wood(-2.989 + 0.31 * s, 0.221, 2.34 + 0.718 * t, 0.076, 0.441, 0.076);
    shadow(-2.989, 2.34, 2.153, 3.05, 0.063);
    book(-2.923, 0.53, 2, 0.433, 0xa34b34);
    book(-2.919, 0.584, 1.991, 0.3, 0x364c50);
    b(-2.83, 0.534, 2.723, 0.066, 0.044, 0.228, dark);
    for (let j = 0; j < 5; j++)
      b(
        -2.83,
        0.558,
        2.654 + j * 0.027,
        0.039,
        0.008,
        0.016,
        j ? 0xb5ad9e : 0xc24b30,
      );
  }
  for (let i = 0; i < 3; i++) {
    const z = 0.66 + i * 0.18;
    wood(-0.106, 1.742, -z, 0.079, 0.164, 0.103, walnut);
    b(-0.18, 1.746, -z, 0.078, 0.04, 0.046, brass);
  }
  if ([1, 2, 3, 9, 10, 15, 19].includes(level)) {
    // A copy of the paper from the breakfast table, framed on the wall.
    wood(-4.37, 1.763, 0.105, 1.86, 1.34, 0.06);
    b(-4.37, 1.763, 0.146, 1.747, 1.24, 0.023, ivory);
    b(
      -4.37,
      1.763,
      0.16,
      1.605,
      1.128,
      1,
      0xffffff,
      level > 2 ? "missed" : "savedSeat",
      "plane",
    );
    if (level > 1) art(4.25, 1.76, 0.124, 1.48, 0.91, 0, 1, 0);
  }
}

// Used by the real bedroom and the one outside.
export function bedding(b, family = false) {
  const brass = 0xb58851;
  const wood = (x, y, z, w, h, d, c = 0x68412d) =>
    b(x, y, z, w, h, d, c, "veneer");
  // Bedroom
  wood(-4.59, 1.01, -4.819, 2.064, 1.28, 0.141);
  for (let j = 0; j < 5; j++)
    wood(-5.52 + 0.46 * j, 1.296, -4.736, 0.419, 0.505, 0.032, 0x795439);
  if (!family) {
    for (const s of [-1, 1]) {
      b(
        -4.59 + s * 0.429,
        0.788,
        -4.16,
        0.819,
        0.266,
        0.692,
        0xf9edd2,
        "linen",
        "round",
        0.31,
        0,
        s * 0.052,
      );
      b(
        -4.59 + s * 0.429,
        0.704,
        -3.902,
        0.816,
        0.052,
        0.109,
        0xe8d6b9,
        "linen",
        "round",
      );
    }
    for (let i = 0; i < 12; i++)
      b(
        -5.471 + i * 0.16,
        0.699,
        -3.334,
        0.254,
        0.165,
        1.52,
        i % 2 ? 0x72817a : 0x74857b,
        "linen",
        "round",
      );
    b(-4.59, 0.768, -3.943, 1.974, 0.097, 0.295, 0xe9d9be, "linen");
    b(-4.59, 0.777, -2.879, 2.01, 0.075, 0.413, 0xae704e, "linen");
    for (let i = 0; i < 5; i++)
      b(-4.59, 0.817, -3.036 + i * 0.036, 2.014, 0.007, 0.014, 0xe4c89c);
  }
  for (let i = 0; i < 2; i++) {
    wood(-2.89, 0.247 + i * 0.277, -3.769, 0.877, 0.245, 0.056, 0x966041);
    b(-2.89, 0.247 + i * 0.277, -3.715, 0.225, 0.029, 0.045, brass);
  }
}
