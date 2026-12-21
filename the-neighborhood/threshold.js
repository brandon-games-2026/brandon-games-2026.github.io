import * as T from "./three.js";
import { intoRoom } from "./interior.js?v=24";

// A view through the open front door. Rays start at the eye, in the
// current house's coordinates. Moving sideways reveals the opposite wall.
export function passage(tex, bend) {
  const phase = { value: new T.Vector3() };
  const distance = { value: 0 };
  const material = new T.ShaderMaterial({
    uniforms: {
      intoRoom,
      bend,
      phase,
      sequence: distance,
      grain: { value: tex.veneer },
      paper: { value: tex.concrete },
      carpet: { value: tex.rug },
    },
    transparent: true,
    depthWrite: true,
    side: T.DoubleSide,
    vertexShader: `
      uniform float bend;
      uniform mat4 intoRoom;
      varying vec3 eye,aperture;
      void main(){
        vec4 w=modelMatrix*vec4(position,1.);
        aperture=(intoRoom*w).xyz;
        eye=(intoRoom*vec4(cameraPosition,1.)).xyz;
        w.xz+=bend*(sin(w.zx*.045)-sin(cameraPosition.zx*.045));
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader: `
      varying vec3 eye,aperture;
      uniform vec3 phase;
      uniform float sequence;
      uniform sampler2D grain,paper,carpet;
      float stripe(float x,float w){return 1.-smoothstep(w,w+.015,abs(x));}
      void main(){
        vec3 r=normalize(aperture-eye);
        vec2 t=(vec2(1.14,1.34)-sign(r.xy)*(eye.xy-vec2(0.,1.36)))/max(abs(r.xy),vec2(.0001));
        float d=min(t.x,t.y);
        vec3 p=eye+r*d;
        float lengthwise=p.z-4.92;
        float z=mod(lengthwise,3.34)-1.67;
        float row=lengthwise-z;
        float alive=1.-smoothstep(phase.x-.12,phase.x+.12,row);
        float nearLamp=exp(-1.15*z*z);
        vec3 amber=vec3(1.,.58,.236);
        vec3 glow=amber*(.11+.85*nearLamp)*alive;
        vec3 c;
        if(t.x<t.y){
          vec2 st=vec2(z,p.y);
          vec3 wood=texture2D(grain,st*vec2(.61,.47)).rgb;
          float trim=max(stripe(p.y-.12,.084),stripe(p.y-2.595,.065));
          float jamb=max(abs(z)-.52,p.y-2.22);
          float line=stripe(jamb,.068);
          float wall=.42+.086*cos(41.*z)+.056*cos(28.*p.y+sin(13.*z));
          c=texture2D(paper,st*.4).rgb*vec3(.92,.85,.63)*wall;
          c=mix(c,wood*vec3(.48,.28,.156),max(line,trim));
          if(jamb<-.04){
            float square=max(abs(abs(z)-.21)-.143,abs(mod(p.y,.69)-.37)-.26);
            c=wood*vec3(.34,.147,.067)*(1.-.72*stripe(square,.014));
            c+=vec3(.93,.75,.32)*stripe(length(st-vec2(.32,1.04)),.051);
          }
          c*=glow*(.36+.77*smoothstep(.03,1.88,p.y));
          c+=amber*step(abs(z),.44)*stripe(p.y-.035,.017)*alive;
        }else if(r.y<0.){
          vec2 st=vec2(p.x*.56+.5,p.z*.36);
          c=texture2D(grain,st).rgb*vec3(.32,.18,.096);
          if(abs(p.x)<.713)c=texture2D(carpet,st).rgb*vec3(.44,.18,.12);
          c*=glow*(1.15-.63*abs(p.x));
        }else{
          c=texture2D(paper,p.xz*.58).rgb*glow*.44;
          float lamp=length(vec2(p.x,z));
          c+=alive*amber*(.6*exp(-lamp*3.)+2.6*stripe(lamp,.165));
        }
        c*=exp(-.061*max(0.,lengthwise));
        c+=vec3(.002,.003,.003);
        // Further houses have the same twin lights that approached
        // in the driver's mirror. Each unlit bay brings them closer.
        if(sequence>=3.){
          float range=6.+phase.x;
          vec2 hit=eye.xy+(4.92+range-eye.z)*r.xy/max(.001,r.z);
          vec2 delta=abs(hit-vec2(0.,.94))-vec2(.56,0.);
          float beam=dot(delta,delta);
          float visible=smoothstep(range-1.1,range,lengthwise);
          c+=visible*vec3(1.,.77,.48)*(.46/(1.+beam*26.)+2.66*exp(-beam*123.));
        }
        c*=1.-smoothstep(-.7,.32,phase.y);
        gl_FragColor=vec4(c,phase.z);
      }`,
  });
  const pane = new T.Mesh(new T.PlaneGeometry(1.52, 2.29), material);
  pane.rotation.y = Math.PI;
  pane.position.set(0, 1.132, 4.883);
  pane.visible = false;
  pane.renderOrder = -1;
  return { pane, distance, phase: phase.value };
}
