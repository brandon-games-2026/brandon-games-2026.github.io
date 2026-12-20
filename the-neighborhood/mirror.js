import * as T from "./three.js";

export const lamps = { value: new T.Vector3() };
const V = (...p) => new T.Vector3(...p);
const center = V(0.008, 1.347, -0.26);
const width = 0.333,
  height = 0.089;
const face = new T.Quaternion().setFromEuler(
  new T.Euler(0.017, 0.229, 0, "YXZ"),
);

// Both the shell and the glass reference the optical center on the front face.
export function mount(b) {
  const place = (...v) =>
    V(...v)
      .applyQuaternion(face)
      .add(center)
      .toArray();
  const black = 0x19191c;
  b.block(
    [0, 1.476, -0.484],
    [0.079, 0.092, 0.024],
    0x2b2a29,
    0.01,
    4,
    [-0.865, 0, 0],
  );
  b.wire(
    [[0, 1.48, -0.46], [0.009, 1.414, -0.393], place(0, 0.009, -0.053)],
    0.012,
    black,
  );
  b.block(place(0, 0, -0.048), [0.077, 0.061, 0.054], 0x27282a, 0.022, 4, face);
  b.block(
    place(0, 0, -0.031),
    [width + 0.017, height + 0.018, 0.055],
    black,
    0.023,
    4,
    face,
  );
  b.block(
    place(0, 0, -0.014),
    [width + 0.009, height + 0.01, 0.025],
    0x37383a,
    0.012,
    4,
    face,
  );
  b.block(
    place(0, -0.055, -0.014),
    [0.044, 0.014, 0.032],
    0x232225,
    0.006,
    4,
    face,
  );
  for (let i = -3; i <= 3; i++)
    b.block(
      place(i * 0.005, -0.056, 0.002),
      [0.002, 0.009, 0.002],
      0x454546,
      0,
      4,
      face,
    );
  return place(0.125, -0.05, -0.016);
}

// A single wide rear frustum is cached until the lighting or scenery changes.
// Each point on the silvered face samples its own reflected ray as the eye
// moves. The side glass has a separate view from outside the body.
export function rearMirror({ cabin, bend, glazing, prop, part }) {
  const target = new T.WebGLRenderTarget(544, 208, {
    depthTexture: new T.DepthTexture(544, 208),
  });
  // Clip past the front seats, leaving the rear headrests and pillars
  // around the glass, even on the narrowest landscape viewport.
  const cam = new T.PerspectiveCamera(23, 544 / 208, 1.89, 145);
  const axis = V(0, 0, 1).applyQuaternion(face);
  const eye = V(0.38, 1.328, 0.458);
  cam.position
    .copy(eye)
    .addScaledVector(axis, -2 * eye.clone().sub(center).dot(axis))
    .add(cabin.position);
  cam.rotation.y = Math.PI;
  cam.updateMatrixWorld();
  const program = new T.ShaderMaterial({
    uniforms: {
      rear: { value: target.texture },
      bend,
      geometry: { value: target.depthTexture },
      early: { value: false },
      lamps,
      optics: {
        value: new T.Matrix4().multiplyMatrices(
          cam.projectionMatrix,
          cam.matrixWorldInverse,
        ),
      },
      observer: { value: cam.position },
      base: { value: cabin.position },
    },
    vertexShader: `
      uniform float bend;
      varying vec2 st;
      varying vec3 spot;
      void main(){
        st=uv;
        vec4 p=modelMatrix*vec4(position,1.);
        spot=p.xyz;
        p.xz+=bend*(sin(p.zx*.045)-sin(cameraPosition.zx*.045));
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader: `
      varying vec2 st;
      varying vec3 spot;
      uniform sampler2D rear;
      uniform mat4 modelMatrix;
      uniform vec3 observer;
      uniform vec3 base;
      uniform float bend;
      uniform mat4 optics;
      uniform sampler2D geometry;
      uniform bool early;
      uniform vec3 lamps;
      // During the failed start the same rear window briefly looks into a
      // fluorescent hall. Its floor and ceiling share a vanishing point.
      vec3 hall(vec3 ray){
        vec2 dir=ray.xy/max(ray.z,.05);
        float h=dir.y+.051;
        float d=1./max(.006,abs(h));
        vec2 tile=vec2(dir.x*d,d)/vec2(1.79,4.9);
        vec2 q=abs(fract(tile)-.5);
        float blur=clamp(length(fwidth(tile))*.3,.012,.4);
        float lamp=max(q.x-.241,q.y-.188);
        float tube=1.-smoothstep(-blur,.035+blur,lamp);
        float haze=exp(-.028*d);
        float glow=exp(-6.*length(q));
        vec3 c=vec3(.11,.174,.146)*(.38+glow)+vec3(1.14,1.32,1.15)*(tube+.4*glow);
        if(h<0.)c*=.104;
        return mix(vec3(.015,.024,.021),c,haze);
      }
      void main(){
        vec2 offset=st-.5;
        vec2 q=abs(offset*vec2(${width},${height}))-vec2(${width / 2 - 0.012},${height / 2 - 0.012});
        float edge=length(max(q,0.))+min(max(q.x,q.y),0.)-.012;
        if(edge>0.)discard;
        // Slightly convex along the long axis for the driver's blind spots.
        vec3 n=mat3(modelMatrix)*normalize(vec3(offset*vec2(.105,.036),1.));
        vec3 ray=reflect(normalize(spot-cameraPosition),n);
        vec3 p=observer+ray*8.;
        p.xz+=bend*(sin(p.zx*.045)-sin(observer.zx*.045));
        vec4 clip=optics*vec4(p,1.);
        vec2 u=.5+.5*clip.xy/max(.01,clip.w);
        float border=max(abs(u.x-.5),abs(u.y-.5));
        float valid=1.-smoothstep(.438,.5,border);
        vec3 image=texture2D(rear,clamp(u,.002,.998)).rgb;
        float distanceZ=texture2D(geometry,clamp(u,.002,.998)).r;
        // With near=1.89 and far=145 this separates the parcel shelf
        // from the reflected driveway at about three metres.
        float rearWindow=smoothstep(.29,.36,distanceZ);
        if(early)image=mix(image,hall(ray),rearWindow);
        // Headlights catch the dust on the glass. The headrests occlude
        // their cores but the softer glare spills onto the whole mirror.
        if(lamps.x>0.){
          vec2 aim=ray.xy/max(.04,ray.z);
          vec2 projected=aim*(lamps.x+base.z-observer.z)+observer.xy-base.xy-vec2(0.,1.064);
          vec2 delta=vec2(abs(projected.x)-.63,projected.y);
          float bulb=length(max(abs(delta)-vec2(.127,.061),0.));
          float intensity=1.-smoothstep(.0,.052+lamps.x*.007,bulb);
          float halo=1./(1.+dot(delta,delta)*19.);
          float streak=exp(-32.*abs(delta.y)-1.6*abs(delta.x));
          image+=lamps.y*vec3(1.,.82,.57)*((2.8*intensity+.37*halo)*rearWindow+.46*halo+.29*streak);
        }
        vec3 glass=mix(vec3(.008,.012,.016),image*vec3(.87,.94,.93),valid);
        glass+=vec3(.004,.006,.008)*(.24+st.y*st.y);
        glass+=.037*smoothstep(.47,.5,abs(st.y-.5))*(.4+.6*st.y);
        glass*=1.-.54*smoothstep(-.003,0.,edge);
        gl_FragColor=vec4(glass,0.);
        #include <colorspace_fragment>
      }`,
  });
  const surface = new T.Mesh(new T.PlaneGeometry(width, height), program);
  surface.quaternion.copy(face);
  surface.position.copy(center);
  cabin.add(surface);
  // The other car belongs only to the reflected scene. Its three positions
  // are held between heartbeats, never interpolated through the street.
  const sedan = prop(0, 0, 0, () =>
    part(0, 0, 0, 1, 1.366, 1, 0x913126, "lacquer", "sedan"),
  );
  sedan.visible = false;
  let age = -1,
    step = 0,
    dirty = true;
  function reset() {
    age = -1;
    step = 0;
    dirty = true;
    lamps.value.set(0, 0, 0);
  }
  function tick(dt, facing, knock) {
    if (age < 0 || !dt) return;
    const prior = age;
    age += dt;
    const clear = !facing || age >= 3.15;
    const next = clear
      ? 0
      : age >= 2.21
        ? 3
        : age >= 1.72
          ? 2
          : age >= 1.12
            ? 1
            : 0;
    if (next !== step) {
      dirty = true;
      step = next;
      const distance = [0, 12.7, 7.4, 4.28][step];
      sedan.position.copy(cabin.position);
      sedan.position.z += distance + 2.39;
      lamps.value.set(distance, 0, 0);
    }
    if (clear) {
      age = -1;
      return;
    }
    if (step) {
      const t = age - [0, 1.12, 1.72, 2.21][step];
      lamps.value.y = (0.5 + 0.17 * step) * (1 + 0.38 * Math.exp(-t * 8));
      lamps.value.z =
        step === 3
          ? T.MathUtils.smoothstep(t, 0, 0.11) *
            (1 - T.MathUtils.smoothstep(t, 0.69, 0.94))
          : 0;
      if (prior < 2.53 && age >= 2.53) knock();
    }
  }
  function capture(renderer, world, foreseen) {
    surface.visible = false;
    program.uniforms.early.value = foreseen;
    sedan.visible = step !== 0;
    // Omit the exterior window coating for this view from inside the cabin.
    const visible = glazing.visible;
    glazing.visible = false;
    try {
      renderer.setRenderTarget(target);
      renderer.render(world, cam);
      dirty = false;
    } finally {
      glazing.visible = visible;
      sedan.visible = false;
      surface.visible = true;
    }
  }
  return {
    capture,
    tick,
    reset,
    start() {
      age = 0;
    },
    get active() {
      return age >= 0;
    },
    get dirty() {
      return dirty;
    },
  };
}
