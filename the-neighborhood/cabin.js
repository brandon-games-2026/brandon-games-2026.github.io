import { mount } from "./mirror.js?v=18";
import * as T from "./three.js";
import { RoundedBoxGeometry } from "./RoundedBoxGeometry.js";
import { immersion, shock, crossingLight } from "./sky.js?v=18";
const pi = Math.PI,
  tau = 2 * pi,
  sin = Math.sin,
  cos = Math.cos;
const V = (...p) => new T.Vector3(...p);
const rubber = 0x1d1d21,
  shadow = 0x090a0c,
  graphite = 0x39383b,
  hide = 0x494547,
  steel = 0xabb2b5,
  champagne = 0xc3ab8b,
  saddle = 0x90765f,
  thread = 0xc7ae90;
const LEATHER = 0,
  METAL = 1,
  WOOD = 2,
  CLOTH = 3,
  PLASTIC = 4,
  PRINT = 5,
  GAUGE = 6,
  LIGHT = 7,
  SCREEN = 8,
  NEEDLE = 9;
const both = [-1, 1];
const unit = new T.PlaneGeometry();
const box = new T.BoxGeometry();
const cache = new Map();
// Merge parts sharing a rigid transform. Switches, seams and the lettering
// on the controls do not each require a draw call.
class Trim {
  positions = [];
  normals = [];
  uv = [];
  finishes = [];
  faces = [];
  add(geometry, p, c, kind = PLASTIC, r = [], scale = [1, 1, 1], region) {
    const q = r.isQuaternion
      ? r
      : new T.Quaternion().setFromEuler(new T.Euler(...r));
    const m = new T.Matrix4().compose(V(...p), q, V(...scale)),
      normal = new T.Matrix3().getNormalMatrix(m);
    const col = new T.Color(c),
      v = V(),
      base = this.positions.length / 3;
    const { position, normal: n, uv } = geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i).applyMatrix4(m);
      this.positions.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i).applyNormalMatrix(normal);
      this.normals.push(v.x, v.y, v.z);
      this.finishes.push(col.r, col.g, col.b, kind);
      if (region) {
        const [x, y, w, h] = region;
        this.uv.push(
          (x + 1 + uv.getX(i) * (w - 2)) / 1536,
          1 - (y + 1 + (1 - uv.getY(i)) * (h - 2)) / 1536,
        );
      } else this.uv.push(0, 0);
    }
    if (geometry.index)
      for (const i of geometry.index.array) this.faces.push(base + i);
    else for (let i = 0; i < position.count; i++) this.faces.push(base + i);
  }
  block(p, size, c, radius = 0, kind = PLASTIC, r = []) {
    if (radius < 0.0025) return this.add(box, p, c, kind, r, size);
    const key = size.concat(radius).join();
    if (!cache.has(key))
      cache.set(
        key,
        new RoundedBoxGeometry(...size, radius > 0.041 ? 2 : 1, radius),
      );
    this.add(cache.get(key), p, c, kind, r);
  }
  disc(
    p,
    radius,
    depth,
    c,
    kind = PLASTIC,
    r = [pi / 2, 0, 0],
    n = radius > 0.025 ? 32 : 18,
  ) {
    const k = "c" + n;
    if (!cache.has(k)) cache.set(k, new T.CylinderGeometry(1, 1, 1, n));
    this.add(cache.get(k), p, c, kind, r, [radius, depth, radius]);
  }
  rim(p, radius, thickness, c, kind = METAL, r = [], n = 40) {
    this.add(
      new T.TorusGeometry(radius, thickness, n > 60 ? 16 : 7, n),
      p,
      c,
      kind,
      r,
    );
  }
  wire(points, radius, c, kind = PLASTIC, n = 8) {
    const path = new T.CatmullRomCurve3(points.map((p) => V(...p)));
    this.add(new T.TubeGeometry(path, n, radius, 6, false), [0, 0, 0], c, kind);
  }
  print(p, w, h, region, kind = PRINT, r = []) {
    this.add(unit, p, 0xffffff, kind, r, [w, h, 1], region);
  }
  geometry() {
    const g = new T.BufferGeometry();
    for (const [k, values, size] of [
      ["position", this.positions, 3],
      ["normal", this.normals, 3],
      ["uv", this.uv, 2],
      ["trim", this.finishes, 4],
    ])
      g.setAttribute(k, new T.Float32BufferAttribute(values, size));
    g.setIndex(this.faces);
    return g;
  }
}
const tach = [0, 0, 512, 512],
  speed = [512, 0, 512, 512],
  fuel = [1024, 0, 256, 256],
  temp = [1280, 0, 256, 256],
  warnings = [1024, 256, 508, 112],
  badge = [1024, 374, 506, 135];
const radio = [0, 520, 906, 214],
  station = [918, 520, 600, 116],
  readout = [920, 1100, 376, 132],
  climate = [0, 744, 906, 284],
  shifter = [920, 650, 150, 420],
  keyhole = [1080, 650, 400, 400],
  logo = [0, 1040, 510, 148],
  tag = [520, 1042, 382, 128];
const letters = [0, 1, 2, 3].map((i) => [i * 160, 1200, 156, 156]);
const amber = "#ffc073";
function atlas() {
  const paper = document.createElement("canvas");
  paper.width = paper.height = 1536;
  const g = paper.getContext("2d");
  g.textAlign = "center";
  g.textBaseline = "middle";
  function panel([x, y, w, h], fill, draw) {
    g.save();
    g.translate(x, y);
    g.beginPath();
    g.rect(0, 0, w, h);
    g.clip();
    g.fillStyle = fill;
    g.fillRect(0, 0, w, h);
    draw(w, h);
    g.restore();
  }
  function label(text, x, y, sz = 22, col = "#e4ded2", font = "sans-serif") {
    g.fillStyle = col;
    g.font = "bold " + sz + "px " + font;
    g.fillText(text, x, y);
  }
  const rect = (x, y, w, h, color) => {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  };
  const line = (v, color, width) => {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.beginPath();
    for (const p of v) g.lineTo(...p);
    g.stroke();
  };
  for (const [region, limit, unitName] of [
    [tach, 8, "x1000 r/min"],
    [speed, 14, "MPH"],
    [fuel, 1, "FUEL"],
    [temp, 1, "TEMP"],
  ]) {
    panel(region, "#0a0b0c", (w) => {
      const small = limit === 1;
      g.scale(w / 512, w / 512);
      g.translate(256, 256);
      const face = g.createRadialGradient(-22, -45, 0, 0, 0, 255);
      face.addColorStop(0, "#26252a");
      face.addColorStop(0.84, "#13151b");
      face.addColorStop(1, "#040507");
      g.fillStyle = face;
      g.fillRect(-256, -256, 512, 512);
      const divisions = small ? 8 : limit * 5;
      for (let i = 0; i <= divisions; i++) {
        const a = small
          ? 3.46 + (2.51 * i) / divisions
          : 2.41 + (4.6 * i) / divisions;
        const major = i % (small ? 4 : 5) === 0;
        const ink =
          (region === tach && i >= 32) ||
          (region === temp && i > 6) ||
          (region === fuel && i < 2)
            ? "#ff5533"
            : "#fff1d5";
        g.save();
        g.rotate(a);
        rect(
          major ? 176 : 191,
          -(major ? 4 : 2),
          major ? 42 : 24,
          major ? 8 : 4,
          ink,
        );
        g.restore();
        if (major)
          label(
            small
              ? (region === fuel ? ["E", "½", "F"] : ["C", "", "H"])[i / 4]
              : (i / 5) * (region === speed ? 10 : 1),
            143 * cos(a),
            143 * sin(a),
            small ? 50 : 32,
            ink,
          );
      }
      label(unitName, 0, small ? 91 : -74, small ? 42 : 22, "#ddc9ab");
      if (small) return;
      if (region === speed) {
        rect(-105, 78, 210, 53, "#050509");
        [..."138044"].forEach((c, i) => {
          rect(-99 + i * 33, 83, 30, 43, "#474642");
          label(c, -84 + i * 33, 106, 34, "#fff6db", "monospace");
        });
        label("MILES", 0, 154, 15);
      } else {
        [..."PRND21"].forEach((c, i) =>
          label(c, (i - 2.5) * 31, 111, 29, i ? "#d7c8b3" : "#ff9c49"),
        );
        g.strokeStyle = "#ff8a30";
        g.lineWidth = 4;
        g.strokeRect(-91, 91, 26, 37);
      }
    });
  }
  panel(warnings, "#101014", () => {
    const red = "#ff4325";
    g.strokeStyle = red;
    g.lineWidth = 8;
    g.strokeRect(11, 35, 96, 55);
    for (const x of [26, 76]) rect(x, 21, 14, 13, red);
    label("− +", 59, 63, 40, red);
    line(
      [
        [152, 40],
        [206, 40],
        [237, 21],
        [218, 81],
        [162, 81],
        [137, 42],
        [152, 40],
      ],
      red,
      8,
    );
    line(
      [
        [174, 39],
        [174, 22],
        [156, 22],
        [191, 22],
      ],
      red,
      7,
    );
    label("BRAKE", 310, 61, 35, red);
    label("ABS", 446, 61, 42, "#ffa030");
  });
  panel(badge, "#0e1013", () =>
    label("◀      ▰      ▶", 253, 65, 65, "#464941"),
  );
  panel(radio, "#202023", () => {
    rect(94, 23, 704, 34, "#050507");
    rect(99, 27, 694, 5, "#505051");
    for (let i = 0; i < 6; i++) {
      rect(76 + i * 129, 102, 122, 84, "#09090b");
      rect(80 + i * 129, 106, 114, 75, "#37373a");
      label(["1", "2", "3", "4", "5", "6"][i], 136 + i * 129, 145, 36);
    }
  });
  for (const offset of [0, 1])
    panel(
      [readout[0], readout[1] + offset * 206, ...readout.slice(2)],
      "#201509",
      () => {
        label(offset ? "3:15" : "8:01", 188, 69, 105, amber, "monospace");
      },
    );
  panel(station, "#201509", () => {
    label("FM1  96.3  ST", 300, 60, 60, amber, "monospace");
  });
  panel(climate, "#1a1b1f", () => {
    for (let i = 0; i < 3; i++) {
      const x = 153 + 300 * i;
      for (let j = 0; j < 30; j++) {
        g.save();
        g.translate(x, 153);
        g.rotate(2.34 + j * 0.16);
        rect(
          107,
          -4,
          22,
          8,
          i === 2 ? (j < 15 ? "#54affe" : "#ff5232") : "#bfb9ab",
        );
        g.restore();
      }
      label(["FAN", "A/C", "TEMP"][i], x, 250, 25);
    }
  });
  panel(shifter, "#17181a", () =>
    [..."PRND21"].forEach((v, i) =>
      label(v, 75, 34 + i * 70, 49, i ? "#e8e4d8" : amber),
    ),
  );
  panel(keyhole, "#242428", () =>
    ["LOCK", "ACC", "ON", "START"].forEach((v, i) => {
      const a = -1.13 + 0.751 * i;
      g.save();
      g.translate(200, 200);
      g.rotate(a);
      label(v, 0, -163, 25);
      g.restore();
    }),
  );
  panel(logo, "#302f32", () =>
    label("S R S    A I R B A G", 255, 74, 40, "#888685"),
  );
  panel(tag, "#a72f22", () =>
    label("HOME", 191, 65, 82, "#ffe1b3", "monospace"),
  );
  letters.forEach((r, i) =>
    panel(r, "#d7b789", () => label("EVIE"[i], 78, 81, 136, "#24130f")),
  );
  const t = new T.CanvasTexture(paper);
  t.anisotropy = 4;
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
// Window light, the instrument hood and light reflected by the dash are
// evaluated in cabin space. The same shader also follows the moving door.
function material(lightMaterial, power, origin, roof) {
  const m = new T.MeshBasicMaterial({ side: T.DoubleSide });
  m.defines = { KEEP_LIGHT: 1 };
  m.onBeforeCompile = (shader) => {
    lightMaterial(shader);
    Object.assign(shader.uniforms, {
      power,
      details: { value: atlas() },
      origin: { value: origin },
      immersion,
      shock,
      crossingLight,
      roof,
    });
    const vars = "varying vec4 surface;varying vec3 N;varying vec2 ink;\n";
    shader.vertexShader =
      "attribute vec4 trim;" +
      vars +
      shader.vertexShader.replace(
        "lot=p.xyz;",
        `
     lot=p.xyz;
     surface=trim;ink=uv;
     N=mat3(modelMatrix*instanceMatrix)*normal;
   `,
      );
    shader.fragmentShader =
      vars +
      `
     uniform vec3 origin;
     uniform vec4 power;
     uniform float immersion;
     uniform vec4 shock,crossingLight;
     uniform float roof;
     uniform sampler2D details;
     float grain(vec2 p){
       vec3 h=fract(vec3(p.xyx)*.1031);
       h+=dot(h,h.yzx+33.33);return fract((h.x+h.y)*h.z);
     }
   ` +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
     vec3 P=lot-origin;
     vec3 n=normalize(N);
     vec3 eye=normalize(cameraPosition-lot);
     if(dot(eye,n)<0.)n=-n;
     float kind=surface.a;
     vec3 c=surface.rgb;
     vec2 u=ink;
     if(kind>4.5 && kind<8.5){
       if(kind>7.5)u.y-=power.z*(206./1536.);
       c=texture2D(details,u).rgb;
     }
     float depth=smoothstep(.42,1.04,P.y);
     float windshield=max(dot(n,normalize(vec3(-.31,.86,-.58))),0.);
     float side=abs(n.x);
     float night=smoothstep(.09,.79,immersion);
     vec3 sky=mix(vec3(.93,.96,1.1),vec3(.29,.406,.383),night);
     vec3 diff=sky*(.21+.46*depth+.62*windshield+.28*side);
     float direct=max(0.,dot(n,normalize(vec3(-.77,.49,-.4))));
     // Sunlight from the passenger window. Leave the footwells in shadow.
     float sun=(1.-night)*smoothstep(.81,1.18,P.y-.44*P.x+.22*P.z);
     diff+=vec3(1.41,.91,.53)*sun*(.33+direct);
     float ao=.49+.51*smoothstep(.46,.82,P.y);
     ao*=1.-.25*smoothstep(1.2,1.54,P.y);
     vec3 ref=reflect(-eye,n);
     float fres=pow(1.-abs(dot(n,eye)),3.);
     vec3 tint=vec3(1.,.82,.6);
     float edge=smoothstep(.26,.79,ref.y);
     float strip=smoothstep(.74,.98,abs(ref.x))*(1.-smoothstep(.06,.23,abs(ref.y-.21)));
     float spec=pow(max(0.,dot(ref,normalize(vec3(-.51,.78,-.4)))),18.);
     float grit=grain(floor((P.xy+P.z*vec2(.67,.57))*714.));
     float sheen=.017+.064*fres;
     if(kind<.5){
       c*=.73+.35*grit;
       sheen=.026+.093*fres;
     }else if(kind<1.5){
       vec3 chrome=mix(vec3(.038,.031,.029),sky*.9,smoothstep(-.08,.16,ref.y));
       chrome+=tint*(.22+.4*sun)*strip;
       chrome*=.33+.67*smoothstep(.016,.11,abs(ref.y-.414));
       c*=chrome+.24;
       sheen=.1+.22*fres;
     }else if(kind<2.5){
       float v=P.y*500.+3.*sin(27.*P.x+18.*P.z)+1.65*sin(86.*P.y+8.*P.x);
       c*=.81+.135*sin(v)+.13*sin(1.98*v)+.165*grit;
       sheen=.04+.107*fres;
     }else if(kind<3.5){
       c*=.74+.42*grit+.063*sin((P.x+P.z+P.y)*650.);
       sheen=.006+.03*fres;
     }
     // Contact shade under the instrument brow and on the edges of the tunnel.
     ao*=1.-.48*smoothstep(.88,1.13,P.y)*(1.-smoothstep(.18,.26,abs(P.x-.41)))*(1.-smoothstep(-.34,-.26,P.z));
     ao*=.62+.38*smoothstep(.08,.36,abs(P.x)+max(0.,P.y-.76));
     vec3 lit=c*diff*ao+sky*sheen*(.125+.37*edge+.4*strip+.64*spec)*depth;
     if(kind>5.5){
       if(kind<6.5){
         float reflection=smoothstep(.088,.14,abs(eye.x+.23*eye.y));
         float glint=smoothstep(.16,.27,ref.y+ref.x*.23);
         lit=c*(vec3(.61,.59,.56)*(1.-night*.62)+tint*power.x*1.25)
             +sky*(.001+.018*reflection*glint);
       }
       else if(kind<7.5)lit=c*power.y*4.;
       else if(kind<8.5)lit=c*(power.x*2.5+.016);
       else lit=c*(.51+power.x*1.35);
     }
     vec3 dash=P-vec3(.41,1.023,-.318);
     lit+=vec3(.017,.004,.001)*power.x/(1.+110.*dot(dash,dash));
     if(shock.z>0. && kind<4.5){
       // A shaft of light reaches across the dash below the roof and visors.
       float beam=1.-smoothstep(1.267,1.339,P.y+.52*P.z-.21*P.x);
       float angle=max(0.,dot(n,normalize(vec3(-.31,.86,-.58))));
       lit+=shock.z*vec3(.51,.85,.89)*beam*depth*(.09+angle)*(c+.045+.24*fres);
     }
     if(crossingLight.w>0. && kind<5.5){
       // Moving reflections sweep from the hood to the rim, across the
       // dashboard and over the door upholstery as each row catches.
       float t=crossingLight.w;
       float edge=1.-smoothstep(1.25,1.46,P.y+.5*P.z);
       float streak=exp(-52.*pow(abs(P.z+.27*P.x+1.58-2.18*t),2.));
       vec2 hit=P.xz+ref.xz*(roof-P.y)/max(.025,ref.y);
       vec2 lamp=abs(mod(hit+2.,4.)-2.)-vec2(.88,.23);
       float shine=(1.-smoothstep(.0,.24,max(lamp.x,lamp.y)))*smoothstep(.14,.37,ref.y);
       lit+=vec3(.66,.91,.84)*t*depth*edge*((.92+3.8*streak)*(c+.024)*(.54+.46*abs(n.y))
         +shine*(kind>.5&&kind<1.5?.49:.044));
     }
     outgoingLight=lit;
     #include <opaque_fragment>
   `,
      );
  };
  return m;
}

function vent(b, x, y, z, w, h) {
  b.block([x, y, z], [w, h, 0.057], rubber, 0.011);
  b.block([x, y, z + 0.021], [w - 0.01, h - 0.011, 0.016], shadow, 0.005);
  for (const i of [-1, 0, 1])
    b.block(
      [x + i * w * 0.26, y, z + 0.03],
      [0.003, h - 0.016, 0.006],
      graphite,
    );
  for (let i = -2; i <= 2; i++) {
    b.block(
      [x, y + i * h * 0.157, z + 0.033],
      [w - 0.017, 0.005, 0.014],
      0x514f50,
      0.001,
      PLASTIC,
      [-0.28, 0, 0],
    );
  }
  b.block([x + 0.007, y, z + 0.045], [0.036, 0.013, 0.014], rubber, 0.003);
  b.block(
    [x + 0.007, y + 0.002, z + 0.052],
    [0.03, 0.004, 0.003],
    steel,
    0.001,
    METAL,
  );
}

function dashboard(b) {
  b.block([0, 0.819, -0.77], [1.637, 0.427, 0.679], graphite, 0.092, LEATHER);
  b.block([0, 0.99, -0.768], [1.62, 0.147, 0.597], 0x3b393b, 0.066, LEATHER);
  // Twin seams along the brow of the dash.
  for (const y of [1.014, 1.02])
    b.wire(
      [
        [-0.793, y, -0.504],
        [-0.64, y, -0.472],
        [-0.19, y, -0.472],
        [0.68, y, -0.472],
        [0.786, y, -0.495],
      ],
      0.0016,
      0x968577,
      CLOTH,
      23,
    );
  for (let i = 0; i < 27; i++)
    b.block([-0.667 + i * 0.05, 1.064, -0.911], [0.041, 0.003, 0.054], rubber);
  for (const s of both) {
    b.block(
      [0.419 * s, 0.94, -0.434],
      [0.754, 0.13, 0.062],
      0x7d4223,
      0.021,
      WOOD,
    );
    for (const y of [0.88, 1.001])
      b.block(
        [0.416 * s, y, -0.403],
        [0.758, 0.005, 0.007],
        champagne,
        0.002,
        METAL,
      );
    vent(b, s * 0.72, 0.979, -0.394, 0.135, 0.103);
  }
  b.block([-0.423, 0.759, -0.434], [0.473, 0.211, 0.052], shadow, 0.023);
  b.block(
    [-0.423, 0.759, -0.423],
    [0.464, 0.197, 0.052],
    0x66574f,
    0.021,
    LEATHER,
  );
  b.block([-0.423, 0.813, -0.394], [0.134, 0.029, 0.015], rubber, 0.005);
  b.block([-0.423, 0.819, -0.385], [0.109, 0.009, 0.011], steel, 0.004, METAL);
  b.block([-0.413, 0.945, -0.402], [0.11, 0.026, 0.009], 0x5d3b25, 0.003, WOOD);
  b.wire(
    [
      [-0.447, 0.949, -0.396],
      [-0.41, 0.941, -0.395],
      [-0.371, 0.956, -0.396],
    ],
    0.0018,
    champagne,
    METAL,
  );
  // Recessed gauges under a single arched hood with a projecting lip.
  b.block([0.41, 1.005, -0.52], [0.494, 0.292, 0.309], rubber, 0.068, LEATHER);
  b.block([0.41, 1.016, -0.399], [0.478, 0.248, 0.105], 0x101116, 0.053);
  const hood = [
    [0.166, 1.007, -0.331],
    [0.184, 1.096, -0.325],
    [0.232, 1.134, -0.321],
    [0.41, 1.153, -0.315],
    [0.591, 1.134, -0.321],
    [0.631, 1.094, -0.325],
    [0.654, 1.007, -0.331],
  ];
  for (let i = 0; i < 5; i++)
    b.wire(
      hood.map(([x, y, z]) => [x, y - 0.004 * i, z - 0.019 * i]),
      0.016,
      i === 0 ? 0x373537 : rubber,
      LEATHER,
      30,
    );
  b.wire(
    hood.map(([x, y, z]) => [x, y + 0.001, z + 0.015]),
    0.0022,
    0x837567,
    LEATHER,
    36,
  );
  for (const [x, y, r, reg] of [
    [0.326, 1.016, 0.075, tach],
    [0.494, 1.016, 0.075, speed],
    [0.208, 1.013, 0.034, temp],
    [0.612, 1.013, 0.034, fuel],
  ]) {
    b.disc([x, y, -0.341], r + 0.007, 0.023, shadow);
    b.print([x, y, -0.328], 2 * r, 2 * r, reg, GAUGE);
    b.rim([x, y, -0.326], r, 0.0047, 0x555359, PLASTIC);
    b.rim([x, y, -0.322], r + 0.0025, 0.0019, steel, METAL);
    b.rim([x, y, -0.321], r - 0.004, 0.001, 0x59575b, PLASTIC);
    if (r < 0.04) {
      b.wire(
        [
          [x, y, -0.322],
          [x + (x < 0.4 ? -0.018 : 0.014), y + 0.017, -0.322],
        ],
        0.0015,
        0xff5825,
        NEEDLE,
        2,
      );
      b.disc([x, y, -0.32], 0.004, 0.004, steel, METAL);
    }
  }
  b.print([0.41, 1.083, -0.317], 0.08, 0.02, warnings, LIGHT);
  b.print([0.41, 0.954, -0.318], 0.044, 0.013, badge, GAUGE);
  // Center stack, recessed radio and rotary climate controls.
  b.block([-0.008, 0.824, -0.396], [0.346, 0.477, 0.161], 0x202127, 0.035);
  b.block([-0.008, 0.841, -0.324], [0.324, 0.411, 0.027], 0x4b4949, 0.014);
  for (const s of both) {
    vent(b, -0.008 + s * 0.086, 0.99, -0.337, 0.136, 0.103);
    b.block(
      [-0.008 + s * 0.16, 0.84, -0.314],
      [0.006, 0.383, 0.008],
      champagne,
      0.002,
      METAL,
    );
  }
  b.block([-0.008, 0.994, -0.292], [0.031, 0.053, 0.019], 0x952a1d, 0.006);
  b.wire(
    [
      [-0.019, 0.99, -0.28],
      [-0.008, 1.008, -0.28],
      [0.003, 0.99, -0.28],
      [-0.019, 0.99, -0.28],
    ],
    0.0013,
    0xffd0b2,
    PLASTIC,
    5,
  );
  b.block([-0.008, 0.866, -0.313], [0.301, 0.137, 0.042], rubber, 0.011);
  b.print([-0.008, 0.902, -0.289], 0.198, 0.043, station, GAUGE);
  // The clock is high enough to read over the driver's wrist.
  b.block(
    [-0.036, 1.063, -0.59],
    [0.232, 0.107, 0.19],
    0x302d2c,
    0.038,
    LEATHER,
  );
  b.block([-0.036, 1.076, -0.497], [0.18, 0.065, 0.033], rubber, 0.014);
  b.print([-0.043, 1.076, -0.479], 0.135, 0.049, readout, SCREEN);
  for (const h of [1.066, 1.087])
    b.disc(
      [0.038, h, -0.481],
      0.006,
      0.008,
      graphite,
      PLASTIC,
      [pi / 2, 0, 0],
      12,
    );
  b.print([-0.008, 0.837, -0.288], 0.269, 0.063, radio);
  for (const s of both) {
    const x = -0.008 + s * 0.123;
    b.disc([x, 0.901, -0.286], 0.023, 0.021, steel, METAL);
    b.disc([x, 0.901, -0.278], 0.02, 0.019, graphite);
    b.block([x, 0.914, -0.267], [0.003, 0.009, 0.003], 0xe8e1c5);
  }
  b.print([-0.008, 0.742, -0.291], 0.303, 0.098, climate);
  for (const i of [-1, 0, 1]) {
    const x = -0.008 + i * 0.1;
    b.disc([x, 0.74, -0.28], 0.031, 0.026, steel, METAL);
    b.disc([x, 0.74, -0.273], 0.028, 0.028, 0x2a2a2c);
    b.disc([x, 0.74, -0.258], 0.022, 0.004, rubber);
    b.block(
      [x + i * 0.009, 0.756, -0.254],
      [0.004, 0.015, 0.003],
      0xffdfa8,
      0.001,
      PLASTIC,
      [0, 0, -i * 0.49],
    );
  }
  b.block([-0.008, 0.665, -0.307], [0.304, 0.054, 0.069], rubber, 0.01);
  b.block([-0.013, 0.666, -0.272], [0.224, 0.037, 0.006], shadow, 0.003);
  b.disc([0.123, 0.666, -0.266], 0.018, 0.02, steel, METAL);
  b.disc([0.123, 0.666, -0.257], 0.015, 0.019, rubber);
}
const hub = [0.41, 0.992, -0.128],
  rake = -0.354,
  radius = 0.191;
function steering(b) {
  b.rim([0, 0, 0], radius, 0.021, 0x353336, LEATHER, [], 88);
  b.rim([0, 0, 0.006], radius - 0.019, 0.0019, 0x94816c, CLOTH, [], 90);
  // Thread across the inside seam and two leather joins.
  for (let j = 0; j < 94; j++) {
    const a = (j * tau) / 94;
    b.block(
      [0.174 * cos(a), 0.174 * sin(a), 0.013],
      [0.006, 0.0015, 0.0016],
      0xb2967d,
      0,
      CLOTH,
      [0, 0, a + 0.42],
    );
  }
  for (const s of both) {
    for (const k of [-1, 1]) {
      const a = k * 0.86;
      b.disc(
        [s * radius * cos(a), radius * sin(a), 0],
        0.0218,
        0.004,
        0x151619,
        PLASTIC,
        [0, 0, s * a],
        22,
      );
    }
    b.block(
      [s * 0.126, -0.013, 0.004],
      [0.147, 0.055, 0.04],
      0x373537,
      0.019,
      LEATHER,
      [0, 0, s * 0.16],
    );
    b.block(
      [s * 0.129, -0.033, 0.023],
      [0.104, 0.009, 0.008],
      steel,
      0.004,
      METAL,
      [0, 0, s * 0.18],
    );
    b.block(
      [s * 0.132, -0.008, 0.025],
      [0.066, 0.03, 0.01],
      rubber,
      0.004,
      PLASTIC,
      [0, 0, s * 0.16],
    );
    for (const k of [-1, 1]) {
      b.block(
        [s * 0.132 + k * 0.016, -0.007 + s * k * 0.003, 0.031],
        [0.028, 0.021, 0.005],
        0x39383b,
        0.002,
      );
      b.block(
        [s * 0.132 + k * 0.016, -0.006 + s * k * 0.003, 0.034],
        [0.01, 0.002, 0.001],
        0xe9e3d8,
      );
      if (k === s)
        b.block(
          [s * 0.132 + k * 0.016, -0.006 + s * k * 0.003, 0.034],
          [0.002, 0.01, 0.001],
          0xe9e3d8,
        );
    }
    b.block(
      [s * 0.039, -0.125, 0.003],
      [0.037, 0.13, 0.034],
      graphite,
      0.015,
      LEATHER,
      [0, 0, -s * 0.3],
    );
    b.block(
      [s * 0.039, -0.124, 0.021],
      [0.015, 0.104, 0.006],
      0x9a9996,
      0.002,
      METAL,
      [0, 0, -s * 0.3],
    );
  }
  b.block([0, -0.029, 0.009], [0.216, 0.154, 0.066], rubber, 0.044, LEATHER);
  b.block([0, -0.029, 0.024], [0.208, 0.147, 0.061], 0x414043, 0.042, LEATHER);
  b.disc([0, -0.016, 0.056], 0.034, 0.006, 0x19191d);
  b.rim([0, -0.016, 0.061], 0.029, 0.0026, champagne, METAL);
  // An original chrome chevron on a recessed enamel badge.
  for (const s of both)
    b.wire(
      [
        [0, -0.031, 0.063],
        [s * 0.019, -0.006, 0.063],
        [s * 0.007, -0.008, 0.063],
        [0, -0.019, 0.063],
      ],
      0.0024,
      steel,
      METAL,
      6,
    );
  b.print([0, -0.069, 0.055], 0.065, 0.015, logo);
}
function controls(b) {
  b.block(
    [0.41, 0.914, -0.25],
    [0.149, 0.11, 0.238],
    0x252325,
    0.04,
    LEATHER,
    [-0.42, 0, 0],
  );
  for (const s of both) {
    b.wire(
      [
        [0.41, 0.927, -0.258],
        [0.41 + s * 0.131, 0.948, -0.236],
        [0.41 + s * 0.216, 0.96, -0.206],
      ],
      0.011,
      rubber,
    );
    b.disc([0.41 + s * 0.214, 0.955, -0.21], 0.019, 0.075, graphite, PLASTIC, [
      0,
      0,
      pi / 2,
    ]);
    for (let i = 0; i < 3; i++)
      b.disc(
        [0.41 + s * (0.211 + i * 0.011), 0.955, -0.21],
        0.0196,
        0.002,
        i === 0 ? steel : rubber,
        PLASTIC,
        [0, 0, pi / 2],
      );
  }
  b.block([0.661, 0.874, -0.275], [0.114, 0.112, 0.284], rubber, 0.023);
  b.disc([0.661, 0.874, -0.132], 0.054, 0.023, steel, METAL);
  b.print([0.661, 0.874, -0.119], 0.092, 0.092, keyhole);
  b.rim([0.661, 0.874, -0.119], 0.048, 0.003, champagne, METAL);
  b.disc([0.661, 0.874, -0.117], 0.029, 0.012, steel, METAL);
  b.disc([0.661, 0.874, -0.109], 0.02, 0.006, 0x888787, METAL);
  b.block([0.661, 0.874, -0.105], [0.008, 0.026, 0.003], shadow);
  // Handbrake, shifter with a gated slot and a ribbed rubber tray.
  b.block([0, 0.554, 0.045], [0.266, 0.224, 0.681], graphite, 0.04, LEATHER);
  b.block([0, 0.654, -0.092], [0.249, 0.045, 0.343], 0x814827, 0.018, WOOD);
  b.block([0, 0.673, -0.099], [0.188, 0.016, 0.238], steel, 0.007, METAL);
  b.block([0, 0.682, -0.099], [0.175, 0.01, 0.225], rubber, 0.004);
  b.block([0.008, 0.687, -0.105], [0.034, 0.006, 0.199], shadow, 0.002);
  b.print([0.059, 0.69, -0.1], 0.046, 0.192, shifter, PRINT, [-pi / 2, 0, 0]);
  b.disc([0.01, 0.741, -0.178], 0.014, 0.13, steel, METAL, [0, 0, 0]);
  b.block(
    [0.01, 0.82, -0.179],
    [0.072, 0.091, 0.092],
    0x2a2727,
    0.031,
    LEATHER,
  );
  b.block([0.01, 0.852, -0.179], [0.069, 0.026, 0.078], 0x934f2d, 0.012, WOOD);
  b.block([0.01, 0.814, -0.133], [0.049, 0.029, 0.012], steel, 0.006, METAL);
  b.block([0, 0.689, 0.294], [0.246, 0.119, 0.297], hide, 0.044, LEATHER);
  b.wire(
    [
      [0.112, 0.61, 0.297],
      [0.126, 0.672, 0.091],
      [0.125, 0.727, -0.021],
    ],
    0.018,
    rubber,
  );
  b.disc([0.125, 0.727, -0.024], 0.011, 0.022, steel, METAL);
  for (const i of [-1, 0, 1, 2, 3])
    b.block([-0.021, 0.665, 0.095 + i * 0.012], [0.142, 0.007, 0.005], rubber);
  for (const [x, w] of [
    [0.384, 0.099],
    [0.526, 0.044],
  ]) {
    b.block(
      [x, 0.542, -0.589],
      [w, 0.075, 0.039],
      rubber,
      0.008,
      PLASTIC,
      [-0.47, 0, 0],
    );
    for (let i = -2; i <= 2; i++)
      b.block(
        [x, 0.551 + i * 0.011, -0.569 - i * 0.005],
        [w - 0.012, 0.003, 0.005],
        graphite,
      );
  }
}
function upholstery(b) {
  b.block([0, 0.375, 0.32], [1.7, 0.154, 2.42], rubber, 0, CLOTH);
  b.block([0, 1.523, 0.246], [1.484, 0.034, 1.38], 0x67615d, 0.014, CLOTH);
  b.block([0, 0.862, 1.185], [1.601, 0.51, 0.287], hide, 0.079, LEATHER);
  // Rear parcel shelf, high brake light and speaker grilles.
  b.block([0, 1.046, 1.422], [1.571, 0.069, 0.534], 0x413c38, 0.019, CLOTH);
  b.block([0, 1.106, 1.512], [0.334, 0.062, 0.101], graphite, 0.023);
  b.block([0, 1.107, 1.565], [0.292, 0.031, 0.011], 0x731b17, 0.004);
  b.block([0, 0.853, 1.027], [0.259, 0.364, 0.101], 0x584b43, 0.033, LEATHER);
  for (const s of both) {
    b.disc(
      [s * 0.486, 1.082, 1.47],
      0.085,
      0.009,
      rubber,
      PLASTIC,
      [0, 0, 0],
      20,
    );
    for (let i = -4; i <= 4; i++)
      b.block(
        [s * 0.486, 1.088, 1.47 + i * 0.014],
        [0.143 - 0.003 * i * i, 0.003, 0.007],
        graphite,
      );
    b.block(
      [s * 0.411, 0.878, 1.035],
      [0.534, 0.4, 0.099],
      saddle,
      0.047,
      CLOTH,
    );
    for (let j = 0; j < 5; j++)
      b.block(
        [s * 0.411, 0.757 + j * 0.058, 0.985],
        [0.436, 0.004, 0.004],
        hide,
      );
    b.wire(
      [
        [s * 0.677, 1.09, 1.027],
        [s * 0.49, 0.912, 0.97],
        [s * 0.235, 0.686, 0.957],
      ],
      0.017,
      rubber,
      CLOTH,
    );
  }
  b.block([0, 0.603, 0.947], [1.58, 0.167, 0.534], hide, 0.071, CLOTH);
  for (const s of both) {
    const x = s * 0.417;
    b.block([x, 0.555, 0.343], [0.543, 0.189, 0.587], 0x4f4340, 0.062, LEATHER);
    b.block([x, 0.632, 0.314], [0.397, 0.091, 0.528], saddle, 0.036, CLOTH);
    b.block(
      [x, 0.894, 0.613],
      [0.521, 0.579, 0.164],
      hide,
      0.065,
      LEATHER,
      [0.166, 0, 0],
    );
    b.block(
      [x, 0.902, 0.525],
      [0.391, 0.508, 0.105],
      saddle,
      0.049,
      CLOTH,
      [0.166, 0, 0],
    );
    for (let i = -3; i <= 3; i++) {
      const z = 0.302 + i * 0.061;
      b.block([x, 0.678, z], [0.348, 0.002, 0.003], 0x564538);
      b.block(
        [x, 0.921 + i * 0.057, 0.474 + i * 0.0095],
        [0.356, 0.003, 0.006],
        0x5b493b,
      );
    }
    for (const k of both) {
      b.block(
        [x + k * 0.236, 0.911, 0.492],
        [0.122, 0.56, 0.209],
        0x67554e,
        0.058,
        LEATHER,
        [0.179, 0, k * 0.03],
      );
      b.block(
        [x + k * 0.231, 0.634, 0.328],
        [0.113, 0.126, 0.576],
        0x67554e,
        0.049,
        LEATHER,
      );
      b.wire(
        [
          [x + k * 0.196, 0.708, 0.387],
          [x + k * 0.198, 0.931, 0.419],
          [x + k * 0.183, 1.15, 0.47],
        ],
        0.002,
        thread,
        CLOTH,
      );
      b.wire(
        [
          [x + k * 0.196, 0.676, 0.063],
          [x + k * 0.195, 0.684, 0.32],
          [x + k * 0.196, 0.676, 0.513],
        ],
        0.002,
        thread,
        CLOTH,
      );
      b.disc(
        [x + k * 0.097, 1.212, 0.64],
        0.009,
        0.129,
        steel,
        METAL,
        [0, 0, 0],
        12,
      );
    }
    b.block([x, 1.322, 0.657], [0.347, 0.212, 0.18], 0x574b46, 0.065, LEATHER);
    b.block([x, 1.126, 1.23], [0.345, 0.219, 0.164], hide, 0.056, LEATHER);
    b.block([s * 0.145, 0.699, 0.359], [0.045, 0.109, 0.064], rubber, 0.009);
    b.block([s * 0.145, 0.753, 0.359], [0.039, 0.02, 0.05], 0xa92718, 0.005);
    b.block(
      [s * 0.781, 1.117, 0.506],
      [0.071, 0.818, 0.109],
      graphite,
      0.024,
      CLOTH,
      [0, 0, s * 0.18],
    );
    b.block([s * 0.731, 1.329, 0.503], [0.084, 0.08, 0.061], rubber, 0.017);
    b.block(
      [s * 0.708, 0.985, 0.507],
      [0.016, 0.706, 0.052],
      rubber,
      0.004,
      CLOTH,
    );
    b.block(
      [s * 0.402, 1.481, -0.259],
      [0.535, 0.045, 0.241],
      0x736e67,
      0.02,
      CLOTH,
    );
    b.block([s * 0.402, 1.459, -0.263], [0.258, 0.008, 0.143], 0x574f4b, 0.004);
    b.wire(
      [
        [s * 0.825, 0.973, -0.87],
        [s * 0.76, 1.27, -0.581],
        [s * 0.713, 1.52, -0.353],
      ],
      0.044,
      0x645d56,
      CLOTH,
      8,
    );
    b.block([s * 0.812, 0.722, -0.886], [0.107, 0.541, 0.266], graphite, 0.03);
    // Windshield wipers.
    b.block([s * 0.381, 1.027, -1.029], [0.607, 0.015, 0.024], rubber, 0.006);
    b.wire(
      [
        [s * 0.381 + 0.227, 1.01, -1.04],
        [s * 0.381 + 0.118, 1.029, -1.013],
        [s * 0.381, 1.025, -1.018],
      ],
      0.006,
      shadow,
    );
  }
}
function lining(b, s) {
  b.block(
    [s * 0.822, 0.724, -0.196],
    [0.152, 0.516, 1.322],
    0x3c3737,
    0.037,
    LEATHER,
  );
  b.block(
    [s * 0.811, 0.949, -0.201],
    [0.154, 0.077, 1.305],
    0x3c3739,
    0.028,
    LEATHER,
  );
  b.block(
    [s * 0.743, 0.892, -0.171],
    [0.031, 0.051, 1.212],
    0x854e2c,
    0.013,
    WOOD,
  );
  b.block(
    [s * 0.728, 0.918, -0.171],
    [0.005, 0.005, 1.198],
    champagne,
    0.002,
    METAL,
  );
  b.block(
    [s * 0.748, 0.813, -0.177],
    [0.044, 0.118, 1.199],
    0x766157,
    0.018,
    CLOTH,
  );
  b.block([s * 0.735, 0.847, 0.164], [0.067, 0.107, 0.279], rubber, 0.03);
  b.block([s * 0.698, 0.848, 0.167], [0.018, 0.082, 0.222], shadow, 0.009);
  b.wire(
    [
      [s * 0.695, 0.845, 0.252],
      [s * 0.674, 0.856, 0.224],
      [s * 0.671, 0.863, 0.143],
      [s * 0.681, 0.863, 0.096],
    ],
    0.013,
    steel,
    METAL,
  );
  b.block([s * 0.687, 0.871, 0.264], [0.018, 0.019, 0.044], 0x8c2419, 0.004);
  b.block(
    [s * 0.705, 0.691, -0.039],
    [0.141, 0.114, 0.839],
    0x4b3e38,
    0.041,
    LEATHER,
  );
  b.block([s * 0.671, 0.735, -0.225], [0.095, 0.027, 0.241], rubber, 0.009);
  for (const k of both)
    for (const j of both) {
      b.block(
        [s * (0.671 + k * 0.021), 0.75, -0.225 + j * 0.044],
        [0.036, 0.012, 0.064],
        graphite,
        0.004,
        PLASTIC,
        [0.108, 0, 0],
      );
      b.block(
        [s * (0.671 + k * 0.021), 0.758, -0.238 + j * 0.044],
        [0.016, 0.003, 0.011],
        0xc0beb8,
      );
    }
  b.wire(
    [
      [s * 0.66, 0.724, 0.221],
      [s * 0.665, 0.739, 0.081],
      [s * 0.674, 0.739, -0.081],
    ],
    0.002,
    thread,
  );
  b.block([s * 0.717, 0.567, 0.009], [0.069, 0.101, 0.68], rubber, 0.023);
  b.disc([s * 0.732, 0.599, -0.502], 0.096, 0.027, shadow, PLASTIC, [
    0,
    0,
    pi / 2,
  ]);
  b.rim([s * 0.716, 0.599, -0.502], 0.089, 0.004, graphite, PLASTIC, [
    0,
    pi / 2,
    0,
  ]);
  for (let i = -7; i <= 7; i++)
    b.block(
      [s * 0.716, 0.599 + i * 0.01, -0.502],
      [0.004, 0.004, 0.16 * Math.sqrt(1 - (i * i) / 72)],
      graphite,
    );
}
function knees(b) {
  for (const s of both) {
    const x = 0.408 + s * 0.143;
    b.block([x, 0.748, 0.232], [0.202, 0.203, 0.526], 0x353942, 0.09, CLOTH, [
      0.106,
      -s * 0.165,
      0,
    ]);
    b.block(
      [x + s * 0.039, 0.627, -0.012],
      [0.172, 0.387, 0.194],
      0x30343d,
      0.081,
      CLOTH,
      [0.397, 0, 0],
    );
    b.block(
      [x + s * 0.038, 0.492, -0.217],
      [0.123, 0.088, 0.255],
      0x302929,
      0.034,
      LEATHER,
    );
    b.wire(
      [
        [x + s * 0.081, 0.8, -0.004],
        [x + s * 0.059, 0.822, 0.133],
        [x + s * 0.027, 0.806, 0.339],
      ],
      0.0019,
      0x807564,
      CLOTH,
    );
  }
}
// One compression stroke per beat. The battery loses speed as the key is held.
export function starterBeat(t) {
  const travel = t - 0.13;
  return travel * (8.1 - 2 * travel);
}
// A single short stroke, re-pitched on each compression. No looping engine.
export function starterMotor(audio, master) {
  const buffer = audio.createBuffer(
    1,
    Math.ceil(0.236 * audio.sampleRate),
    audio.sampleRate,
  );
  const samples = buffer.getChannelData(0);
  let grit = 0,
    phase = 0;
  for (let i = 0; i < samples.length; i++) {
    const t = i / audio.sampleRate,
      u = i / samples.length;
    const envelope = Math.min(1, t * 76) * Math.min(1, (1 - u) * 10);
    const rush = Math.sin(pi * u);
    phase += (tau * (71 + 35 * rush - 15 * u)) / audio.sampleRate;
    grit += 0.31 * (Math.random() * 2 - 1 - grit);
    const motor =
      0.058 * sin(phase * 4.07) + 0.026 * sin(phase * 7.6) + 0.22 * grit;
    const compression =
      (0.28 * sin(phase * 0.74) +
        0.13 * sin(phase * 1.48) +
        0.11 * sin(phase * 2.22)) *
      Math.exp(-13 * t);
    samples[i] = envelope * (compression + (0.42 + 0.55 * rush) * motor);
  }
  let gate;
  function stop() {
    if (gate) gate.gain.setTargetAtTime(0, audio.currentTime, 0.014);
    gate = null;
  }
  function play(t) {
    const source = audio.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = 1 - (4 * (t - 0.13)) / 8.1;
    if (!gate) {
      gate = audio.createGain();
      gate.connect(master);
    }
    source.connect(gate);
    source.start();
  }
  return { play, stop };
}
export function cockpit({
  part,
  prop,
  shapes,
  mats,
  lightMaterial,
  driverDoor,
  origin,
  roof,
}) {
  const power = { value: new T.Vector4(0, 0, 0, 0) };
  mats.upholstery = material(lightMaterial, power, origin, roof);
  function make(name, p, draw, parent) {
    const b = new Trim();
    draw(b);
    shapes[name] = b.geometry();
    return prop(
      ...p,
      () => part(0, 0, 0, 1, 1, 1, 0xffffff, "upholstery", name),
      parent,
    );
  }
  let hanger;
  const cabin = make("cockpit", origin.toArray(), (b) => {
    upholstery(b);
    hanger = mount(b);
    dashboard(b);
    controls(b);
    lining(b, -1);
  });
  const right = make(
    "lining",
    [-0.91, -0.55, 0.91],
    (b) => lining(b, 1),
    driverDoor,
  );
  const wheel = make("leatherRim", hub, steering, cabin);
  wheel.rotation.x = rake;
  const hand = wheel.localToWorld(V(radius * cos(2.51), radius * sin(2.51), 0));
  const lap = make("trousers", [0, 0, 0], knees, cabin);
  const needles = both.map((s) =>
    make(
      "needle" + s,
      [0.41 + s * 0.084, 1.016, -0.32],
      (b) => {
        b.block([0.023, 0, 0], [0.08, 0.0036, 0.002], 0xff5928, 0.0007, NEEDLE);
        b.disc([0, 0, 0.002], 0.008, 0.006, graphite);
        b.disc([0, 0, 0.006], 0.004, 0.002, steel, METAL);
      },
      cabin,
    ),
  );
  const socket = V(0.661, 0.874, -0.11);
  const key = make(
    "key",
    socket.toArray(),
    (b) => {
      b.block([0, 0, -0.007], [0.006, 0.018, 0.054], champagne, 0.001, METAL);
      for (let j = 0; j < 4; j++)
        b.block(
          [0, 0.009, -0.027 + j * 0.008],
          [0.005, 0.005, 0.005],
          champagne,
          0,
          METAL,
          [0.75, 0, 0],
        );
      b.block([0, 0, 0.037], [0.018, 0.049, 0.051], 0x2c2a2b, 0.008);
      b.block([0, 0, 0.041], [0.021, 0.037, 0.033], rubber, 0.006);
      b.disc(
        [0, -0.011, 0.056],
        0.006,
        0.019,
        steel,
        METAL,
        [0, 0, pi / 2],
        16,
      );
    },
    cabin,
  );
  const ring = make(
    "fob",
    [0, -0.011, 0.056],
    (b) => {
      b.rim([0, -0.024, 0], 0.023, 0.0024, champagne);
      b.rim([0, -0.047, 0], 0.006, 0.0019, steel, METAL, [0, pi / 2, 0], 16);
      b.block([0, -0.086, 0], [0.041, 0.071, 0.008], 0x9b2318, 0.004, LEATHER);
      b.print([0, -0.084, 0.0046], 0.031, 0.011, tag);
      b.disc([0, -0.058, 0.004], 0.003, 0.003, champagne, METAL);
    },
    key,
  );
  // A beaded keepsake hung by its cord, hinged at the rear-view mirror.
  const charm = make(
    "beads",
    hanger,
    (b) => {
      for (const s of both)
        b.wire(
          [
            [0.012 * s, 0.024, -0.011],
            [s * 0.05, -0.101, 0.012],
            [s * 0.041, -0.132, 0.016],
            [0, -0.145, 0.018],
          ],
          0.0024,
          0x6d3932,
        );
      for (const s of both) {
        b.disc(
          [0.046 * s, -0.118, 0.013],
          0.008,
          0.014,
          0xa82b1f,
          LEATHER,
          [0, 0, 0],
          14,
        );
        b.disc(
          [0.041 * s, -0.132, 0.016],
          0.006,
          0.009,
          champagne,
          METAL,
          [0, 0, 0],
          12,
        );
      }
      for (let j = 0; j < 4; j++) {
        const x = (j - 1.5) * 0.024,
          y = -0.149 + 0.004 * Math.abs(j - 1.5);
        b.block([x, y, 0.017], [0.023, 0.024, 0.018], 0xd5b887, 0.004);
        b.print([x, y, 0.0264], 0.022, 0.023, letters[j]);
      }
      b.rim([0, -0.161, 0.017], 0.008, 0.0015, champagne);
      for (const s of both)
        b.block(
          [s * 0.006, -0.183, 0.019],
          [0.021, 0.032, 0.014],
          0xcf3421,
          0.007,
          PLASTIC,
          [0, 0, -s * 0.69],
        );
    },
    cabin,
  );
  // Lift the key from the lap, align the blade, then slide straight in.
  // The hand uses this same moving anchor going in and coming back out.
  function insertKey(amount) {
    key.visible = amount > 0;
    const lift = T.MathUtils.smoothstep(amount, 0, 0.58);
    key.position.copy(socket);
    key.position.x -= 0.07 * (1 - lift);
    key.position.y -= 0.18 * (1 - lift);
    key.position.z += 0.22 * (1 - amount);
    key.rotation.x = 0.38 * (1 - lift);
  }
  charm.scale.setScalar(0.88);
  cache.clear();
  let sway = 0,
    velocity = 0,
    tilt = 0,
    speed = 0,
    rev = 0,
    elapsed = 0;
  function reset() {
    sway = velocity = tilt = speed = rev = elapsed = 0;
    power.value.set(0, 0, 0, 0);
    ring.rotation.set(0, 0, 0);
    key.rotation.z = 0;
    insertKey(0);
    lap.visible = false;
    needles.forEach((n) => (n.rotation.z = -2.41));
    charm.rotation.z = 0;
  }
  reset();
  function doorShut() {
    velocity = -1.11;
    speed = 3.4;
  }
  function tick(dt, camera, seated, crank, failed, enclosed) {
    const near = !enclosed && camera.distanceToSquared(origin) < 32 * 32;
    cabin.visible = right.visible = near;
    lap.visible = seated > 0.52;
    lap.position.y = -0.43 * (1 - T.MathUtils.smoothstep(seated, 0.52, 1));
    if (!near) return;
    elapsed += dt;
    const load =
      T.MathUtils.smoothstep(crank, 0.085, 0.21) *
      (1 - T.MathUtils.smoothstep(crank, 0.86, 1));
    const pulse = (0.5 + 0.5 * cos(tau * starterBeat(crank))) * load;
    const volts = T.MathUtils.smoothstep(crank, 0, 0.061);
    const backlight = failed ? 0.49 : 0.36;
    power.value.set(
      backlight + volts * (0.68 - 0.54 * pulse),
      volts * (0.93 - 0.65 * pulse),
      failed ? 1 : 0,
      0,
    );
    rev += (load * (0.27 + 0.18 * pulse) - rev) * (1 - Math.exp(-dt * 16));
    needles[0].rotation.z = -2.41 - (4.6 * rev) / 8;
    // Integrate two different pendulums with short steps on slower phones.
    for (let t = dt; t > 0; t -= 0.012) {
      const d = Math.min(t, 0.012);
      velocity +=
        d *
        (-56 * sway -
          2.05 * velocity +
          load * 2.2 * sin(tau * starterBeat(crank)));
      sway += velocity * d;
      speed +=
        d *
        (-136 * tilt -
          3.85 * speed +
          load * 21 * sin(tau * starterBeat(crank)));
      tilt += speed * d;
    }
    charm.rotation.z = sway + 0.01 * sin(elapsed * 1.8);
    ring.rotation.set(0, -0.39, tilt - key.rotation.z, "ZYX");
  }
  return {
    key,
    hand,
    tick,
    reset,
    doorShut,
    tremor() {
      velocity += 0.79;
      speed += 1.6;
    },
    insertKey,
    cabin,
    barrel: socket.clone().add(origin),
  };
}
