// Three more objects, for Lanternslide, Sixfold and Hushlines. Same shape as the ones in objects.js.
import * as THREE from "three";
import { Bag, MATS, canvasTexture, contact, glassMesh, glowTexture, halo, rng, clamp, lerp, damp } from "./kit.js";
import { BENCH_Y } from "./room.js";

const TAU = Math.PI * 2;
const group = (parent, x, y, z, ry = 0) => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  parent.add(g);
  return g;
};
/* Many soft glows in one draw. Each one's colour doubles as its brightness. */
function glows(parent, spots, size) {
  const geo = new THREE.BufferGeometry().setFromPoints(spots.map((p) => new THREE.Vector3(...p)));
  geo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(spots.length * 3), 3));
  const m = new THREE.Points(geo, new THREE.PointsMaterial({ map: glowTexture, size, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  parent.add(m);
  return m;
}

/* ============ Lanternslide: a car that drifts around a model mountain ============ */

export function car(room) {
  const X = -2.5, Z = 2.2, W = 3.9, D = 3.0, g = group(room, X, 0, Z), b = new Bag(), r = rng(19);
  const loop = new THREE.CatmullRomCurve3([
    [-1.45, 0.2, 0.85], [-0.75, 0.2, 1.1], [0.0, 0.22, 0.8], [0.75, 0.28, 1.08], [1.5, 0.36, 0.7], [1.4, 0.46, -0.05],
    [0.85, 0.56, -0.35], [1.0, 0.66, -0.95], [0.25, 0.72, -1.1], [-0.45, 0.64, -0.75], [-1.1, 0.5, -1.02], [-1.6, 0.36, -0.45], [-1.3, 0.26, 0.2],
  ].map((p) => new THREE.Vector3(...p)), true, "centripetal");
  const N = 260, road = loop.getSpacedPoints(N).slice(0, N), length = loop.getLength(), HALF = 0.17;
  const wrap = (i) => ((i % N) + N) % N;
  // At each point: the way ahead, the way sideways, and how hard the road bends.
  const ahead = road.map((p, i) => road[wrap(i + 1)].clone().sub(road[wrap(i - 1)]).normalize());
  const side = ahead.map((t) => new THREE.Vector3(-t.z, 0, t.x).normalize());
  const head = ahead.map((t) => Math.atan2(t.x, t.z));
  const turn = head.map((_, i) => { const d = head[wrap(i + 5)] - head[wrap(i - 5)]; return Math.atan2(Math.sin(d), Math.cos(d)) / ((10 / N) * length); });

  /* The mountain. Near the road the ground is the road's height; away from it, it does what it likes. */
  const hill = (x, z) => {
    const a = Math.atan2(z + 0.05, x + 0.1), d = Math.hypot((x + 0.1) / 0.72, (z + 0.05) / 0.5);
    const ridge = 1 + 0.2 * Math.abs(Math.sin(a * 2.5 + Math.sin(d * 5) * 0.5)) + 0.08 * Math.sin(a * 9 + d * 6);
    return 1.42 * Math.exp(-1.5 * d * ridge) + 0.24
      + 0.07 * Math.sin(x * 5.1 + 1) * Math.cos(z * 4.3) + 0.04 * Math.sin(x * 11 + z * 7);
  };
  function ground(x, z) {
    let best = 9, y = 0;
    for (const p of road) { const d = Math.hypot(p.x - x, p.z - z); if (d < best) { best = d; y = p.y; } }
    const k = clamp((best - HALF - 0.05) / 0.32, 0, 1), s = k * k * (3 - 2 * k);
    return { y: lerp(y - 0.012, hill(x, z), s), far: best };
  }
  const nx = 104, nz = 80, geo = new THREE.PlaneGeometry(W, D, nx, nz).rotateX(-Math.PI / 2), pos = geo.attributes.position, tint = [], c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), q = ground(x, z);
    pos.setY(i, q.y);
    c.set(q.y > 0.98 + 0.12 * Math.sin(x * 23 + z * 17) ? "#e9e6e2" : q.y > 0.76 ? "#77747c" : q.far < 0.24 ? "#6f6250" : "#47704c").multiplyScalar(0.88 + r() * 0.2);
    tint.push(c.r, c.g, c.b);
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(tint, 3));
  geo.computeVertexNormals();
  const land = new THREE.Mesh(geo, MATS.matte);
  land.castShadow = land.receiveShadow = true;
  g.add(land);
  // The cut sides of the model, like layers of cork, down to a wooden tray.
  const skirt = [], col = [], tri = [], edge = [];
  for (let i = 0; i <= nx; i++) edge.push([-W / 2 + (W * i) / nx, D / 2]);
  for (let i = 1; i <= nz; i++) edge.push([W / 2, D / 2 - (D * i) / nz]);
  for (let i = 1; i <= nx; i++) edge.push([W / 2 - (W * i) / nx, -D / 2]);
  for (let i = 1; i <= nz; i++) edge.push([-W / 2, -D / 2 + (D * i) / nz]);
  edge.forEach(([x, z], i) => {
    const y = ground(x, z).y;
    skirt.push(x, y, z, x, 0.08, z);
    c.set("#8a6a48"); col.push(c.r, c.g, c.b); c.set("#5f4630"); col.push(c.r, c.g, c.b);
    if (i) tri.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
  });
  const sg = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(skirt, 3)).setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  sg.setAttribute("uv", new THREE.Float32BufferAttribute(edge.flatMap((_, i) => [i / 20, 0, i / 20, 0.2]), 2));
  sg.setIndex(tri);
  sg.computeVertexNormals();
  const sides = new THREE.Mesh(sg, MATS.matte);
  sides.receiveShadow = true;
  g.add(sides);
  b.box("wood", "#6e4830", [W + 0.16, 0.12, D + 0.16], [0, 0, 0], { r: 0.04 });

  /* The road and its two painted edges are flat ribbons. */
  const ribbon = (from, to, up, color) => {
    const p = [], n = [], t = [], u = [], k = [];
    c.set(color);
    for (let i = 0; i <= N; i++) {
      const a = road[wrap(i)], s = side[wrap(i)];
      for (const d of [from, to]) { p.push(a.x + s.x * d, a.y + up, a.z + s.z * d); n.push(0, 1, 0); u.push(d, i / 12); k.push(c.r, c.g, c.b); }
      if (i) t.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
    }
    const q = new THREE.BufferGeometry();
    q.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)).setAttribute("normal", new THREE.Float32BufferAttribute(n, 3));
    q.setAttribute("uv", new THREE.Float32BufferAttribute(u, 2)).setAttribute("color", new THREE.Float32BufferAttribute(k, 3));
    q.setIndex(t);
    const m = new THREE.Mesh(q, ribbonMat);
    m.receiveShadow = true;
    g.add(m);
  };
  const ribbonMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  ribbon(-HALF, HALF, 0.008, "#7b7d8a");
  ribbon(-HALF + 0.012, -HALF + 0.027, 0.013, "#fff6de");
  ribbon(HALF - 0.027, HALF - 0.012, 0.013, "#fff6de");

  // Pines wherever there is room for one.
  for (let i = 0, made = 0; i < 400 && made < 46; i++) {
    const x = (r() - 0.5) * (W - 0.24), z = (r() - 0.5) * (D - 0.24), q = ground(x, z);
    if (q.far < 0.3 || q.y > 0.78) continue;
    const h = 0.17 + r() * 0.15, green = ["#2f5a3f", "#3a6b46", "#27503a"][made++ % 3];
    b.cyl("matte", "#5a4030", [0.014, 0.014, 0.05], [x, q.y - 0.01, z], { seg: 5 });
    b.cone("matte", green, [h * 0.36, h * 0.62], [x, q.y + 0.03, z], { seg: 7 });
    b.cone("matte", green, [h * 0.26, h * 0.55], [x, q.y + 0.03 + h * 0.34, z], { seg: 7 });
  }

  /* Lanterns stand on the outside of the bends. */
  const posts = [8, 34, 62, 86, 108, 132, 152, 178, 204, 232].map((i) => {
    const out = turn[i] > 0 ? 1 : -1, p = road[i], s = side[i], x = p.x + s.x * out * 0.235, z = p.z + s.z * out * 0.235;
    b.cyl("wood", "#4a3324", [0.014, 0.011, 0.25], [x, p.y - 0.02, z], { seg: 6 });
    b.box("satin", "#8f2f20", [0.075, 0.014, 0.075], [x, p.y + 0.225, z], { r: 0.004 });
    b.cone("satin", "#8f2f20", [0.062, 0.04], [x, p.y + 0.325, z], { seg: 4, rot: [0, 0.785, 0] });
    return { i, at: [x, p.y + 0.28, z], lit: 0, goal: 0 };
  });
  b.build(g);
  contact(room, W + 1.3, D + 1.2, [X, 0.012, Z], 0.6);
  const lamps = new THREE.InstancedMesh(new THREE.BoxGeometry(0.056, 0.085, 0.056), new THREE.MeshBasicMaterial(), posts.length);
  posts.forEach((p, i) => { lamps.setMatrixAt(i, new THREE.Matrix4().makeTranslation(...p.at)); lamps.setColorAt(i, c.set("#000")); });
  g.add(lamps);
  const lampGlow = glows(g, posts.map((p) => p.at), 0.95);

  /* The car: about as long as a finger, with a flame on its roof. */
  const body = group(g, 0, 0, 0), cb = new Bag();
  cb.box("satin", "#e8e2d4", [0.13, 0.042, 0.27], [0, 0.022, 0], { r: 0.018 });
  cb.box("satin", "#c2432c", [0.132, 0.014, 0.272], [0, 0.036, 0], { r: 0.006 });
  cb.box("satin", "#1d242c", [0.108, 0.04, 0.135], [0, 0.06, -0.018], { r: 0.016 });
  cb.box("satin", "#e8e2d4", [0.1, 0.01, 0.095], [0, 0.097, -0.02], { r: 0.004 });
  cb.box("satin", "#c2432c", [0.13, 0.008, 0.03], [0, 0.088, -0.125], { r: 0.003 });
  [-0.045, 0.045].forEach((x) => {
    cb.box("satin", "#c2432c", [0.008, 0.03, 0.02], [x, 0.06, -0.122], { r: 0.002 });
    cb.box("glow", "#fff0c4", [0.028, 0.013, 0.006], [x, 0.04, 0.134], { sharp: true });
    cb.box("glow", "#ff3a22", [0.03, 0.011, 0.006], [x, 0.043, -0.135], { sharp: true });
  });
  [[-0.066, 0.085], [0.066, 0.085], [-0.066, -0.085], [0.066, -0.085]].forEach(([x, z]) => {
    cb.cyl("satin", "#16181c", [0.029, 0.029, 0.022], [x + (x > 0 ? 0.008 : 0.014), 0.029, z], { rot: [0, 0, Math.PI / 2], seg: 14 });
    cb.cyl("metal", "#c9ccce", [0.015, 0.015, 0.024], [x + (x > 0 ? 0.009 : 0.015), 0.029, z], { rot: [0, 0, Math.PI / 2], seg: 8 });
  });
  cb.cyl("metal", "#d8a650", [0.016, 0.024, 0.014], [0, 0.106, -0.02], { seg: 12 });
  cb.build(body);
  body.scale.setScalar(1.45);
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8).scale(1, 2, 1).translate(0, 0.055, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff8a2c").multiplyScalar(1.8) }));
  flame.position.set(0, 0.115, -0.02);
  body.add(flame);
  const flameGlow = halo(g, 0xff8a3a, 1, [0, 0, 0], 0);

  // Sparks and tyre smoke, left behind while it slides.
  const PUFFS = 70, puffs = Array.from({ length: PUFFS }, () => ({ x: 0, y: -9, z: 0, age: 9 }));
  const smoke = glows(g, puffs.map(() => [0, -9, 0]), 0.2);
  smoke.frustumCulled = lampGlow.frustumCulled = false;

  let at = 0, v = 0.9, slip = 0, heat = 0, again = 0, puff = 0, next = 0, t = 0;
  function drive(dt, fast) {
    const i = Math.floor(at), bend = turn[wrap(i + 4)], hard = Math.min(1, Math.abs(turn[wrap(i + 9)]) / 2.4);
    v = damp(v, lerp(1.45, 0.72, hard) * fast, 2.6, dt);
    at = (at + (v * dt * N) / length) % N;
    // The tail swings out in a bend and takes a moment to come back.
    slip = damp(slip, clamp(bend * 0.42, -0.95, 0.95), 5.5, dt);
    const sliding = Math.abs(slip) > 0.3;
    heat = damp(heat, sliding ? 1 : 0, sliding ? 9 : 4, dt);
    posts.forEach((p) => { const d = Math.abs(wrap(p.i - Math.floor(at) + N / 2) - N / 2); if (d < 7 && heat > 0.4) p.goal = 1; });
    if (sliding && (puff += dt * 34) > 1) {
      puff = 0;
      const p = road[wrap(i - 4)], s = side[wrap(i)], w = (r() - 0.5) * 0.16;
      Object.assign(puffs[next = (next + 1) % PUFFS], { x: p.x + s.x * w, y: p.y + 0.03, z: p.z + s.z * w, age: 0 });
    }
  }
  function place(dt) {
    const i = Math.floor(at), f = at - i, p = road[i], q = road[wrap(i + 1)], s = side[i];
    const wide = clamp(-slip * 0.07, -0.06, 0.06); // it runs a little wide
    body.position.set(lerp(p.x, q.x, f) - s.x * wide, lerp(p.y, q.y, f) + 0.012, lerp(p.z, q.z, f) - s.z * wide);
    const h = head[i] + Math.atan2(Math.sin(head[wrap(i + 1)] - head[i]), Math.cos(head[wrap(i + 1)] - head[i])) * f;
    body.rotation.set(-Math.asin(ahead[i].y), h + slip, slip * 0.1, "YXZ");
    flame.scale.setScalar(Math.max(0.001, heat * (0.9 + Math.sin(t * 31) * 0.1 + Math.sin(t * 47) * 0.08)));
    flameGlow.position.copy(body.position).y += 0.2;
    flameGlow.material.opacity = heat * 0.75;
    posts.forEach((o, k) => {
      o.lit = damp(o.lit, o.goal, o.goal ? 7 : 3, dt);
      lamps.setColorAt(k, c.setRGB(0.1 + o.lit * 2.3, 0.09 + o.lit * 1.35, 0.1 + o.lit * 0.5));
      lampGlow.geometry.attributes.color.setXYZ(k, o.lit * 0.95, o.lit * 0.5, o.lit * 0.18);
    });
    lamps.instanceColor.needsUpdate = lampGlow.geometry.attributes.color.needsUpdate = true;
    puffs.forEach((o, k) => {
      o.age += dt;
      o.y += dt * 0.12;
      const a = Math.max(0, 1 - o.age / 0.9), hot = Math.max(0, 1 - o.age / 0.25);
      smoke.geometry.attributes.position.setXYZ(k, o.x, a ? o.y : -9, o.z);
      smoke.geometry.attributes.color.setXYZ(k, a * 0.16 + hot * 0.5, a * 0.16 + hot * 0.22, a * 0.18 + hot * 0.04);
    });
    smoke.geometry.attributes.position.needsUpdate = smoke.geometry.attributes.color.needsUpdate = true;
  }
  // Start part-way round, with most of the lanterns lit, so a paused room has something to show.
  for (let i = 0; i < 40 * 20 && at < 205; i++) drive(1 / 40, 1);
  posts.forEach((p) => (p.lit = p.goal));
  place(0);
  let rest = 0;
  return {
    id: "car", group: g,
    hit: [W, 0.9, D, X, 0.45, Z], label: [X, 1.55, Z],
    view: { az: 0.42, pol: 0.94, r: 7.6, at: [X, 0.35, Z], wide: 1.5 },
    act() { posts.forEach((p) => (p.goal = 0)); again = 9; rest = 0; },
    update(dt, s) {
      again = Math.max(0, again - dt);
      if (!s.live && !again) return;
      t += dt;
      drive(dt, again ? 1.35 : 1 + s.hot * 0.15);
      // A moment after the last one is lit they all go out, and it starts over.
      if (posts.every((p) => p.goal)) { if ((rest += dt) > 5) { rest = 0; posts.forEach((p) => (p.goal = 0)); } }
      place(dt);
    },
  };
}

/* ============ Sixfold: a snowflake that grows under glass ============ */

export function snow(room) {
  const g = group(room, -3.4, 1.31, -0.9, 0.42), b = new Bag(), r = rng(66);
  b.cyl("wood", "#4a2f20", [0.45, 0.42, 0.07], [0, 0, 0], { seg: 40 });
  b.cyl("metal", "#d8a650", [0.415, 0.415, 0.02], [0, 0.07, 0], { seg: 40 });
  b.cyl("matte", "#eef3f8", [0.37, 0.35, 0.03], [0, 0.085, 0], { seg: 36 });
  for (let i = 0; i < 9; i++) { const a = r() * TAU, d = 0.1 + r() * 0.2; b.ball("matte", "#f4f8fc", 0.06 + r() * 0.05, [Math.cos(a) * d, 0.1, Math.sin(a) * d], { scale: [1.3, 0.4, 1.1], seg: 10, rows: 7 }); }
  b.cyl("metal", "#d8a650", [0.011, 0.008, 0.17], [0, 0.1, 0], { seg: 8 });
  b.build(g);
  const TOP = 0.62, dome = [new THREE.Vector2(0.4, 0.09)];
  for (let i = 0; i <= 14; i++) { const a = (i / 14) * (Math.PI / 2); dome.push(new THREE.Vector2(Math.cos(a) * 0.4, 0.74 + Math.sin(a) * 0.38)); }
  glassMesh(g, new THREE.LatheGeometry(dome, 40));
  b.bins = {};
  b.ball("metal", "#d8a650", 0.028, [0, 1.14, 0]);
  b.build(g);
  halo(g, 0x7fb6ff, 1.5, [0, TOP, -0.02], 0.26);

  /* The crystal is Clifford Reiter's model from 2005: every cell holds some water, and a cell freezes when it
     holds enough. Frozen cells and their neighbours keep what they have and gain a little; the rest spreads out. */
  const R = 34, S = R * 2 + 1, cells = [], id = new Int32Array(S * S).fill(-1);
  for (let q = -R; q <= R; q++) for (let k = -R; k <= R; k++) if (Math.abs(q + k) <= R) { id[(k + R) * S + q + R] = cells.length; cells.push([q, k]); }
  const n = cells.length, near = new Int32Array(n * 6);
  cells.forEach(([q, k], i) => [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]].forEach(([a, z], j) => {
    const x = q + a + R, y = k + z + R;
    near[i * 6 + j] = x < 0 || y < 0 || x >= S || y >= S ? -1 : id[y * S + x];
  }));
  const water = new Float32Array(n), next = new Float32Array(n), ice = new Uint8Array(n), wet = new Uint8Array(n), born = new Float32Array(n);
  // How damp the air is, how much each cell gains per step, and about how many steps it takes to fill the glass.
  const AIR = [[0.8, 0.01, 64], [0.5, 0.01, 288], [0.6, 0.0001, 220], [0.3, 0.01, 740], [0.8, 0.03, 64]];
  const SIZE = 0.0075, crystal = group(g, 0, TOP, 0);
  crystal.rotation.z = Math.PI / 6;
  const mesh = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(SIZE * 1.02, SIZE * 1.02, 0.03, 6, 1).rotateX(Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.16, metalness: 0.15, emissive: 0x3f78c8, emissiveIntensity: 0.55, envMapIntensity: 1.6 }), n);
  const M = new THREE.Matrix4(), V = new THREE.Vector3(), Z = new THREE.Vector3(), K = new THREE.Quaternion(), c = new THREE.Color();
  mesh.frustumCulled = false;
  crystal.add(mesh);
  let kind = 0, reach = 0, steps = 0, count = 0;
  function seed() {
    water.fill(AIR[kind][0]);
    ice.fill(0);
    const mid = id[R * S + R];
    water[mid] = 1; ice[mid] = 1; born[mid] = 0;
    reach = steps = 0;
  }
  function step() {
    const gain = AIR[kind][1];
    for (let i = 0; i < n; i++) {
      wet[i] = ice[i];
      for (let j = 0; j < 6 && !wet[i]; j++) { const m = near[i * 6 + j]; if (m >= 0 && ice[m]) wet[i] = 1; }
    }
    for (let i = 0; i < n; i++) {
      let sum = 0;
      for (let j = 0; j < 6; j++) { const m = near[i * 6 + j]; sum += m < 0 ? AIR[kind][0] : wet[m] ? 0 : water[m]; }
      next[i] = wet[i] ? water[i] + gain + sum / 12 : water[i] / 2 + sum / 12;
    }
    water.set(next);
    steps++;
    for (let i = 0; i < n; i++) if (!ice[i] && water[i] >= 1) {
      ice[i] = 1; born[i] = steps;
      const [q, k] = cells[i];
      reach = Math.max(reach, Math.abs(q), Math.abs(k), Math.abs(q + k));
    }
  }
  function draw() {
    count = 0;
    for (let i = 0; i < n; i++) if (ice[i]) {
      const [q, k] = cells[i], fresh = clamp(1 - (steps - born[i]) / 60, 0, 1), d = Math.max(Math.abs(q), Math.abs(k), Math.abs(q + k)) / R;
      // Cells with more water are thicker, which gives the arms their ridges.
      const thick = clamp(0.35 + (water[i] - 1) * 0.55, 0.35, 1.5);
      M.compose(V.set((q + k / 2) * SIZE * 1.732, k * SIZE * 1.5, 0), K, Z.set(1, 1, thick));
      mesh.setMatrixAt(count, M);
      mesh.setColorAt(count++, c.setRGB(lerp(0.5, 0.86, d) + fresh * 0.5, lerp(0.74, 0.95, d) + fresh * 0.4, 1 + fresh * 0.3));
    }
    mesh.count = count;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
  const grow = (limit) => { while (reach < R - 1 && limit-- > 0) step(); };

  // A few flakes drift down inside the glass.
  const flakes = Array.from({ length: 34 }, () => ({ a: r() * TAU, d: Math.sqrt(r()) * 0.33, y: r(), v: 0.05 + r() * 0.06 }));
  const fall = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(flakes.length * 3), 3)),
    new THREE.PointsMaterial({ map: glowTexture, color: 0xeaf4ff, size: 0.034, transparent: true, opacity: 0.8, depthWrite: false }));
  fall.frustumCulled = false;
  g.add(fall);
  function drift(dt) {
    flakes.forEach((f, i) => {
      f.y -= f.v * dt;
      f.a += dt * 0.25;
      if (f.y < 0) f.y += 1;
      fall.geometry.attributes.position.setXYZ(i, Math.cos(f.a) * f.d, 0.13 + f.y * (0.62 + 0.36 * Math.sqrt(1 - Math.pow(f.d / 0.4, 2))), Math.sin(f.a) * f.d);
    });
    fall.geometry.attributes.position.needsUpdate = true;
  }
  seed(); grow(4000); draw(); drift(0);
  let hold = 6, pace = 0, busy = 0, t = 0;
  return {
    id: "snow", group: g,
    hit: [0.95, 1.25, 0.95, -3.4, 1.9, -0.9], label: [-3.4, 2.75, -0.9],
    view: { az: 0.46, pol: 1.36, r: 2.9, at: [-3.4, 1.86, -0.9] },
    act() { kind = (kind + 1) % AIR.length; seed(); draw(); hold = 7; busy = 12; },
    update(dt, s) {
      busy = Math.max(0, busy - dt);
      if (!s.live && !busy) return;
      t += dt;
      if (s.live) { drift(dt); crystal.rotation.y = Math.sin(t * 0.35) * 0.35; }
      if (reach < R - 1) {
        pace += (dt * AIR[kind][2]) / (busy ? 6 : 11); // every kind takes about as long
        const k = Math.floor(pace);
        pace -= k;
        for (let i = 0; i < k && reach < R - 1; i++) step();
        if (k) draw();
      } else if (s.live && (hold -= dt) < 0) { kind = (kind + 1) % AIR.length; seed(); draw(); hold = 9; }
    },
  };
}

/* ============ Hushlines: sand on a singing plate ============ */

export function plate(room) {
  const X = -2.9, Z = -2.72, g = group(room, X, BENCH_Y, Z, 0.12), b = new Bag(), r = rng(1787), HALF = 0.42, TOP = 0.5;
  b.box("wood", "#5d3b27", [0.62, 0.08, 0.5], [0, 0, 0], { r: 0.03 });
  b.cyl("metal", "#d8a650", [0.09, 0.05, 0.05], [0, 0.08, 0], { seg: 24 });
  b.cyl("metal", "#d8a650", [0.022, 0.022, 0.36], [0, 0.12, 0], { seg: 14 });
  b.cyl("metal", "#d8a650", [0.05, 0.05, 0.02], [0, TOP - 0.035, 0], { seg: 20 });
  b.box("satin", "#262b33", [HALF * 2, 0.018, HALF * 2], [0, TOP - 0.018, 0], { r: 0.006 });
  b.build(g);
  // The violin bow that makes it sing, drawn down the plate's front edge.
  const bow = group(g, 0.2, TOP - 0.02, HALF + 0.012), bb = new Bag();
  bb.tube("wood", "#8c4a26", [[0, -0.5, 0.05], [0, -0.2, 0.034], [0, 0.2, 0.034], [0, 0.48, 0.062]], 0.0095);
  bb.box("matte", "#efe6d2", [0.016, 0.94, 0.003], [0, -0.47, 0.004], { sharp: true });
  bb.box("satin", "#1d1713", [0.02, 0.09, 0.05], [0, -0.52, 0.028], { r: 0.006 });
  bb.box("satin", "#1d1713", [0.018, 0.03, 0.06], [0, 0.465, 0.03], { r: 0.006 });
  bb.build(bow);
  bow.rotation.set(0.42, 0, 0.3);

  /* How far the plate moves at each point for one note. These sums of cosines are the usual close
     approximation for a square plate; Hushlines itself works the real shapes out. */
  const NOTES = [[1, 3, 1], [2, 4, -1], [3, 5, 1], [1, 5, 1], [2, 6, 1], [4, 5, -1], [3, 7, -1]];
  let note = 2;
  const shake = (x, z) => {
    const [m, n, s] = NOTES[note], u = (x / HALF + 1) * Math.PI / 2, w = (z / HALF + 1) * Math.PI / 2;
    return (Math.cos(m * u) * Math.cos(n * w) + s * Math.cos(n * u) * Math.cos(m * w)) / 2;
  };
  const N = 2600, E = HALF - 0.008, at = new Float32Array(N * 3), hop = new Float32Array(N);
  const spill = () => { for (let i = 0; i < N; i++) { at[i * 3] = (r() * 2 - 1) * E; at[i * 3 + 2] = (r() * 2 - 1) * E; at[i * 3 + 1] = TOP + 0.003; } };
  const dot = canvasTexture(32, 32, (q) => { q.fillStyle = "#fff"; q.beginPath(); q.arc(16, 16, 14, 0, 7); q.fill(); });
  const geo = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(at, 3));
  const sand = new THREE.Points(geo, new THREE.PointsMaterial({ map: dot, color: 0xf0d9a4, size: 0.0125, alphaTest: 0.5 }));
  sand.frustumCulled = false;
  g.add(sand);
  function settle(loud, dt) {
    const k = Math.sqrt(dt * 40);
    for (let i = 0; i < N; i++) {
      const o = i * 3, a = Math.abs(shake(at[o], at[o + 2]));
      if (a > 0.035) {
        // Thrown a random way, further where the plate shakes more. Grains on still lines stay put.
        const far = a * loud * 0.034 * k, w = r() * TAU, x = at[o] + Math.cos(w) * far, z = at[o + 2] + Math.sin(w) * far;
        if (Math.abs(x) < E) at[o] = x;
        if (Math.abs(z) < E) at[o + 2] = z;
        hop[i] = r() * a * loud * 0.045;
      } else hop[i] = 0;
      at[o + 1] = TOP + 0.003 + hop[i];
    }
    geo.attributes.position.needsUpdate = true;
  }
  spill();
  for (let i = 0; i < 500; i++) settle(1, 1 / 40);
  for (let i = 0; i < N; i++) at[i * 3 + 1] = TOP + 0.003;
  let sing = 0, quiet = 5, t = 0;
  function play() { note = (note + 1) % NOTES.length; sing = 5; quiet = 6; }
  return {
    id: "plate", group: g,
    hit: [1.0, 0.85, 0.95, X, BENCH_Y + 0.4, Z], label: [X, 3.0, Z + 0.2],
    view: { az: 0.2, pol: 0.82, r: 2.9, at: [X, BENCH_Y + 0.44, Z + 0.02], wide: 0.7 },
    act: play,
    update(dt, s) {
      if (sing > 0) {
        sing = Math.max(0, sing - dt);
        t += dt;
        const loud = Math.min(1, sing / 1.2);
        settle(loud, dt);
        bow.position.y = TOP - 0.02 + Math.sin(t * 2.4) * 0.2 * loud;
        if (!sing) { for (let i = 0; i < N; i++) at[i * 3 + 1] = TOP + 0.003; geo.attributes.position.needsUpdate = true; }
      } else if (s.live && (quiet -= dt * (1 + s.hot)) < 0) play();
    },
  };
}
