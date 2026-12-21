import * as T from "./three.js";

const { sin, cos, PI: pi } = Math;
const S = T.MathUtils.smoothstep;

// A scuffed rubber ball, with the label on the rubber itself. No sprites
// face the player. Rotation follows distance on the ground, even in reverse.
function rubber() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const g = c.getContext("2d");
  g.fillStyle = "#b1160e";
  g.fillRect(0, 0, 1024, 512);
  for (const y of [105, 390]) {
    g.fillStyle = "#e3bb7e";
    g.fillRect(0, y, 1024, 11);
    g.fillRect(0, y + 17, 1024, 4);
  }
  for (let i = 0; i < 2; i++) {
    g.save();
    g.translate(256 + i * 512, 260);
    g.rotate(-0.14);
    g.beginPath();
    g.ellipse(0, 0, 119, 57, 0, 0, 2 * pi);
    g.fillStyle = "#e7c08b";
    g.fill();
    g.strokeStyle = "#72241e";
    g.lineWidth = 5;
    g.stroke();
    g.font = "82px Hand";
    g.fillStyle = "#37241d";
    g.textAlign = "center";
    g.fillText("Evie", 0, 24);
    g.restore();
  }
  let seed = 52;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 34000; i++) {
    g.fillStyle = rand() < 0.5 ? "rgba(20,12,6,.21)" : "rgba(255,209,132,.13)";
    g.fillRect(rand() * 1024, rand() * 512, rand() * 5, rand() * 3);
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
let ballTexture;
export function playBall({ bend }) {
  const material = new T.ShaderMaterial({
    uniforms: {
      bend,
      rubber: { value: (ballTexture ??= rubber()) },
      intensity: { value: 1 },
    },
    vertexShader: `
 uniform float bend;varying vec3 n;varying vec2 st;
 void main(){
    vec4 p=modelMatrix*vec4(position,1.);
    p.xz+=bend*(sin(p.zx*.045)-sin(cameraPosition.zx*.045));
    n=normalize(mat3(modelMatrix)*normal);
    st=uv;gl_Position=projectionMatrix*viewMatrix*p;
 }`,
    fragmentShader: `
 uniform sampler2D rubber;uniform float intensity;varying vec2 st;varying vec3 n;
 void main(){
    vec3 color=texture2D(rubber,st).rgb;
    float light=max(0.,dot(n,normalize(vec3(-.27,.87,.38))));
    vec3 shaded=color*(.13+.8*light+.11*n.y)+.12*pow(light,46.);
    gl_FragColor=vec4(shaded*intensity,1.);
 }`,
  });
  const group = new T.Group();
  const ball = new T.Mesh(new T.SphereGeometry(0.154, 32, 20), material);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(0.8, 0.8),
    new T.ShaderMaterial({
      uniforms: { bend, opacity: { value: 1 } },
      transparent: true,
      depthWrite: false,
      vertexShader: `
 uniform float bend;varying vec2 st;
 void main(){vec4 p=modelMatrix*vec4(position,1.);
 p.xz+=bend*(sin(p.zx*.045)-sin(cameraPosition.zx*.045));st=uv;
 gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader: `varying vec2 st;uniform float opacity;void main(){vec2 v=st-.5;gl_FragColor=vec4(.004,.003,.002,opacity*exp(-21.*dot(v,v)));}`,
    }),
  );
  shadow.rotation.x = -pi / 2;
  group.add(ball, shadow);
  group.visible = false;
  function pose(x, z, height, hop, angle, spin, light = 1) {
    group.visible = true;
    group.position.set(x, height, z);
    group.rotation.y = angle;
    ball.rotation.x = spin;
    ball.position.y = 0.154 + hop;
    material.uniforms.intensity.value = light;
    shadow.material.uniforms.opacity.value = 0.87 / (1 + hop * 4);
    shadow.scale.setScalar(1 + hop * 0.84);
  }
  return { group, pose };
}

// Draw a small palm impression with gaps between the pads and broken ridges.
function moisture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  g.fillStyle = "#000";
  g.fillRect(0, 0, 512, 512);
  g.fillStyle = "#f80000";
  function pad(x, y, w, h, r) {
    g.beginPath();
    g.ellipse(x, y, w, h, r, 0, 2 * pi);
    g.fill();
  }
  pad(244, 304, 98, 83, -0.23);
  pad(231, 372, 73, 46, 0.1);
  pad(315, 344, 51, 72, 0.45);
  pad(366, 295, 32, 62, 0.63);
  pad(407, 234, 24, 39, 0.59);
  for (const [x, y, a] of [
    [127, 129, -0.345],
    [197, 68, -0.105],
    [271, 52, 0.065],
    [336, 91, 0.234],
  ]) {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    pad(0, 0, 20, 30, 0);
    pad(0, 52, 21, 17, 0);
    pad(0, 100, 23, 26, 0);
    g.restore();
  }
  let seed = 33;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 22000; i++) {
    g.fillStyle = "rgba(0,0,0," + rand() * 0.92 + ")";
    g.fillRect(rand() * 512, rand() * 512, rand() * 6, rand() * 3);
  }
  // A second channel holds the numbers drawn with one wet finger.
  g.globalCompositeOperation = "lighter";
  g.strokeStyle = "#00ff00";
  g.lineWidth = 16;
  g.lineCap = "round";
  g.lineJoin = "round";
  g.beginPath();
  g.moveTo(51, 208);
  g.bezierCurveTo(136, 157, 159, 232, 69, 249);
  g.bezierCurveTo(174, 226, 145, 350, 43, 306);
  g.stroke();
  g.fillStyle = "#00ff00";
  pad(190, 225, 10, 11, 0);
  pad(186, 291, 9, 12, 0);
  g.beginPath();
  g.moveTo(254, 219);
  g.lineTo(291, 191);
  g.lineTo(283, 313);
  g.stroke();
  g.beginPath();
  g.moveTo(448, 196);
  g.lineTo(373, 195);
  g.lineTo(364, 245);
  g.bezierCurveTo(457, 196, 467, 334, 366, 305);
  g.stroke();
  return new T.CanvasTexture(c);
}

export function condensation(bend) {
  const age = { value: 0 },
    variant = { value: 0 };
  const m = new T.ShaderMaterial({
    uniforms: { bend, age, variant, marks: { value: moisture() } },
    transparent: true,
    depthWrite: false,
    vertexShader: `
    uniform float bend;
    varying vec2 st;
    void main(){
      vec4 p=modelMatrix*vec4(position,1.);
      p.xz+=bend*(sin(p.zx*.045)-sin(cameraPosition.zx*.045));
      gl_Position=projectionMatrix*viewMatrix*p;st=uv;
    }`,
    fragmentShader: `
   varying vec2 st;uniform float age,variant;uniform sampler2D marks;
   float rnd(vec2 p){return fract(sin(dot(p,vec2(17.3,81.1)))*9352.31);}
   float palm(vec2 a,float s,float at){
     vec2 point=st;if(variant>.5)point.x=1.-point.x;vec2 p=(point-a)*vec2(4.9*s,3.77);
     p.y+=.027*min(max(age-at-.21,0.),1.2);
     vec2 uv=.5+mat2(.983,.182,-.182,.983)*p;
     return texture2D(marks,uv).r*smoothstep(at,at+.11,age);
   }
   void main(){
      float fog=smoothstep(0.,1.63,age);
      float drop=rnd(floor(st*vec2(112.,99.)));
      float trail=rnd(floor(st*vec2(257.,1.)));
      float grain=rnd(floor(st*577.));
      float wipe=texture2D(marks,st).g*smoothstep(st.x,st.x+.061,(age-2.86)*.58);
      float mark=max(palm(vec2(.305,.734),1.,1.48),palm(vec2(.648,.64),-1.,2.24));
      if(variant>1.5&&variant<2.5)wipe=0.;
      if(variant>2.5)mark=0.;
      if(variant>.5&&variant<1.5)mark=max(mark,palm(vec2(.44,.23),1.,4.65));
      float run=step(.945,trail)*smoothstep(.0,.31,st.y-.87+age*.083);
      float haze=.76+.086*grain+.078*drop-.18*run;
      vec3 light=vec3(.316,.423,.415)*(.39+.71*st.y)*haze;
      light+=.093*exp(-abs(st.y-.97)*10.);
      gl_FragColor=vec4(mix(light,vec3(.009,.014,.012),max(mark,wipe)*.98),fog*.93);
   }`,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(1.4, 1.185), m);
  mesh.position.set(2, 1.828, -4.707);
  mesh.visible = false;
  mesh.renderOrder = 3;
  function update(t, pattern = 0) {
    mesh.visible = t > 0;
    age.value = Math.min(8, t);
    variant.value = pattern;
  }
  return { mesh, update };
}
