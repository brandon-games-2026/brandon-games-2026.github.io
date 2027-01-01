import * as T from "./three.js";
import { RoundedBoxGeometry } from "./RoundedBoxGeometry.js";
import { schoolBag } from "./home.js?v=25";

export const PI = Math.PI,
  half = PI / 2;
export function rand(seed) {
  return () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}
const sheet = () =>
  typeof document === "undefined"
    ? new OffscreenCanvas(1, 1)
    : document.createElement("canvas");

// OffscreenCanvas is optional. Any missing sheets are made synchronously
// from the same signature and address before the front door opens.
export function prepareDrawings(address, signature, renderer) {
  const maps = [];
  let worker,
    stopped = false;
  function stop() {
    stopped = true;
    worker?.terminate();
    worker = null;
  }
  async function start() {
    if (typeof OffscreenCanvas === "undefined" || typeof Worker === "undefined")
      return;
    try {
      const stamp = signature ? await createImageBitmap(signature) : null;
      if (stopped) {
        stamp?.close();
        return;
      }
      worker = new Worker(new URL("./ward-drawings.js?v=43", import.meta.url), {
        type: "module",
      });
      worker.onerror = (e) => {
        e.preventDefault();
        stop();
      };
      worker.onmessage = ({ data: { side, bitmap, fallback } }) => {
        if (stopped || fallback) {
          bitmap?.close();
          stop();
          return;
        }
        // Copy to a canvas to preserve consistent WebGL Y orientation on Safari.
        const map = paint(bitmap.width, bitmap.height, (c) =>
          c.drawImage(bitmap, 0, 0),
        );
        bitmap.close();
        maps[side] = map;
        renderer.initTexture(map);
        if (side === 3) stop();
      };
      worker.postMessage({ address, signature: stamp }, stamp ? [stamp] : []);
    } catch {
      stop();
    }
  }
  start();
  return () => {
    stop();
    return maps;
  };
}
export function paint(w, h, draw) {
  const c = sheet();
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}
// Reuse a small grain tile. Reading all four wall canvases back from
// the GPU at a doorway used to stall the very frame that opened it.
let grainTile;
function patina(c, w, h, strength = 0.095, mask = false) {
  if (!grainTile) {
    grainTile = sheet();
    grainTile.width = grainTile.height = 128;
    const g = grainTile.getContext("2d"),
      data = g.createImageData(128, 128),
      r = rand(57);
    for (let i = 0; i < data.data.length; i += 4) {
      const v = r() * 255;
      data.data[i] = data.data[i + 1] = data.data[i + 2] = v;
      data.data[i + 3] = v;
    }
    g.putImageData(data, 0, 0);
  }
  c.save();
  c.globalAlpha = strength;
  c.globalCompositeOperation = mask ? "destination-out" : "source-atop";
  c.fillStyle = c.createPattern(grainTile, "repeat");
  c.fillRect(0, 0, w, h);
  c.restore();
}
function wash(c, w, h, r) {
  for (let i = 0; i < 120; i++) {
    const x = r() * w,
      y = r() * h;
    const g = c.createRadialGradient(x, y, 0, x, y, r() * w * 0.13 + 1);
    g.addColorStop(0, "#56431f0c");
    g.addColorStop(1, "#56431f00");
    c.fillStyle = g;
    c.fillRect(x - w * 0.14, y - w * 0.14, w * 0.28, w * 0.28);
  }
  patina(c, w, h, 0.061);
}
export function fabric() {
  return paint(256, 256, (c, w, h) => {
    c.fillStyle = "#eadfc8";
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < w; i += 3) {
      c.fillStyle = "#7d674721";
      c.fillRect(0, i, w, 1);
      c.fillStyle = "#fff9ce65";
      c.fillRect(i, 0, 1, h);
    }
    patina(c, w, h, 0.16);
  });
}
function cushion() {
  return paint(512, 512, (c, w, h) => {
    const r = rand(60);
    c.fillStyle = "#fffef8";
    c.fillRect(0, 0, w, h);
    for (let n = 0; n < 4; n++) {
      const g = c.createLinearGradient(0, 0, 0, 124);
      for (const [x, col] of [
        [0, "#484438f3"],
        [0.046, "#897f68bc"],
        [0.08, "#fff9e541"],
        [0.12, "#83796661"],
        [0.36, "#99948625"],
        [1, "#847c6e00"],
      ])
        g.addColorStop(x, col);
      c.fillStyle = g;
      c.fillRect(0, 0, w, 124);
      c.strokeStyle = "#817664aa";
      c.setLineDash([4, 3]);
      c.lineWidth = 1.3;
      c.strokeRect(11, 11, w - 22, h - 22);
      c.setLineDash([]);
      for (let j = 0; j < 73; j++) {
        const a = r() * w,
          l = 9 + r() ** 3 * 57;
        c.fillStyle = "#493a2420";
        c.beginPath();
        c.moveTo(a, 4);
        c.lineTo(a + 4, 4);
        c.lineTo(a + (r() - 0.5) * 26, l);
        c.fill();
      }
      c.translate(w, 0);
      c.rotate(half);
    }
    for (const [x, y] of [
      [33, 33],
      [w - 33, 33],
      [33, h - 33],
      [w - 33, h - 33],
    ]) {
      const g = c.createRadialGradient(x, y, 0, x, y, 37);
      for (const [a, col] of [
        [0, "#d0c8ae"],
        [0.1, "#dfdac4"],
        [0.14, "#6f6653"],
        [0.42, "#887f6953"],
        [1, "#887f6900"],
      ])
        g.addColorStop(a, col);
      c.fillStyle = g;
      c.fillRect(x - 38, y - 38, 76, 76);
    }
    wash(c, w, h, r);
  });
}
function tile(ceiling) {
  return paint(512, 512, (c, w, h) => {
    const r = rand(44);
    for (let x = 0; x < 512; x += 128)
      for (let y = 0; y < 512; y += 128) {
        const v = 201 + Math.floor(r() * 21);
        c.fillStyle = "rgb(" + v + "," + (v + 2) + "," + (v - 6) + ")";
        c.fillRect(x, y, 128, 128);
        c.strokeStyle = ceiling ? "#686e63" : "#8f9186";
        c.lineWidth = ceiling ? 3 : 1;
        c.strokeRect(x, y, 128, 128);
        c.strokeStyle = "#ffffff8a";
        c.lineWidth = 1;
        c.strokeRect(x + 2, y + 2, 124, 124);
      }
    c.fillStyle = "#3b393627";
    if (ceiling) {
      for (let i = 0; i < 5200; i++)
        c.fillRect(r() * w, r() * h, 1 + r() * 3, 1);
    } else {
      for (let j = 0; j < 1500; j++) {
        c.fillStyle = r() > 0.55 ? "#f8faed4d" : "#3b39361c";
        c.fillRect(r() * w, r() * h, r() * 4, r() * 3);
      }
      for (let j = 0; j < 21; j++) {
        c.beginPath();
        c.arc(r() * 512, r() * 512, r() * 85, 1, 1 + r());
        c.strokeStyle = "#131c1124";
        c.lineWidth = r() * 2;
        c.stroke();
      }
    }
    wash(c, w, h, r);
  });
}
export function heart(c, x, y, s) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.beginPath();
  c.moveTo(0, 0.9);
  c.bezierCurveTo(-1.8, -0.4, -0.53, -1.2, 0, -0.31);
  c.bezierCurveTo(0.61, -1.35, 1.63, -0.27, 0, 0.9);
  c.fill();
  c.restore();
}
function scratch(c, x, y, u, v, r, ink, width = 3) {
  c.strokeStyle = ink;
  c.lineWidth = width;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(x, y);
  const n = 1 + Math.floor(Math.hypot(x - u, y - v) / 7);
  for (let i = 1; i <= n; i++)
    c.lineTo(x + ((u - x) * i) / n + r() * 2, y + ((v - y) * i) / n + r() * 2);
  c.stroke();
}
export function drawing(signature, id, side) {
  // Make whole-wall sheets so the pencil continues across the seams.
  return paint(2048, 768, (c, w, h) => {
    const r = rand(335 + side),
      pencil = "#393328",
      red = "#922f22";
    function hand(x, y, txt, size, ink, rot = 0, max = 900) {
      c.save();
      c.translate(x, y);
      c.rotate(rot);
      c.fillStyle = ink;
      c.font = size + "px Hand, cursive";
      c.textAlign = "center";
      c.fillText(txt, 0, 0, max);
      c.restore();
    }
    const line = (x, y, u, v, ink = pencil, a = 3) =>
      scratch(c, x, y, u, v, r, ink, a);
    function house(x, y, s) {
      c.save();
      c.translate(x, y);
      c.scale(s, s);
      line(-40, 0, 40, 0);
      line(-40, 0, -42, -56);
      line(38, 4, 38, -57);
      line(-55, -52, -9, -97);
      line(-9, -96, 54, -50);
      line(-47, -53, 47, -53);
      c.strokeStyle = pencil;
      c.strokeRect(-26, -39, 18, 17);
      c.strokeRect(7, -33, 17, 33);
      c.restore();
    }
    for (let j = 0; j < 225; j++) {
      const x = r() * w,
        y = 104 + r() * 615;
      if ((side === 0 && Math.abs(x - 1024) < 190) || (r() < 0.58 && y < 335))
        continue;
      c.globalAlpha = 0.17 + r() * 0.51;
      const n = 10 + r() * 31;
      for (let i = 0; i < 4; i++)
        line(
          x + i * n * 0.25,
          y + r() * 7,
          x + i * n * 0.25 - 5,
          y + n + r() * 7,
          pencil,
          1 + r() * 2,
        );
      line(x - 9, y + n, x + n, y + 3, pencil, 2);
    }
    for (let j = 0; j < 26; j++) {
      c.globalAlpha = 0.38 + r() * 0.28;
      hand(
        r() * w,
        140 + r() * 525,
        r() < 0.8 ? "3:15" : String(id),
        23 + r() * 34,
        pencil,
        (r() - 0.5) * 0.38,
      );
    }
    if (side === 0) {
      c.globalAlpha = 0.88;
      hand(534, 308, "I was on the bus", 76, pencil, -0.04, 735);
      for (let i = 0; i < 8; i++)
        line(
          270 + r() * 54,
          271 + r() * 47,
          804 + r() * 62,
          246 + r() * 48,
          "#45393393",
          2,
        );
      hand(1542, 336, "I was here", 94, pencil, 0.035);
      hand(1561, 420, "the whole time", 72, pencil, -0.04);
      for (let j = 0; j < 11; j++)
        house(111 + j * 68, 530 + r() * 26, 0.57 + r() * 0.23);
    } else if (side === 1) {
      c.globalAlpha = 0.84;
      for (let k = 0; k < 3; k++) {
        const y = 232 + 155 * k;
        for (let j = 0; j < 11; j++) house(297 + j * 145, y, 0.81 + r() * 0.2);
        line(230, y + 14, 1850, y + 27);
      }
      line(298, 633, 1715, 613, red, 6);
      line(1715, 613, 1718, 323, red, 6);
      hand(970, 98, "MAIN ROAD", 56, pencil);
      hand(1240, 692, "I walked home.", 72, red, -0.04);
    } else if (side === 2) {
      c.globalAlpha = 0.86;
      for (let i = 0; i < 7; i++)
        hand(
          980 + r() * 150,
          170 + i * 77,
          "I won’t forget",
          72,
          pencil,
          (r() - 0.5) * 0.08,
        );
      hand(502, 390, "3:15", 156, red, 0.11);
    } else {
      c.globalAlpha = 0.8;
      hand(971, 260, "Who brought me back?", 100, pencil, -0.05);
      for (let i = 0; i < 12; i++)
        hand(
          550 + r() * 900,
          350 + r() * 300,
          "Evie",
          46 + r() * 40,
          pencil,
          (r() - 0.5) * 0.72,
        );
    }
    c.globalAlpha = 0.94;
    c.fillStyle = red;
    for (const [x, y, s] of [
      [side === 0 ? 1269 : 1600, 526, 69],
      [346, 624, 27],
      [1744, 226, 31],
    ]) {
      if (signature) {
        const m = sheet();
        m.width = m.height = 180;
        const b = m.getContext("2d");
        b.drawImage(signature, 0, 0, 180, 180);
        b.globalCompositeOperation = "source-in";
        b.fillStyle = red;
        b.fillRect(0, 0, 180, 180);
        c.drawImage(m, x - s, y - s, 2 * s, 2 * s);
      } else heart(c, x, y, s);
    }
    patina(c, w, h, 0.4, true);
  });
}
function padGeometry() {
  const g = new T.PlaneGeometry(1, 1, 12, 12),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i),
      v = p.getY(i);
    const h = Math.pow(Math.max(0, (1 - 4 * u * u) * (1 - 4 * v * v)), 0.31);
    p.setZ(i, 0.083 * h);
  }
  return g;
}
// Static batches share geometry, including the raised pads and chair shells.
let tiles;
export function studio(scene, stage) {
  const basic = new T.BoxGeometry(),
    panel = new T.PlaneGeometry(),
    pad = padGeometry(),
    round = new RoundedBoxGeometry(1, 1, 1, 1, 0.17);
  tiles ??= [tile(false), tile(true)];
  const fabricMap = stage === 0 ? cushion() : null;
  const [floorMap, ceilingMap] = tiles;
  const speckle = paint(256, 256, (c, w, h) => {
    c.fillStyle = "#f6f5ee";
    c.fillRect(0, 0, w, h);
    wash(c, w, h, rand(16));
  });
  const batch = new Map(),
    materials = new Map(),
    matrices = new T.Object3D();
  // The street winds around a level centreline. Keep the camera, hand
  // contacts and physics on the original path, with a flat foreground.
  const twisting =
    stage === 2 &&
    !globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const ribbons = new Map();
  const turn = { value: 0 },
    shutters = { value: 0 },
    rush = { value: -69 },
    release = { value: 0 };
  const band = { value: -100 },
    outage = { value: 0 },
    dread = { value: 0 },
    stretch = { value: 0 },
    zone = { value: 0 };
  const own = new Set([
    basic,
    panel,
    pad,
    round,
    ...(fabricMap ? [fabricMap] : []),
    speckle,
  ]);
  function material(map = null, kind = "normal") {
    const key = kind + "_" + (map?.uuid || "");
    if (materials.has(key)) return materials.get(key);
    const mat = new T.MeshBasicMaterial({
      map,
      transparent: kind === "ink" || kind === "halo",
      depthWrite: kind !== "ink" && kind !== "halo",
      side: kind === "ink" ? T.DoubleSide : T.FrontSide,
    });
    if (kind === "tree") {
      mat.alphaTest = 0.4;
      mat.side = T.DoubleSide;
    }
    if (kind === "lamp" || kind === "halo") mat.color.multiplyScalar(1.8);
    if (kind === "halo") mat.blending = T.AdditiveBlending;
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, {
        band,
        outage,
        zone,
        stretch,
        dread,
        turn,
        shutters,
        rush,
        release,
      });
      s.vertexShader =
        "varying vec3 surface;uniform float stretch,turn;\n" +
        s.vertexShader.replace(
          "#include <project_vertex>",
          `
        vec4 wp=vec4(transformed,1.);
        #ifdef USE_INSTANCING
         wp=instanceMatrix*wp;
        #endif
        surface=(modelMatrix*wp).xyz;
        // Keep geometry within reach fixed, including every hit target.
        // Only the far end of the passage can recede as you walk.
        vec3 projected=surface;
        projected.z-=stretch*max(0.,cameraPosition.z-surface.z-3.);
        ${
          twisting
            ? `
        float ahead=cameraPosition.z-surface.z;
        float angle=turn*smoothstep(4.8,26.,ahead);
        float sn=sin(angle),cs=cos(angle);
        projected.xy=mat2(cs,sn,-sn,cs)*(surface.xy-vec2(0.,3.))+vec2(0.,3.);
        `
            : ""
        }
        vec4 mvPosition=viewMatrix*vec4(projected,1.);
        gl_Position=projectionMatrix*mvPosition;
      `,
        );
      s.fragmentShader =
        "varying vec3 surface;uniform float band,outage,zone,dread,shutters,rush,release;\n" +
        s.fragmentShader.replace(
          "#include <opaque_fragment>",
          `
        vec3 p=surface;
        float d=distance(p,cameraPosition);
        float dark=1.-outage*.86*(1.-smoothstep(.2,6.,abs(p.z-band)));
        vec2 uv=p.xz;
        bool cell=zone<.5 && p.z>-6.;
        bool high=zone>.5&&zone<1.5;
        vec2 grid=cell?vec2(4.,4.):high?vec2(6.,6.):vec2(5.,4.);
        vec2 pick=mod(uv+grid*.5,grid)-grid*.5;
        if(zone<.5 && !cell && p.z < -98.)pick=vec2(mod(p.x+2.,4.)-2.,p.z+100.);
        float pool=exp(-dot(pick,pick)*(cell?.157:high?.14:.31));
        vec3 lit=cell?vec3(.74,.82,.83):vec3(.42,.55,.52);
        float edge=smoothstep(0.,.47,p.y);
        float foot=mix(.59,1.,edge);
        vec3 light=lit*(cell?.75+.54*pool:.34+1.13*pool)*foot;
        if(cell)light*=.72+.28*smoothstep(0.,2.,p.y);
        if(high){
          // Window light sweeps across the old, polished tile. The grooves
          // and sightline to each ceiling panel interrupt its reflection.
          float apron=smoothstep(2.,20.,abs(p.x));
          float slats=abs(mod(p.z-p.x*.34+3.,6.)-3.);
          float shade=(1.-smoothstep(1.96,2.32,slats))*(.47+.53*smoothstep(.02,.16,abs(mod(slats+.59,1.18)-.59)));
          float shut=smoothstep(-1.,1.,abs(p.x)-shutters);
          light*=vec3(1.,.94,.77)*(.9+.1*smoothstep(0.,1.,p.y));
          light+=vec3(.94,.75,.43)*apron*shade*shut*(.36+.64*(1.-edge));
          light+=vec3(.56,.38,.17)*exp(-.33*dot(uv-vec2(.52,-26.),uv-vec2(.52,-26.)));
        }
        if(zone>1.5&&zone<2.5){
          float windows=exp(-.24*pow(abs(abs(p.x)-4.8),2.))*exp(-.24*pick.y*pick.y);
          float doors=abs(mod(p.z+3.75,7.5)-3.75);
          float lampSpill=exp(-.49*pow(abs(doors-1.1),2.))*exp(-.47*pow(abs(abs(p.x)-4.9),2.));
          float threshold=smoothstep(3.4,4.94,abs(p.x));
          light=vec3(.092,.137,.156)+vec3(.91,.451,.135)*lampSpill+vec3(.25,.34,.33)*pool;
          light*=1.-.32*threshold*(1.-edge);
          if(p.y<.17)light+=vec3(.65,.32,.12)*exp(-2.5*abs(doors-2.36))*smoothstep(1.3,4.6,abs(p.x));
        }
        if(zone>3.5||(zone<.5&&p.z< -30.&&p.z> -98.)){
          vec2 tile=mod(p.xz+2.,4.)-2.;
          float lightPool=exp(-dot(tile,tile)*.28);
          vec3 tint=zone>3.5?vec3(.91,.62,.34):vec3(.51,.73,.71);
          light=tint*(.34+1.12*lightPool)*foot;
          light+=vec3(.03,.042,.035)*smoothstep(1.6,3.,p.y);
          float dim=.34+.51*lightPool;
          light*=mix(vec3(1.),vec3(.69,.84,.93)*dim,dread);
        }else if(zone>2.5){
          light=mix(vec3(.85,.63,.39)+vec3(.35,.48,.61)*edge,vec3(.44,.57,.65),outage);
          // Long bands cast by the shelter, railings and trees.
          if(p.y<.044){
            float rail=smoothstep(.03,.17,abs(p.z+24.-p.x*.004-2.7));
            float post=smoothstep(.021,.146,abs(mod(p.x+.34*(p.z+23.8)+1.085,2.17)-1.085));
            float shade=1.-smoothstep(.76,1.,abs(p.z+21.9)/2.);
            float roof=(1.-smoothstep(2.83,3.,abs(p.x+3.83)))*(1.-smoothstep(1.31,1.47,abs(p.z+8.1)));
            float slant=p.x+.35*p.z;
            float trees=smoothstep(4.5,9.,abs(p.x))*(.42+.22*sin(slant*1.54)+.15*sin(slant*7.1));
            light*=1.-(.52*(1.-min(post,rail))*shade+.34*roof+.58*trees)*(1.-.59*outage);
          }
        }
        if(p.y<.08&&(high||zone>3.5||zone<.5&&p.z< -30.)){
          vec2 reflected=mix(cameraPosition.xz,uv,1.+(high?4.6:3.42)/max(.8,cameraPosition.y));
          vec2 period=high?vec2(6.):vec2(4.);
          vec2 delta=abs(mod(reflected+period*.5,period)-period*.5);
          float fade=1.-smoothstep(2.,10.,d);
          float sheen=(1.-smoothstep(.35,1.55,delta.x))*(1.-smoothstep(.05,1.05,delta.y));
          light+=vec3(.36,.40,.33)*fade*sheen;
        }
        if(p.y<.08&&zone<2.5){
          float glint=exp(-abs(pick.x)*2.-abs(pick.y)*.41);
          light+=vec3(.14,.19,.18)*glint;
        }
        ${kind === "lamp" || kind === "halo" ? "outgoingLight*=mix(dark,1.,.05);" : kind === "glow" ? "" : "outgoingLight*=light*dark;"}
        ${
          stage === 2
            ? `
        float covered=smoothstep(-1.8,1.8,rush-p.z);
        float restored=release*(1.-smoothstep(-55.,-41.,p.z));
        float closed=covered*(1.-restored);
        ${
          kind === "witness"
            ? `
          if(closed<.49)discard;
          outgoingLight=vec3(.66,.86,1.)*diffuseColor.rgb*1.45;
        `
            : `
          float keep=smoothstep(59.,65.,-p.z)*(.5+.5*restored);
          outgoingLight*=mix(vec3(1.),vec3(.042,.081,.11),closed*(1.-keep));
        `
        }
        `
            : ""
        }
        #include <opaque_fragment>
      `,
        );
    };
    mat.customProgramCacheKey = () =>
      kind + (twisting ? "-twist" : stage === 2 ? "-street" : "");
    materials.set(key, mat);
    own.add(mat);
    return mat;
  }
  function texture(w, h, fn) {
    const t = paint(w, h, fn);
    own.add(t);
    return t;
  }
  function stamp(
    geom,
    mat,
    x,
    y,
    z,
    w,
    h,
    d,
    color,
    ry = 0,
    rx = 0,
    rz = 0,
    parent = null,
  ) {
    // Subdivide only the long axis of the street ribbons. A 70 m plane
    // with four corners would cut straight through the curved side walls.
    if (twisting && !parent && (geom === basic || geom === panel)) {
      const flat = geom === panel;
      const alongX = Math.abs(Math.sin(ry)) > 0.9;
      const length = alongX ? w : flat ? Math.abs(Math.sin(rx)) * h : d;
      if (length > 1.01) {
        const cuts = Math.ceil(length * 2),
          key = [flat, alongX, cuts].join("-");
        if (!ribbons.has(key)) {
          const strip = flat
            ? new T.PlaneGeometry(1, 1, alongX ? cuts : 1, alongX ? 1 : cuts)
            : new T.BoxGeometry(
                1,
                1,
                1,
                alongX ? cuts : 1,
                1,
                alongX ? 1 : cuts,
              );
          ribbons.set(key, strip);
          own.add(strip);
        }
        geom = ribbons.get(key);
      }
    }
    if (parent) {
      const mesh = new T.Mesh(geom, mat.clone());
      mesh.material.onBeforeCompile = mat.onBeforeCompile;
      mesh.material.customProgramCacheKey = mat.customProgramCacheKey;
      mesh.material.color.multiply(new T.Color(color));
      own.add(mesh.material);
      mesh.position.set(x, y, z);
      mesh.rotation.set(rx, ry, rz, "YXZ");
      mesh.scale.set(w, h, d);
      parent.add(mesh);
      return mesh;
    }
    const key = geom.id + "-" + mat.id;
    if (!batch.has(key)) batch.set(key, { geom, mat, rows: [] });
    matrices.position.set(x, y, z);
    matrices.rotation.set(rx, ry, rz, "YXZ");
    matrices.scale.set(w, h, d);
    matrices.updateMatrix();
    batch.get(key).rows.push([matrices.matrix.clone(), new T.Color(color)]);
  }
  const box = (
    x,
    y,
    z,
    w,
    h,
    d,
    col,
    ry = 0,
    parent = null,
    kind = "normal",
    geom = basic,
    rx = 0,
    rz = 0,
  ) =>
    stamp(
      geom,
      material(kind === "normal" ? speckle : null, kind),
      x,
      y,
      z,
      w,
      h,
      d,
      col,
      ry,
      rx,
      rz,
      parent,
    );
  const plane = (
    x,
    y,
    z,
    w,
    h,
    map,
    ry = 0,
    kind = "normal",
    parent = null,
    rx = 0,
    rz = 0,
    col = 0xffffff,
  ) =>
    stamp(
      panel,
      material(map, kind),
      x,
      y,
      z,
      w,
      h,
      1,
      col,
      ry,
      rx,
      rz,
      parent,
    );
  function floor(x, y, z, w, l, ceiling = false, color = 0xffffff) {
    const map = (ceiling ? ceilingMap : floorMap).clone();
    map.repeat.set(w / 2.4, l / 2.4);
    own.add(map);
    plane(
      x,
      y,
      z,
      w,
      l,
      map,
      0,
      "normal",
      null,
      ceiling ? half : -half,
      0,
      color,
    );
  }
  function label(
    lines,
    bg = "#233833",
    fg = "#eee7c9",
    hand = false,
    w = 512,
    h = 160,
  ) {
    return texture(w, h, (c, w, h) => {
      if (bg) {
        c.fillStyle = bg;
        c.fillRect(0, 0, w, h);
      }
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillStyle = fg;
      const size = h / lines.length;
      lines.forEach((txt, j) => {
        c.font = hand
          ? size * 0.82 + "px Hand, cursive"
          : "bold " + size * 0.62 + "px sans-serif";
        c.fillText(txt, w / 2, (j + 0.53) * size, w * 0.92);
      });
    });
  }
  const lum = texture(256, 96, (c, w, h) => {
    c.fillStyle = "#aaa895";
    c.fillRect(0, 0, w, h);
    for (let row = 0; row < 3; row++) {
      const y = row * 32,
        g = c.createLinearGradient(0, y, 0, y + 32);
      g.addColorStop(0, "#8d967e");
      g.addColorStop(0.31, "#fbfff1");
      g.addColorStop(0.74, "#f4fff7");
      g.addColorStop(1, "#a5aa8d");
      c.fillStyle = g;
      c.fillRect(0, y, w, 32);
    }
    c.fillStyle = "#7677605a";
    for (let i = 0; i < 256; i += 16) c.fillRect(i, 0, 1, h);
  });
  const flare = texture(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "#fcffda76");
    g.addColorStop(0.5, "#fffde625");
    g.addColorStop(1, "#eeffd100");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  function lamp(x, y, z, rot = 0, dead = false) {
    box(x, y - 0.044, z, 1.52, 0.085, 0.69, 0x545f56, rot);
    plane(
      x,
      y - 0.09,
      z,
      1.43,
      0.61,
      lum,
      rot,
      dead ? "normal" : "lamp",
      null,
      half,
      0,
      dead ? 0x484e46 : 0xe7fff4,
    );
    if (!dead) plane(x, y - 0.133, z, 4.2, 2.9, flare, rot, "halo", null, half);
  }
  const shadowMap = texture(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "#100b08bd");
    g.addColorStop(0.61, "#110f0c59");
    g.addColorStop(1, "#16131000");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  function shadow(x, z, w, d, y = 0.012) {
    plane(x, y, z, w, d, shadowMap, 0, "ink", null, -half);
  }
  let patch;
  function bags(x, y, z, parent) {
    patch ??= label(["EVIE"], "#d3bd8d", "#4f3624", true, 180, 85);
    schoolBag((u, v, t, w, h, d, col, type, shape, rx = 0, ry = 0, rz = 0) => {
      const a = x - (t - 2.47),
        b = y + v - 0.54,
        f = z + u + 4.81;
      if (shape === "plane")
        plane(a, b, f, w * 1.23, h * 1.21, patch, 0, "normal", parent);
      else
        box(a, b, f, w, h, d, col, ry - half, parent, "normal", round, rx, rz);
    });
  }
  function flush(parent = scene) {
    for (const { geom, mat, rows } of batch.values()) {
      const mesh = new T.InstancedMesh(geom, mat, rows.length);
      rows.forEach(([m, c], i) => {
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, c);
      });
      // World-space bending can put a wall light in sight even if its
      // unbent bounding sphere is just beyond the camera.
      if (twisting) mesh.frustumCulled = false;
      parent.add(mesh);
      own.add(mesh);
    }
    batch.clear();
  }
  function dispose() {
    for (const m of own) m.dispose();
    scene.clear();
  }
  return {
    material,
    texture,
    own,
    stamp,
    pad,
    round,
    fabricMap,
    box,
    plane,
    label,
    floor,
    lamp,
    flare,
    shadow,
    bags,
    flush,
    dispose,
    band,
    turn,
    shutters,
    rush,
    release,
    outage,
    dread,
    stretch,
    zone,
  };
}
