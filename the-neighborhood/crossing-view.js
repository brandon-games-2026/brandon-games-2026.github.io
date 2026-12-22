import * as T from "./three.js";

// Render the adjacent room only while a doorway is open. Project in screen
// space so the view through the frame and the view after crossing coincide.
export function doorwayView(source, destination, door) {
  const { x, z, ry, width, pivot } = door,
    home = !pivot;
  const view = new T.PerspectiveCamera();
  const buffer = new T.WebGLRenderTarget(1, 1);
  const offset = home ? 0 : 0.198;
  const sin = Math.sin(ry),
    cos = Math.cos(ry);
  const plane = new T.Mesh(
    new T.PlaneGeometry(width, home ? 2.14 : 2.49),
    new T.ShaderMaterial({
      uniforms: { nextRoom: { value: buffer.texture } },
      vertexShader: `
      varying vec4 clip;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        ${home ? "p.xz+=3.45*(sin(p.zx*.045)-sin(cameraPosition.zx*.045));" : ""}
        gl_Position=clip=projectionMatrix*viewMatrix*p;
      }`,
      fragmentShader: `
      uniform sampler2D nextRoom;
      varying vec4 clip;
      void main(){gl_FragColor=texture2D(nextRoom,.5+.5*clip.xy/clip.w);}`,
    }),
  );
  plane.rotation.y = ry;
  plane.position.set(x + sin * offset, home ? 1.28 : 1.25, z + cos * offset);
  plane.visible = false;
  source.add(plane);
  // Hospital doors swing into the new room. Keep the hinge in the same
  // place relative to the opening. The front door swings into the house.
  const leaf = pivot?.clone();
  const landing = home ? 2.88 : 1.74;
  if (leaf) {
    leaf.position.z = 0.012 + landing;
    destination.add(leaf);
  }
  const turn = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), -ry);
  function draw(renderer, camera, target) {
    const scale = Math.min(1, 1024 / target.width);
    buffer.setSize(
      Math.round(target.width * scale),
      Math.round(target.height * scale),
    );
    view.copy(camera, false);
    view.position.sub(plane.position).applyQuaternion(turn);
    view.position.y += plane.position.y - (home ? 0.18 : 0);
    view.position.z += landing;
    view.quaternion.premultiply(turn);
    if (leaf) {
      pivot.visible = false;
      leaf.rotation.y = pivot.rotation.y;
    }
    plane.visible = true;
    renderer.setRenderTarget(buffer);
    renderer.render(destination, view);
  }
  function hide() {
    plane.visible = false;
    if (pivot) pivot.visible = true;
  }
  function dispose() {
    hide();
    leaf?.removeFromParent();
    plane.removeFromParent();
    plane.geometry.dispose();
    plane.material.dispose();
    buffer.dispose();
  }
  return { draw, hide, dispose };
}
