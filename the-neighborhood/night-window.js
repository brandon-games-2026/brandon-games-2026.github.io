import * as T from "./three.js";
import { intoRoom } from "./interior.js?v=24";

// The room has no way to face the main road. Look through the blinds
// anyway. A small off-axis camera renders only the view in the opening.
export function nightWindow({ bend, part: b, prop }) {
  const view = new T.Scene(),
    eye = new T.PerspectiveCamera(),
    location = new T.Vector3();
  const frustum = new T.Frustum(),
    matrix = new T.Matrix4(),
    lift = { value: 0 };
  const target = new T.WebGLRenderTarget(368, 320);
  const glass = new T.Mesh(
    new T.PlaneGeometry(1.774, 1.59),
    new T.ShaderMaterial({
      uniforms: { bend, lift, road: { value: target.texture } },
      vertexShader: `varying vec2 st;uniform float bend;
    void main(){vec4 p=modelMatrix*vec4(position,1.);
      p.xz+=bend*(sin(.045*p.zx)-sin(.045*cameraPosition.zx));
      gl_Position=projectionMatrix*viewMatrix*p;st=uv;}`,
      fragmentShader: `varying vec2 st;uniform sampler2D road;uniform float lift;
     void main(){vec2 v=st-.5;
       vec3 c=texture2D(road,st).rgb;
       float slat=smoothstep(.07,.2,fract(st.y*15.))*(1.-smoothstep(.77,.89,fract(st.y*15.)));
       float shade=smoothstep(lift-.01,lift+.001,st.y);
       vec3 street=(c*1.26+vec3(.007,.012,.014))*(1.-.68*dot(v,v));
       gl_FragColor=vec4(mix(street,vec3(.048,.034,.021),slat*shade),1.);}`,
    }),
  );
  glass.position.set(-2.19, 1.782, -4.72);
  glass.visible = false;
  view.background = new T.Color(0x111b1d);
  view.fog = new T.FogExp2(0x192429, 0.061);
  const lamp = new T.HemisphereLight(0xfff6d4, 0x818477, 1.46);
  view.add(lamp);
  const sun = new T.DirectionalLight(0xffd995, 1.23);
  sun.position.set(2, 3, 1);
  view.add(sun);
  let parkedView = false,
    frozen = false;
  let replica,
    road,
    power,
    enabled = false;
  function build(coach) {
    // Sharing the existing bus mesh and its seats keeps the exterior and
    // this view consistent. It is never visible on the street at this time.
    coach.park(0, 0, 0, "315 HOME");
    replica = coach.bus.clone(true);
    coach.hide();
    power = coach.power;
    replica.rotation.y = Math.PI / 2;
    view.add(replica);
    road = prop(
      0,
      0,
      0,
      () => {
        b(0, -0.081, -7, 48, 0.15, 17, 0x393b3a, "concrete");
        b(0, 0.033, -6.48, 46, 0.092, 2.44, 0xbab5a4, "concrete");
        b(0, 0.051, -4.68, 41, 0.025, 0.12, 0xe7cf9a);
        b(0, 5.56, -6, 48, 0.19, 22, 0x9a9d87, "concrete");
        for (let i = -4; i <= 4; i++) {
          b(i * 4, 5.433, -4, 1.52, 0.099, 1.36, 0xe9fffb, "lit");
          b(i * 4, 5.433, -10, 1.52, 0.099, 1.36, 0xe9fffb, "lit");
          b(i * 4, 1.58, -11, 0.15, 3.17, 0.15, 0x323638);
          b(i * 4, 3.31, -11, 0.35, 0.418, 0.35, 0xfde097, "lit");
          b(i * 4, 3.31, -10.77, 3.11, 3.11, 1, 0xffc354, "glow", "plane");
        }
        b(-0.23, 0.568, -6.51, 2.88, 0.104, 0.76, 0x985c35, "walnut");
        for (let j = 0; j < 4; j++)
          b(
            -0.23,
            0.75 + 0.163 * j,
            -6.84,
            2.87,
            0.121,
            0.059,
            0x985c35,
            "walnut",
          );
        for (const s of [-1, 1]) {
          b(-0.23 + s * 1.177, 0.381, -6.48, 0.129, 0.662, 0.617, 0x252527);
          b(-0.23 + s * 1.177, 0.914, -6.9, 0.067, 0.874, 0.068, 0x252527);
        }
        b(1.69, 1.59, -6.66, 0.082, 3.124, 0.082, 0x342f25);
        b(1.69, 2.646, -6.61, 1.03, 1.03, 0.058, 0x184585);
        b(1.69, 2.715, -6.574, 0.71, 0.659, 0.019, 0xf1e8d5);
        b(1.69, 2.807, -6.56, 0.592, 0.326, 0.018, 0x194784);
        for (const s of [-1, 1])
          b(1.69 + 0.24 * s, 2.355, -6.57, 0.12, 0.193, 0.024, 0xf3ecdc);
        b(-1.71, 2.121, -6.66, 0.081, 4.22, 0.081, 0x2b302e);
        b(-1.71, 4.137, -6.66, 0.43, 0.574, 0.43, 0xffdb87, "lit", "pole");
        b(-1.71, 4.168, -6.4, 4.24, 4.24, 1, 0xffdb87, "glow", "plane");
        b(
          -0.25,
          0.115,
          -6.54,
          6.84,
          4.14,
          1,
          0xffc268,
          "glow",
          "plane",
          -Math.PI / 2,
        );
      },
      view,
    );
  }
  function show(t, coach, variant, empty) {
    if (!replica) build(coach);
    enabled = true;
    glass.visible = true;
    parkedView = frozen = false;
    road.position.x = 0;
    replica.visible = !empty;
    const ease = T.MathUtils.smoothstep;
    lift.value = 0.92 * ease(t, 0, 1.29) * (1 - ease(t, 8.91, 9.37));
    const q = ease(t, 1.4, 4.2),
      departure = ease(t, 6.62, 8.92);
    replica.position.set(
      (-15 + 15 * q + 16 * departure) * (variant ? -1 : 1),
      0.039,
      -2.49,
    );
    replica.rotation.y = variant ? -Math.PI / 2 : Math.PI / 2;
    power(1 - 0.985 * ease(t, 4.74, 4.92) + 0.985 * ease(t, 6.31, 6.48));
  }
  // The bed is much closer to the glass than a standing visitor.
  // Offset the road to keep the bench on the sightline from the pillow.
  function terminus(t, coach) {
    if (!replica) build(coach);
    glass.visible = enabled = true;
    road.position.x = 6.32;
    lift.value = 0.956 * T.MathUtils.smoothstep(t, 0, 1.04);
    replica.rotation.y = Math.PI / 2;
    const roll = Math.max(0, t - 1.14);
    replica.position.set(2.21 + roll * roll * 1.34, 0.039, -3.04);
    replica.visible = roll < 3.75;
    // From the pillow only the angle can change. Once the bus leaves,
    // reuse the last empty-stop render regardless of where we look.
    parkedView = !replica.visible;
    power(1);
  }
  function hide() {
    parkedView = frozen = false;
    enabled = false;
    glass.visible = false;
  }
  function draw(renderer, camera) {
    if (frozen || !enabled || !glass.parent) return;
    location
      .copy(camera.position)
      .applyMatrix4(intoRoom.value)
      .sub(glass.position);
    if (location.z < 0.09 || location.z > 6.11) return;
    camera.updateMatrixWorld();
    if (
      !frustum
        .setFromProjectionMatrix(
          matrix.multiplyMatrices(
            camera.projectionMatrix,
            camera.matrixWorldInverse,
          ),
        )
        .intersectsObject(glass)
    )
      return;
    const { x, y, z } = location;
    // The four window edges define the frustum, not the player's yaw.
    eye.position.copy(location);
    eye.position.y += 1.782;
    const f = 0.054 / z;
    eye.projectionMatrix.makePerspective(
      (-0.887 - x) * f,
      (0.887 - x) * f,
      (0.795 - y) * f,
      (-0.795 - y) * f,
      0.054,
      46,
    );
    eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
    const old = bend.value;
    bend.value = 0;
    renderer.setRenderTarget(target);
    renderer.render(view, eye);
    frozen = parkedView;
    bend.value = old;
  }
  return { glass, show, draw, hide, terminus };
}
