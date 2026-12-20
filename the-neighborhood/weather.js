import * as T from "./three.js";
import { dusk, lights, immersion } from "./sky.js?v=10";

// One seamless field in world space. The same height map breaks up the edge
// of shallow water and gives the fog some slower, larger-scale variation.
function field() {
  const n = 256,
    bytes = new Uint8Array(n * n * 4);
  let seed = 437;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const tile = Float32Array.from({ length: n * n }, random);
  const at = (x, y, m) => tile[(x % m) + n * (y % m)];
  function noise(x, y, m) {
    let i = Math.floor(x),
      j = Math.floor(y),
      u = x - i,
      v = y - j;
    u = u * u * (3 - 2 * u);
    v = v * v * (3 - 2 * v);
    return (
      (1 - v) * ((1 - u) * at(i, j, m) + u * at(i + 1, j, m)) +
      v * ((1 - u) * at(i, j + 1, m) + u * at(i + 1, j + 1, m))
    );
  }
  for (let i = 0; i < n * n; i++) {
    const x = (i % n) / n,
      y = Math.floor(i / n) / n;
    let sum = 0,
      weight = 0.46;
    for (let k = 4; k <= 128; k *= 2) {
      sum += weight * noise(x * k, y * k, k);
      weight *= 0.55;
    }
    bytes[4 * i] = Math.round(255 * sum);
    bytes[4 * i + 1] = Math.floor(256 * random());
    bytes[4 * i + 2] = Math.floor(256 * random());
    bytes[4 * i + 3] = 255;
  }
  const map = new T.DataTexture(bytes, n, n);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.generateMipmaps = map.needsUpdate = true;
  return map;
}

// Reflection rays hit the actual fluorescent grid. Resolve nearby amber lamps
// as virtual lights under the road instead of redrawing the scene in a mirror.
const reflection =
  lights +
  `
uniform sampler2D fieldMap;
uniform vec4 climate;
uniform vec4 rings[6];
uniform vec4 closing;
uniform vec3 bulbs[4];
varying vec3 surfacePoint;
vec3 rainless(vec3 base,vec3 lot){
  vec3 delta=surfacePoint-cameraPosition;
  float range=length(delta);
  if(range>25.)return base;
  vec3 r=delta/max(range,.001);
  r.y=-r.y;
  vec2 coord=lot.xz;
  vec3 bed=texture2D(fieldMap,coord/14.7).rgb;
  vec3 grit=texture2D(fieldMap,coord/3.71).rgb;
  float side=min(abs(mod(coord.x+36.,72.)-36.),abs(mod(coord.y+36.,72.)-36.));
  float gutter=smoothstep(2.75,4.42,side);
  float water=bed.x+.31*(grit.x-.5)+.078*gutter;
  float pool=smoothstep(.571,.609,water)*(.17+.83*gutter);
  float damp=smoothstep(.39,.675,water)*(.2+.8*gutter);
  float film=.13*damp+.58*pool;
  vec2 slope=vec2(0.);
  float crest=0.;
  if(range<13.&&climate.x-climate.y<1.4){
    for(int i=0;i<6;i++){
      vec4 impact=rings[i];
      vec2 offset=coord-impact.xy;
      float d=length(offset);
      float age=climate.x-impact.z;
      float wave=d-1.09*age;
      float amp=impact.w*(1.-smoothstep(.14,1.4,age))*(1.-smoothstep(.02,.34,abs(wave)))*smoothstep(0.,.17,age);
      float ring=amp*sin(38.*wave);
      slope+=ring*offset/max(.01,d);
      crest+=ring;
    }
  }
  float rough=mix(1.,.09,pool);
  vec2 micro=(bed.yz-.5)*.036+(grit.yz-.5)*.074;
  r.xz+=micro*(.43+rough)+.067*slope;
  r.y=max(.045,r.y+.52*dot(micro*rough+.049*slope,r.xz));
  vec2 hit=surfacePoint.xz+r.xz*(10.132/r.y);
  float blur=clamp(.18+.79*rough+.0028*range*range,.04,1.8);
  float panelLight=panel(hit,blur)*(1.-smoothstep(4.,12.,range));
  vec3 ceiling=vec3(.064,.091,.081)+vec3(.44,.49,.42)*panelLight;
  float facing=clamp(1.-r.y,0.,1.);
  float fresnel=.056+.55*pow(facing,4.);
  vec3 light=ceiling*film*fresnel*smoothstep(.06,.23,r.y);
  if(closing.w>0.)light*=1.-closing.w*smoothstep(closing.z-1.,closing.z+1.,distance(hit,closing.xy));
  for(int i=0;i<4;i++){
    vec3 lamp=bulbs[i];
    vec2 axis=lamp.xz-cameraPosition.xz;
    float len=max(.1,length(axis));
    vec2 center=axis*(cameraPosition.y-.068)/(cameraPosition.y+lamp.y-.136);
    vec2 diff=delta.xz-center+micro*range*.38+slope*.09;
    vec2 radial=axis/len;
    float along=dot(diff,radial)/(.18+.061*len);
    float across=dot(diff,vec2(-radial.y,radial.x))/(.068+.006*len);
    float ds=along*along+across*across;
    float lampPower=1.-closing.w*smoothstep(closing.z-4.1,closing.z+4.1,distance(lamp.xz,closing.xy));
    light+=lampPower*vec3(1.,.52,.164)*(.027+.145*damp+.084*pool)*(1.-smoothstep(23.,44.,len))/(1.+ds*2.3);
  }
  light+=abs(crest)*vec3(.04,.06,.056)*(damp+pool);
  vec3 wet=mix(base,base*(1.-.24*damp)+light,1.-smoothstep(13.,25.,range));
  return mix(base,wet,smoothstep(.13,.87,dusk));
}
`;

export const mistShader = `
uniform sampler2D fieldMap;
uniform vec4 climate;
vec3 veil(vec3 c,vec3 p,float dist){
  // Approximate the integral of an exponential ground layer along a ray.
  // A nearby fence interrupts the mist before the house behind it.
  float len=min(dist,58.);
  vec2 wind=vec2(.009,.003)*climate.x;
  vec2 pos=mix(eye.xz,p.xz,.74);
  float n=texture2D(fieldMap,pos/21.+wind).r;
  float scallop=texture2D(fieldMap,pos/8.-wind*.55).r;
  float height=max(0.,p.y+.72*(.48-n)+.28*(.5-scallop));
  float layer=exp(-height*1.49);
  float density=.00025+.008*layer*smoothstep(.14,.72,n+.25*scallop);
  float mist=(1.-exp(-density*len))*smoothstep(2.8,13.,len);
  vec3 fog=vec3(.08,.119,.115)*(.5+.62*n);
  return mix(c,fog,mist*climate.z)*climate.w;
}
`;

export function weather() {
  const streetlights = [];
  const rings = Array.from({ length: 6 }, () => new T.Vector4(0, 0, 0, 0));
  const bulbs = Array.from({ length: 4 }, () => new T.Vector3(1000, 4, 1000));
  // Elapsed time, last footfall, fog amount and eye adaptation.
  const climate = new T.Vector4(0, 0, 0, 1);
  const shared = { fieldMap: { value: field() }, climate: { value: climate } };
  let cursor, meterX, meterZ;
  function reset() {
    cursor = 0;
    meterX = meterZ = Infinity;
    climate.set(0, -2, 0, 1);
    for (const v of rings) v.w = 0;
  }
  function ripple(x, z, size = 1) {
    climate.y = climate.x;
    rings[cursor].set(x, z, climate.x, size);
    cursor = (cursor + 1) % rings.length;
  }
  function addLamp([x, z], y = 4.71) {
    streetlights.push(new T.Vector3(x, y, z));
  }
  function road(shader, closing) {
    Object.assign(shader.uniforms, shared, {
      immersion,
      closing,
      rings: { value: rings },
      bulbs: { value: bulbs },
    });
    shader.vertexShader =
      "varying vec3 surfacePoint;\n" +
      shader.vertexShader.replace(
        "vec4 mvPosition=viewMatrix*p;",
        "surfacePoint=p.xyz;vec4 mvPosition=viewMatrix*p;",
      );
    shader.fragmentShader =
      reflection +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        "if(dusk>.13)outgoingLight=rainless(outgoingLight,lot);\n#include <opaque_fragment>",
      );
  }
  function tick(dt, x, z, pitch, walking, closing) {
    climate.x += dt;
    if (Math.abs(x - meterX) + Math.abs(z - meterZ) > 5) {
      meterX = x;
      meterZ = z;
      const dist = (p) => (p.x - x) ** 2 + (p.z - z) ** 2;
      streetlights.sort((a, b) => dist(a) - dist(b));
    }
    for (let i = 0; i < bulbs.length; i++) {
      const p = streetlights[i];
      bulbs[i].set(
        p.x + 3.45 * (Math.sin(0.045 * p.z) - Math.sin(0.045 * z)),
        p.y,
        p.z + 3.45 * (Math.sin(0.045 * p.x) - Math.sin(0.045 * x)),
      );
    }
    climate.z += ((walking ? 1 : 0) - climate.z) * (1 - Math.exp(-dt * 1.9));
    // Pupils respond slowly to the apparent brightness of the fixtures.
    const glare = T.MathUtils.smoothstep(pitch, 0.05, 0.88);
    const target = walking ? 1.02 - 0.18 * glare + 0.095 * closing : 1;
    climate.w +=
      (target - climate.w) *
      (1 - Math.exp(-dt * (target > climate.w ? 0.89 : 2.9)));
  }
  reset();
  return { shared, road, tick, ripple, addLamp, reset };
}
