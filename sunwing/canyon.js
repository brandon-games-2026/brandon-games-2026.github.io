import * as THREE from 'three';

// Each 21 m section is two static batches, one for rock and one for the canopy.
// The end of the gorge joins its start, so no geometry is created during play.
const STEP = 21, PERIOD = 210, TAU = 2 * Math.PI;

function batch() {
  const points = [], colors = [], uv = [], indices = [];
  return {
    point(x, y, z, r, g, b, u, v) {
      points.push(x,y,z);
      colors.push(r,g,b);
      uv.push(u,v);
    },
    face(a,b,c,d) {
      indices.push(a,b,c, a,c,d);
    },
    get count() { return points.length / 3 },
    mesh(material, normals) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(points,3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(colors,3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2));
      geo.setIndex(indices);
      if (normals) geo.computeVertexNormals();
      return new THREE.Mesh(geo,material);
    }
  };
}

export function makeCanyon(scene) {
  const loader = new THREE.TextureLoader();
  const stone = loader.load('./assets/canyon-rock.jpg');
  const normal = loader.load('./assets/canyon-normal.webp');
  stone.colorSpace = THREE.SRGBColorSpace;
  for (const tex of [stone,normal]) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 2;
  }
  const cliff = new THREE.MeshLambertMaterial({
    map: stone, normalMap: normal, normalScale: new THREE.Vector2(1.7,1.7), vertexColors: true
  });

  const foliage = loader.load('./assets/canyon-canopy.webp');
  foliage.anisotropy = 2;
  foliage.colorSpace = THREE.SRGBColorSpace;
  const canopy = new THREE.MeshBasicMaterial({
    map: foliage, alphaTest: .4, side: THREE.DoubleSide, vertexColors: true
  });
  let seed = 413;
  const rand = () => (seed = Math.imul(1664525,seed) + 1013904223 >>> 0) / 4294967296;
  const range = (a,b) => a+(b-a)*rand();
  const sections = [];
  let rocks, leaves;

  // Offset strata share a rounded rectangular cross section. A staggered
  // fracture line and dark lower edge suggest crevices without a shadow pass.
  function boulder(x, y, z, rx, h, rz, sun) {
    const n = rx<2?7:13, u = rand(), v = rand(), tilt = range(-.13,.13);
    const az = range(-.4,.4), sin = Math.sin(az), cos = Math.cos(az);
    const ring = [];
    for (let i = 0; i < n; i++) {
      const a = i/n*TAU;
      const dx = Math.cos(a), dz = Math.sin(a);
      const k = range(.88,1.13) / Math.pow(dx**6 + dz**6,1/6);
      ring.push([dx*k*rx, dz*k*rz, range(-.085,.085)]);
    }
    const stride = n + 1;

    for (let j=0; j<6; j++) {
      const size = [.63,1,1,.84,.84,0][j];
      const light = [.07,.38,1,.87,.87,1.15][j]*sun;
      for (let i=0; i<=n; i++) {
        const [dx,dz,offset] = ring[i%n];
        const k = size * (1 + .06*Math.sin(2*(i%n)+Math.min(3,j)*3));
        const py = y + h*([0,.21,.72,.95,.95,1][j]+offset*size) + dz*tilt*size;
        const lum = light * (py < .4 ? .48 : 1) * range(.8,1.14);
        const moss = j>2 ? rand()*.85 : rand()*.1;
        rocks.point(x+k*(cos*dx-sin*dz),py,z+k*(cos*dz+sin*dx),
          lum*(.7-moss*.22),lum*(.78+moss*.45),lum*(.77-moss*.64),
          j>=4 ? u+dx*k/4 : u + i/n*Math.max(1,Math.round((rx+rz)*.65)),
          j>=4 ? v+dz*k/4 : v+(py-y)/5);
        if (i && j && j!==4) {
          const p = rocks.count-1;
          rocks.face(p-stride-1,p-1,p,p-stride);
        }
      }
    }
  }

  // Atlas indices: shrub, hanging ivy, conifer, broadleaf.
  function card(type,x,y,z,w,h,angle,lum,lean=0) {
    const flip = rand()<.5;
    const red = range(.63,1.12), blue = range(.75,1.45);
    const sx = Math.cos(angle)*w, sz = Math.sin(angle)*w;
    const p=leaves.count;
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]) {
      const f = lum*(v ? 1.28 : .62);
      leaves.point(x+(u-.5)*sx+lean*v, y+v*h,z+(u-.5)*sz,red*f,f,blue*f,
        ((type%2)+(flip?1-u:u)*.98+.01)*.5, ((type<2?1:0)+v*.98+.01)*.5);
    }
    leaves.face(p,p+1,p+2,p+3);
  }
  function tree(type,x,y,z,h,lum) {
    const w = h*(type===2 ? range(.35,.62) : range(.78,1.27));
    const angle = range(-.55,.55);
    card(type,x,y,z,w,h,angle,lum);
    card(type,x,y,z,w*.87,h*.97,angle+1.57,lum*.79);
  }
  function thicket(side,x,y,z,w) {
    const lum = range(.35,1.1);
    for(let j=0; j<3; j++){
      card(0,side*(x+range(-.35,.35)),y-w*.32,z+range(-.5,.5),
        w*range(.92,1.55),w*range(.47,.91),j*1.04+range(0,.55),lum,-side*range(0,.46));
    }
  }

  // A continuous soffit closes the underside of the natural crossing, even
  // directly overhead. Its centre clears the full playable flight envelope.
  function arch(z) {
    const cross = [[-1,0],[-.62,-.26],[.3,-.29],[1,0],[1.14,.29],[1.03,1],[-.91,.85]];
    const baseAt = x => Math.max(2,12.82-.015*x*x-.00091*x**4);
    for(let x=-12; x<=12; x++){
      const base = baseAt(x);
      const depth = 2.6+.018*x*x;
      for(let i=0; i<cross.length; i++) {
        const [dz,dy]=cross[i];
        const y = Math.min(15.55,base+dy*depth)+range(-.26,.26);
        const lum=range(.64,1)*[.48,.23,.17,.39,.68,1,1][i];
        rocks.point(x,y,z+dz*range(1.43,1.97),lum*.79,lum*.87,lum*.8,x/6,i*.25);
        if(x>-12 && i) {
          const p = rocks.count-1, n=cross.length;
          rocks.face(p-n-1,p-1,p,p-n);
        }
      }
    }
    for(let x=-12; x<=12; x+=2){
      boulder(x,Math.max(9.2,Math.min(baseAt(x)+.53,13.2)),z,range(1.65,2.44),2.32,1.62,range(.66,1.18));
      thicket(1,x,14.65,z,range(1,2.75));
      if(Math.abs(x)>7) {
        for(let i=0;i<4;i++){
          const reach = .22*i+.1*i*i;
          boulder(x,-1.24+3.38*i,z,2.05+reach,5.34,range(2.4,3.3),.76);
          thicket(Math.sign(x),Math.abs(x)-reach-1,3.27*i+3.4,z+2.47,range(1.87,3.22));
        }
        card(1,x,9.9,z+2.05,3.4,4.8,-.13,.85,.29);
        tree(2,x,13.5,z,range(4.5,7.9),.62);
      } else {
        card(1,x,12.15,z+2.09,2.28,2.54,.1,.59,-.1);
      }
    }
  }

  for(let start=0; start<PERIOD; start+=STEP) {
    rocks=batch();
    leaves=batch();
    for(const side of [-1,1]) {
      for(let i=0; i<5; i++) {
        const d=(i+.5)*STEP/5;
        const phase=(start+d)*TAU/105;
        const falls = side===-1 && Math.abs((start+d)%105 - 28)<5;
        const crag = .5+.5*Math.sin(phase+.4*side);
        const bank = 8.6-1.5*crag+range(-.6,.65)+(falls?1.55:0);
        const roof = 2+crag*10+range(0,3)+2*Math.sin(phase*3+side);
        const height = Math.max(2.3,roof);
        const tiers = Math.max(1,Math.ceil(height/3.25));
        const dh = height/tiers;
        const bright = range(.7,1.2);
        for(let j=0;j<tiers;j++) {
          const bottom=j*dh;
          const edge=bank+j*.37+range(-.35,.4);
          const width=range(3.4,5.2);
          boulder(side*(edge+width),bottom-.9,-d,width,dh+1.26,range(3.6,4.2),bright);
          if (!falls && rand()<.74) {
            thicket(side,edge,bottom+dh,-d,range(1.7,4.1));
            const length=range(1.6,4.65);
            card(1,side*(edge-1.02),bottom+dh+.5-length,-d,range(2.5,4.2),length,
              side*range(.64,1.32),range(.55,1.4),side*.83);
          }
        }
        // Break up the waterline with shelves, lichens and small bushes.
        for(let k=0;k<4;k++){
          const shelf=bank+range(-.45,.9), z=-d+range(-2.2,2.2);
          const size=range(.51,1.58);
          boulder(side*shelf,-.52,z,size,size*1.41,size*range(1,1.76),range(.68,1.45));
          if(!falls && rand()<.7) thicket(side,shelf,size*1.23-.46,z,range(.9,2.7));
        }
        if(!falls) {
          const conifer = rand()<.52;
          tree(conifer?2:3,side*(bank+2.35),height-.98,-d,range(5,12),range(.52,1.43));
          if(height<6.5) {
            tree(3,side*bank,.15,-d,range(6,10),range(.52,1.23));
            thicket(side,bank,height,-d,range(3,6));
          }
        }
        tree(2,side*range(14,20),-.4,-d,range(13,26),range(.3,.75));
      }
    }
    if(start===42) {
      const saved = seed;
      arch(-4);
      seed = saved;
    }
    const group = new THREE.Group();
    group.add(rocks.mesh(cliff,true),leaves.mesh(canopy,false));
    scene.add(group);
    sections.push(group);
  }

  function update(distance) {
    sections.forEach((group,i)=>{
      const offset = i*STEP;
      const d = offset + PERIOD * Math.ceil((distance - offset - STEP - 15)/PERIOD);
      group.visible = d < distance+134;
      group.position.z = -d;
    });
  }
  update(0);
  return update;
}
