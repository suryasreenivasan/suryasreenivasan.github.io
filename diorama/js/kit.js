// Modelling helpers. Everything in the diorama is made from these few shapes.
import * as THREE from "three";
import { RoundedBoxGeometry } from "../vendor/three/RoundedBoxGeometry.js";

/* A seeded random source, so the workshop looks the same on every visit. */
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = rng(7);

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
/* Frame-rate independent smoothing toward a value. */
export const damp = (a, b, rate, dt) => lerp(a, b, 1 - Math.exp(-rate * dt));

/* ---------- textures drawn on canvas ---------- */

export function canvasTexture(w, h, draw, opts = {}) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  if (opts.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (!opts.data) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const grain = canvasTexture(512, 512, (g, w, h) => {
  g.fillStyle = "#f4efe8";
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 230; i++) {
    const y = rand() * h, amp = 1 + rand() * 5, ph = rand() * 6.3;
    g.strokeStyle = `rgba(${70 + rand() * 40},${40 + rand() * 20},20,${0.04 + rand() * 0.15})`;
    g.lineWidth = 0.6 + rand() * 2.6;
    g.beginPath();
    // Whole sine periods, so the picture tiles.
    for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin((x / w) * 6.283 + ph) * amp);
    g.stroke();
  }
}, { repeat: true });

const speckle = canvasTexture(256, 256, (g, w, h) => {
  const im = g.createImageData(w, h);
  for (let i = 0; i < im.data.length; i += 4) {
    const v = 236 + rand() * 19;
    im.data[i] = im.data[i + 1] = im.data[i + 2] = v;
    im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  for (let i = 0; i < 60; i++) {
    const x = rand() * w, y = rand() * h, r = 8 + rand() * 30;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, rand() < 0.5 ? "rgba(255,255,255,.35)" : "rgba(190,180,170,.22)");
    gr.addColorStop(1, "rgba(220,215,210,0)");
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
}, { repeat: true });

export const glowTexture = canvasTexture(128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)");
  gr.addColorStop(0.25, "rgba(255,255,255,.42)");
  gr.addColorStop(0.55, "rgba(255,255,255,.1)");
  gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
});

/* ---------- shared materials (colour comes from the vertices) ---------- */

const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
export const MATS = {
  matte: new THREE.MeshLambertMaterial({ vertexColors: true, map: speckle, bumpMap: speckle, bumpScale: 0.6 }),
  satin: std({ roughness: 0.38, map: speckle }),
  wood: std({ roughness: 0.62, map: grain, bumpMap: grain, bumpScale: 0.8 }),
  metal: std({ roughness: 0.34, metalness: 0.85 }),
  // Painted light: ignores the lamps, so it always looks lit from inside.
  glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
};
export const glassMaterial = new THREE.MeshStandardMaterial({
  color: 0xcfe8ea, transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.1,
  envMapIntensity: 2.4, depthWrite: false, side: THREE.DoubleSide,
});

/* ---------- Bag: collect small parts, then merge them into few meshes ---------- */

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
const P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();

function boxUV(geo, scale) {
  geo.computeBoundingBox();
  const size = geo.boundingBox.getSize(new THREE.Vector3()).toArray();
  const long = size.indexOf(Math.max(...size)); // the grain runs along the longest side
  const p = geo.attributes.position, n = geo.attributes.normal;
  const uv = new Float32Array(p.count * 2), ou = rand(), ov = rand();
  for (let i = 0; i < p.count; i++) {
    const v = [p.getX(i), p.getY(i), p.getZ(i)];
    const a = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))];
    const face = a.indexOf(Math.max(...a));
    const rest = [0, 1, 2].filter((k) => k !== face);
    if (rest[1] === long) rest.reverse();
    uv[i * 2] = v[rest[0]] * scale * 0.45 + ou;
    uv[i * 2 + 1] = v[rest[1]] * scale + ov;
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
}

export class Bag {
  constructor() {
    this.bins = {};
  }
  /* Positions are the middle of a part's underside, which makes stacking easy. */
  add(mat, geo, color, [x, y, z], o = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo;
    boxUV(g, mat === "wood" ? 0.42 : 0.5);
    E.set(...(o.rot || [0, 0, 0]));
    M.compose(P.set(x, y, z), Q.setFromEuler(E), S.set(...(o.scale || [1, 1, 1])));
    g.applyMatrix4(M);
    C.set(color);
    if (mat !== "glow") C.multiplyScalar(0.96 + rand() * 0.08);
    else C.multiplyScalar(o.power || 1.6);
    const col = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < col.length; i += 3) C.toArray(col, i);
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    (this.bins[mat] ||= []).push(g);
    return this;
  }
  box(mat, color, [w, h, d], pos, o = {}) {
    const r = Math.min(o.r ?? 0.04, w / 2.01, h / 2.01, d / 2.01);
    // Small or barely rounded parts do not need many triangles.
    const fine = r > 0.05 || [w, h, d].sort((a, b) => a - b)[1] > 0.6 ? 2 : 1;
    const g = o.sharp ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, fine, r);
    return this.add(mat, g.translate(0, h / 2, 0), color, pos, o);
  }
  cyl(mat, color, [r0, r1, h], pos, o = {}) {
    const g = new THREE.CylinderGeometry(r1, r0, h, o.seg || 20, 1, !!o.open);
    return this.add(mat, g.translate(0, h / 2, 0), color, pos, o);
  }
  ball(mat, color, r, pos, o = {}) {
    return this.add(mat, new THREE.SphereGeometry(r, o.seg || 14, o.rows || 9), color, pos, o);
  }
  torus(mat, color, [r, t], pos, o = {}) {
    return this.add(mat, new THREE.TorusGeometry(r, t, 8, o.seg || 28, o.arc || Math.PI * 2), color, pos, o);
  }
  cone(mat, color, [r, h], pos, o = {}) {
    return this.add(mat, new THREE.ConeGeometry(r, h, o.seg || 16).translate(0, h / 2, 0), color, pos, o);
  }
  tube(mat, color, points, r, o = {}) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    return this.add(mat, new THREE.TubeGeometry(curve, o.seg || points.length * 6, r, 7), color, [0, 0, 0], o);
  }
  /* Extrude a 2D outline, e.g. for a flag or a bracket. */
  slab(mat, color, outline, depth, pos, o = {}) {
    const s = new THREE.Shape(outline.map((p) => new THREE.Vector2(...p)));
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
    return this.add(mat, g, color, pos, o);
  }
  geometries() {
    const out = {};
    for (const [mat, list] of Object.entries(this.bins)) {
      const n = list.reduce((a, g) => a + g.attributes.position.count, 0);
      const m = new THREE.BufferGeometry();
      for (const [name, size] of [["position", 3], ["normal", 3], ["uv", 2], ["color", 3]]) {
        const arr = new Float32Array(n * size);
        let at = 0;
        for (const g of list) {
          arr.set(g.attributes[name].array, at);
          at += g.attributes[name].array.length;
        }
        m.setAttribute(name, new THREE.BufferAttribute(arr, size));
      }
      list.forEach((g) => g.dispose());
      out[mat] = m;
    }
    return out;
  }
  build(parent, o = {}) {
    const group = new THREE.Group();
    for (const [mat, geo] of Object.entries(this.geometries())) {
      const m = new THREE.Mesh(geo, MATS[mat]);
      m.castShadow = mat !== "glow" && o.cast !== false;
      m.receiveShadow = mat !== "glow";
      group.add(m);
    }
    if (parent) parent.add(group);
    return group;
  }
}

/* A soft light bloom, drawn as a sprite. */
export function halo(parent, color, size, pos, opacity = 0.6) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  s.scale.setScalar(size);
  s.position.set(...pos);
  parent.add(s);
  return s;
}

/* A soft dark patch where something touches the ground. */
export function contact(parent, w, d, pos, opacity = 0.5) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: glowTexture, color: 0x000000, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })
  );
  m.position.set(...pos);
  m.renderOrder = 1;
  parent.add(m);
  return m;
}

/* Light spilling onto a flat surface. Far cheaper than a real lamp on small graphics chips. */
export function pool(parent, color, [w, d], pos, opacity) {
  const m = contact(parent, w, d, pos, opacity);
  m.material.color.set(color);
  m.material.blending = THREE.AdditiveBlending;
  return m;
}

export function glassMesh(parent, geo, pos = [0, 0, 0]) {
  const m = new THREE.Mesh(geo, glassMaterial);
  m.position.set(...pos);
  m.renderOrder = 5;
  parent.add(m);
  return m;
}
