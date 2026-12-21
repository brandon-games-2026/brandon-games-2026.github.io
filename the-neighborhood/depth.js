import * as T from "./three.js";
import { intoRoom } from "./interior.js?v=24";

// A single reusable aperture. Intersect rays in house coordinates so the
// reflection, well and garage keep their perspective when the player moves.
export function impossibleView(bend) {
  const time = { value: 0 },
    phase = { value: new T.Vector3(0, 0, -1) },
    kind = { value: 0 };
  const pane = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      uniforms: { time, phase, kind, bend, intoRoom },
      vertexShader: `
 uniform float bend;
 uniform mat4 intoRoom;
 varying vec3 pos,eye;
 void main(){
  vec4 w=modelMatrix*vec4(position,1.);
  pos=(intoRoom*w).xyz;eye=(intoRoom*vec4(cameraPosition,1.)).xyz;
  w.xz+=bend*(sin(w.zx*.045)-sin(cameraPosition.zx*.045));
  gl_Position=projectionMatrix*viewMatrix*w;
 }`,
      fragmentShader: `
 varying vec3 pos,eye;
 uniform float time,kind;
 uniform vec3 phase;
 float box(vec2 p,vec2 w){
   vec2 d=abs(p)-w;
   float v=max(d.x,d.y);
   return 1.-smoothstep(-.009,.009+min(.064,fwidth(v)),v);
 }
 vec3 grid(vec2 p){
   vec2 a=fract(p)-.5;
   float d=max(abs(a.x),abs(a.y));
   float lamp=box(a,vec2(.192,.281));
   return vec3(.63,.79,.69)*(.06+.04*step(.012,.5-d)+lamp*1.28+.005/(.017+dot(a,a)));
 }
 vec3 water(vec3 ray){
   vec2 p=pos.xz;
   float wave=.0018*sin(27.*p.y+time*3.)+.003*sin(p.x*20.+time*4.);
   vec3 c=vec3(.012,.029,.027);
   for(int i=0;i<5;i++){
    float j=float(i),u=time-j*.6;
    vec2 q=p-vec2(.24*cos(j*3.14),.41+j*.548);
    if(phase.z>=0.){
      // A second trail leaves the fixed line and makes for the spot
      // the player stopped on. It stays put if they step aside.
      u=phase.z-j*.414;
      q=p-mix(vec2(0.,2.05),phase.xy,j*.25)-vec2(.12*cos(j*3.14),0.);
    }
    float r=length(q)-u*.56;
    wave+=.033*cos(r*46.)*exp(-abs(r)*9.-max(0.,u))*step(0.,u);
    c+=vec3(.46,.62,.49)*box(q,vec2(.063,.145))*(1.-smoothstep(.08,.15,abs(q.y)))*smoothstep(0.,.33,u)*(1.-smoothstep(.42,1.57,u));
   }
   return c+grid((p+ray.xz*3./max(.16,-ray.y)+wave*23.)*.47)*.58;
 }
 vec3 well(vec3 ray){
   vec3 p=pos-vec3(-2.13,.087,2.23);
   vec2 t=(sign(ray.xz)*vec2(3.31,1.82)-p.xz)/(ray.xz+vec2(.000001));
   float k=min(t.x,t.y);
   vec3 w=p+k*ray;
   float z=-w.y/2.34,floorNo=floor(z);
   vec2 q=vec2(t.x<t.y?w.z/1.82:w.x/1.655,z);
   vec2 a=fract(q)-.5;
   vec3 c=vec3(.056,.071,.073)*(.65+.35*step(.04,fract(z)));
   c*=1.-.96*box(a,vec2(.334,.361));
   vec2 win=vec2(.239,.308);
   float on=1.-smoothstep(1.4,1.69,time-.57*floorNo);
   float glow=box(a,win)*step(.012,abs(a.x))*step(.017,abs(a.y));
   c+=mix(vec3(.22,.45,.46),vec3(1.,.54,.18),mod(floorNo+floor(q.x),2.))*(.07+.95*on)*(glow+.009/(.06+dot(a,a)));
   // Lights come rushing back up the shaft from below. The glass
   // fractures at the point the player was standing on.
   float rush=max(0.,phase.z);
   float band=exp(-1.4*abs(z-14.+rush*9.))*step(0.,phase.z);
   c=(c+vec3(1.,.68,.32)*band*(glow*3.+.16))*exp(-.18*z);
   vec2 g=pos.xz-phase.xy;
   float theta=atan(g.y,g.x),r=length(g);
   float seam=abs(sin(5.*theta+.21*sin(r*24.+theta*6.)+.14*sin(44.*r+theta*4.)))*r;
   float crack=(1.-smoothstep(.002,.018,seam))*(1.-smoothstep(.6,2.4,r));
   return c+vec3(.49,.72,.71)*crack*smoothstep(1.46,1.61,rush-r*.28);
 }
 vec3 garage(vec3 ray){
   float ground=step(ray.y,0.);
   float t=(ground>.5?pos.y:3.16-pos.y)/max(.001,abs(ray.y));
   vec2 p=pos.xz+ray.xz*t;
   vec3 c=grid(p*vec2(.36,.34));
   if(ground>.5)c=c*.136+vec3(.047,.058,.052)+.053*box(fract(p*.5)-.5,vec2(.49));
   float stripe=fract((-p.x-5.)/4.);
   float pillars=abs(fract(p.y/4.)-.5);
   if(pillars<.025&&stripe<.045)c*=.37;
   c=mix(c,vec3(.022,.037,.033),1.-exp(-.048*t));
   // Paired beams at bumper height accelerate out of the far bay.
   float d=mix(20.,.56,smoothstep(0.,1.88,phase.z));
   vec2 q=pos.zy+ray.zy*d/max(.01,-ray.x)-vec2(2.21,.64);
   q.x=abs(q.x)-.71;
   float lamp=box(q,vec2(.226,.081))+.085/(.051+dot(q,q));
   return c+vec3(1.,.82,.56)*lamp*smoothstep(0.,.9,phase.z);
 }
 vec3 transit(vec3 ray){
   float h=pos.y+ray.y*1.35;
   float x=pos.z+ray.z*2.+min(time,6.)*min(time,6.)*.62;
   float reverse=smoothstep(0.,2.78,phase.z);
   x-=22.32*reverse;
   vec2 q=vec2(mod(x,4.)-2.,h-1.4);
   vec3 c=vec3(.021,.034,.039);
   c+=grid(vec2(x*.44,h))*.23*step(2.34,h);
   c+=vec3(.102,.091,.073)*box(q,vec2(1.53,.83));
   c+=vec3(.039,.041,.032)*box(q,vec2(1.53,1.19-abs(q.x)*.29));
   c+=vec3(.93,.49,.14)*box(vec2(abs(q.x)-.94,q.y),vec2(.29,.38))*step(.016,abs(abs(q.x)-.94));
   c*=1.-.96*box(q+vec2(0.,.33),vec2(.28,.64));
   // The bus takes the whole route backwards in under three seconds.
   return c*(1.-smoothstep(5.52,6.,time)+smoothstep(0.,.21,phase.z));
 }
 void main(){
  vec3 ray=normalize(pos-eye);
  vec3 c=kind==10.?water(ray):kind==17.?well(ray):kind==21.?garage(ray):transit(ray);
  gl_FragColor=vec4(c,1.);
 }`,
    }),
  );
  function open(stage, x, y, z, w, h, floor = false) {
    kind.value = stage;
    pane.position.set(x, y, z);
    pane.scale.set(w, h, 1);
    pane.rotation.set(floor ? -Math.PI / 2 : 0, floor ? 0 : Math.PI / 2, 0);
    return pane;
  }
  function reset() {
    pane.removeFromParent();
    time.value = 0;
    phase.value.set(0, 0, -1);
  }
  return { open, reset, time, phase };
}
