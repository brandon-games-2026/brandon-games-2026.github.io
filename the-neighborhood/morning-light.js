import * as T from "./three.js";
const { sin, cos } = Math;
// Local to the starting home. The reflection uses an off-axis camera with
// its near plane just in front of the glass, looking back into the room.
export function morningLight(bend) {
  const time = { value: 0 },
    steam = { value: 0 },
    wet = { value: 0 },
    open = { value: 1 };
  const target = new T.WebGLRenderTarget(288, 244);
  const view = new T.PerspectiveCamera(),
    eye = new T.Vector3(),
    last = new T.Vector3();
  const frustum = new T.Frustum(),
    clip = new T.Matrix4();
  let captured = false,
    lastT = -1,
    wetBefore = false;
  const vertexShader = `
 uniform float bend; varying vec2 st;
 void main(){vec4 p=modelMatrix*vec4(position,1.);
 p.xz+=bend*(sin(.045*p.zx)-sin(.045*cameraPosition.zx));
 st=uv;gl_Position=projectionMatrix*viewMatrix*p;}`;
  const glass = new T.Mesh(
    new T.PlaneGeometry(1.424, 1.205),
    new T.ShaderMaterial({
      uniforms: { surface: { value: target.texture }, bend, steam, time, wet },
      vertexShader,
      fragmentShader: `
    uniform sampler2D surface;uniform float steam,time,wet;varying vec2 st;
    float hash(vec2 k){return fract(sin(dot(k,vec2(27.321,41.377)))*1754.6);}
    void main(){
      vec2 p=st*vec2(73.,61.),cell=floor(p);
      float seed=hash(cell);
      vec2 q=fract(p)-.5+.46*(vec2(hash(cell.yx),seed)-.5);
      float radius=length(q*vec2(1.,.83));
      float bead=(1.-smoothstep(.09,.17,radius))*smoothstep(.68,.9,seed);
      float mask=clamp(.08+.35*wet+.92*steam+.3*(1.-smoothstep(0.,.2,st.y)),0.,1.);
      vec2 uv=vec2(1.-st.x,st.y)+bead*mask*q*.32;
      vec3 c=texture2D(surface,uv).rgb*vec3(.73,.84,.81);
      float edge=length((st-.5)*1.6);
      float fog=steam*clamp(.24+.71*edge+.08*sin(st.y*19.+sin(13.*st.x)+time*.21),0.,.87);
      c=mix(c,vec3(.48,.55,.51),fog);
      c+=vec3(.015,.027,.026)+.024*pow(st.y,5.);
      c+=mask*bead*(.35*smoothstep(.0,.08,q.y)-.051);
      gl_FragColor=vec4(c,1.);
    }`,
    }),
  );
  glass.position.set(2, 1.828, -4.717);
  // A single point batch holds both the floating dust and the shower.
  const cloud = new T.BufferGeometry(),
    coords = [],
    type = [];
  let seed = 217;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 480; i++) {
    const a = rand() * 6.28,
      r = Math.sqrt(rand());
    if (i < 142) {
      coords.push(
        -3.69 + rand() * 2.25,
        0.77 + rand() * 1.72,
        -4.71 + rand() * 3,
      );
      type.push(0);
    } else if (i < 426) {
      coords.push(r * cos(a), rand(), r * sin(a));
      type.push(1);
    } else {
      coords.push(5.18 + r * 0.58 * cos(a), rand(), -3.68 + r * 0.61 * sin(a));
      type.push(2);
    }
  }
  cloud.setAttribute("position", new T.Float32BufferAttribute(coords, 3));
  cloud.setAttribute("kind", new T.Float32BufferAttribute(type, 1));
  const motes = new T.Points(
    cloud,
    new T.ShaderMaterial({
      uniforms: { bend, time, wet, steam },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
    uniform float bend,time,wet,steam;attribute float kind;varying vec4 tint;
    void main(){
      vec3 p=position;float size;
      if(kind<.5){
        p.x+=.076*sin(14.*p.y+.41*time);p.y+=.102*sin(7.*p.x+.31*time);
        float shaft=1.-smoothstep(.19,.86,abs(p.x+2.24+.37*(p.z+4.84)));
        tint=vec4(1.,.82,.47,shaft*(.13+.1*sin(time+13.*p.x)));size=2.8;
      }else if(kind<1.5){
        float h=fract(p.y+time*1.67);
        p=vec3(5.2,1.96,-3.62)+vec3(p.x*(.092+h*.165),-1.78*h*h,p.z*(.092+h*.165));
        tint=vec4(.64,.86,1.,wet*.52);size=3.6;
      }else{
        p.y=.52+2.26*fract(p.y+.11*time);
        p.x+=.16*sin(time*.73+p.z*10.);
        tint=vec4(.72,.84,.86,.041*steam*sin((p.y-.52)*1.39));size=129.;
      }
      vec4 w=modelMatrix*vec4(p,1.);
      w.xz+=bend*(sin(.045*w.zx)-sin(.045*cameraPosition.zx));
      vec4 v=viewMatrix*w;gl_Position=projectionMatrix*v;
      gl_PointSize=clamp(size/max(.38,-v.z),1.,114.);
      if(tint.a<.001)gl_Position=vec4(2.,2.,2.,1.);
    }`,
      fragmentShader: `varying vec4 tint;void main(){vec2 d=gl_PointCoord-.5;
     gl_FragColor=vec4(tint.rgb,tint.a*exp(-19.*dot(d,d)));}`,
    }),
  );
  motes.frustumCulled = false;
  function mount(room) {
    time.value = steam.value = wet.value = open.value = 0;
    captured = wetBefore = false;
    lastT = -1;
    room.add(motes, glass);
  }
  function tick(dt, showering, bed, restored) {
    time.value += dt;
    open.value = bed
      ? Math.max(open.value, T.MathUtils.smoothstep(time.value, 0, 0.78))
      : 1;
    wet.value = showering ? 1 : Math.max(0, wet.value - dt * 2.7);
    steam.value = showering
      ? Math.min(1, steam.value + dt * 0.38)
      : Math.max(0, steam.value - dt * 0.029);
    motes.visible = !restored || wet.value > 0 || steam.value > 0;
  }
  function draw(renderer, world, camera, room) {
    // Only the player’s house has this mirror. It faces the +Z axis.
    eye.copy(camera.position).sub(room.position);
    const dz = eye.z - glass.position.z;
    if (eye.x < 0 || eye.z > 1.5 || dz < 0.14) return;
    glass.updateWorldMatrix(true, false);
    if (
      !frustum
        .setFromProjectionMatrix(
          clip.multiplyMatrices(
            camera.projectionMatrix,
            camera.matrixWorldInverse,
          ),
        )
        .intersectsObject(glass)
    )
      return;
    if (
      captured &&
      wetBefore === !!wet.value &&
      (time.value - lastT < 0.065 || last.distanceToSquared(eye) < 0.00005)
    )
      return;
    last.copy(eye);
    captured = true;
    lastT = time.value;
    wetBefore = !!wet.value;
    view.position.set(eye.x, eye.y, glass.position.z - dz);
    room.localToWorld(view.position);
    view.rotation.y = Math.PI + room.rotation.y;
    const x = eye.x - 2,
      y = eye.y - 1.828,
      f = (dz + 0.012) / dz;
    view.projectionMatrix.makePerspective(
      (x - 0.712) * f,
      (x + 0.712) * f,
      (0.603 - y) * f,
      (-0.603 - y) * f,
      dz + 0.012,
      18,
    );
    view.projectionMatrixInverse.copy(view.projectionMatrix).invert();
    const old = bend.value;
    glass.visible = false;
    bend.value = 0;
    renderer.setRenderTarget(target);
    renderer.render(world, view);
    bend.value = old;
    glass.visible = true;
  }
  return { mount, tick, draw, open };
}
