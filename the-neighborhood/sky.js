import * as T from "./three.js";

// The reflection and ceiling shaders share the same lamp spacing and exposure.
export const immersion = { value: 1 };
// A single circuit feeds the ceiling, the pool below it and the reflections.
export const dusk = { value: 0 };
export const outage = { value: new T.Vector4(0, 0, 0, 0) };
// Grid origin, distance to the first live bank, garage circuit.
export const banks = { value: new T.Vector4(0, 0, -1, 0) };
// Daylight loss, pulse, light through the windscreen, breaker impact.
export const shock = { value: new T.Vector4() };
export const circuit = `
#ifndef STREET_CIRCUIT
#define STREET_CIRCUIT
uniform vec4 outage;
uniform vec4 banks;
uniform float dusk;
float supply(vec2 pos){
  vec2 delta=abs(pos-outage.xy);
  return 1.-outage.w*(1.-smoothstep(outage.z-2.,outage.z+1.,max(delta.x,delta.y)));
}
float powerAt(vec2 cell){
  float bad=step(.948,fract(sin(dot(cell,vec2(48.3,15.7)))*352.1));
  vec2 center=6.*cell+3.;
  float live=1.;
  if(banks.z>0.){
    vec2 p=center-banks.xy;
    live=step(banks.z,max(abs(p.y),abs(p.x)));
    if(abs(p.y+6.)<.1 && abs(p.x)<.1)live=max(live,banks.w);
  }
  return live*(1.-bad*.985*dusk)*supply(center);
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
    banks,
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
        if(immersion<.56) discard;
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
        // Recessed steel surround, unlit louvres and two tubes behind textured glass.
        float glass=1.-smoothstep(-width,width,panelEdge);
        float lip=frame-glass;
        float louvre=pow(.5+.5*cos(v.y*65.),4.)*(1.-smoothstep(.025,.095,width));
        float diffuser=.86+.14*cos(13.36*v.y)-.12*louvre;
        c+=vec3(.052,.058,.049)*lip*(.22+.78*power);
        c*=1.-.57*louvre*glass*(1.-power);
        c+=vec3(1.46,1.62,1.33)*lit*diffuser;
        if(banks.z>0.) c*=.12+.88*max(power,smoothstep(banks.z-4.,banks.z+2.,max(abs(v.x-banks.x),abs(v.y-banks.y))));
        // Fade distant rows into the same darkness as the end of the road.
        c*=1.-dusk*.76*smoothstep(15.,39.,d);
        float fog=1.-exp(-density*density*d*d);

        gl_FragColor=vec4(mix(c,haze,fog),1.);
        #include <colorspace_fragment>
      }`,
    }),
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(216, 10.2, 216);
  ceiling.renderOrder = -2;
  world.add(ceiling);
  const smooth = T.MathUtils.smoothstep;
  const air = {
    ceiling,
    ambient: 0,
    sun: 0,
    reset,
    update,
    start,
    reflect,
    foreseen: false,
    arriving: false,
    revision: 0,
  };
  let winding, age, streetAge, bank, beat, impact, lastBeat;
  // Banks close from the horizon to the edge of the driveway. The final
  // run waits for the door to shut so a slow look around cannot miss it.
  const far = [
    [0.74, 51],
    [1.17, 39],
    [1.51, 33],
    [1.86, 27],
  ];
  const near = [
    [0.27, 21],
    [0.82, 15],
    [1.22, 9],
    [1.53, 3],
    [2.23, -1],
  ];
  const heart = [0.49, 1.29, 1.96, 2.56, 3.12, 3.67, 4.24, 4.91, 5.72];
  const outsideHeart = [0.32, 0.84, 1.31, 1.75, 2.15, 2.61, 3.15, 3.77];
  function reset(day) {
    air.foreseen = false;
    winding = 0;
    age = streetAge = lastBeat = -1;
    bank = beat = impact = 0;
    air.arriving = false;
    banks.value.set(0, 0, -1, 0);
    shock.value.set(0, 0, 0, 0);
    dusk.value = 0;
    outage.value.w = 0;
    immersion.value = day ? 0 : 1;
    ceiling.visible = !day;
    update(0);
  }
  function start(x, z) {
    if (ceiling.visible) return;
    ceiling.visible = true;
    air.arriving = true;
    banks.value.set(
      6 * Math.floor(x / 6) + 3,
      6 * Math.floor(z / 6) + 3,
      90,
      0,
    );
  }
  // One impossible reflection before the last compression stroke. Only
  // the mirror camera sees the powered room while daylight still exists.
  function reflect(draw) {
    if (!air.foreseen) return draw();
    const oldSky = sky.visible,
      row = banks.value.z,
      oldLight = immersion.value,
      oldDusk = dusk.value;
    const fog = world.fog.color.clone();
    try {
      immersion.value = 1;
      dusk.value = 0.79;
      banks.value.z = -1;
      sky.visible = false;
      world.fog.color.copy(depths);
      draw();
    } finally {
      world.fog.color.copy(fog);
      sky.visible = oldSky;
      banks.value.z = row;
      immersion.value = oldLight;
      dusk.value = oldDusk;
    }
  }
  function sequence(dt, failed, onFoot, cue) {
    const b = banks.value,
      fx = shock.value;
    if (!failed) {
      winding += dt;
      const sag = smooth(winding, 0, 1.02);
      immersion.value = 0.24 * sag;
      fx.x = 0.42 * sag;
      return;
    }
    if (age < 0) {
      age = 0;
      cue("cut", 1);
    }
    const prior = age;
    age += dt;
    const down = smooth(age, 0, 0.21),
      returnLight = smooth(age, 0.45, 1.26);
    immersion.value = Math.max(immersion.value, smooth(age, 0.04, 0.36));
    fx.x =
      (down + (1 - down) * 0.42 * smooth(winding, 0, 1.02)) *
      (1 - 0.64 * returnLight - 0.36 * smooth(age, 1.64, 1.83));
    fx.y *= Math.exp(-dt * 8);
    impact *= Math.exp(-dt * 7);
    if (streetAge < 0 && onFoot && age >= 1.98) {
      streetAge = bank = beat = 0;
    }
    if (streetAge >= 0) streetAge += dt;
    const outside = streetAge >= 0,
      clock = outside ? streetAge : age;
    const steps = outside ? near : far,
      pulses = outside ? outsideHeart : heart;
    if (bank < steps.length && clock >= steps[bank][0]) {
      b.z = steps[bank++][1];
      const weight = outside
        ? bank === steps.length
          ? 1
          : 0.36 + bank * 0.092
        : 0.16 + 0.07 * bank;
      cue("bank", weight);
      impact = weight;
      air.revision++;
    }
    if (beat < pulses.length && clock >= pulses[beat]) {
      const volume = outside
        ? 1 - 0.66 * smooth(clock, 2.23, 3.69)
        : 0.8 - 0.62 * smooth(clock, 2.32, 5.74);
      if (age - lastBeat > 0.36) {
        cue("heart", volume);
        fx.y = volume;
        lastBeat = age;
      }
      beat++;
    }
    // A single bank over the garage strikes early. Its light reaches
    // the cabin before the lamps above the road have come on.
    if (prior < 1.64 && age >= 1.64) {
      cue("garage", 0.84);
      impact = 0.74;
      air.revision++;
    }
    if (prior < 2.37 && age >= 2.37) cue("thought");
    b.w = smooth(age, 1.64, 1.73) * (1 - smooth(streetAge, 2.23, 2.59));
    fx.z = b.w * (0.17 + 0.83 * (1 - smooth(age, 1.77, 2.42)));
    fx.w = impact;
    if (streetAge >= 4.46) {
      shock.value.set(0, 0, 0, 0);
      air.arriving = false;
    }
  }
  function update(dt, failed, onFoot, cue) {
    if (air.arriving && dt > 0) sequence(dt, failed, onFoot, cue);
    const ahead = air.arriving && (winding > 0.28 || age >= 0) && age < 1.12;
    if (ahead !== air.foreseen) {
      air.foreseen = ahead;
      air.revision++;
    }
    const t = immersion.value;
    // Swap opaque surfaces at the bottom of the voltage drop. No clouds
    // showing through the tile grid or swimming lights on the horizon.
    sky.visible = t < 0.56;
    overcast.value = smooth(t, 0, 0.33);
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
