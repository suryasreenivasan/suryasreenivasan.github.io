// The room itself: plinth, floor, two walls, window, bench, cabinet, clutter and lamps.
import * as THREE from "three";
import { Bag, canvasTexture, contact, glassMesh, glowTexture, halo, rng, lerp } from "./kit.js";

const WALL = "#4a7f7b", TRIM = "#e6d3b1", OAK = "#b98350", WALNUT = "#5d3b27", BRASS = "#d8a650";
export const BENCH_Y = 2.1;

function skyTexture(day) {
  const r = rng(12);
  return canvasTexture(768, 512, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h);
    (day ? ["#7fc0de", "#bfe0e4", "#f6e6c4"] : ["#0b1230", "#1d2a58", "#4b4a7c"]).forEach((c, i) => sky.addColorStop(i / 2, c));
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    if (!day) {
      for (let i = 0; i < 150; i++) {
        g.fillStyle = `rgba(255,250,230,${0.3 + r() * 0.7})`;
        g.beginPath();
        g.arc(r() * w, r() * h * 0.75, 0.7 + r() * 1.7, 0, 7);
        g.fill();
      }
    }
    g.fillStyle = day ? "#fffbe6" : "#fdf3cf";
    g.beginPath();
    g.arc(w * 0.44, h * 0.3, 36, 0, 7);
    g.fill();
    if (!day) {
      g.fillStyle = "#16214a";
      g.beginPath();
      g.arc(w * 0.44 + 17, h * 0.3 - 9, 32, 0, 7);
      g.fill();
    } else {
      g.fillStyle = "rgba(255,255,255,.85)";
      [[0.25, 0.4], [0.62, 0.32], [0.8, 0.5]].forEach(([x, y]) => {
        for (let i = 0; i < 5; i++) {
          g.beginPath();
          g.arc(x * w + i * 24 - 48, y * h + (i % 2) * 7, 20 + (i % 3) * 7, 0, 7);
          g.fill();
        }
      });
    }
    [[day ? "#8fb9a0" : "#28305c", 0.7, 34], [day ? "#5f9775" : "#161c3c", 0.82, 26]].forEach(([c, y, a], k) => {
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(0, h);
      for (let x = 0; x <= w; x += 8) g.lineTo(x, y * h + Math.sin(x / (62 + k * 25) + k * 2) * a + Math.sin(x / 31) * 6);
      g.lineTo(w, h);
      g.fill();
    });
  });
}

/* Posters: every Mario AI attempt, like the scene on the home page, and a plan of the robot. */
const posters = canvasTexture(1024, 512, (g) => {
  g.fillStyle = "#0d1118";
  g.fillRect(0, 0, 512, 512);
  g.fillStyle = "#24456b";
  g.fillRect(512, 0, 512, 512);
  g.lineJoin = g.lineCap = "round";
  g.fillStyle = "#f1f5f9";
  g.font = "500 44px Geist, Arial, sans-serif";
  g.fillText("31,700 tries", 40, 474);
  g.strokeStyle = "rgba(255,255,255,.13)";
  g.lineWidth = 2;
  for (let i = 0; i <= 16; i++) {
    g.beginPath(); g.moveTo(512 + i * 32, 0); g.lineTo(512 + i * 32, 512); g.moveTo(512, i * 32); g.lineTo(1024, i * 32); g.stroke();
  }
  g.strokeStyle = "#dcebf5";
  g.lineWidth = 5;
  g.strokeRect(662, 130, 212, 212);
  [[632, 140], [874, 140], [632, 262], [874, 262]].forEach(([x, y]) => {
    g.strokeRect(x, y, 30, 70);
    for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(x, y + 14 + i * 16); g.lineTo(x + 30, y + 4 + i * 16); g.stroke(); }
  });
  g.beginPath(); g.arc(768, 236, 46, 0, 7); g.moveTo(768, 190); g.lineTo(768, 90); g.stroke();
  g.fillStyle = "#dcebf5";
  g.font = "600 30px ui-monospace, Consolas, monospace";
  g.fillText("mecanum, mk. 4", 650, 430);
});

/* Left to right is how far Mario got, bottom to top is time. Four numbers per stack; see scripts/attempts.py. */
async function drawAttempts() {
  try {
    const d = new Uint8Array(await (await fetch("../assets/attempts.bin")).arrayBuffer()), g = posters.image.getContext("2d");
    for (let i = 0; i < d.length; i += 4) {
      const tint = d[i + 3] === 2 ? "255,122,69" : d[i + 3] ? "104,146,216" : "214,224,238";
      g.fillStyle = `rgba(${tint},${Math.min(1, 0.3 + d[i + 2] / 14)})`;
      g.fillRect(40 + d[i] * 3.25, 410 - d[i + 1] * 2.35, 3.25, 2.35);
    }
    posters.needsUpdate = true;
  } catch (_) {} // without the file the poster keeps only its title
}

export function buildRoom(scene) {
  drawAttempts();
  const room = new THREE.Group();
  scene.add(room);
  const b = new Bag(), r = rng(3);

  // Plinth with a brass plate, like a model on display.
  b.box("wood", WALNUT, [13.6, 0.95, 9.8], [0, -1.3, 0.15], { r: 0.2 });
  b.box("wood", "#6e4830", [13.0, 0.22, 9.2], [0, -0.4, 0.15], { r: 0.09 });
  b.box("metal", BRASS, [3.6, 0.5, 0.06], [0, -1.08, 5.03], { r: 0.03 });

  // Floor planks.
  for (let i = 0; i < 13; i++) {
    const z = -3.7 + i * 0.655, cut = -3 + r() * 6;
    const tone = () => ["#a8713f", "#b57c48", "#9c6838", "#ad7744"][Math.floor(r() * 4)];
    b.box("wood", tone(), [cut + 6.18, 0.2, 0.64], [(cut - 6.2) / 2, -0.2, z], { r: 0.02 });
    b.box("wood", tone(), [6.18 - cut, 0.2, 0.64], [(cut + 6.2) / 2, -0.2, z], { r: 0.02 });
  }

  // Back wall, with a hole for the window (x -2.9..0.5, y 3.3..5.5).
  const H = 6.5, wz = -4.2, flat = { sharp: true };
  b.box("matte", WALL, [3.5, H, 0.4], [-4.65, 0, wz], flat);
  b.box("matte", WALL, [5.7, H, 0.4], [3.35, 0, wz], flat);
  b.box("matte", WALL, [3.4, 3.3, 0.4], [-1.2, 0, wz], flat);
  b.box("matte", WALL, [3.4, 1.0, 0.4], [-1.2, 5.5, wz], flat);
  b.box("matte", WALL, [0.4, H, 8.4], [-6.2, 0, 0.2], flat);
  // Cut edges show the timber, then trim along the top and floor.
  b.box("wood", TRIM, [12.7, 0.16, 0.52], [-0.05, H, wz], { r: 0.05 });
  b.box("wood", TRIM, [0.52, 0.16, 8.7], [-6.2, H, 0.25], { r: 0.05 });
  b.box("wood", TRIM, [0.09, H, 0.44], [6.22, 0, wz], { r: 0.03 });
  b.box("wood", TRIM, [0.44, H, 0.09], [-6.2, 0, 4.42], { r: 0.03 });
  b.box("wood", TRIM, [12.1, 0.36, 0.1], [0.1, 0, -3.95], { r: 0.03 });
  b.box("wood", TRIM, [0.1, 0.36, 8.3], [-5.95, 0, 0.25], { r: 0.03 });
  // Picture rail.
  b.box("wood", TRIM, [12.1, 0.09, 0.09], [0.1, 5.86, -3.96], { r: 0.03 });
  b.box("wood", TRIM, [0.09, 0.09, 8.3], [-5.96, 5.86, 0.25], { r: 0.03 });

  // Window frame, bars and sill.
  const fr = (w, h, x, y) => b.box("wood", TRIM, [w, h, 0.16], [x, y, -3.96], { r: 0.035 });
  fr(3.8, 0.2, -1.2, 5.45); fr(0.2, 2.3, -3.0, 3.25); fr(0.2, 2.3, 0.6, 3.25);
  b.box("wood", TRIM, [0.08, 2.2, 0.08], [-1.2, 3.3, -4.12], { r: 0.02 });
  b.box("wood", TRIM, [3.4, 0.08, 0.08], [-1.2, 4.55, -4.12], { r: 0.02 });
  b.box("wood", TRIM, [4.0, 0.14, 0.86], [-1.2, 3.2, -3.62], { r: 0.05 });
  [-2.6, 0.2].forEach((x) => b.box("wood", OAK, [0.1, 0.34, 0.5], [x, 2.88, -3.72], { r: 0.03 }));

  // Workbench.
  b.box("wood", OAK, [8.5, 0.2, 2.15], [-1.55, BENCH_Y - 0.2, -2.88], { r: 0.06 });
  b.box("wood", "#8a5a35", [8.1, 0.26, 1.8], [-1.55, BENCH_Y - 0.46, -2.88], { r: 0.03 });
  [[-5.55, -2.05], [-5.55, -3.65], [2.45, -2.05], [2.45, -3.65]].forEach(([x, z]) => b.box("wood", "#8a5a35", [0.26, 1.7, 0.26], [x, 0, z], { r: 0.04 }));
  b.box("wood", "#8a5a35", [7.9, 0.12, 1.5], [-1.55, 0.42, -2.88], { r: 0.03 });
  // Things under the bench.
  b.box("wood", "#c89a61", [1.3, 0.8, 1.0], [-4.4, 0.54, -2.8], { r: 0.05 });
  b.box("wood", "#a87a48", [1.32, 0.08, 1.02], [-4.4, 0.8, -2.8], { r: 0.02 });
  b.box("satin", "#c2532b", [1.2, 0.62, 0.7], [-2.6, 0.54, -2.7], { r: 0.08 });
  b.box("metal", "#cfd3d6", [0.4, 0.06, 0.08], [-2.6, 1.16, -2.7], { r: 0.02 });
  b.box("matte", "#caa77a", [1.1, 0.7, 0.9], [-1.0, 0.54, -2.85], { r: 0.02, rot: [0, 0.12, 0] });
  b.box("matte", "#b8935f", [0.9, 0.5, 0.8], [0.5, 0.54, -2.85], { r: 0.02, rot: [0, -0.1, 0] });
  for (let i = 0; i < 5; i++) b.cyl("matte", ["#f0e6cf", "#dfe8ea", "#f3dcc5"][i % 3], [0.07, 0.07, 1.0], [1.35 + (i % 3) * 0.17, 0.54, -2.8 + (i % 2) * 0.17], { rot: [0.05 * i, 0, 0.06 * (i - 2)] });

  // Drawer cabinet on the right: the lighthouse stands on it.
  b.box("wood", "#7d4f31", [2.5, 2.7, 1.9], [4.75, 0.14, -2.95], { r: 0.07 });
  b.box("wood", OAK, [2.7, 0.16, 2.08], [4.75, 2.84, -2.93], { r: 0.05 });
  [0.32, 1.17, 2.02].forEach((y) => {
    [-0.58, 0.58].forEach((dx) => {
      b.box("wood", "#99643d", [1.08, 0.74, 0.08], [4.75 + dx, y, -1.98], { r: 0.03 });
      b.ball("metal", BRASS, 0.055, [4.75 + dx, y + 0.4, -1.9]);
    });
  });
  [[3.7, -2.2], [5.8, -2.2]].forEach(([x, z]) => b.box("wood", "#5d3b27", [0.2, 0.16, 0.2], [x, 0, z]));

  // Left wall: shelf, books, pegboard with tools.
  b.box("wood", OAK, [0.95, 0.12, 4.3], [-5.52, 3.75, 0.65], { r: 0.04 });
  [-1.1, 2.4].forEach((z) => b.slab("wood", "#8a5a35", [[0, 0], [0.7, 0], [0, -0.6]], 0.1, [-5.98, 3.75, z]));
  const spines = ["#c2532b", "#e0b04f", "#2f6d8c", "#e8dcc0", "#7a3f5f", "#4d8a63", "#d9764a", "#35506b"];
  let bz = -1.36;
  for (let i = 0; i < 6; i++) {
    const w = 0.12 + r() * 0.1, h = 0.62 + r() * 0.3;
    b.box("matte", spines[i], [0.6, h, w], [-5.6, 3.87, bz + w / 2], { r: 0.02, rot: [i === 5 ? -0.16 : 0, 0, 0] });
    bz += w + 0.012;
  }
  b.box("matte", "#d8b784", [0.08, 1.75, 2.9], [-5.93, 1.35, 1.75], { r: 0.03 });
  const peg = (y, z) => b.cyl("metal", "#c9ccce", [0.025, 0.025, 0.2], [-5.9, y, z], { rot: [0, 0, -Math.PI / 2] });
  [[2.85, 0.65], [2.85, 1.2], [2.85, 1.75], [2.85, 2.3], [2.85, 2.85]].forEach(([y, z]) => peg(y, z));
  b.box("wood", "#a7672f", [0.09, 0.75, 0.1], [-5.8, 1.95, 0.65], { r: 0.03 }); // hammer
  b.box("metal", "#8d9499", [0.12, 0.17, 0.42], [-5.8, 2.66, 0.65], { r: 0.04 });
  b.box("metal", "#b9bfc3", [0.06, 0.85, 0.12], [-5.8, 1.9, 1.2], { r: 0.03 }); // spanner
  b.torus("metal", "#b9bfc3", [0.1, 0.045], [-5.8, 2.78, 1.2], { rot: [0, Math.PI / 2, 0] });
  b.torus("metal", "#b9bfc3", [0.08, 0.04], [-5.8, 1.88, 1.2], { rot: [0, Math.PI / 2, 0] });
  b.cyl("satin", "#e0a52f", [0.06, 0.07, 0.36], [-5.8, 2.45, 1.75]); // screwdriver
  b.cyl("metal", "#c9ccce", [0.022, 0.022, 0.5], [-5.8, 1.96, 1.75]);
  b.torus("satin", "#2f8f7a", [0.2, 0.05], [-5.83, 2.55, 2.32], { rot: [0, Math.PI / 2, 0] }); // tape
  b.slab("metal", "#c4c9cc", [[0, 0], [0.75, 0.16], [0.75, 0.34], [0, 0.36]], 0.03, [-5.83, 1.72, 3.05], { rot: [0, Math.PI / 2, 0] }); // saw
  b.box("wood", "#a7672f", [0.08, 0.4, 0.26], [-5.82, 1.7, 3.02], { r: 0.05 });

  // Stool, waste bin, toolbox.
  b.cyl("wood", "#c89a61", [0.5, 0.48, 0.13], [-3.4, 1.18, -0.9], { seg: 30 });
  [0, 1, 2, 3].forEach((i) => {
    const a = i * 1.571 + 0.78;
    b.cyl("wood", "#8a5a35", [0.05, 0.05, 1.22], [-3.4 + Math.cos(a) * 0.46, 0, -0.9 + Math.sin(a) * 0.46], { rot: [-Math.sin(a) * 0.12, 0, Math.cos(a) * 0.12] });
  });
  b.torus("metal", "#aeb4b8", [0.38, 0.025], [-3.4, 0.45, -0.9], { rot: [Math.PI / 2, 0, 0] });
  b.box("satin", "#2f6d8c", [0.8, 0.5, 1.3], [-5.2, 0, 2.7], { r: 0.07 });
  b.box("satin", "#3b84a8", [0.84, 0.16, 1.34], [-5.2, 0.5, 2.7], { r: 0.06 });
  b.tube("metal", "#cfd3d6", [[-5.2, 0.64, 2.3], [-5.2, 0.86, 2.4], [-5.2, 0.86, 3.0], [-5.2, 0.64, 3.1]], 0.035);
  b.cyl("matte", "#6d7f63", [0.3, 0.38, 0.75], [-5.35, 0, 1.2], { seg: 24 });
  [0, 1, 2].forEach((i) => b.ball("matte", "#efe8d8", 0.13, [-5.4 + i * 0.1, 0.77 + (i % 2) * 0.05, 1.15 + (i - 1) * 0.13], { seg: 6, rows: 5 }));

  // Bench clutter: mug, notebook, pencils.
  b.cyl("satin", "#e9e2d0", [0.13, 0.14, 0.28], [-0.62, BENCH_Y, -2.12], { seg: 24 });
  b.cyl("satin", "#4a2a18", [0.115, 0.115, 0.01], [-0.62, BENCH_Y + 0.275, -2.12]);
  b.torus("satin", "#e9e2d0", [0.08, 0.025], [-0.47, BENCH_Y + 0.14, -2.12]);
  b.box("matte", "#c2532b", [0.5, 0.05, 0.66], [-2.62, BENCH_Y, -2.25], { r: 0.015, rot: [0, 0.3, 0] });
  b.box("matte", "#f6efdf", [0.46, 0.03, 0.62], [-2.62, BENCH_Y + 0.05, -2.25], { r: 0.01, rot: [0, 0.3, 0] });
  b.cyl("wood", "#e0b04f", [0.022, 0.022, 0.46], [-2.75, BENCH_Y + 0.1, -2.15], { rot: [Math.PI / 2, 0.9, 0] });
  b.cyl("satin", "#2f8f7a", [0.12, 0.13, 0.28], [-2.55, BENCH_Y, -3.2], { seg: 20 });
  ["#e0b04f", "#c2532b", "#35506b", "#e8dcc0"].forEach((c, i) => b.cyl("wood", c, [0.02, 0.02, 0.5], [-2.6 + i * 0.035, BENCH_Y + 0.1, -3.2 + (i % 2) * 0.05], { rot: [0.1 * (i - 1), 0, 0.1 * (1.5 - i)] }));

  // Overhead beam from the left wall, with a brace. Lanterns hang from it.
  b.box("wood", "#8a5a35", [8.9, 0.3, 0.3], [-1.55, 6.02, 0.9], { r: 0.05 });
  b.box("wood", "#8a5a35", [0.2, 1.9, 0.2], [-5.95, 4.55, 0.9], { r: 0.04, rot: [0, 0, -0.78] });

  // Pendant lamp over the bench, on a bracket from the back wall.
  b.tube("metal", BRASS, [[1.6, 5.2, -4.0], [1.6, 5.75, -3.6], [1.6, 5.8, -2.9], [1.6, 5.45, -2.6]], 0.035, { seg: 24 });
  b.cone("satin", "#c2532b", [0.52, 0.46], [1.6, 4.98, -2.6], { seg: 30 });
  b.build(room);

  const plate = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.4), new THREE.MeshBasicMaterial({
    transparent: true, depthWrite: false, map: canvasTexture(1024, 120, (g) => {
      g.fillStyle = "#35220f";
      g.textAlign = "center";
      g.font = "700 62px Georgia, 'Times New Roman', serif";
      g.letterSpacing = "12px";
      g.fillText("SURYA’S WORKSHOP", 512, 82);
    }),
  }));
  plate.position.set(0, -0.83, 5.066);
  room.add(plate);

  // Posters.
  [[0, 3.0, 3.42], [0.5, 4.5, 3.42]].forEach(([u], i) => {
    const geo = new THREE.PlaneGeometry(1.25, 1.25);
    const uv = geo.attributes.uv;
    for (let k = 0; k < 4; k++) uv.setX(k, u + uv.getX(k) * 0.5);
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: posters, roughness: 0.9 }));
    m.receiveShadow = true;
    if (i === 0) m.position.set(3.0, 4.75, -3.985);
    else { m.position.set(-5.985, 5.0, -2.6); m.rotation.y = Math.PI / 2; }
    m.rotation.z = i ? -0.03 : 0.025;
    room.add(m);
  });

  // The view outside, day and night pictures on top of each other.
  const views = [false, true].map((day, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 4.4), new THREE.MeshBasicMaterial({ map: skyTexture(day), transparent: day, opacity: day ? 0 : 1 }));
    m.position.set(-1.7, 4.3, -5.1 + i * 0.01);
    room.add(m);
    return m;
  });
  glassMesh(room, new THREE.PlaneGeometry(3.4, 2.2), [-1.2, 4.4, -4.14]);

  // The table the model stands on: a disc that fades into the background.
  const table = new THREE.Mesh(new THREE.CircleGeometry(26, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({
    color: 0x6a5343, roughness: 0.75, transparent: true, depthWrite: false,
    alphaMap: canvasTexture(256, 256, (g) => {
      const gr = g.createRadialGradient(128, 128, 20, 128, 128, 126);
      gr.addColorStop(0, "#fff"); gr.addColorStop(0.45, "#aaa"); gr.addColorStop(1, "#000");
      g.fillStyle = gr;
      g.fillRect(0, 0, 256, 256);
    }, { data: true }),
  }));
  table.position.y = -1.31;
  table.receiveShadow = true;
  scene.add(table);
  contact(scene, 21, 16, [0, -1.3, 0.2], 0.85);

  // Soft dark patches under furniture and in the corners.
  contact(room, 10, 3.6, [-1.5, 0.012, -2.8], 0.55);
  contact(room, 3.6, 3, [4.75, 0.012, -2.9], 0.6);
  contact(room, 1.7, 1.7, [-3.4, 0.012, -0.9], 0.45);
  contact(room, 1.6, 2.2, [-5.2, 0.012, 2.7], 0.6);

  /* ---------- lights ---------- */
  const L = {};
  L.sky = new THREE.HemisphereLight(0x8fa6ff, 0x5a3a24, 1);
  // Warm lamp above the bench: the main light at night.
  L.lamp = new THREE.SpotLight(0xffc88f, 1, 16, 1.12, 0.9, 1.6);
  L.lamp.position.set(1.6, 5.05, -2.45);
  L.lamp.target.position.set(0.3, 0, 0.2);
  // A soft light from in front, as if a desk lamp shines on the model.
  L.key = new THREE.SpotLight(0xffd2a1, 1, 40, 0.52, 1, 1.2);
  L.key.position.set(8.5, 12, 12);
  L.key.target.position.set(-0.6, 1.6, -0.8);
  // Moon or sun through the window; the frame's shadow falls on the floor.
  L.window = new THREE.DirectionalLight(0x9fb8ff, 1);
  L.window.position.set(-5.2, 11.4, -11.2);
  L.window.target.position.set(0, 0, 0.6);
  [L.lamp, L.key, L.window].forEach((l) => {
    l.castShadow = true;
    l.shadow.mapSize.set(1024, 1024);
    l.shadow.radius = 5;
    l.shadow.bias = -0.0006;
    l.shadow.normalBias = 0.035;
    l.target.updateMatrixWorld();
    scene.add(l, l.target);
  });
  L.lamp.shadow.camera.near = 0.6;
  L.key.shadow.camera.near = 5;
  L.key.shadow.camera.far = 34;
  Object.assign(L.window.shadow.camera, { left: -9, right: 9, top: 8, bottom: -8, near: 3, far: 32 });
  scene.add(L.sky);

  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffd9a0 }));
  bulb.position.set(1.6, 4.96, -2.6);
  room.add(bulb);
  const bulbGlow = halo(room, 0xffa04d, 2.6, [1.6, 4.92, -2.55], 0.5);

  // Fairy lights along the picture rail of both walls.
  const wire = new Bag(), dots = [];
  const swag = (from, to, n) => {
    const pts = [];
    for (let i = 0; i <= n * 4; i++) {
      const t = i / (n * 4), sag = Math.sin(((t * n) % 1) * Math.PI) * 0.22;
      const p = [lerp(from[0], to[0], t), 5.84 - sag, lerp(from[1], to[1], t)];
      pts.push(p);
      if (i % 2 === 1) dots.push(p);
    }
    wire.tube("matte", "#20302c", pts, 0.014, { seg: pts.length * 2 });
  };
  swag([-5.86, 4.2], [-5.86, -3.86], 5);
  swag([-5.86, -3.86], [6.0, -3.86], 7);
  wire.build(room, { cast: false });
  const fairy = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial(), dots.length);
  const fairyGlow = [];
  dots.forEach((p, i) => {
    fairy.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p[0], p[1] - 0.05, p[2]));
    fairy.setColorAt(i, new THREE.Color(["#ffc56e", "#ff9d5c", "#ffe2a6"][i % 3]).multiplyScalar(2.2));
  });
  room.add(fairy);
  // One cheap set of points gives every bulb its glow.
  const pg = new THREE.BufferGeometry().setFromPoints(dots.map((p) => new THREE.Vector3(p[0] + (p[0] < -5.8 ? 0.06 : 0), p[1] - 0.05, p[2] + 0.06)));
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ map: glowTexture, color: 0xffa95c, size: 0.75, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
  room.add(pts);
  fairyGlow.push(pts);

  const bg = [new THREE.Color("#15131d"), new THREE.Color("#c9d6d2")];
  const col = (l, a, b, d) => l.color.set(a).lerp(new THREE.Color(b), d);
  scene.background = bg[0].clone();
  return {
    room,
    key: L.key,
    /* d: 0 is night, 1 is day. */
    setDay(d) {
      scene.background.copy(bg[0]).lerp(bg[1], d);
      views[1].material.opacity = d;
      col(L.sky, 0x7f8fe0, 0xe9f4ff, d);
      L.sky.groundColor.set(0x53402f).lerp(new THREE.Color(0xb48a62), d);
      L.sky.intensity = lerp(0.62, 1.65, d);
      L.lamp.intensity = lerp(62, 10, d);
      col(L.key, 0xffcb9e, 0xfff1dc, d);
      L.key.intensity = lerp(17, 46, d);
      col(L.window, 0x7f9dff, 0xffe0ad, d);
      L.window.intensity = lerp(1.5, 4.2, d);
      bulbGlow.material.opacity = lerp(0.55, 0.12, d);
      pts.material.opacity = lerp(0.5, 0.12, d);
      scene.environmentIntensity = lerp(0.3, 0.75, d);
    },
  };
}
