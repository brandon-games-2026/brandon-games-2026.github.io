import * as T from "./three.js";

// Save a few low-resolution views from the existing render pass. No second
// rendering of the neighborhood, screen readbacks, storage or device camera.
export function playback({ tex, mats, part, prop, lightMaterial }) {
  const still = () => new T.WebGLRenderTarget(448, 252, { depthBuffer: false });
  const frames = Array.from({ length: 17 }, still);
  let pending = -1;
  for (let i = 0; i < frames.length; i++) tex["still" + i] = frames[i].texture;
  const copy = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const material = new T.ShaderMaterial({
    uniforms: {
      source: { value: null },
      scale: { value: new T.Vector2(1, 1) },
    },
    vertexShader: `varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `uniform sampler2D source;uniform vec2 scale;varying vec2 v;
     void main(){
       vec2 q=v-.5;
       vec3 c=texture2D(source,.5+q*scale).rgb;
       float film=dot(c,vec3(.28,.61,.11));
       c=mix(c,vec3(1.02,.98,.87)*film,.56);
       c=pow(c,vec3(.86))*(1.-.94*dot(q,q));
       gl_FragColor=vec4(c,1.);
     }`,
  });
  copy.add(new T.Mesh(new T.PlaneGeometry(2, 2), material));
  const delay = [still(), still(), still(), still()];
  let shutter, rack, age, saved, tape, head, until, live, approached;
  const clock = { value: 0 };
  // Windowed phosphor, a slight bow in the glass and a rolling sync line.
  for (let i = 0; i < 3; i++) {
    const screen = new T.MeshBasicMaterial({ map: frames[i].texture });
    screen.onBeforeCompile = (shader) => {
      lightMaterial(shader);
      shader.uniforms.syncTime = clock;
      shader.fragmentShader =
        "uniform float syncTime;\n" +
        shader.fragmentShader.replace(
          "#include <map_fragment>",
          `
        vec2 q=vMapUv*2.-1.;
        vec2 warp=q*(1.+.054*dot(q,q));
        float t=syncTime;
        float band=1.-smoothstep(.01,.19,abs(fract(.14*t+.5*q.y)-.5));
        vec2 uv=.5+warp*vec2(.38,.477);
        uv.x+=.006*band*sin(153.*q.y+t);
        vec3 image=texture2D(map,uv).rgb;
        float lum=dot(image,vec3(.3,.59,.11));
        float scan=.84+.16*cos(221.*q.y);
        float edge=1.-smoothstep(1.,1.049,max(abs(warp.x),abs(warp.y)));
        float dust=fract(52.982*fract(dot(floor(uv*260.),vec2(.06711,.005837))+floor(t*9.)*.81));
        diffuseColor.rgb=edge*vec3(.59,.88,.9)*(.06+lum*2.7+.039*dust)*scan*(1.-.32*band);
        `,
        );
    };
    screen.defines = { KEEP_LIGHT: 1 };
    mats["feed" + i] = screen;
  }
  // A short, silent loop of the actual walk up to the door. Freeze
  // recording during the door gesture so it never records the room.
  const trail = Array.from(
    { length: 16 },
    () => new T.WebGLRenderTarget(256, 144, { depthBuffer: false }),
  );
  let savedViews = 0,
    deadline = 0;
  const monitor = (mats.rewind = mats.feed0.clone());
  monitor.onBeforeCompile = mats.feed0.onBeforeCompile;
  function play(t) {
    const index = Math.floor((t - 0.45) * 5);
    if (index < 0 || !savedViews) monitor.map = frames[0].texture;
    else {
      const current = index % (savedViews + 7);
      monitor.map =
        current < savedViews
          ? trail[
              (headOfWalk - savedViews + current + trail.length) % trail.length
            ].texture
          : frames[1].texture;
    }
  }
  let headOfWalk = 0;
  function build(door, draw) {
    shutter = prop(door.a, 0, door.b, draw);
    shutter.rotation.y = door.angle;
    shutter.userData.dynamic = true;
    // Pull full-size panels up behind the lintel.
    for (const mesh of shutter.children) {
      mesh.material = mesh.material.clone();
      mesh.material.onBeforeCompile = (shader) => {
        lightMaterial(shader);
        shader.vertexShader = shader.vertexShader.replace(
          "lot=p.xyz;",
          "p.y=min(p.y,2.85);lot=p.xyz;",
        );
      };
    }
    rack = prop(door.a, 0, door.b, () => {
      // A shallow unlit bay behind the moving garage door.
      part(-4.3, 1.44, 0.076, 4.94, 2.89, 0.09, 0x030503, "lit");
      for (const side of [-1, 1])
        part(-4.3 + side * 2.41, 1.46, 0.66, 0.1, 2.86, 1.13, 0x212120);
      part(-4.3, 0.065, 0.62, 4.88, 0.09, 1.24, 0x2d2924);
      for (let row = 0; row < 3; row++) {
        part(-4.3, 0.16 + row * 0.84, 0.68, 4.6, 0.08, 0.89, 0x383833);
        for (let col = 0; col < 4; col++) {
          const x = -4.3 + (col - 1.5) * 1.124,
            y = 0.59 + row * 0.84;
          const feed = (col + row * 2) % 3;
          const deep = 0.95 + 0.048 * Math.cos(row * 4 + col);
          part(x, y, deep - 0.32, 1.08, 0.773, 0.64, 0x252727);
          part(x - 0.058, y, deep, 0.901, 0.689, 0.039, 0x101110);
          part(
            x - 0.058,
            y,
            deep + 0.022,
            0.844,
            0.639,
            1,
            0xffffff,
            "feed" + feed,
            "plane",
          );
          part(
            x + 0.462,
            y - 0.236,
            deep + 0.017,
            0.031,
            0.018,
            0.026,
            0xd53f25,
            "lit",
          );
          for (let i = 0; i < 2; i++)
            part(
              x + 0.458,
              y + 0.185 - 0.139 * i,
              deep + 0.025,
              0.086,
              0.086,
              0.048,
              0x686256,
            );
        }
      }
      part(
        -4.3,
        0.093,
        1.6,
        9.6,
        6,
        1,
        0x7ab7ba,
        "glow",
        "plane",
        -Math.PI / 2,
      );
      part(-4.3, 1.4, 1.18, 7.4, 4.3, 1, 0x304440, "glow", "plane");
    });
    rack.rotation.y = door.angle;
    rack.userData.dynamic = true;
    reset();
  }
  function reset() {
    headOfWalk = savedViews = deadline = 0;
    pending = -1;
    saved = [];
    age = tape = head = until = clock.value = 0;
    live = approached = false;
    shutter.position.y = 0;
    rack.visible = false;
    mats.feed2.map = frames[2].texture;
  }
  function tick(dt, x, z, free) {
    if (!free) return;
    age += dt;
    clock.value = age;
    const range = Math.hypot(x - 22.3, z - 14.8);
    if (range < 10) approached = true;
    // The motor stalls, then finishes pulling the door up. The bottom
    // edge descends again once the player has moved beyond this block.
    const lift =
      (0.22 * T.MathUtils.smoothstep(age, 0.86, 1.5) +
        0.78 * T.MathUtils.smoothstep(age, 1.92, 3.75)) *
      (1 - T.MathUtils.smoothstep(range, 41, 54));
    shutter.position.y = 2.74 * lift;
    rack.visible = lift > 0.001;
    live = approached && range < 14;
  }
  function record(renderer, target, mode, failed, atDoor) {
    const slot =
      mode === "room" ||
      (mode === "sit" && pending === 15) ||
      (mode === "wake" && pending === 16) ||
      (mode === "walk" && (pending === 7 || pending === 12))
        ? pending
        : mode === "bed" || mode === "wake"
          ? 0
          : mode === "car" && failed
            ? 1
            : mode === "walk" && failed
              ? 2
              : -1;
    pending = -1;
    if (slot < 0) return;
    let out;
    if (!saved[slot] || slot === 8 || slot === 9 || slot === 12) {
      saved[slot] = true;
      out = frames[slot];
    } else if (slot === 2 && live && age > until) {
      until = age + 0.23;
      out = delay[head];
      head = (head + 1) % delay.length;
      // The picture continues to turn for a moment after you stop.
      if (++tape >= delay.length) mats.feed2.map = delay[head].texture;
    } else if (slot === 2 && !atDoor && age >= deadline) {
      deadline = age + 0.2;
      out = trail[headOfWalk];
      savedViews = Math.min(savedViews + 1, trail.length);
      headOfWalk = (headOfWalk + 1) % trail.length;
    } else return;
    const aspect = target.width / target.height / (16 / 9);
    material.uniforms.scale.value.set(
      Math.min(1, 1 / aspect),
      Math.min(1, aspect),
    );
    material.uniforms.source.value = target.texture;
    renderer.setRenderTarget(out);
    renderer.render(copy, camera);
  }
  return {
    build,
    tick,
    record,
    reset,
    play,
    remember: (slot) => {
      pending = slot;
    },
    approach(i) {
      if (!savedViews) return frames[2].texture;
      const behind = 1 + Math.round((savedViews - 1) * (2 - i) * 0.5);
      return trail[(headOfWalk - behind + trail.length) % trail.length].texture;
    },
    has: (slot) => !!saved[slot],
    photo: (slot) => frames[saved[slot] ? slot : 0].texture,
  };
}
