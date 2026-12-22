// Renderer, camera and the final picture (depth of field, vignette).
import * as THREE from "three";
import { clamp, damp, ease, lerp } from "./kit.js";

const HOME = { az: 0.54, pol: 1.14, r: 27, at: [-0.1, 2.0, -0.1] };
const LIMIT = { az: [-0.25, 1.35], pol: [0.7, 1.5], r: [3, 29] };
const FOV = 29;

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
    this.blur = 0.55;
    this.level = 0; // quality step: 0 is best
    this.slow = 0;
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
    this.target.depthTexture = new THREE.DepthTexture(2, 2);
    this.post = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false,
      uniforms: {
        tColor: { value: this.target.texture }, tDepth: { value: this.target.depthTexture },
        size: { value: new THREE.Vector2() }, nf: { value: new THREE.Vector2(1, 90) },
        focus: { value: 20 }, amount: { value: 0 }, room: { value: 1.5 },
      },
      vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }",
      fragmentShader: /* glsl */ `
        varying vec2 u;
        uniform sampler2D tColor, tDepth;
        uniform vec2 size, nf;
        uniform float focus, amount, room;
        float dist(vec2 p) {
          float z = texture2D(tDepth, p).x * 2. - 1.;
          return 2. * nf.x * nf.y / (nf.y + nf.x - z * (nf.y - nf.x));
        }
        // How blurred a point is, in pixels: nothing near the focus, more further away.
        float blur(float d) {
          return min(max(abs(d - focus) - room, 0.) / d * amount, size.y * .011);
        }
        void main() {
          vec3 sum = texture2D(tColor, u).rgb;
          if (amount > 0.) {
            float here = dist(u), r0 = blur(here), total = 1.;
            float reach = max(r0, 1.5);
            for (int i = 1; i < 22; i++) {
              float k = float(i), a = k * 2.39996, r = sqrt(k / 21.) * reach;
              vec2 p = u + vec2(cos(a), sin(a)) * r / size;
              float d = dist(p), b = blur(d);
              // Sharp things in front must not smear over the blur behind them.
              float w = smoothstep(r - 1.2, r + .6, d > here ? min(b, r0) : b);
              sum += min(texture2D(tColor, p).rgb, vec3(12.)) * w;
              total += w;
            }
            sum /= total;
          }
          vec2 q = u - .5;
          sum *= 1. - dot(q, q) * .55;
          gl_FragColor = vec4(sum, 1.);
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
    // Never draw more than about two million pixels, whatever the screen.
    const cap = [1.75, 1.25, 1, 0.8][this.level], px = Math.min(window.devicePixelRatio || 1, cap, Math.sqrt(2.1e6 / (w * h)));
    this.gl.setPixelRatio(px);
    this.gl.setSize(w, h, false);
    const W = Math.floor(w * px), H = Math.floor(h * px);
    this.target.setSize(W, H);
    const samples = this.level < 2 ? 4 : 0;
    if (this.target.samples !== samples) { this.target.dispose(); this.target.samples = samples; }
    if (this.extraShadow) this.extraShadow.castShadow = this.level === 0;
    this.post.uniforms.size.value.set(W, H);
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
    const gl = this.gl, u = this.post.uniforms, r = this.cam.r;
    if (this.frames++ % 2 === 0) gl.shadowMap.needsUpdate = true;
    u.focus.value = r - (this.focused ? 0 : 1);
    u.room.value = clamp(r * 0.1, 0.35, 2.4);
    u.amount.value = this.level >= 3 ? 0 : this.blur * this.target.height * 0.07;
    gl.info.reset();
    gl.setRenderTarget(this.target);
    gl.render(this.scene, this.camera);
    gl.setRenderTarget(null);
    gl.render(this.quadScene, this.quadCam);
  }

  /* Watch the frame rate and trade sharpness for smoothness when needed. */
  judge(ms) {
    if (ms > 250) return; // a hidden or just-woken tab, not a slow computer
    this.slow = lerp(this.slow || ms, ms, 0.04);
    this.since = (this.since || 0) + 1;
    if (this.since > 45 && this.slow > 22 && this.level < 3) {
      this.level++;
      this.since = 0;
      this.slow = 0;
      this.resize();
    }
  }
}
