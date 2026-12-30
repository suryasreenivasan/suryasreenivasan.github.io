// The objects: one per project, each with its own small animation.
//
// Every object is { id, group, hit: [w,h,d, x,y,z], label: [x,y,z], view, act(), update(dt, s) }
//   view   where the camera goes: { az, pol, r, at: [x,y,z] }
//   hits   boxes that react to the pointer; the last one can follow a moving part
//   act    the short animation played on click
//   update runs each frame; s.hot is 0..1 (hovered or open), s.live is 0 when motion is paused
import * as THREE from "three";
import { Bag, MATS, canvasTexture, halo, contact, pool, glassMesh, rng, clamp, lerp, damp, ease } from "./kit.js";
import { BENCH_Y } from "./room.js";

const TAU = Math.PI * 2;
const group = (parent, x, y, z, ry = 0) => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  parent.add(g);
  return g;
};

/* ============ Robot and practice field ============ */

export function robot(room) {
  const FX = 2.35, FZ = 1.55, HALF = 2.35; // field centre and half size
  const field = group(room, FX, 0, FZ);
  const f = new Bag(), T = (HALF * 2) / 6;
  for (let i = 0; i < 36; i++) {
    const x = i % 6, z = Math.floor(i / 6);
    f.box("matte", (x + z) % 2 ? "#5d6469" : "#6b7378", [T - 0.018, 0.07, T - 0.018], [(x - 2.5) * T, 0, (z - 2.5) * T], { r: 0.012 });
  }
  const tape = (c, w, d, x, z, ry = 0) => f.box("matte", c, [w, 0.008, d], [x, 0.069, z], { sharp: true, rot: [0, ry, 0] });
  tape("#d9573a", 0.06, 1.5, -1.56, 1.56); tape("#d9573a", 1.5, 0.06, -1.56, 0.8);
  tape("#3f86c9", 0.06, 1.5, 1.56, 1.56); tape("#3f86c9", 1.5, 0.06, 1.56, 0.8);
  tape("#f1ead9", 2.2, 0.05, 0, -1.2);
  const e = HALF + 0.05;
  [[0, -e, 0], [0, e, 0], [-e, 0, 1], [e, 0, 1]].forEach(([x, z, side]) => {
    const s = side ? [0.07, 0.34, e * 2] : [e * 2, 0.34, 0.07];
    f.box("satin", "#cfd6d8", s, [x, 0, z], { r: 0.02 });
    f.box("metal", "#b9c0c4", side ? [0.1, 0.05, e * 2 + 0.1] : [e * 2 + 0.1, 0.05, 0.1], [x, 0.33, z], { r: 0.02 });
  });
  [[-e, -e], [e, -e], [-e, e], [e, e]].forEach(([x, z]) => f.box("satin", "#2b3033", [0.16, 0.42, 0.16], [x, 0, z], { r: 0.03 }));
  // The goal: a box at the back of the field, with a scoreboard on top.
  f.box("satin", "#2f8f7a", [1.3, 0.5, 0.1], [0, 0.07, -2.2], { r: 0.03 });
  [-0.62, 0.62].forEach((x) => f.box("satin", "#2f8f7a", [0.08, 0.5, 0.5], [x, 0.07, -1.98], { r: 0.03 }));
  [-0.5, 0.5].forEach((x) => f.box("metal", "#b9c0c4", [0.05, 0.3, 0.05], [x, 0.55, -2.24], { r: 0.01 }));
  f.box("satin", "#1b2023", [1.5, 0.54, 0.09], [0, 0.82, -2.24], { r: 0.03 });
  f.build(field);
  contact(room, 6.4, 6.4, [FX, 0.013, FZ], 0.5);

  // The scoreboard is redrawn only when its words change.
  let said = "";
  const board = canvasTexture(384, 128, () => {}), ink = board.image.getContext("2d");
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 0.46), new THREE.MeshBasicMaterial({ map: board }));
  sign.position.set(0, 1.09, -2.19);
  field.add(sign);
  const clock = (t) => Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");
  function say(left, right, hot) {
    const words = left + "|" + right + hot;
    if (words === said) return;
    said = words;
    ink.fillStyle = "#0b0e10";
    ink.fillRect(0, 0, 384, 128);
    ink.font = "400 70px 'JetBrains Mono', Consolas, monospace";
    ink.textBaseline = "middle";
    ink.fillStyle = hot ? "#ff9a5c" : "#7df0c4";
    ink.textAlign = "left"; ink.fillText(left, 20, 68);
    ink.textAlign = "right"; ink.fillText(right, 364, 68);
    board.needsUpdate = true;
  }

  const bot = group(field, 0, 0.07, 0);
  const body = new Bag();
  body.box("metal", "#9aa2a7", [0.6, 0.07, 0.86], [0, 0.13, 0], { r: 0.02 });
  [-0.3, 0.3].forEach((x) => body.box("satin", "#e2632f", [0.05, 0.24, 0.92], [x, 0.09, 0], { r: 0.02 }));
  body.box("satin", "#22282b", [0.36, 0.16, 0.3], [0, 0.2, -0.2], { r: 0.03 });
  body.box("satin", "#e8dcc0", [0.3, 0.1, 0.24], [0, 0.2, 0.16], { r: 0.02 });
  body.box("glow", "#6ff0c0", [0.05, 0.02, 0.05], [0.08, 0.3, 0.16], { sharp: true });
  [-0.17, 0.17].forEach((x) => body.box("metal", "#c6ccd0", [0.06, 0.72, 0.07], [x, 0.18, -0.02], { r: 0.015 }));
  body.box("metal", "#c6ccd0", [0.4, 0.06, 0.07], [0, 0.87, -0.02], { r: 0.015 });
  body.box("satin", "#22282b", [0.2, 0.11, 0.12], [0, 0.93, 0], { r: 0.03 }); // camera
  body.cyl("glow", "#8fd8ff", [0.035, 0.035, 0.02], [0, 0.985, 0.06], { rot: [Math.PI / 2, 0, 0], power: 1.2 });
  body.tube("matte", "#c2532b", [[0.05, 0.3, -0.2], [0.12, 0.5, -0.14], [0.14, 0.75, -0.06]], 0.013);
  body.tube("matte", "#22282b", [[-0.05, 0.3, -0.2], [-0.1, 0.48, -0.16], [-0.14, 0.7, -0.06]], 0.013);
  body.build(bot);
  // The lifting claw.
  const lift = group(bot, 0, 0.3, 0.06);
  const l = new Bag();
  l.box("satin", "#2f8f7a", [0.3, 0.09, 0.07], [0, 0, 0], { r: 0.02 });
  [-0.12, 0.12].forEach((x) => l.box("satin", "#2f8f7a", [0.04, 0.07, 0.34], [x, 0, 0.18], { r: 0.015 }));
  l.build(lift);

  const wb = new Bag();
  wb.cyl("satin", "#22282b", [0.105, 0.105, 0.1], [0.05, 0, 0], { rot: [0, 0, Math.PI / 2], seg: 16 });
  wb.cyl("metal", "#cfd3d6", [0.05, 0.05, 0.13], [0.065, 0, 0], { rot: [0, 0, Math.PI / 2], seg: 12 });
  const wheel = (sign) => {
    const g = new Bag();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      g.add("satin", new THREE.CapsuleGeometry(0.034, 0.1, 2, 5), "#4a5257", [0, Math.cos(a) * 0.112, Math.sin(a) * 0.112], { rot: [a, 0, sign * 0.785] });
    }
    return g.geometries();
  };
  const hub = wb.geometries(), rollers = [wheel(1), wheel(-1)];
  const wheels = [[0.41, 0.3], [-0.41, 0.3], [0.41, -0.3], [-0.41, -0.3]].map(([x, z], i) => {
    const w = group(bot, x, 0.14, z);
    for (const set of [hub, rollers[i === 0 || i === 3 ? 0 : 1]]) {
      for (const [mat, geo] of Object.entries(set)) {
        const m = new THREE.Mesh(geo, MATS[mat]);
        m.castShadow = true;
        w.add(m);
      }
    }
    return w;
  });
  contact(bot, 1.3, 1.4, [0, 0.012, 0], 0.6);

  const balls = [[1.2, 1.3], [-1.4, 0.4], [0.5, -0.9], [1.7, -0.6], [-0.6, 1.8]].map(([x, z], i) => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.14, 3), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xf0c23c : 0xf08a3c, roughness: 0.5 }));
    m.castShadow = m.receiveShadow = true;
    m.position.set(x, 0.21, z);
    field.add(m);
    return { m, vx: 0, vz: 0, state: "free" }; // free, held, air or in (the goal)
  });

  const pos = { x: -0.9, z: 0.9, a: 0.6 }, vel = { x: 0, z: 0, a: 0 };
  const SLOTS = [[-0.42, 0.21, -1.98], [0.42, 0.21, -1.98], [-0.14, 0.21, -1.98], [0.14, 0.21, -1.98], [0, 0.45, -1.98]];
  const LIM = HALF - 0.6, FLOOR = 0.21, r = rng(23);
  let held = null, target = null, trying = 0, rest = 0, liftNow = 0, scored = 0, time = 0, best = 0, party = 0, ask = false, pressed = false;

  const turnTo = (a) => Math.atan2(Math.sin(a - pos.a), Math.cos(a - pos.a));
  const free = () => balls.filter((b) => b.state === "free");
  // Send a ball through the air to a spot, then do something with it.
  function toss(b, to, high, seconds, then) {
    b.state = "air";
    b.air = { from: b.m.position.clone(), to: new THREE.Vector3(...to), high, seconds, t: 0, then };
  }
  function goalIn(b) {
    b.state = "in";
    b.vx = b.vz = 0;
    scored++;
    ask = false;
    if (scored === balls.length) { best = best ? Math.min(best, time) : time; party = 2.6; }
  }
  /* Throw the held ball: into the goal when facing it from close enough, otherwise just ahead. */
  function shoot() {
    const b = held, d = Math.hypot(pos.x, pos.z + 2);
    held = null;
    rest = 0.35;
    if (d < 2.7 && Math.abs(turnTo(Math.atan2(-pos.x, -2 - pos.z))) < 0.5) {
      const slot = SLOTS[balls.filter((o) => o.state === "in" || (o.state === "air" && o.air.scoring)).length];
      toss(b, slot, 0.55, 0.3 + d * 0.14, goalIn);
      b.air.scoring = true;
    } else {
      const sin = Math.sin(pos.a), cos = Math.cos(pos.a), edge = HALF - 0.2;
      toss(b, [clamp(pos.x + sin * 1.9, -edge, edge), FLOOR, clamp(pos.z + cos * 1.9, -edge, edge)], 0.4, 0.45, () => {
        b.state = "free"; b.vx = sin * 1.4; b.vz = cos * 1.4;
      });
    }
  }
  /* A finished round: the goal gives the balls back, spread over the field. */
  function newRound() {
    const spots = [];
    balls.forEach((b, i) => {
      let x, z, tries = 0;
      do { x = (r() - 0.5) * 3.8; z = -0.7 + r() * 2.6; } while (tries++ < 60 && (Math.hypot(x - pos.x, z - pos.z) < 0.95 || spots.some((s) => Math.hypot(s[0] - x, s[1] - z) < 0.9)));
      spots.push([x, z]);
      toss(b, [x, FLOOR, z], 0.9, 0.6 + i * 0.09, () => { b.state = "free"; b.vx = (r() - 0.5) * 0.8; b.vz = 0.4; });
    });
    scored = 0; time = 0; target = null;
  }
  /* Drive to a spot while turning to an angle. Returns how far there is to go. */
  const wish = { x: 0, z: 0, a: 0 };
  function driveTo(x, z, a, top) {
    const dx = x - pos.x, dz = z - pos.z, d = Math.hypot(dx, dz), v = Math.min(top, d * 3.2);
    if (d > 0.02) { wish.x = (dx / d) * v; wish.z = (dz / d) * v; }
    wish.a = clamp(turnTo(a) * 4, -3.2, 3.2);
    return d;
  }
  /* What the robot does by itself: fetch the nearest ball, take it to the goal, throw it in, repeat. */
  function work(dt, top) {
    if (held) {
      const x = clamp(pos.x * 0.45, -0.7, 0.7), z = -0.45, a = Math.atan2(-x, -2 - z);
      const d = driveTo(x, z, a, top);
      if (d < 0.12 && Math.abs(turnTo(a)) < 0.12 && liftNow > 0.85) shoot();
      return;
    }
    if (rest > 0) return;
    if (!target || target.state !== "free" || trying > 5) {
      const skip = trying > 5 ? target : null, cost = (b) => Math.hypot(b.m.position.x - pos.x, b.m.position.z - pos.z);
      if (skip) { skip.vx = -skip.m.position.x * 0.9; skip.vz = 0.9 - skip.m.position.z * 0.5; } // roll it out of an awkward corner
      target = free().sort((a, b) => cost(a) + (a === skip ? 9 : 0) - cost(b) - (b === skip ? 9 : 0))[0] || null;
      trying = 0;
    }
    if (!target) return;
    trying += dt;
    const p = target.m.position, d = Math.hypot(p.x - pos.x, p.z - pos.z) || 1;
    let x = p.x - ((p.x - pos.x) / d) * 0.6, z = p.z - ((p.z - pos.z) / d) * 0.6;
    if (z < -1.15 && Math.abs(x) < 1.2) x = 1.25 * Math.sign(p.x || 1), z = Math.max(z, -1.6); // beside the goal, not through it
    const off = Math.abs(turnTo(Math.atan2(p.x - pos.x, p.z - pos.z)));
    // Turn to face the ball before the last bit, so the claw arrives first.
    driveTo(x, z, Math.atan2(p.x - pos.x, p.z - pos.z), d < 1.1 && off > 0.35 ? 0.15 : top);
  }

  const self = {
    id: "robot", pos,
    hit: [4.9, 0.5, 4.9, FX, 0.25, FZ],
    label: [FX, 1.5, FZ],
    view: { az: 0.35, pol: 0.86, r: 11.5, at: [FX, 0.2, FZ] },
    drive: null, // { x, z, turn, throw } from the player, in field directions, or null
    get score() { return { scored, time, best, held: !!held, balls: balls.map((b) => b.state) }; },
    act() {
      ask = true; // when motion is paused, a click still asks for one goal
    },
    update(dt, s) {
      const moving = s.live || ask || self.drive;
      wish.x = wish.z = wish.a = 0;
      rest = Math.max(0, rest - dt);
      if (self.drive) {
        const k = Math.max(1, Math.hypot(self.drive.x, self.drive.z));
        wish.x = (self.drive.x / k) * 2.3; wish.z = (self.drive.z / k) * 2.3; wish.a = self.drive.turn * 3;
        if (self.drive.throw && !pressed && held) shoot();
        pressed = self.drive.throw;
      } else if (party > 0) {
        if (party > 1) wish.a = 6; // a lap of honour, on the spot
      } else if (moving) work(dt, 1.7 + s.hot * 0.4);

      if (party > 0) {
        party -= dt;
        if (party <= 0) newRound();
      } else if (moving && !balls.some((b) => b.state === "air" && !b.air.scoring && !time)) time += dt;
      if (party > 0) say("BEST", clock(best), true);
      else say(scored + "/" + balls.length, clock(time), false);

      vel.x = damp(vel.x, wish.x, 7, dt); vel.z = damp(vel.z, wish.z, 7, dt); vel.a = damp(vel.a, wish.a, 9, dt);
      pos.x = clamp(pos.x + vel.x * dt, -LIM, LIM);
      pos.z = clamp(pos.z + vel.z * dt, -LIM, LIM);
      if (pos.z < -1.15 && Math.abs(pos.x) < 1.2) { // the goal: slide out along the nearest side
        if (1.2 - Math.abs(pos.x) < -1.15 - pos.z) pos.x = 1.2 * Math.sign(pos.x);
        else pos.z = -1.15;
      }
      pos.a += vel.a * dt;
      bot.position.x = pos.x; bot.position.z = pos.z; bot.rotation.y = pos.a;
      // Mecanum wheels: forward, strafe and turn mix differently on each corner.
      const sin = Math.sin(pos.a), cos = Math.cos(pos.a);
      const fwd = vel.x * sin + vel.z * cos, left = vel.x * cos - vel.z * sin, turn = vel.a * 0.7;
      [fwd - left - turn, fwd + left + turn, fwd + left - turn, fwd - left + turn].forEach((v, i) => (wheels[i].rotation.x += (v / 0.145) * dt));
      // The claw stays down to fetch, and goes up near the goal or when asked.
      const up = self.drive ? held || self.drive.throw : (held && pos.z < 0.7) || rest > 0;
      liftNow = damp(liftNow, up ? 1 : held ? 0.3 : 0, 7, dt);
      lift.position.y = 0.1 + liftNow * 0.6;

      balls.forEach((b, i) => {
        const p = b.m.position;
        if (b.state === "held") {
          p.set(pos.x + sin * 0.44, 0.07 + lift.position.y + 0.06, pos.z + cos * 0.44);
          return;
        }
        if (b.state === "air") {
          const f = b.air, k = (f.t = Math.min(1, f.t + dt / f.seconds));
          p.lerpVectors(f.from, f.to, k);
          p.y += Math.sin(k * Math.PI) * f.high;
          if (k === 1) f.then(b);
          return;
        }
        if (b.state === "in") return;
        let dx = p.x - pos.x, dz = p.z - pos.z, d = Math.hypot(dx, dz) || 1;
        // Close and straight ahead: the claw takes it.
        if (!held && rest <= 0 && party <= 0 && moving && d < 0.8 && Math.abs(turnTo(Math.atan2(dx, dz))) < 0.3 && liftNow < 0.3) {
          held = b;
          b.state = "held";
          target = null;
          trying = 0;
          return;
        }
        if (d < 0.68) {
          dx /= d; dz /= d;
          p.x = pos.x + dx * 0.68; p.z = pos.z + dz * 0.68;
          const push = Math.max(0, vel.x * dx + vel.z * dz) + Math.abs(vel.a) * 0.15;
          b.vx += dx * push * 0.7; b.vz += dz * push * 0.7;
        }
        balls.slice(i + 1).forEach((o) => {
          if (o.state !== "free") return;
          const q = o.m.position, ex = q.x - p.x, ez = q.z - p.z, g = Math.hypot(ex, ez) || 1;
          if (g < 0.28) {
            const h = (0.28 - g) / g / 2;
            p.x -= ex * h; p.z -= ez * h; q.x += ex * h; q.z += ez * h;
            [b.vx, o.vx] = [o.vx * 0.8, b.vx * 0.8]; [b.vz, o.vz] = [o.vz * 0.8, b.vz * 0.8];
          }
        });
        const sp = Math.hypot(b.vx, b.vz);
        if (sp > 3) { b.vx *= 3 / sp; b.vz *= 3 / sp; }
        p.x += b.vx * dt; p.z += b.vz * dt;
        const edge = HALF - 0.15;
        if (Math.abs(p.x) > edge) { p.x = Math.sign(p.x) * edge; b.vx *= -0.6; }
        if (Math.abs(p.z) > edge) { p.z = Math.sign(p.z) * edge; b.vz *= -0.6; }
        if (p.z < -1.62) {
          // Rolled into the goal by itself: that counts too. Otherwise bounce off its sides.
          const x = Math.abs(p.x);
          if (x < 0.5) {
            const slot = SLOTS[balls.filter((o) => o.state === "in" || (o.state === "air" && o.air.scoring)).length];
            toss(b, slot, 0, 0.25, goalIn);
            b.air.scoring = true;
          } else if (x < 0.8) { p.x = 0.8 * Math.sign(p.x); b.vx = Math.abs(b.vx) * Math.sign(p.x) * 0.6; }
        }
        b.vx = damp(b.vx, 0, 1.1, dt); b.vz = damp(b.vz, 0, 1.1, dt);
      });
    },
  };
  return self;
}

/* ============ Arcade: a pixel runner that learns by trial and error ============ */

function runner() {
  const W = 128, H = 96, GROUND = 76, SPEED = 78, V0 = -172, G = 560, X = 34;
  const c = document.createElement("canvas");
  c.width = W * 2; c.height = H * 2;
  const g = c.getContext("2d");
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  let seed = 21, level, learned, tries, dist, y, vy, next, dead, won, best;
  const r = rng(99);
  const sample = () => 2 + r() * 44;
  function build() {
    const q = rng(seed++);
    level = [];
    for (let x = 120; level.length < 8; x += 74 + q() * 34) level.push({ x, w: 10 + Math.floor(q() * 3) * 5, pit: q() < 0.4 });
    level.end = level[7].x + 80;
    learned = level.map(() => null); // how far before each obstacle to jump; unknown at first
    tries = 1; best = 0;
    reset();
  }
  function reset() { dist = 0; y = 0; vy = 0; next = 0; dead = 0; won = 0; }
  build();
  // A few tries happen before anyone looks, so the first glance shows progress.
  const step = (dt) => {
    if (won) { won -= dt; if (won <= 0) build(); return; }
    if (dead) { dead -= dt; if (dead <= 0) { dead = 0; tries++; reset(); } return; }
    dist += SPEED * dt;
    best = Math.max(best, dist);
    const o = level[next];
    if (o && learned[next] !== null && y === 0 && vy === 0 && o.x - dist <= learned[next]) vy = V0;
    if (vy || y < 0) { vy += G * dt; y += vy * dt; if (y >= 0) { y = 0; vy = 0; } }
    if (o) {
      const over = dist + 4 > o.x && dist - 4 < o.x + o.w;
      if (over && (o.pit ? y > -1 && dist > o.x + 1 : y > -9)) {
        dead = 0.55;
        learned[next] = sample(); // that did not work: try jumping somewhere else
      } else if (dist - 4 > o.x + o.w) next++;
    }
    if (dist > level.end) won = 2.4;
  };
  for (let i = 0; i < 1500; i++) step(1 / 40);
  function draw() {
    g.setTransform(2, 0, 0, 2, 0, 0);
    g.fillStyle = "#1c1836"; g.fillRect(0, 0, W, H);
    const px = (col, x, y0, w, h) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y0), w, h); };
    for (let i = 0; i < 9; i++) px("#5a5390", (((i * 53 - dist * 0.12) % W) + W) % W, 18 + ((i * 29) % 34), 1, 1);
    for (let i = 0; i < 7; i++) { const bx = (((i * 31 - dist * 0.3) % 190) + 190) % 190 - 30, bh = 14 + ((i * 17) % 20); px("#2c2652", bx, GROUND - bh, 22, bh); }
    px("#2f8f7a", 0, GROUND, W, 2); px("#1f5f58", 0, GROUND + 2, W, H);
    level.forEach((o, i) => {
      const x = X + o.x - dist;
      if (x < -30 || x > W) return;
      if (o.pit) px("#0c0a1a", x, GROUND, o.w, H);
      else for (let k = 0; k < o.w; k += 5) { px("#ff7a59", x + k, GROUND - 4, 5, 4); px("#ffb199", x + k + 1, GROUND - 7, 3, 3); px("#fff", x + k + 2, GROUND - 9, 1, 2); }
      if (learned[i] !== null) px(i < next ? "#ffd479" : "#8a80c8", x - learned[i], GROUND + 5, 2, 2);
    });
    const fx = X + level.end - dist;
    px("#e8e4ff", fx, GROUND - 30, 2, 30); px("#6ff0c0", fx + 2, GROUND - 30, 11, 8);
    // The runner: a little lamp-headed robot.
    if (!dead || Math.floor(dead * 14) % 2) {
      const fy = GROUND + (dead && level[next] && level[next].pit ? (0.55 - dead) * 40 : y), leg = y < 0 ? 2 : Math.floor(dist / 5) % 2;
      px("#ffd479", X - 4, fy - 12, 8, 6); px("#1c1836", X + 1, fy - 10, 2, 2);
      px("#e2632f", X - 3, fy - 6, 6, 4);
      px("#f6efdf", X - 3, fy - 2, 2, leg === 1 ? 1 : 2); px("#f6efdf", X + 1, fy - 2, 2, leg === 0 ? 1 : 2);
    }
    g.fillStyle = "#f6efdf"; g.font = "bold 9px ui-monospace, Consolas, monospace";
    g.fillText(won ? "CLEARED!" : "TRY " + tries, 5, 12);
    px("#3a3368", 64, 6, 58, 5); px("#6ff0c0", 64, 6, Math.min(58, (dist / level.end) * 58), 5); px("#ffd479", 64 + Math.min(56, (best / level.end) * 58), 5, 2, 7);
    tex.needsUpdate = true;
  }
  draw();
  return { tex, step, draw };
}

export function arcade(room) {
  const g = group(room, -4.35, BENCH_Y, -2.95, 0.42), b = new Bag();
  const side = [[-0.55, 0], [0.62, 0], [0.62, 0.32], [0.36, 0.5], [0.22, 1.24], [0.46, 1.42], [0.42, 1.8], [-0.55, 1.8]];
  [-0.74, 0.66].forEach((x) => b.slab("satin", "#e2632f", side.map(([z, y]) => [-z, y]), 0.08, [x, 0, 0], { rot: [0, Math.PI / 2, 0] }));
  b.box("satin", "#24303a", [1.34, 1.76, 0.75], [0, 0.02, -0.16], { r: 0.03 });
  b.box("satin", "#24303a", [1.34, 0.3, 0.8], [0, 0.02, 0.18], { r: 0.04 });
  b.box("satin", "#31424f", [1.34, 0.07, 0.42], [0, 0.34, 0.4], { r: 0.03, rot: [0.5, 0, 0] });
  b.cyl("metal", "#c6ccd0", [0.02, 0.02, 0.17], [-0.36, 0.37, 0.44], { rot: [0.3, 0, 0] });
  b.ball("satin", "#d9573a", 0.065, [-0.36, 0.56, 0.5]);
  [["#ffd479", 0.12], ["#6ff0c0", 0.3], ["#7db8ff", 0.48]].forEach(([c, x], i) => b.cyl("glow", c, [0.055, 0.055, 0.04], [x, 0.395 + (i % 2) * 0.02, 0.43 - (i % 2) * 0.04], { rot: [0.5, 0, 0], power: 0.8 }));
  b.box("glow", "#ffb35c", [1.3, 0.27, 0.04], [0, 1.47, 0.42], { r: 0.02, power: 1.1 });
  b.build(g);
  const game = runner();
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 0.87), new THREE.MeshBasicMaterial({ map: game.tex, color: new THREE.Color(1.5, 1.5, 1.5) }));
  screen.position.set(0, 0.93, 0.31);
  screen.rotation.x = -0.17;
  g.add(screen);
  const words = document.createElement("canvas");
  words.width = 512; words.height = 100;
  const w = words.getContext("2d");
  w.fillStyle = "#4a1c0c"; w.textAlign = "center"; w.font = "900 66px ui-monospace, Consolas, monospace";
  w.fillText("TRY AGAIN", 256, 74);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.235), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(words), transparent: true }));
  sign.position.set(0, 1.605, 0.445);
  g.add(sign);
  const glow = halo(g, 0x8d7bff, 2.5, [0, 0.95, 0.1], 0.3);
  const spill = pool(g, 0x7a62ff, [2.6, 1.7], [0, 0.012, 0.95], 0.42);
  let turbo = 0, acc = 0;
  return {
    id: "arcade", group: g, night: [spill],
    hit: [1.6, 1.95, 1.5, -4.35, BENCH_Y + 0.95, -2.85], label: [-4.35, 4.25, -2.8],
    view: { az: 0.42, pol: 1.3, r: 5.4, at: [-4.3, 3.02, -2.7] },
    act() { turbo = 5; },
    update(dt, s) {
      turbo = Math.max(0, turbo - dt);
      if (!s.live && !turbo) return;
      const n = turbo ? 7 : s.hot > 0.5 ? 2 : 1;
      for (let i = 0; i < n * 2; i++) game.step(dt / 2);
      acc += dt;
      if (acc > 1 / 30) { acc = 0; game.draw(); }
      glow.material.opacity = 0.3 + s.hot * 0.12;
    },
  };
}

/* ============ Windowsill garden ============ */

export function garden(room) {
  const g = group(room, -1.2, 3.34, -3.52), r = rng(5), plants = [], GREEN = ["#4f8f4a", "#64a552", "#3d7a4c"];
  const pots = new Bag();
  const kinds = ["tulip", "bush", "sun", "cactus", "daisy", "fern"];
  kinds.forEach((kind, i) => {
    const x = -1.5 + i * 0.6, z = (i % 2) * 0.12;
    pots.cyl("matte", ["#c9704a", "#d58a5c", "#b95f3f"][i % 3], [0.125, 0.17, 0.25], [x, 0, z], { seg: 22 });
    pots.cyl("matte", "#d9835c", [0.188, 0.188, 0.06], [x, 0.23, z], { seg: 22 });
    pots.cyl("matte", "#4a3020", [0.16, 0.16, 0.015], [x, 0.277, z]);
    const p = new Bag(), leaf = (a, y, len, c) => p.ball("matte", c, len, [Math.cos(a) * len, y, Math.sin(a) * len], { scale: [1, 0.24, 0.45], rot: [0, -a, 0.5], seg: 10, rows: 6 });
    if (kind === "tulip") {
      [[-0.05, 0.42, "#e2526b"], [0.07, 0.52, "#f0a04b"], [0.0, 0.34, "#e2526b"]].forEach(([dx, h, c], k) => {
        p.tube("matte", GREEN[k], [[0, 0, 0], [dx * 0.4, h * 0.5, 0], [dx, h, 0.03 * k]], 0.014);
        p.ball("matte", c, 0.075, [dx, h + 0.05, 0.03 * k], { scale: [0.85, 1.25, 0.85] });
        [0, 2.1, 4.2].forEach((a) => p.cone("matte", c, [0.035, 0.1], [dx + Math.cos(a) * 0.035, h + 0.08, 0.03 * k + Math.sin(a) * 0.035], { seg: 6 }));
      });
      leaf(0.4, 0.09, 0.13, GREEN[0]); leaf(2.8, 0.1, 0.14, GREEN[1]);
    } else if (kind === "bush") {
      for (let k = 0; k < 13; k++) p.ball("matte", GREEN[k % 3], 0.08 + r() * 0.05, [(r() - 0.5) * 0.3, 0.09 + r() * 0.26, (r() - 0.5) * 0.26], { seg: 9, rows: 7 });
      for (let k = 0; k < 6; k++) p.ball("satin", "#e2526b", 0.028, [(r() - 0.5) * 0.32, 0.12 + r() * 0.26, 0.15 + r() * 0.03], { seg: 8, rows: 6 });
    } else if (kind === "sun" || kind === "daisy") {
      const h = kind === "sun" ? 0.72 : 0.42, n = kind === "sun" ? 13 : 9, R = kind === "sun" ? 0.12 : 0.085;
      p.tube("matte", GREEN[0], [[0, 0, 0], [0.03, h * 0.5, 0], [0, h, 0.02]], 0.017);
      for (let k = 0; k < n; k++) { const a = (k / n) * TAU; p.ball("matte", kind === "sun" ? "#f4bd3a" : "#f8f1e4", R * 0.5, [Math.cos(a) * R, h + Math.sin(a) * R, 0.05], { scale: [1, 0.45, 0.25], rot: [0, 0, a], seg: 8, rows: 6 }); }
      p.ball("matte", kind === "sun" ? "#6b4226" : "#f0b13c", R * 0.6, [0, h, 0.055], { scale: [1, 1, 0.5] });
      leaf(0.2, h * 0.35, 0.12, GREEN[1]); leaf(3.0, h * 0.5, 0.1, GREEN[2]);
    } else if (kind === "cactus") {
      p.cyl("matte", "#4b8f63", [0.09, 0.1, 0.36], [0, 0, 0], { seg: 10 }); p.ball("matte", "#4b8f63", 0.1, [0, 0.36, 0]);
      p.tube("matte", "#4b8f63", [[0.06, 0.16, 0], [0.18, 0.18, 0], [0.19, 0.33, 0]], 0.042); p.ball("matte", "#4b8f63", 0.042, [0.19, 0.33, 0]);
      p.ball("matte", "#f28cab", 0.05, [0.02, 0.47, 0.02], { scale: [1, 0.7, 1] });
    } else {
      for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU, l = 0.2 + r() * 0.08; p.tube("matte", GREEN[k % 3], [[0, 0, 0], [Math.cos(a) * l * 0.5, 0.26, Math.sin(a) * l * 0.4], [Math.cos(a) * l, 0.14, Math.sin(a) * l * 0.8]], 0.017); }
    }
    const node = p.build(g);
    node.position.set(x, 0.285, z);
    plants.push(node);
  });
  pots.build(g);
  let age = 99, t = 0;
  return {
    id: "garden", group: g,
    hit: [3.7, 1.3, 0.8, -1.2, 3.9, -3.5], label: [-1.2, 4.75, -3.4],
    view: { az: 0.22, pol: 1.36, r: 5.6, at: [-1.2, 3.75, -3.5], wide: 1.5 },
    act() { age = 0; },
    update(dt, s) {
      t += dt * s.live; age += dt;
      plants.forEach((p, i) => {
        const k = clamp((age - i * 0.28) / 1.1, 0, 1);
        const pop = k < 1 ? ease(k) * (1 + Math.sin(k * Math.PI) * 0.22) : 1;
        p.scale.set(Math.max(0.02, pop * (0.6 + 0.4 * k)), Math.max(0.02, pop), Math.max(0.02, pop * (0.6 + 0.4 * k)));
        p.rotation.z = Math.sin(t * 1.3 + i * 1.7) * (0.025 + s.hot * 0.09);
        p.rotation.x = Math.cos(t * 1.1 + i) * 0.02;
      });
    },
  };
}

/* ============ Evolvarium tank ============ */

export function tank(room) {
  const W = 1.75, D = 0.95, HH = 1.0;
  const g = group(room, 1.55, BENCH_Y, -2.95, -0.04), b = new Bag(), r = rng(31);
  b.box("satin", "#2b3437", [W + 0.12, 0.1, D + 0.12], [0, 0, 0], { r: 0.03 });
  b.box("satin", "#2b3437", [W + 0.12, 0.12, D + 0.12], [0, HH + 0.1, 0], { r: 0.03 });
  b.box("glow", "#c8fff0", [W - 0.3, 0.02, 0.1], [0, HH + 0.075, 0], { sharp: true, power: 1.5 });
  b.box("matte", "#e3cfa0", [W - 0.04, 0.09, D - 0.04], [0, 0.1, 0], { r: 0.03 });
  for (let i = 0; i < 16; i++) b.ball("matte", ["#8c8f8a", "#b59c78", "#6f7c80"][i % 3], 0.03 + r() * 0.06, [(r() - 0.5) * (W - 0.2), 0.19, (r() - 0.5) * (D - 0.2)], { scale: [1, 0.7, 1], seg: 8, rows: 6 });
  for (let i = 0; i < 9; i++) {
    const x = (r() < 0.5 ? -1 : 1) * (0.45 + r() * 0.33), z = -0.3 + r() * 0.35, h = 0.3 + r() * 0.4;
    b.tube("matte", ["#3f9a72", "#5bb36f", "#2f7f77"][i % 3], [[x, 0.17, z], [x + 0.05, 0.17 + h * 0.4, z], [x - 0.03, 0.17 + h * 0.75, z], [x + 0.02, 0.17 + h, z]], 0.018);
  }
  b.build(g);
  const water = new THREE.Mesh(new THREE.BoxGeometry(W - 0.02, HH - 0.14, D - 0.02), new THREE.MeshStandardMaterial({ color: 0x4fc6c0, transparent: true, opacity: 0.14, roughness: 0.1, emissive: 0x1a7f86, emissiveIntensity: 0.4, depthWrite: false }));
  water.position.y = 0.1 + (HH - 0.1) / 2;
  water.renderOrder = 4;
  g.add(water);
  glassMesh(g, new THREE.BoxGeometry(W, HH, D), [0, 0.1 + HH / 2, 0]);
  halo(g, 0x4fe0cf, 3.0, [0, 0.65, -0.55], 0.16);
  const spill = pool(g, 0x49d8c4, [3.4, 1.5], [0, 0.012, 0.72], 0.34);

  const cb = new Bag();
  cb.ball("satin", "#ffffff", 0.06, [0, 0, 0], { scale: [0.8, 0.85, 1.35], seg: 10, rows: 7 });
  cb.cone("satin", "#ffffff", [0.045, 0.1], [0, 0, -0.06], { rot: [-Math.PI / 2, 0, 0], seg: 8, scale: [0.4, 1, 1] });
  [-0.034, 0.034].forEach((x) => { cb.ball("satin", "#ffffff", 0.021, [x, 0.022, 0.052], { seg: 7, rows: 5 }); cb.ball("satin", "#0a0a0a", 0.013, [x * 1.15, 0.026, 0.067], { seg: 5, rows: 4 }); });
  const N = 24, geo = cb.geometries().satin, mesh = new THREE.InstancedMesh(geo, MATS.satin, N);
  mesh.castShadow = false;
  mesh.frustumCulled = false;
  g.add(mesh);
  const c = new THREE.Color();
  const fish = Array.from({ length: N }, (_, i) => {
    const speed = i / N;
    mesh.setColorAt(i, c.setHSL(lerp(0.52, 0.02, speed), 0.85, 0.5));
    return { p: new THREE.Vector3((r() - 0.5) * 1.4, 0.3 + r() * 0.6, (r() - 0.5) * 0.7), v: new THREE.Vector3(r() - 0.5, 0, r() - 0.5).multiplyScalar(0.3), speed: 0.16 + speed * 0.3, size: 0.65 + r() * 0.7, ph: r() * 9 };
  });
  const food = Array.from({ length: 14 }, () => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd06a }));
    m.visible = false;
    g.add(m);
    return m;
  });
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), turn = new THREE.Euler(), dir = new THREE.Vector3(), sc = new THREE.Vector3(), steer = new THREE.Vector3(), v = new THREE.Vector3();
  let t = 0;
  return {
    id: "tank", group: g, night: [spill],
    hit: [2.0, 1.4, 1.2, 1.55, BENCH_Y + 0.65, -2.95], label: [1.55, 3.75, -2.9],
    view: { az: 0.12, pol: 1.3, r: 4.7, at: [1.55, 2.68, -2.9] },
    act() { food.forEach((m, i) => { m.visible = true; m.position.set((r() - 0.5) * 1.3, 1.02 + i * 0.035, (r() - 0.5) * 0.6); }); },
    update(dt, s) {
      const eating = food.some((m) => m.visible);
      if (!s.live && !eating && t > 0) return;
      t += dt;
      food.forEach((m) => { if (m.visible) { m.position.y -= dt * 0.24; if (m.position.y < 0.2) m.visible = false; } });
      fish.forEach((f, i) => {
        steer.set(Math.sin(t * 0.5 + f.ph), Math.sin(t * 0.8 + f.ph * 2) * 0.4, Math.cos(t * 0.43 + f.ph * 1.3)).multiplyScalar(0.4);
        let near = null, nd = 9;
        food.forEach((m) => { if (m.visible) { const d = m.position.distanceTo(f.p); if (d < nd) { nd = d; near = m; } } });
        if (near) {
          steer.copy(near.position).sub(f.p).normalize().multiplyScalar(2.6);
          if (nd < 0.075) { near.visible = false; f.size = Math.min(1.5, f.size + 0.07); }
        }
        fish.forEach((o) => {
          const d = o === f ? 1 : o.p.distanceTo(f.p);
          if (d < 0.17) steer.addScaledVector(v.copy(f.p).sub(o.p), (0.17 - d) * 90);
        });
        steer.x -= Math.pow(f.p.x / 0.78, 5) * 3; steer.z -= Math.pow(f.p.z / 0.38, 5) * 3; steer.y -= Math.pow((f.p.y - 0.54) / 0.32, 5) * 3;
        f.v.addScaledVector(steer, dt * (0.6 + f.speed * 2));
        const top = f.speed * (near ? 2.3 : 1 + s.hot * 0.8), len = f.v.length();
        if (len > top) f.v.multiplyScalar(top / len);
        f.p.addScaledVector(f.v, dt);
        f.p.x = clamp(f.p.x, -0.79, 0.79); f.p.y = clamp(f.p.y, 0.22, 0.86); f.p.z = clamp(f.p.z, -0.4, 0.4);
        dir.copy(f.v).setY(f.v.y * 0.5).normalize();
        q.setFromEuler(turn.set(-Math.asin(clamp(dir.y, -1, 1)), Math.atan2(dir.x, dir.z) + Math.sin(t * 9 + f.ph) * 0.12, 0, "YXZ"));
        M.compose(f.p, q, sc.setScalar(f.size));
        mesh.setMatrixAt(i, M);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

/* ============ Lighthouse in a glass dome ============ */

const MORSE = "..-. .-.. .- --."; // look closely when it blinks
export function lighthouse(room) {
  const g = group(room, 4.75, 3.0, -2.95), b = new Bag(), r = rng(8);
  b.cyl("wood", "#5d3b27", [0.98, 0.92, 0.16], [0, 0, 0], { seg: 44 });
  b.cyl("metal", "#d8a650", [0.93, 0.93, 0.03], [0, 0.16, 0], { seg: 44 });
  b.cyl("satin", "#2c5d74", [0.84, 0.84, 0.03], [0, 0.18, 0], { seg: 40 });
  for (let i = 0; i < 15; i++) { const a = r() * TAU, d = r() * 0.32; b.add("matte", new THREE.DodecahedronGeometry(0.13 + r() * 0.12), ["#6b6f70", "#7f8483", "#595e61"][i % 3], [Math.cos(a) * d - 0.05, 0.2 + r() * 0.05, Math.sin(a) * d], { rot: [r(), r(), r()] }); }
  b.cyl("matte", "#6f9a5a", [0.36, 0.28, 0.06], [-0.05, 0.33, 0]);
  const base = 0.37, seg = 5, h = 0.19;
  for (let i = 0; i < seg; i++) b.cyl("satin", i % 2 ? "#f4ecdc" : "#cf4a34", [0.2 - i * 0.018, 0.182 - i * 0.018, h], [-0.05, base + i * h, 0], { seg: 24 });
  const top = base + seg * h;
  b.cyl("satin", "#2b3437", [0.17, 0.17, 0.035], [-0.05, top, 0]);
  b.torus("metal", "#2b3437", [0.165, 0.009], [-0.05, top + 0.11, 0], { rot: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; b.cyl("metal", "#2b3437", [0.007, 0.007, 0.1], [-0.05 + Math.cos(a) * 0.165, top + 0.03, Math.sin(a) * 0.165], { seg: 5 }); }
  b.cyl("satin", "#2b3437", [0.115, 0.115, 0.025], [-0.05, top + 0.21, 0]);
  b.cone("satin", "#cf4a34", [0.13, 0.14], [-0.05, top + 0.23, 0]);
  b.ball("metal", "#d8a650", 0.025, [-0.05, top + 0.38, 0]);
  b.box("matte", "#f4ecdc", [0.2, 0.15, 0.16], [0.2, 0.35, 0.07], { r: 0.01 });
  b.slab("matte", "#cf4a34", [[-0.12, 0], [0.12, 0], [0, 0.11]], 0.19, [0.2, 0.5, -0.025]);
  b.box("glow", "#ffd27a", [0.045, 0.05, 0.01], [0.16, 0.41, 0.15], { sharp: true });
  b.box("glow", "#ffd27a", [0.03, 0.05, 0.01], [-0.05, 0.62, 0.183], { sharp: true });
  // A rowing boat.
  b.ball("matte", "#e0a52f", 0.1, [0.45, 0.22, 0.42], { scale: [1.5, 0.5, 0.7] });
  b.build(g);
  const lampY = top + 0.12;
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffe9b0 }));
  lamp.position.set(-0.05, lampY, 0);
  g.add(lamp);
  const glow = halo(g, 0xffd890, 0.95, [-0.05, lampY, 0], 0.7);
  // Two beams of light that fade with distance.
  const beams = group(g, -0.05, lampY, 0);
  const bm = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 1 } },
    vertexShader: "varying float a; varying vec3 n, v; void main(){ a = uv.y; n = normalMatrix * normal; vec4 p = modelViewMatrix * vec4(position,1.); v = -p.xyz; gl_Position = projectionMatrix * p; }",
    fragmentShader: "uniform float k; varying float a; varying vec3 n, v; void main(){ float e = abs(dot(normalize(n + 1e-5), normalize(v))); gl_FragColor = vec4(vec3(1.,.83,.5) * k * pow(clamp(a, 0., 1.), 1.8) * e * .8, 1.); }",
  });
  [0, Math.PI].forEach((a) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.42, 2.1, 24, 1, true).translate(0, -1.05, 0), bm);
    m.rotation.set(0, a, Math.PI / 2, "YXZ");
    m.renderOrder = 6;
    beams.add(m);
  });
  const fog = Array.from({ length: 11 }, (_, i) => {
    const s = halo(g, 0xaec4d6, 0.75 + r() * 0.5, [0, 0, 0], 0.13);
    s.userData = { a: r() * TAU, d: 0.2 + r() * 0.38, y: 0.32 + r() * 0.55, w: 0.12 + r() * 0.16, o: 0.09 + r() * 0.08 };
    return s;
  });
  const dome = [];
  for (let i = 0; i <= 14; i++) { const a = (i / 14) * (Math.PI / 2); dome.push(new THREE.Vector2(Math.cos(a) * 0.88, 1.12 + Math.sin(a) * 0.86)); }
  glassMesh(g, new THREE.LatheGeometry([new THREE.Vector2(0.88, 0.18), ...dome], 40));
  let t = 0, a = 0.6, blink = 0, thick = 1;
  // Morse timing: dot 1 unit, dash 3, gaps 1, letters 3.
  const code = [];
  for (const ch of MORSE) {
    if (ch === " ") code.push(0, 0);
    else code.push(...(ch === "." ? [1] : [1, 1, 1]), 0);
  }
  return {
    id: "lighthouse", group: g,
    hit: [2.1, 2.2, 2.0, 4.75, 4.05, -2.95], label: [4.75, 5.3, -2.8],
    view: { az: 0.3, pol: 1.32, r: 5.6, at: [4.7, 3.85, -2.95] },
    act() { blink = code.length * 0.26 + 0.6; },
    update(dt, s) {
      t += dt * s.live;
      let on = 1;
      if (blink > 0) {
        blink -= dt;
        const i = Math.floor((code.length * 0.26 + 0.3 - blink) / 0.26);
        on = code[i] ? 1.5 : i < 0 || i >= code.length ? 1 : 0.04;
      } else a += dt * s.live * (0.55 + s.hot * 0.9);
      thick = damp(thick, blink > 0 ? 1.9 : 1 + s.hot * 0.3, 2, dt);
      beams.rotation.y = a;
      bm.uniforms.k.value = on * 0.75;
      glow.material.opacity = 0.7 * Math.min(1.2, on);
      lamp.material.color.setRGB(1, 0.9, 0.68).multiplyScalar(0.35 + on * 1.6);
      fog.forEach((f) => {
        const u = f.userData, an = u.a + t * u.w;
        f.position.set(Math.cos(an) * u.d, u.y + Math.sin(t * 0.3 + u.a) * 0.05, Math.sin(an) * u.d);
        f.material.opacity = u.o * thick;
      });
    },
  };
}

/* ============ Tetherlight: a light swinging between two lanterns ============ */

export function tether(room) {
  const g = group(room, 0, 0, 0.9), b = new Bag(), A = [-2.35, 4.95], B = [0.25, 4.95], ROPE = 1.25;
  [A, B].forEach(([x, y]) => {
    b.cyl("metal", "#3b3530", [0.012, 0.012, 0.62], [x, y + 0.46, 0], { seg: 6 });
    b.cone("metal", "#4a3f35", [0.25, 0.17], [x, y + 0.27, 0], { seg: 6 });
    b.cyl("metal", "#4a3f35", [0.2, 0.2, 0.05], [x, y - 0.27, 0], { seg: 6 });
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; b.cyl("metal", "#4a3f35", [0.014, 0.014, 0.5], [x + Math.cos(a) * 0.17, y - 0.23, Math.sin(a) * 0.17], { seg: 5 }); }
    b.cyl("glow", "#ffbe5c", [0.075, 0.05, 0.26], [x, y - 0.18, 0], { power: 2.2 });
    glassMesh(g, new THREE.CylinderGeometry(0.16, 0.16, 0.48, 6, 1, true), [x, y + 0.02, 0]);
  });
  b.build(g);
  const halos = [A, B].map(([x, y]) => halo(g, 0xffa640, 1.9, [x, y, 0.05], 0.55));
  const light = new THREE.PointLight(0xffb866, 11, 8, 1.7);
  light.position.set(-2.6, 4.9, 1.1);
  g.add(light);
  const ball = group(g, 0, 0, 0), bb = new Bag();
  bb.ball("glow", "#dff4ff", 0.13, [0, 0, 0], { power: 1.7 });
  [-0.045, 0.045].forEach((x) => bb.ball("satin", "#10142a", 0.024, [x, 0.03, 0.115], { seg: 8, rows: 6 }));
  bb.build(ball);
  const ballGlow = halo(ball, 0x7cc8ff, 1.15, [0, 0, 0], 0.7);
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 6).translate(0, -0.5, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.8, 1.7, 2.2) }));
  g.add(rope);
  const trail = Array.from({ length: 9 }, (_, i) => halo(g, 0x7cc8ff, 0.42 * (1 - i / 10), [0, -5, 0], 0.3 * (1 - i / 9)));
  const past = [];
  let home = A, amp = 0.5, ph = 0, fly = -1, queued = 0, from = [0, 0], to = [0, 0], to0 = 0, tick = 0;
  const swing = (an) => [home[0] + Math.sin(an) * ROPE, home[1] - Math.cos(an) * ROPE];
  return {
    id: "tether", group: g, night: [light],
    // One box per lantern, and one that follows the light.
    hits: [[0.75, 1.2, 0.75, A[0], 5.0, 0.9], [0.75, 1.2, 0.75, B[0], 5.0, 0.9], [0.55, 0.55, 0.55, 0, 0, 0]], follow: ball, label: [-1.05, 5.75, 1.1],
    view: { az: 0.18, pol: 1.45, r: 7.2, at: [-1.05, 4.35, 0.9], wide: 1.75 },
    act() { queued = 2; },
    update(dt, s) {
      if (!s.live && !queued && fly < 0 && past.length) return;
      let p;
      if (fly >= 0) {
        fly += dt / 0.62;
        const t = Math.min(1, fly), apex = Math.max(from[1], to[1]) + 1.0;
        p = [lerp(from[0], to[0], t), (1 - t) * (1 - t) * from[1] + 2 * t * (1 - t) * apex + t * t * to[1]];
        if (fly >= 1) { fly = -1; home = home === A ? B : A; amp = 0.95; ph = to0; }
      } else {
        const want = queued ? 0.95 : 0.42 + s.hot * 0.35;
        amp = damp(amp, want, queued ? 3 : 0.7, dt);
        const before = Math.sin(ph) * amp;
        ph += dt * 2.7;
        const an = Math.sin(ph) * amp, side = home === A ? 1 : -1;
        p = swing(an);
        // Let go on the way up, on the side of the other lantern.
        if (queued && amp > 0.8 && an * side > 0.68 && (an - before) * side > 0) {
          queued--; fly = 0; from = p;
          const next = home === A ? B : A;
          to0 = side > 0 ? -Math.PI / 2 : Math.PI / 2; // caught at the far end of its next swing
          to = [next[0] + Math.sin(-side * 0.95) * ROPE, next[1] - Math.cos(0.95) * ROPE];
        }
      }
      ball.position.set(p[0], p[1], 0);
      rope.visible = fly < 0;
      if (rope.visible) {
        rope.position.set(home[0], home[1] - 0.27, 0);
        const dx = p[0] - home[0], dy = p[1] - home[1] + 0.27;
        rope.scale.y = Math.hypot(dx, dy);
        rope.rotation.z = Math.atan2(dx, -dy);
      }
      tick += dt;
      if (tick > 0.028) { tick = 0; past.unshift(p); past.length = Math.min(past.length, 10); }
      trail.forEach((h, i) => past[i] && h.position.set(past[i][0], past[i][1], -0.03));
      halos[0].material.opacity = home === A ? 0.75 : 0.42;
      halos[1].material.opacity = home === B ? 0.75 : 0.42;
      ballGlow.material.opacity = 0.7;
    },
  };
}

/* ============ Centsible: a tuner with a moving needle ============ */

export function tuner(room) {
  const g = group(room, -1.72, BENCH_Y, -2.7, 0.16), b = new Bag();
  b.box("wood", "#8c5a34", [1.02, 0.84, 0.4], [0, 0.05, 0], { r: 0.09 });
  b.box("satin", "#f3e6c8", [0.86, 0.52, 0.04], [0, 0.29, 0.19], { r: 0.05 });
  [-0.34, 0.34].forEach((x) => b.cyl("satin", "#2b3437", [0.05, 0.05, 0.05], [x, 0, 0.05]));
  [-0.3, 0.3].forEach((x) => { b.cyl("metal", "#d8a650", [0.065, 0.055, 0.06], [x, 0.18, 0.2], { rot: [Math.PI / 2, 0, 0] }); });
  // Dial marks: the middle ones are green.
  for (let i = -5; i <= 5; i++) {
    const a = i * 0.17;
    b.box("satin", Math.abs(i) < 2 ? "#2f8f5a" : Math.abs(i) < 4 ? "#d99a2f" : "#cf4a34", [0.016 + (i === 0) * 0.01, i % 5 ? 0.06 : 0.095, 0.012], [Math.sin(a) * 0.36, 0.33 + Math.cos(a) * 0.36, 0.212], { rot: [0, 0, -a], sharp: true });
  }
  b.build(g);
  const needle = group(g, 0, 0.36, 0.232), nb = new Bag();
  nb.box("satin", "#7a1f14", [0.016, 0.33, 0.01], [0, 0, 0], { sharp: true });
  nb.cyl("metal", "#2b3437", [0.035, 0.035, 0.03], [0, 0, -0.012], { rot: [Math.PI / 2, 0, 0] });
  nb.build(needle);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), new THREE.MeshBasicMaterial());
  led.position.set(0, 0.19, 0.21);
  g.add(led);
  const ledGlow = halo(g, 0x6cff9c, 0.5, [0, 0.19, 0.24], 0);

  // A ukulele leaning on the wall behind it.
  const u = group(g, 0.86, 0.02, -0.36), ub = new Bag();
  u.rotation.set(-0.16, -0.1, -0.07);
  u.scale.setScalar(0.76);
  const outline = [];
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * TAU, y = 0.33 - Math.cos(a) * 0.33;
    const w = 0.235 - 0.06 * Math.exp(-Math.pow((y - 0.4) / 0.09, 2)) - (y > 0.4 ? 0.035 : 0);
    outline.push([Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), 0.7) * w, y]);
  }
  ub.slab("wood", "#c98242", outline, 0.13, [0, 0, 0]);
  ub.cyl("satin", "#3a2114", [0.066, 0.066, 0.004], [0, 0.42, 0.131], { rot: [Math.PI / 2, 0, 0] });
  ub.box("wood", "#5d3b27", [0.07, 0.62, 0.05], [0, 0.6, 0.1], { r: 0.012 });
  ub.box("wood", "#8c5a34", [0.12, 0.17, 0.045], [0, 1.21, 0.09], { r: 0.02 });
  ub.box("wood", "#5d3b27", [0.15, 0.025, 0.025], [0, 0.2, 0.13]);
  [[-0.075, 1.25], [-0.075, 1.33], [0.075, 1.25], [0.075, 1.33]].forEach(([x, y]) => ub.ball("metal", "#e8dcc0", 0.021, [x, y, 0.11], { seg: 8, rows: 6 }));
  ub.build(u);
  const strings = [-0.021, -0.007, 0.007, 0.021].map((x) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.0035, 1.0, 0.0035), new THREE.MeshBasicMaterial({ color: 0xf6efdf }));
    m.position.set(x, 0.71, 0.158);
    u.add(m);
    return m;
  });
  let t = 0, cents = -20, goal = -12, wait = 0, pluck = 0, k = 0;
  const r = rng(77);
  return {
    id: "tuner", group: g,
    hit: [1.9, 1.45, 0.9, -1.4, BENCH_Y + 0.6, -2.8], label: [-1.6, 3.35, -2.5],
    view: { az: 0.2, pol: 1.3, r: 3.7, at: [-1.45, 2.62, -2.75] },
    act() { pluck = 3.4; cents = 46; k = 0; },
    update(dt, s) {
      t += dt; pluck = Math.max(0, pluck - dt);
      if (pluck) goal = 0;
      else if (s.live) {
        wait -= dt;
        if (wait < 0) { wait = 1.2 + r() * 1.6; goal = r() < 0.4 ? 0 : (r() - 0.5) * 70; }
      }
      // The needle is a damped spring, like a real one.
      k += ((goal - cents) * 60 - k * 6.5) * dt;
      cents += k * dt;
      needle.rotation.z = -clamp(cents, -52, 52) * 0.017;
      const ok = Math.abs(cents) < 5 && Math.abs(k) < 40;
      led.material.color.setRGB(ok ? 0.3 : 0.5, ok ? 2 : 0.12, ok ? 0.7 : 0.08);
      ledGlow.material.opacity = damp(ledGlow.material.opacity, ok ? 0.8 : 0, 10, dt);
      strings.forEach((m, i) => (m.scale.x = 1 + Math.abs(Math.sin(t * 60 + i)) * (pluck ? (pluck / 3.4) * 4 : s.live * s.hot * 1.5)));
    },
  };
}

/* ============ RL Playground: Q-learning on a small wooden maze ============ */

export function maze(room) {
  const g = group(room, -0.02, BENCH_Y, -2.62, 0), W = 7, H = 5, CELL = 0.155;
  const map = ["S..#...", ".#...#.", ".#.#.#.", "...#...", ".L...LG"];
  const stand = new Bag();
  stand.box("wood", "#5d3b27", [0.95, 0.07, 0.3], [0, 0, -0.22], { r: 0.03 });
  stand.build(g);
  const t = group(g, 0, 0.42, -0.02), b = new Bag();
  t.rotation.x = 0.72;
  b.box("wood", "#c89a61", [W * CELL + 0.16, 0.08, H * CELL + 0.16], [0, -0.09, 0], { r: 0.03 });
  const px = (x) => (x - (W - 1) / 2) * CELL, pz = (y) => (y - (H - 1) / 2) * CELL;
  const edge = (w, d, x, z) => b.box("wood", "#8a5a35", [w, 0.13, d], [x, -0.05, z], { r: 0.015 });
  edge(W * CELL + 0.14, 0.05, 0, -(H * CELL) / 2 - 0.045); edge(W * CELL + 0.14, 0.05, 0, (H * CELL) / 2 + 0.045);
  edge(0.05, H * CELL + 0.14, -(W * CELL) / 2 - 0.045, 0); edge(0.05, H * CELL + 0.14, (W * CELL) / 2 + 0.045, 0);
  const cells = [];
  map.forEach((row, y) => [...row].forEach((ch, x) => {
    cells.push(ch);
    if (ch === "#") b.box("wood", "#e6c48f", [CELL - 0.01, 0.12, CELL - 0.01], [px(x), -0.01, pz(y)], { r: 0.02 });
    if (ch === "G") { b.cyl("metal", "#e8dcc0", [0.007, 0.007, 0.24], [px(x), 0, pz(y)]); b.slab("glow", "#6ff0c0", [[0, 0], [0.11, 0.04], [0, 0.08]], 0.008, [px(x), 0.15, pz(y)]); }
  }));
  b.build(t);
  const tiles = new THREE.InstancedMesh(new THREE.BoxGeometry(CELL - 0.014, 0.018, CELL - 0.014), new THREE.MeshBasicMaterial(), W * H);
  const M = new THREE.Matrix4(), c = new THREE.Color(), lo = new THREE.Color("#2b3158"), mid = new THREE.Color("#2f8f9a"), hi = new THREE.Color("#ffd35c");
  cells.forEach((ch, i) => tiles.setMatrixAt(i, M.makeTranslation(px(i % W), 0, pz(Math.floor(i / W)))));
  t.add(tiles);
  const pawn = group(t, 0, 0, 0), pb = new Bag();
  pb.cyl("satin", "#e2632f", [0.045, 0.022, 0.08], [0, 0.01, 0], { seg: 14 });
  pb.ball("satin", "#e2632f", 0.036, [0, 0.115, 0]);
  pb.build(pawn);
  halo(t, 0xffc860, 1.7, [0, 0.12, 0], 0.13);

  // Plain Q-learning: 35 squares, 4 moves.
  const Q = new Float32Array(W * H * 4), r = rng(4), moves = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let s0 = 0, age = 0, pace = 0, boost = 0;
  const max = (s) => Math.max(Q[s * 4], Q[s * 4 + 1], Q[s * 4 + 2], Q[s * 4 + 3]);
  function step() {
    let a = Math.floor(r() * 4);
    if (r() > 0.12) for (let k = 0, m = a; k < 4; k++) if (Q[s0 * 4 + ((m + k) % 4)] > Q[s0 * 4 + a]) a = (m + k) % 4;
    const x = (s0 % W) + moves[a][0], y = Math.floor(s0 / W) + moves[a][1];
    let n = s0, reward = -0.02, done = false;
    if (x >= 0 && y >= 0 && x < W && y < H && cells[y * W + x] !== "#") n = y * W + x;
    if (cells[n] === "G") { reward = 1; done = true; }
    if (cells[n] === "L") { reward = -0.6; done = true; }
    Q[s0 * 4 + a] += 0.25 * (reward + (done ? 0 : 0.95 * max(n)) - Q[s0 * 4 + a]);
    s0 = ++age > 90 || done ? ((age = 0), 0) : n;
  }
  function paint() {
    cells.forEach((ch, i) => {
      if (ch === "L") c.set("#ff5a36").multiplyScalar(1.5);
      else if (ch === "G") c.set("#6ff0c0").multiplyScalar(1.2);
      else { const v = clamp(max(i), 0, 1); v < 0.5 ? c.copy(lo).lerp(mid, v * 2) : c.copy(mid).lerp(hi, v * 2 - 1); c.multiplyScalar(0.9 + v * 0.5); }
      tiles.setColorAt(i, c);
    });
    tiles.instanceColor.needsUpdate = true;
  }
  for (let i = 0; i < 1600; i++) step();
  paint();
  pawn.position.set(px(0), 0, pz(0));
  return {
    id: "maze", group: g,
    hit: [1.4, 1.1, 0.95, -0.02, BENCH_Y + 0.45, -2.6], label: [0, 3.25, -2.4],
    view: { az: 0.05, pol: 1.0, r: 3.6, at: [0, 2.5, -2.6] },
    act() { Q.fill(0); s0 = 0; age = 0; boost = 7; },
    update(dt, s) {
      boost = Math.max(0, boost - dt);
      if (!s.live && !boost) return;
      // After a click it forgets everything, then learns again in fast forward.
      pace += dt * (boost ? lerp(1500, 40, Math.pow(boost / 7, 0.6)) : 5 + s.hot * 9);
      let n = 0;
      while (pace > 1) { pace--; step(); n++; }
      if (n) paint();
      pawn.position.x = damp(pawn.position.x, px(s0 % W), 16, dt);
      pawn.position.z = damp(pawn.position.z, pz(Math.floor(s0 / W)), 16, dt);
    },
  };
}

/* ============ Tin Canon: a wind-up bird and its two echoes ============ */

export function birds(room) {
  const g = group(room, -5.5, 3.87, 1.45, Math.PI / 2), b = new Bag();
  b.box("wood", "#1f4e5a", [2.3, 0.1, 0.62], [0, 0, 0], { r: 0.04 });
  [["#d9402f", 0.72], ["#b98bd0", 0], ["#7cc3e0", -0.72]].forEach(([c, x]) => { b.cyl("satin", "#f0b53c", [0.25, 0.25, 0.05], [x, 0.1, 0], { seg: 28 }); b.cyl("matte", "#f8efd8", [0.2, 0.2, 0.06], [x, 0.1, 0], { seg: 28 }); });
  b.build(g);
  const flock = [["#d9402f", "#a52a20", 0.72, 0], ["#b98bd0", "#7d4f97", 0, 1], ["#7cc3e0", "#3d87a8", -0.72, 2]].map(([c, dark, x, crest]) => {
    const n = group(g, x, 0.16, 0), p = new Bag();
    p.ball("satin", c, 0.2, [0, 0.27, 0], { scale: [1.05, 0.95, 0.85] });
    p.ball("satin", "#f8efd8", 0.13, [0.08, 0.21, 0.08], { scale: [0.9, 0.9, 0.75] });
    p.ball("satin", c, 0.135, [0.12, 0.45, 0]);
    p.cone("metal", "#f0a52f", [0.045, 0.12], [0.235, 0.45, 0], { rot: [0, 0, -Math.PI / 2], seg: 8 });
    [-1, 1].forEach((s) => {
      p.ball("satin", "#f8efd8", 0.037, [0.175, 0.485, s * 0.085]);
      p.ball("satin", "#10181c", 0.021, [0.198, 0.49, s * 0.106], { seg: 8, rows: 6 });
      p.ball("satin", dark, 0.12, [-0.05, 0.28, s * 0.15], { scale: [1.1, 0.62, 0.3], rot: [0, 0, 0.35] });
      p.cyl("metal", "#d99a2f", [0.012, 0.012, 0.1], [0, 0, s * 0.06], { seg: 6 });
      p.box("metal", "#d99a2f", [0.1, 0.015, 0.05], [0.02, 0, s * 0.06], { r: 0.005 });
    });
    p.box("satin", dark, [0.2, 0.035, 0.13], [-0.24, 0.3, 0], { r: 0.015, rot: [0, 0, -0.5] });
    for (let i = 0; i < crest; i++) p.tube("satin", dark, [[0.1, 0.57, 0], [0.08 - i * 0.05, 0.64, 0], [0.13 - i * 0.09, 0.7, 0]], 0.012);
    p.build(n);
    const key = group(n, -0.03, 0.3, 0.17), kb = new Bag();
    kb.cyl("metal", "#d8a650", [0.013, 0.013, 0.13], [0, 0, 0], { rot: [Math.PI / 2, 0, 0], seg: 8 });
    [-0.045, 0.045].forEach((dx) => kb.torus("metal", "#d8a650", [0.04, 0.013], [dx, 0, 0.13]));
    kb.build(key);
    n.rotation.y = -0.75;
    return { n, key, base: -0.75 };
  });
  // The tune, one move per beat: hop, turn, or rest. Each echo starts four beats later.
  const TUNE = ["hop", "hop", "turn", "rest", "hop", "turn", "hop", "hop"], BEAT = 0.34;
  let time = 99, idle = 0;
  return {
    id: "birds", group: g,
    hit: [1.1, 1.1, 2.4, -5.45, 4.35, 1.45], label: [-5.3, 5.2, 1.45],
    view: { az: 1.12, pol: 1.32, r: 4.6, at: [-5.4, 4.22, 1.45] },
    act() { time = 0; },
    update(dt, s) {
      time += dt; idle += dt * s.live;
      flock.forEach((f, i) => {
        const beat = time / BEAT - i * 4, k = Math.floor(beat), u = beat - k, move = k >= 0 && k < TUNE.length ? TUNE[k] : null;
        let y = 0, turn = 0, squash = 0;
        if (move === "hop") { y = Math.sin(u * Math.PI) * 0.2; squash = u < 0.15 || u > 0.88 ? 0.1 : 0; }
        if (move === "turn") turn = ease(u) * TAU;
        if (!move) { const w = Math.sin(idle * 2.1 - i * 0.9); y = Math.max(0, w - 0.9) * 0.7; turn = Math.sin(idle * 0.7 - i * 0.6) * 0.14 + s.hot * s.live * Math.sin(idle * 7 - i) * 0.12; }
        f.n.position.y = 0.16 + y;
        f.n.rotation.y = f.base + turn;
        f.n.scale.y = damp(f.n.scale.y, 1 - squash, 25, dt);
        f.key.rotation.z += dt * (move ? 7 : s.live * 0.5);
      });
    },
  };
}
