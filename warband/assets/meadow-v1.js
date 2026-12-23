// Paint into the island's cached texture once per arena size.
export function meadow(surface) {
  const {
    c,
    geo: { w, topH: h, cx, cy },
  } = surface;
  const g = c.getContext("2d");
  const scale = w / 380;
  g.save();
  function oval(x, y, a, b, fill, angle = 0) {
    g.beginPath();
    g.ellipse(x, y, a, b, angle, 0, Math.PI * 2);
    g.fillStyle = fill;
    g.fill();
  }
  function line(x, y, a, b, color, width) {
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(a, b);
    g.strokeStyle = color;
    g.lineWidth = width;
    g.stroke();
  }
  function facet(pts, color) {
    g.beginPath();
    for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.closePath();
    g.fillStyle = color;
    g.fill();
  }
  const shade = g.createLinearGradient(0, 0, 0, c.height / g.getTransform().a);
  shade.addColorStop(0, "#fff6d950");
  shade.addColorStop(0.56, "#fff2e210");
  shade.addColorStop(0.88, "#9276cc52");
  shade.addColorStop(1, "#866bc96a");
  g.globalCompositeOperation = "source-atop";
  g.fillStyle = shade;
  g.fillRect(0, 0, w, h + w);
  g.globalCompositeOperation = "source-over";
  // Compass rose inlaid between the opposing ranks
  g.save();
  g.translate(cx, h * 0.36 + 4);
  g.scale(scale, scale * 0.55);
  for (const radius of [27, 32]) {
    g.beginPath();
    g.arc(0, 0, radius, 0, Math.PI * 2);
    g.strokeStyle = "#fffaf0cb";
    g.lineWidth = 2;
    g.stroke();
  }
  for (let i = 0; i < 8; i++) {
    const end = i % 2 ? 22 : 38;
    facet([-6, -6, 0, -end, 0, -5], "#d9b39199");
    facet([6, -6, 0, -end, 0, -5], "#fff8dd");
    g.rotate(Math.PI / 4);
  }
  oval(0, 0, 5, 5, "#ffdb96");
  g.restore();
  // Ivy, wildflowers and cut crystals around the rim
  let seed = 28;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  function flower(x, y, r, color) {
    for (let i = 0; i < 5; i++) {
      let a = (i * 2 * Math.PI) / 5;
      oval(
        x + Math.cos(a) * r,
        y + Math.sin(a) * r * 0.8,
        r * 0.87,
        r * 0.86,
        color,
      );
    }
    oval(x, y, r * 0.65, r * 0.63, "#ffc055");
  }
  for (const deg of [14, 38, 68, 106, 138, 164, 193, 230, 309, 346]) {
    const a = (deg * Math.PI) / 180;
    g.save();
    g.translate(cx + w * 0.454 * Math.cos(a), cy + h * 0.44 * Math.sin(a));
    g.scale(scale, scale);
    oval(0, 3, 16, 4, "#73537739");
    if (deg < 180) {
      for (let k = 0; k < 3; k++) {
        let x = k * 9 - 10,
          y = 0;
        const len = 2 + Math.floor(rand() * 5);
        for (let j = 0; j < len; j++) {
          let next = x + (rand() - 0.5) * 5;
          line(x, y, next, y + 8, "#709f91", 1.6);
          y += 8;
          x = next;
          let d = j % 2 ? 1 : -1;
          oval(x + d * 3, y, 3, 5.2, j % 2 ? "#85c6ac" : "#62ab9b", -d * 0.76);
        }
      }
    }
    for (let i = 0; i < 20; i++) {
      let x = (rand() - 0.5) * 30;
      oval(
        x,
        rand() * 6 - 2,
        2 + rand() * 2,
        3 + rand() * 5,
        ["#79b9a1", "#99d3aa", "#badd9f", "#a6d3b4"][i % 4],
        x / 12,
      );
    }
    if ([68, 138, 193, 346].includes(deg)) {
      for (let i = -1; i <= 1; i++) {
        g.save();
        g.translate(i * 7, 0);
        g.rotate(i * 0.35);
        let y = i ? 14 : 23;
        facet([-5, -y * 0.63, 0, -y, 5, -y * 0.63, 3, 0, -4, 0], "#9e8ae0");
        facet([-5, -y * 0.63, 0, -y, 0, -2, -4, 0], "#d0bfff");
        facet([-5, -y * 0.63, 0, -y, 5, -y * 0.63, 0, -y * 0.45], "#fff6ff");
        g.restore();
      }
    }
    for (let i = 0; i < 5; i++)
      flower(
        (rand() - 0.5) * 27,
        rand() * 7 - 4,
        1.4 + rand() * 1.3,
        ["#fff8e4", "#ff96b6", "#fff0b0", "#ffb4bf", "#fffdf6"][i],
      );
    g.restore();
  }
  g.restore();
  return surface;
}
// Preserve canvas-space hit targets when the shop moves alongside the arena.
export function fitArena(hg, island, shadow, top, battle, safe) {
  const { innerWidth: w, innerHeight: h } = window;
  const side = w > h && h <= 510 && !battle;
  document.body.classList.toggle("sideShop", side);
  const tablet = w >= 700 && h > 700 && matchMedia("(pointer:coarse)").matches;
  const cx = side ? w * 0.235 + safe("--sl") * 0.5 : w * 0.5;
  const room = h - safe("--sb") - (battle ? 47 : side ? 15 : 211);
  const width = side
    ? Math.min(340, w * 0.43 - safe("--sl"))
    : tablet
      ? Math.min(598, w * 0.8)
      : hg.IW;
  const y = top + (h < 530 ? 40 : h < 710 ? 54 : 70) + hg.topH * 0.08;
  const height = Math.min(hg.topH, Math.max(115, (room - y - 13) / 0.8));
  Object.assign(hg, {
    cx,
    IW: width,
    topH: height,
    top: y,
    figCap: height * 0.3,
  });
  island.width = width;
  island.height = height + width * 0.36;
  island.position.set(cx, y);
  shadow.position.set(cx + 15, y + height + width * 0.3 + 30);
  shadow.width = width * 0.8;
}
