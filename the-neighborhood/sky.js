import * as T from "./three.js";

// The reflection and ceiling shaders share the same lamp spacing and exposure.
export const immersion = { value: 1 };
// A single circuit feeds the ceiling, the pool below it and the reflections.
export const dusk = { value: 0 };
export const outage = { value: new T.Vector4(0, 0, 0, 0) };
// Grid origin, distance to the first live bank, garage circuit.
export const banks = { value: new T.Vector4(0, 0, -1, 0) };
// Daylight loss, pulse, light through the windscreen, breaker impact.
// Window coverage, inner and outer live rows, and light passing over the dash.
export const crossingLight = { value: new T.Vector4(0, -2, 64, 0) };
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
        // A narrowing patch of daylight remains above the drive while the
        // outer tiles have already closed over the distant houses.
        if(immersion<.02) discard;
        if(immersion<.86){
          vec2 gap=abs(floor(location.xz)-banks.xy+.5);
          float radius=72.*pow(1.-smoothstep(.03,.86,immersion),2.);
          if(max(gap.x,gap.y)<radius)discard;
        }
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
    roof: { value: 3.37 },
    arriving: false,
    revision: 0,
  };
  let winding,
    age,
    streetAge,
    bank,
    beat,
    impact,
    lastBeat,
    relay,
    escape,
    garageFired;
  // The last bank stays on long enough to look around as the ceiling drops.
  const collapse = 4.4;
  const strike = collapse + 0.79;
  const clearAt = collapse + 1.47;
  // Banks close from the horizon to the edge of the driveway. The final
  // run waits for the door to shut so a slow look around cannot miss it.
  const far = [
    [0.58, 51],
    [1.02, 39],
    [1.41, 33],
    [1.76, 27],
  ];
  // Each relay powers one more band around the car. The last row
  // comes on directly overhead, then the power fails from the far end.
  const rows = [
    [0.36, 30],
    [0.83, 24],
    [1.23, 20],
    [1.58, 16],
    [1.91, 12],
    [2.21, 8],
    [2.48, 4],
    [2.72, 0],
  ];
  const near = [
    [0.27, 21],
    [0.82, 15],
    [1.22, 9],
    [1.53, 3],
    [2.23, -1],
  ];
  const heart = [
    0.29, 1.06, 1.76, 2.39, 2.96, 3.49, 3.99, 4.46, 4.93, 5.43, 5.91, 6.39,
    6.91, 7.46, 8.07,
  ];
  const outsideHeart = [0.32, 0.84, 1.31, 1.75, 2.15, 2.61, 3.15, 3.77];
  function reset(day) {
    air.foreseen = false;
    winding = relay = escape = 0;
    air.roof.value = 3.37;
    garageFired = false;
    crossingLight.value.set(0, -2, 64, 0);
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
  function sequence(dt, failed, onFoot, cue, exiting) {
    const b = banks.value,
      fx = shock.value,
      room = crossingLight.value;
    if (!failed) {
      winding += dt;
      const sag = smooth(winding, 0, 1.02);
      immersion.value = 0.19 * sag;
      fx.x = 0.26 * sag;
      return;
    }
    if (age < 0) {
      age = 0;
      cue("cut", 1);
    }
    const prior = age;
    age += dt;
    // An early exit lets the view clear before the driver's head crosses
    // the door frame. This is latched so an ignition retry cannot replay it.
    if (exiting || onFoot || escape > 0)
      escape = Math.min(1, escape + dt / 0.32);
    const time = age - collapse;
    const was = prior - collapse;
    const cover =
      smooth(age, 0, 1.32) * (1 - smooth(time, 0.55, 1.43)) * (1 - escape);
    air.roof.value = 3.37 - 1.17 * smooth(age, 2.74, collapse + 0.29);
    room.x = cover * 1.31 - 0.155;
    if (!relay) room.y = 38;
    if (relay < rows.length && age >= rows[relay][0]) {
      room.y = rows[relay++][1] - 0.17;
      if (!escape) cue("relay", 0.15 + (0.78 * relay) / rows.length);
      air.revision++;
    }
    room.z = 64 - 69 * smooth(time, 0, 0.83);
    room.w =
      cover *
      (0.16 + 0.83 * smooth(age, 1.44, 2.69)) *
      (1 - smooth(time, 0.3, 0.82));
    if (was < 0.16 && time >= 0.16 && !escape) cue("rush", 0.86);
    if (prior < strike && age >= strike && !escape) {
      cue("strike", 1);
      impact = 0.85;
    }

    immersion.value = Math.max(immersion.value, smooth(age, 0, 1.19));
    fx.x =
      (0.26 * smooth(winding, 0, 1.02) + 0.29 * smooth(age, 0, 0.48)) *
        (1 - smooth(age, 0.49, 1.35)) +
      0.81 *
        smooth(time, 0.56, 0.81) *
        (1 - smooth(time, 0.84, 1.26)) *
        (1 - escape);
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
      if (outside || escape) cue("bank", weight);
      impact = weight;
      air.revision++;
    }
    if (beat < pulses.length && clock >= pulses[beat]) {
      const volume = outside
        ? 1 - 0.66 * smooth(clock, 2.23, 3.69)
        : 0.81 - 0.62 * smooth(clock, 6.68, 8.3);
      if (age - lastBeat > 0.36) {
        cue("heart", volume);
        fx.y = volume;
        lastBeat = age;
      }
      beat++;
    }
    // A single bank over the garage strikes early. Its light reaches
    // the cabin before the lamps above the road have come on.
    if (was < 0.08 && time >= 0.08 && !escape) cue("approach", 1);
    const garageAt = escape ? 1.64 : collapse + 1.13;
    if (!garageFired && age >= garageAt) {
      garageFired = true;
      cue("garage", 0.84);
      impact = 0.74;
      air.revision++;
    }
    if (prior < clearAt && age >= clearAt) cue("thought");
    b.w =
      smooth(age, garageAt, garageAt + 0.12) *
      (1 - smooth(streetAge, 2.23, 2.59));
    fx.z =
      b.w * (0.17 + 0.83 * (1 - smooth(age, garageAt + 0.13, garageAt + 0.78)));
    fx.w = impact;
    if (streetAge >= 4.46) {
      shock.value.set(0, 0, 0, 0);
      air.arriving = false;
    }
  }
  function update(dt, failed, onFoot, cue, exiting) {
    if (air.arriving && dt > 0) sequence(dt, failed, onFoot, cue, exiting);
    const ahead =
      air.arriving && (winding > 0.28 || age >= 0) && age < strike && !escape;
    if (ahead !== air.foreseen) {
      air.foreseen = ahead;
      air.revision++;
    }
    const t = immersion.value;
    sky.visible = t < 0.86;
    overcast.value = smooth(t, 0.02, 0.84);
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
