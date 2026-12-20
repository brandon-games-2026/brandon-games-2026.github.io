import * as T from "./three.js";

// The reflection and ceiling shaders share the same lamp spacing and exposure.
export const immersion = { value: 1 };
// A single circuit feeds the ceiling, the pool below it and the reflections.
export const dusk = { value: 0 };
export const outage = { value: new T.Vector4(0, 0, 0, 0) };
export const circuit = `
#ifndef STREET_CIRCUIT
#define STREET_CIRCUIT
uniform vec4 outage;
uniform float dusk;
float supply(vec2 pos){
  vec2 delta=abs(pos-outage.xy);
  return 1.-outage.w*(1.-smoothstep(outage.z-2.,outage.z+1.,max(delta.x,delta.y)));
}
float powerAt(vec2 cell){
  float bad=step(.948,fract(sin(dot(cell,vec2(48.3,15.7)))*352.1));
  return (1.-bad*.985*dusk)*supply(6.*cell+3.);
}
#endif
`;
export const lights =
  circuit +
  `
uniform float immersion;
float panel(vec2 p, float blur) {
  vec2 cell=floor(p/6.);
  vec2 q=abs(p-6.*cell-3.)-vec2(.94,.47);
  float edge=max(q.x,q.y);
  float row=sin(cell.x*31.+cell.y*21.);
  float start=.315+.108*row+.109*cos(cell.y*1.7);
  return smoothstep(start,start+.34,immersion) *
    (1.-smoothstep(-blur,blur,edge)) * (.95+.07*row)*powerAt(cell);
}`;

export function atmosphere(world, tile) {
  const mist = new T.Color(0xe0d7bc),
    stale = new T.Color(0x706f60),
    depths = new T.Color(0x1b2525);
  const overcast = { value: 0 };
  const common = {
    immersion,
    dusk,
    outage,
    density: { value: 0.017 },
    overcast,
    haze: { value: world.fog.color },
    tiles: { value: tile },
  };
  // The dome follows the eye, with warm haze at the horizon.
  const sky = new T.Mesh(
    new T.SphereGeometry(120, 24, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: common,
      vertexShader: `varying vec3 ray;
    void main(){
      ray=position;
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
      gl_Position.z=gl_Position.w;
    }`,
      fragmentShader: `varying vec3 ray;
    uniform vec3 haze;
    uniform float overcast;
    float noise2(vec2 v){
      vec3 a=fract(v.xyx*vec3(.1031,.103,.0973));
      a+=dot(a,a.yzx+33.33);
      return fract((a.x+a.y)*a.z);
    }
    float cloud(vec2 v){
      vec2 k=floor(v),f=fract(v);f=f*f*(3.-2.*f);
      return mix(mix(noise2(k),noise2(k+vec2(1,0)),f.x),
        mix(noise2(k+vec2(0,1)),noise2(k+1.),f.x),f.y);
    }
    void main(){
      vec3 d=normalize(ray);
      vec2 q=d.xz*vec2(1.6,3.6)/max(.1,d.y+.13);
      float n=cloud(q)*.57+cloud(q*2.32)*.28+cloud(q*5.1)*.11+cloud(q*12.)*.04;
      float sun=max(0.,dot(d,normalize(vec3(-.8,.55,.46))));
      vec3 blue=mix(vec3(.58,.76,.92),vec3(.13,.32,.58),smoothstep(.02,.88,d.y));
      vec3 c=mix(blue,vec3(.99,.93,.86),.74*smoothstep(.43,.76,n));
      c+=vec3(1.,.79,.5)*(.47*pow(sun,9.)+.7*pow(sun,180.)+3.*smoothstep(.9996,.99995,sun));
      c=mix(c,haze*(.9+.32*n),overcast);
      gl_FragColor=vec4(mix(haze,c,smoothstep(.01,.29,d.y)),1.);
      #include <colorspace_fragment>
    }`,
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = 1;
  world.add(sky);

  const ceiling = new T.Mesh(
    new T.PlaneGeometry(1100, 1100),
    new T.ShaderMaterial({
      uniforms: common,
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec3 location;
      void main(){vec4 p=modelMatrix*vec4(position,1.);
        location=p.xyz; gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader:
        lights +
        `
      varying vec3 location;
      uniform vec3 haze;
      uniform sampler2D tiles;
      uniform float density;
      void main(){
        vec2 v=location.xz;
        vec2 q=abs(mod(v,6.)-3.)-vec2(.94,.47);
        float d=length(location-cameraPosition);
        float width=clamp(length(fwidth(v))*.47,.008,.56);
        float lit=panel(v,width);
        float rim=panel(v,width+.095);
        vec3 tile=texture2D(tiles,v/8.).rgb;
        float distanceToLamp=length(max(q,0.));
        float power=powerAt(floor(v/6.));
        float edgeFade=1.-smoothstep(1.25,2.,distanceToLamp);
        float bleed=exp(-1.22*distanceToLamp)*power*edgeFade;
        vec3 c=tile*vec3(.214,.205,.15)*(.86+.27*bleed);
        c+=vec3(.18,.22,.127)*bleed*smoothstep(.38,.88,immersion);
        c*=mix(vec3(1.),vec3(.165,.237,.199)*(.58+.42*supply(v)),dusk);
        c*=1.-.31*rim;
        c+=dusk*bleed*vec3(.075,.13,.108);
        c+=vec3(.035,.055,.05)*dusk*power*edgeFade*exp(-.45*dot(q,q));
        // The diffuser remains visible behind the frame of an unlit panel.
        float panelEdge=max(q.x,q.y);
        float frame=1.-smoothstep(-width,width,panelEdge-.06);
        c*=1.-frame*.68*dusk;
        c+=vec3(.035)*dusk*(1.-smoothstep(-width,width,panelEdge));
        c+=vec3(1.38,1.52,1.22)*lit;
        // Fade distant rows into the same darkness as the end of the road.
        c*=1.-dusk*.76*smoothstep(15.,39.,d);
        float fog=1.-exp(-density*density*d*d);
        float alpha=smoothstep(.085,.78,immersion+.08*smoothstep(8.,52.,d));
        gl_FragColor=vec4(mix(c,haze,fog),alpha);
        #include <colorspace_fragment>
      }`,
    }),
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(216, 10.2, 216);
  ceiling.renderOrder = -2;
  world.add(ceiling);
  const smooth = T.MathUtils.smoothstep;
  const air = { ceiling, ambient: 0, sun: 0, reset, update, start };
  function reset(day) {
    dusk.value = 0;
    outage.value.w = 0;
    immersion.value = day ? 0 : 1;
    ceiling.visible = !day;
    update(0);
  }
  function start() {
    ceiling.visible = true;
  }
  function update(dt) {
    if (ceiling.visible)
      immersion.value = Math.min(1, immersion.value + dt / 4.8);
    const t = immersion.value;
    sky.visible = t < 1;
    overcast.value = smooth(t, 0, 0.63);
    const dim = smooth(t, 0, 0.87);
    air.ambient = world.children[0].intensity = 2.2 - 0.79 * dim;
    air.sun = world.children[1].intensity = 2.1 - 1.38 * smooth(t, 0, 0.67);
    world.fog.color.copy(mist).lerp(stale, dim);
    world.fog.color.lerp(depths, dusk.value);
    common.density.value = world.fog.density = 0.017 + 0.014 * dusk.value;
    world.background.copy(world.fog.color);
  }
  reset(false);
  return air;
}
