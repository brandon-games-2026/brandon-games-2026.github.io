import * as T from "./three.js";

// The room has no entrance. Its ceiling, concrete floor and columns extend
// past every window. Keep a single draw call for all of the repeating bays.
export function crossing(world, origin, tex, state, roof) {
  const room = new T.Scene();
  room.background = new T.Color();
  const finish = new T.ShaderMaterial({
    uniforms: {
      roof,
      haze: { value: room.background },
      state,
      plaster: { value: tex.concrete },
      tiles: { value: tex.tile },
    },
    vertexShader: `
      varying vec3 p,n;
      varying float kind;
      uniform float roof;
      void main(){
        kind=instanceColor.r;
        p=(instanceMatrix*vec4(position,1.)).xyz;
        // The ceiling, top mouldings and columns move as one. Skirting
        // stays on the floor, the painted stripe stays at shoulder height.
        if(kind<.5 || p.y>3.)p.y+=roof-3.37;
        n=normal;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      varying vec3 p,n;
      varying float kind;
      uniform float roof;
      uniform sampler2D plaster,tiles;
      uniform vec3 haze;
      uniform vec4 state;
      // Light stops at a real row of fixtures. Pools overlap on the floor.
      float power(vec2 lamp) {
        float range=max(abs(lamp.x),abs(lamp.y));
        return smoothstep(state.y-1.4,state.y+.4,range)*
          (1.-smoothstep(state.z-1.,state.z+3.,range));
      }
      vec3 grid(vec2 pos,float w) {
        vec2 lamp=floor(pos/vec2(4.,4.)+.5)*4.;
        vec2 d=abs(pos-lamp);
        vec2 q=d-vec2(.85,.242);
        float edge=max(q.x,q.y);
        float bulb=1.-smoothstep(-w,w,edge);
        float tray=1.-smoothstep(-w,w,edge-.058);
        float light=power(lamp);
        float glow=exp(-2.2*length(max(q,0.)));
        vec3 c=texture2D(tiles,pos/4.).rgb*vec3(.27,.306,.265);
        c*=.021+.979*light*(.31+.69*glow);
        c=mix(c,vec3(.012,.016,.013),tray);
        float tube=1.-.21*cos(d.y*24.)-.11*cos(d.x*96.)*(1.-smoothstep(.01,.05,w));
        c+=vec3(.89,1.,.83)*light*(bulb*tube*2.3+.27*glow);
        return c;
      }
      void main(){
        float dist=length(p-cameraPosition);
        vec2 strip=mod(p.xz+2.,4.)-2.;
        float light=power(p.xz-strip);
        float spill=exp(-.38*dot(strip,strip));
        float area=smoothstep(state.y-4.,state.y+1.,max(abs(p.x),abs(p.z)))*
          (1.-smoothstep(state.z-2.,state.z+4.,max(abs(p.x),abs(p.z))));
        vec2 face=vec2(p.x+p.z,p.y);
        vec2 uv=abs(n.y)>.5?p.xz:face;
        vec3 paint=texture2D(plaster,uv*.27).rgb;
        vec3 color=vec3(.0);
        if(kind<.5){
          float w=clamp(length(fwidth(p.xz))*.47,.008,.34);
          color=grid(p.xz,w);
        }else if(kind<1.5){
          // Linoleum with scuffed wax and broken reflections of the tubes.
          vec2 seam=abs(fract(p.xz*1.5)-.5);
          vec3 grain=texture2D(plaster,p.xz*1.27).rgb;
          float lino=.52+.46*paint.r+.22*(grain.g-.5);
          lino*=1.-.28*(1.-smoothstep(.0,.01,min(seam.x,seam.y)))*(1.-smoothstep(4.,17.,dist));
          vec2 post=mod(p.xz,8.)-4.;
          float base=length(max(abs(post)-.49,0.));
          float ao=1.-.89*exp(-base*2.8);
          color=vec3(.21,.245,.207)*lino*(.009+.28*area+.75*spill*light)*ao;
          vec2 hit=p.xz+(p.xz-cameraPosition.xz)*(roof/cameraPosition.y);
          hit+=(grain.rg+paint.bg-1.)*.16;
          float blur=clamp(length(fwidth(hit))*.38+.077,.07,.51);
          color+=grid(hit,blur)*ao*(.028+.069*smoothstep(2.,12.,dist))*(.44+.59*grain.r);
          color*=1.-.76*exp(-.34*dot(p.xz,p.xz));
        }else{
          float ao=smoothstep(.0,.44,p.y)*(1.-smoothstep(roof-.41,roof-.03,p.y));
          float side=abs(n.z)>.5?.89:.53;
          vec3 plasterColor=vec3(.55,.58,.44)*(.6+.54*paint.r);
          if(p.y<1.07)plasterColor=vec3(.094,.191,.164)*(.57+.41*paint.g);
          if(abs(p.y-1.14)<.029)plasterColor=vec3(.064,.115,.108);
          if(kind>2.5)plasterColor=vec3(.056,.068,.055);
          color=plasterColor*(.051+.949*ao)*side*(.008+.61*area+.26*spill*light);
        }
        vec3 mist=haze;
        color=mix(mist,color,exp(-.00174*dist*dist));
        gl_FragColor=vec4(color,1.);
      }`,
  });
  const pieces = [];
  function box(x, y, z, w, h, d, kind) {
    pieces.push([
      new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z),
      new T.Color(kind, 0, 0),
    ]);
  }
  box(0, 3.42, 0, 128, 0.1, 128, 0);
  box(0, -0.05, 0, 128, 0.1, 128, 1);
  for (let x = -36; x <= 36; x += 8)
    for (let z = -36; z <= 36; z += 8) {
      box(x, 1.69, z, 0.91, 3.38, 0.91, 2);
      box(x, 0.087, z, 0.96, 0.174, 0.96, 3);
      box(x, 3.32, z, 1.02, 0.1, 1.02, 3);
    }
  const bays = new T.InstancedMesh(new T.BoxGeometry(), finish, pieces.length);
  pieces.forEach(([m, c], i) => {
    bays.setMatrixAt(i, m);
    bays.setColorAt(i, c);
  });
  room.add(bays);

  // Render the hall from the player's actual pose. A depth-tested shell
  // just beyond the car keeps the wheel, glass, hands and seats in front.
  const view = new T.PerspectiveCamera();
  const image = new T.WebGLRenderTarget(1, 1);
  const windowMaterial = new T.ShaderMaterial({
    side: T.BackSide,
    transparent: true,
    depthWrite: true,
    uniforms: {
      state,
      hall: { value: image.texture },
      size: { value: new T.Vector2() },
    },
    vertexShader: `
      varying vec3 ray;
      void main(){
        vec4 point=modelMatrix*vec4(position,1.);
        ray=point.xyz-cameraPosition;
        gl_Position=projectionMatrix*viewMatrix*point;
      }`,
    fragmentShader: `
      varying vec3 ray;
      uniform vec4 state;
      uniform vec2 size;
      uniform sampler2D hall;
      void main(){
        vec3 d=normalize(ray);
        // A band of darkness travels from behind the passenger, across
        // the windscreen and finally over the driver's shoulder.
        float along=.5+.5*dot(d,vec3(-.49,.31,.813));
        float phase=state.x+along-1.;
        if(phase<=-.136)discard;
        float edge=smoothstep(-.136,.012,phase);
        vec3 scene=texture2D(hall,gl_FragCoord.xy/size).rgb;
        scene*=.012+.988*smoothstep(.0,.155,phase);
        gl_FragColor=vec4(scene,edge);
      }`,
  });
  const glass = new T.Mesh(new T.BoxGeometry(2.46, 1.83, 5.18), windowMaterial);
  glass.position.copy(origin);
  glass.position.y = 1.04;
  glass.renderOrder = -1;
  glass.visible = false;
  world.add(glass);
  function draw(renderer, camera, output) {
    room.background
      .setRGB(0.046, 0.071, 0.055)
      .multiplyScalar(
        0.035 + 0.965 * T.MathUtils.smoothstep(state.value.z, 8, 42),
      );
    view.position.copy(camera.position).sub(origin);
    view.quaternion.copy(camera.quaternion);
    view.fov = camera.fov;
    view.aspect = camera.aspect;
    view.far = 105;
    view.updateProjectionMatrix();
    renderer.setRenderTarget(output);
    renderer.render(room, view);
  }
  function prepare(renderer, camera, output) {
    if (!glass.visible) return;
    // Cap the extra view on high DPI phones. Never allocate per frame.
    const scale = Math.min(1, 1024 / output.width);
    image.setSize(
      Math.round(output.width * scale),
      Math.round(output.height * scale),
    );
    windowMaterial.uniforms.size.value.set(output.width, output.height);
    draw(renderer, camera, image);
  }
  return { prepare, draw, glass };
}
