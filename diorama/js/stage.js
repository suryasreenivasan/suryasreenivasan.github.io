// Renderer, camera and the final picture (vignette and colour). Nothing is ever put out of focus.
import * as THREE from "three";
import { clamp, damp, ease, lerp } from "./kit.js";

const HOME = { az: 0.54, pol: 1.14, r: 27, at: [-0.1, 2.0, -0.1] };
const LIMIT = { az: [-0.25, 1.35], pol: [0.7, 1.5], r: [3, 29] };
const FOV = 29;
// Quality steps, best first: pixels per CSS pixel (at least, at most), the most pixels to draw, smooth edges,
// second shadow. Ordinary screens get a picture drawn larger and shrunk, which cleans up the edges.
const STEPS = [
  { least: 1.5, cap: 2, most: 4.2e6, samples: 4, shadow: true },
  { least: 1.25, cap: 2, most: 3.2e6, samples: 4, shadow: false },
  { least: 1, cap: 1.5, most: 2.2e6, samples: 4, shadow: false },
  { least: 1, cap: 1, most: 1.6e6, samples: 0, shadow: false },
];

export class Stage {
  constructor(canvas) {
    const gl = (this.gl = new THREE.WebGLRenderer({ canvas, powerPreference: "high-performance" }));
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFShadowMap;
    gl.shadowMap.autoUpdate = false;
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.info.autoReset = false;
    this.canvas = canvas;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(FOV, 1, 1, 90);
    this.cam = { ...HOME, at: new THREE.Vector3(...HOME.at) }; // where the camera is
    this.goal = { ...HOME, at: this.cam.at.clone() }; // where it is heading
    this.shift = [0.04, 0.0]; // moves the picture aside to make room for the card
    this.shiftNow = [0, 0];
    this.fly = null;
    this.fit = 1;
    this.level = 1; // which of STEPS; quick computers move up to the best after a few seconds
    this.pace = { sum: 0, n: 0, good: 0, tries: 2, before: 0 };
    this.frames = 0;
    this.environment();
    this.composer();
  }

  /* A few bright panels in a dark box give metal and glass something to reflect. */
  environment() {
    const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(this.gl);
    s.background = new THREE.Color(0x2b2a33);
    [[0xffd9a8, 7, [3, 6, 5], 4], [0xaec4ff, 4, [-6, 4, -4], 3], [0xffb066, 3, [6, 1, -3], 2], [0x6b4a35, 1, [0, -6, 0], 9]].forEach(([c, k, p, size]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(size, size * 0.6, size), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) }));
      m.position.set(...p);
      s.add(m);
    });
    this.scene.environment = pm.fromScene(s, 0.04).texture;
    pm.dispose();
  }

  composer() {
    this.target = new THREE.WebGLRenderTarget(2, 2, { format: THREE.RGBFormat, type: THREE.UnsignedInt101111Type, samples: 4 });
    this.post = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false,
      uniforms: { tColor: { value: this.target.texture } },
      vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }",
      fragmentShader: /* glsl */ `
        varying vec2 u;
        uniform sampler2D tColor;
        void main() {
          vec2 q = u - .5;
          gl_FragColor = vec4(texture2D(tColor, u).rgb * (1. - dot(q, q) * .55), 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.post);
    this.quad.frustumCulled = false;
    this.quadScene = new THREE.Scene().add(this.quad);
    this.quadCam = new THREE.Camera();
  }

  resize() {
    const w = Math.max(1, this.canvas.clientWidth), h = Math.max(1, this.canvas.clientHeight);
    const step = STEPS[this.level], px = Math.min(Math.max(window.devicePixelRatio || 1, step.least), step.cap, Math.sqrt(step.most / (w * h)));
    this.gl.setPixelRatio(px);
    this.gl.setSize(w, h, false);
    const W = Math.floor(w * px), H = Math.floor(h * px);
    this.target.setSize(W, H);
    if (this.target.samples !== step.samples) { this.target.dispose(); this.target.samples = step.samples; }
    if (this.extraShadow) this.extraShadow.castShadow = step.shadow;
    this.w = w; this.h = h;
    this.camera.aspect = w / h;
    // On tall screens, step back until the whole model fits across.
    const wide = 16.2 / (2 * Math.tan((FOV * Math.PI) / 360) * this.camera.aspect);
    const before = this.fit;
    this.fit = Math.max(1, wide / HOME.r);
    if (!this.focused) this.goal.r *= this.fit / before, (this.cam.r *= this.fit / before);
  }

  limits() {
    return { az: LIMIT.az, pol: LIMIT.pol, r: [LIMIT.r[0], LIMIT.r[1] * this.fit] };
  }
  clampGoal() {
    const l = this.limits(), g = this.goal;
    for (const k of ["az", "pol", "r"]) g[k] = clamp(g[k], ...l[k]);
  }
  rotate(dx, dy) {
    this.goal.az -= dx; this.goal.pol -= dy;
    this.clampGoal();
  }
  /* Returns false when it cannot zoom any further. */
  zoom(k) {
    const before = this.goal.r;
    this.goal.r *= k;
    this.clampGoal();
    return Math.abs(before - this.goal.r) > 0.001;
  }
  goTo(view, instant) {
    this.focused = !!view;
    const v = view || HOME, g = this.goal;
    // Narrow screens need a little more distance for the same subject.
    const k = view ? clamp((view.wide || 1.1) / this.camera.aspect, 1, 3.6) : this.fit;
    g.az = v.az; g.pol = v.pol; g.r = v.r * k; g.at.set(...v.at);
    if (instant) { this.cam.az = g.az; this.cam.pol = g.pol; this.cam.r = g.r; this.cam.at.copy(g.at); this.fly = null; }
    else this.fly = { t: 0, from: { az: this.cam.az, pol: this.cam.pol, r: this.cam.r, at: this.cam.at.clone() } };
  }

  move(dt, sway) {
    const c = this.cam, g = this.goal;
    if (this.fly) {
      this.fly.t = Math.min(1, this.fly.t + dt / 1.25);
      const e = ease(this.fly.t), f = this.fly.from;
      for (const k of ["az", "pol", "r"]) c[k] = lerp(f[k], g[k], e);
      c.at.lerpVectors(f.at, g.at, e);
      if (this.fly.t === 1) this.fly = null;
    } else {
      for (const k of ["az", "pol", "r"]) c[k] = damp(c[k], g[k], 9, dt);
      c.at.lerp(g.at, 1 - Math.exp(-9 * dt));
    }
    for (const i of [0, 1]) this.shiftNow[i] = damp(this.shiftNow[i], this.shift[i], 5, dt);
    const az = c.az + sway, s = Math.sin(c.pol);
    this.camera.position.set(c.at.x + c.r * s * Math.sin(az), c.at.y + c.r * Math.cos(c.pol), c.at.z + c.r * s * Math.cos(az));
    this.camera.lookAt(c.at);
    this.camera.setViewOffset(this.w, this.h, -this.shiftNow[0] * this.w, -this.shiftNow[1] * this.h, this.w, this.h);
    this.camera.updateMatrixWorld();
  }

  render() {
    const gl = this.gl;
    if (this.frames++ % 2 === 0) gl.shadowMap.needsUpdate = true;
    gl.info.reset();
    gl.setRenderTarget(this.target);
    gl.render(this.scene, this.camera);
    gl.setRenderTarget(null);
    gl.render(this.quadScene, this.quadCam);
  }

  /* Watch the frame rate. Give up some sharpness when that really helps, and take it back afterwards. */
  judge(ms) {
    const p = this.pace;
    if (ms > 250) { p.sum = p.n = 0; return; } // a hidden or just-woken tab, not a slow computer
    p.sum += ms;
    if (++p.n < 60) return;
    const mean = p.sum / p.n;
    p.sum = p.n = 0;
    if (p.before) {
      // One step down should be clearly quicker. If not, something else sets the pace (a battery saver, say).
      const helped = mean < p.before * 0.88;
      p.before = 0;
      if (!helped) { p.stuck = mean; return this.setLevel(this.level - 1); }
    }
    if (mean > 26 && this.level < STEPS.length - 1 && !(p.stuck && mean < p.stuck * 1.3)) {
      if (p.raised) p.tries--; // the better picture was too much; after two tries, stay where it runs well
      p.raised = false;
      p.before = mean;
      p.good = 0;
      this.setLevel(this.level + 1);
    } else if (mean < 19 && this.level > 0 && p.tries > 0 && ++p.good >= 6) {
      p.good = 0;
      p.raised = true;
      this.setLevel(this.level - 1);
    }
  }
  setLevel(n) {
    this.level = n;
    this.resize();
  }
}
