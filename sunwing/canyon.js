import * as THREE from 'three';

// Each 21 m section is two static batches, one for rock and one for the canopy.
// The end of the gorge joins its start, so no geometry is created during play.
const STEP = 21, PERIOD = 210, TAU = 2 * Math.PI;

// Project one small, repeating canopy mask from the sun's direction. Using
// a common coordinate system keeps shafts of light aligned over adjacent rocks
// and foliage, including across section boundaries. No shadow render target.
function canopyLight() {
  const size=256;
  const image=new Uint8Array(size*size);
  let seed=71;
  const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  for(let i=0; i<135; i++){
    const cx=rand()*size, cy=rand()*size;
    for(let j=0;j<43;j++) {
      const x0=Math.floor(cx+(rand()+rand()-1)*34);
      const y0=Math.floor(cy+(rand()+rand()-1)*24);
      const r=1+rand()*5;
      for(let x=x0-6;x<=x0+6;x++)for(let y=y0-6;y<=y0+6;y++){
        const weight=Math.max(0,1-((x-x0)**2+(y-y0)**2)/(r*r));
        const index=(y&255)*size+(x&255);
        image[index]=Math.min(255,image[index]+weight*168);
      }
    }
  }
  const map = new THREE.DataTexture(image,size,size,THREE.RedFormat);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.generateMipmaps=true;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.magFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  return material=>{
    material.onBeforeCompile=shader=>{
      shader.uniforms.lightMask={value:map};
      shader.vertexShader='varying vec2 maskUV;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>',`#include <begin_vertex>
         vec3 pWorld=(modelMatrix*vec4(position,1.)).xyz;
         maskUV=(pWorld.xz+vec2(.67,-.33)*pWorld.y)/14.;`);
      shader.fragmentShader='uniform sampler2D lightMask; varying vec2 maskUV;\n'+shader.fragmentShader.replace(
        '#include <opaque_fragment>',`
        float shade=texture2D(lightMask,maskUV).r;
        outgoingLight*=mix(vec3(1.65,1.52,1.2),vec3(.30,.4,.49),shade);
        #include <opaque_fragment>`);
    };
    material.customProgramCacheKey=()=>'canyonSun';
  };
}

// The camera travels down the channel. Reject outward rock triangles that
// cannot face any camera height, even at the outside of the river bend.
// Do this once after constructing smooth normals to retain the shading.
function trimRock(index, points) {
  let count=0;
  for(let i=0;i<index.length;i+=3) {
    const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3;
    const x=points[a], y=points[a+1], z=points[a+2];
    const bx=points[b]-x, by=points[b+1]-y, bz=points[b+2]-z;
    const cx=points[c]-x, cy=points[c+1]-y, cz=points[c+2]-z;
    const nx=by*cz-bz*cy,ny=bz*cx-bx*cz,nz=bx*cy-by*cx;
    const lateral = Math.abs(nx);
    const maxDot = lateral*.2 - nx*x + ny*((ny>0?13:1)-y)
      + Math.max(0,nz+lateral*.26)*105;
    if(maxDot>0) {
      index[count++]=index[i];
      index[count++]=index[i+1];
      index[count++]=index[i+2];
    }
  }
  return index.slice(0,count);
}

function batch() {
  const points = [], colors = [], uv = [], indices = [], far = [];
  return {
    point(x, y, z, r, g, b, u, v) {
      points.push(x,y,z);
      colors.push(r,g,b);
      uv.push(u,v);
    },
    face(a,b,c,d,nearOnly=false) {
      indices.push(a,b,c, a,c,d);
      if(!nearOnly) far.push(a,b,c,a,c,d);
    },
    farFace(a,b,c,d) {
      far.push(a,b,c,a,c,d);
    },
    cap(a,b,c,farOnly) {
      (farOnly ? far : indices).push(a,b,c);
    },
    get count() { return points.length / 3 },
    mesh(material, lowMaterial) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(points,3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(colors,3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2));
      geo.setIndex(indices);
      if(material.isMeshLambertMaterial) {
        geo.computeVertexNormals();
        geo.setIndex(trimRock(indices,points));
      }
      const mesh = new THREE.Mesh(geo,material);
      if(lowMaterial) {
        const distant = new THREE.BufferGeometry();
        for(const [key, attr] of Object.entries(geo.attributes)) distant.setAttribute(key,attr);
        distant.setIndex(material.isMeshLambertMaterial ? trimRock(far,points) : far);
        mesh.setDetail = near=>{
          mesh.geometry = near ? geo : distant;
          mesh.material = near ? material : lowMaterial;
        };
      }
      return mesh;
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
  }
  const cliff = new THREE.MeshLambertMaterial({
    map: stone, normalMap: normal, normalScale: new THREE.Vector2(1.7,1.7), vertexColors: true
  });

  const foliage = loader.load('./assets/canyon-canopy.webp');
  foliage.colorSpace = THREE.SRGBColorSpace;
  const canopy = new THREE.MeshBasicMaterial({
    map: foliage, alphaTest: .4, side: THREE.DoubleSide, vertexColors: true
  });
  const distant = new THREE.MeshLambertMaterial({map:stone,vertexColors:true});
  const shade = canopyLight();
  shade(cliff);
  shade(canopy);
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
      const light = [.04,.28,1.05,.89,.89,1.5][j]*sun;
      for (let i=0; i<=n; i++) {
        const [dx,dz,offset] = ring[i%n];
        const k = size * (1 + .06*Math.sin(2*(i%n)+Math.min(3,j)*3));
        const py = y + h*([0,.21,.72,.95,.95,1][j]+offset*size) + dz*tilt*size;
        const sunward = .5+.5*(sin*dz-cos*dx)/rx;
        const lum = light * (py < .4 ? .32 : 1)*range(.72,1.25)*(.7+sunward*.78);
        const moss = j>2 ? rand()*.85 : rand()*.1;
        rocks.point(x+k*(cos*dx-sin*dz),py,z+k*(cos*dz+sin*dx),
          lum*(.71-moss*.31),lum*(.75+moss*.47),lum*(.85-moss*.66),
          j>=4 ? u+dx*k/4 : u + i/n*Math.max(1,Math.round((rx+rz)*.65)),
          j>=4 ? v+dz*k/4 : v+(py-y)/5);
        if (i && j && j!==4) {
          const p = rocks.count-1;
          if(j===5) rocks.cap(p-stride-1,p,p-stride,false);
          else rocks.face(p-stride-1,p-1,p,p-stride,true);
          // In the mist only the silhouette matters. Span two sectors with
          // each face, skip intermediate rings and reuse the vertex buffers.
          if(i%2===0 || i===n){
            const skip=i%2===0?2:1;
            if(j===2) rocks.farFace(p-stride*2-skip,p-skip,p,p-stride*2);
            if(j===5) rocks.cap(p-stride*3-skip,p,p-stride*3,true);
          }
        }
      }
    }
  }

  // Atlas indices: shrub, hanging ivy, conifer, broadleaf.
  function card(type,x,y,z,w,h,angle,lum,lean=0,nearOnly=false) {
    const flip = rand()<.5;
    const red = range(.63,1.12), blue = range(.75,1.45);
    const sx = Math.cos(angle)*w, sz = Math.sin(angle)*w;
    const p=leaves.count;
    // Curve leaf sprays and vines around their attachment points. The bend
    // catches side light on the rim and preserves volume when passing a bush.
    const q = type<2 ? 2 : 1;
    const bend = type===1 ? .085 : .145;
    for(let i=0;i<=q;i++) {
      const u=i/q, ridge=(i===1 && q===2)?bend:0;
      for(let v=0;v<=1;v++) {
        const f=lum*(v?1.28:.36)*(ridge?1.32:.84);
        leaves.point(x+(u-.5)*sx+lean*v-ridge*sz,
          y+v*h,z+(u-.5)*sz+ridge*sx, red*f,f,blue*f,
          ((type%2)+(flip?1-u:u)*.98+.01)/(type<2?2:3), ((type<2?1:0)+v*.98+.01)*.5);
      }
      if(i) {
        const k=p+2*i;
        leaves.face(k-2,k,k+1,k-1,nearOnly);
      }
    }
  }
  // Fronds form rosettes in 3D, with the youngest leaves upright and
  // the outer blades arcing toward the water. Only the near batch draws them.
  function fern(side,x,y,z,radius) {
    const phase=Math.abs(5*x+4*z);
    const broad = phase%1>.53;
    for(let i=0;i<6;i++) {
      const a=phase+i*2.4, dx=Math.cos(a), dz=Math.sin(a);
      const length=radius*(.72+.4*Math.sin(7*a));
      const reach=.48+.12*i;
      const sun=.58-.33*dx;
      for(let j=0;j<=3;j++){
        const v=j/3;
        const r=length*reach*v;
        const height=length*(1.75*v-(.66+i*.22)*v*v);
        const light=(.12+1.14*Math.sin(v*1.94))*sun;
        for(let k=0;k<2;k++){
          const width=(k-.5)*length*.48;
          leaves.point(side*x+dx*r-dz*width, y+height+width*.33, z+dz*r+dx*width,
            light*.92, light, light*.72, (4+(broad?1:0)+.02+k*.96)/6,.006+v*.49);
        }
        if(j) {
          const p=leaves.count-1;
          leaves.face(p-3,p-2,p,p-1,true);
        }
      }
    }
  }

  function tree(type,x,y,z,h,lum) {
    const w = h*(type===2 ? range(.35,.62) : range(.78,1.27));
    const angle = range(-.55,.55);
    card(type,x,y,z,w,h,angle,lum);
    card(type,x,y,z,w*.87,h*.97,angle+1.57,lum*.79,0,true);
  }
  function thicket(side,x,y,z,w) {
    const lum = range(.61,1.35);
    if(w>1.3 && Math.abs(x)>3) {
      fern(side,x-.45,y-w*.19,z+.47,Math.min(w*.6,1.64));
    }
    for(let j=0; j<3; j++){
      card(0,side*(x+range(-.35,.35)),y-w*.32,z+range(-.5,.5),
        w*range(.83,1.28),w*range(.61,1.03),side*(j*.92+range(-.1,.3)),lum,-side*range(0,.46),j===2);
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
    group.add(rocks.mesh(cliff,distant),leaves.mesh(canopy,canopy));
    scene.add(group);
    sections.push(group);
  }

  function update(distance) {
    sections.forEach((group,i)=>{
      const offset = i*STEP;
      const d = offset + PERIOD * Math.ceil((distance - offset - STEP - 15)/PERIOD);
      group.visible = d < distance+96 && d > distance-STEP-8;
      group.children[0].setDetail(d < distance+42);
      group.children[1].setDetail(d < distance+39);
      group.position.z = -d;
    });
  }
  update(0);
  return update;
}
