// A long flat panel only bends at its end vertices. With the street's
// sinusoidal warp it can pass right through a camera beside its collider.
// At 2 m between vertices the maximum chord error is under 4 mm.
export function privacyFence({ part, block, tex, T }) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 768;
  const g = canvas.getContext("2d");
  let seed = 963;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  g.fillStyle = "#352c21";
  g.fillRect(0, 0, 512, 768);
  for (let i = 0; i < 12; i++) {
    const x = (i * 512) / 12;
    g.fillStyle =
      "hsl(" + (28 + rand() * 8) + ",22%," + (41 + rand() * 13) + "%)";
    g.fillRect(x, 0, 41.6, 768);
    g.fillStyle = "#e9dcb642";
    g.fillRect(x + 1, 0, 1.4, 768);
    for (let j = 0; j < 84; j++) {
      const u = x + rand() * 37 + 2,
        v = rand() * 900 - 154;
      g.strokeStyle = j % 4 ? "#29150117" : "#fce2b923";
      g.lineWidth = rand() * 2;
      g.beginPath();
      g.moveTo(u, v);
      g.quadraticCurveTo(u + rand() * 5 - 2.5, v + 55, u, v + rand() * 310);
      g.stroke();
    }
    for (const y of [63, 391, 705]) {
      g.fillStyle = "#322a1f";
      g.fillRect(x + 10, y, 3, 4);
      g.fillRect(x + 31, y, 3, 4);
    }
  }
  const shade = g.createLinearGradient(0, 0, 0, 768);
  for (const [t, c] of [
    [0, "#36201340"],
    [0.36, "#31261f00"],
    [0.79, "#221a1120"],
    [1, "#101308c9"],
  ])
    shade.addColorStop(t, c);
  g.fillStyle = shade;
  g.fillRect(0, 0, 512, 768);
  tex.privacy = new T.CanvasTexture(canvas);
  tex.privacy.colorSpace = T.SRGBColorSpace;
  return function fence(x, z, w, vertical) {
    const n = Math.ceil(w / 2),
      step = w / n;
    const run = (u, y, width, h, d, c, type = "") =>
      part(
        x + (vertical ? 0 : u),
        y,
        z + (vertical ? u : 0),
        width,
        h,
        d,
        c,
        type,
        "box",
        0,
        vertical ? Math.PI / 2 : 0,
      );
    block(x, z, vertical ? 0.27 : w, vertical ? w : 0.27);
    for (let j = 0; j < n; j++) {
      const u = (j + 0.5) * step - w / 2;
      run(u, 1.64, step + 0.008, 3.36, 0.19, 0xd7cbc1, "privacy");
      run(u, 3.325, step + 0.01, 0.114, 0.269, 0x79644d, "wood");
      if (j % 2 === 0)
        run(u - step / 2, 1.693, 0.16, 3.386, 0.271, 0x715940, "wood");
    }
  };
}
