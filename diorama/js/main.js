// Page logic: picking, camera moves, cards, keyboard, driving, day and night.
import * as THREE from "three";
import { Stage } from "./stage.js";
import { buildRoom } from "./room.js";
import * as make from "./objects.js";
import * as more from "./more.js";
import { clamp, damp } from "./kit.js";

const $ = (s) => document.querySelector(s);
const root = $("#stage"), canvas = $("#scene"), card = $("#card"), tip = $("#tip"), dock = $("#dock"), pad = $("#pad");
const things = window.WORKSHOP_THINGS; // made by list.js from js/data.js
const calm = matchMedia("(prefers-reduced-motion: reduce)");

const AGAIN = {
  robot: "Drive it", arcade: "Speed up the training", garden: "Grow it again", tank: "Feed them", lighthouse: "Read the blinks",
  tether: "Let go again", tuner: "Pluck a string", maze: "Forget and relearn", birds: "Play the tune",
  car: "Light them again", snow: "Grow another", plate: "Play another note",
};

// Building the room keeps the browser busy for a moment, so let "Building the workshop…" appear first.
// The timer is for hidden tabs, which don't draw.
let begun = false;
const begin = () => {
  if (begun) return;
  begun = true;
  try {
    start();
  } catch (e) {
    // The picture and the list below stay.
    const gl = document.createElement("canvas").getContext("webgl2");
    window.workshopFailed(gl ? "The 3D version ran into a problem, so here is a picture. Reloading may help." : "The 3D version needs WebGL, which isn’t available here, so here is a picture.");
    console.info("The 3D workshop could not start, showing the picture instead:", e.message);
  }
};
requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(begin)));
setTimeout(begin, 1000);

function start() {
  const stage = new Stage(canvas), { scene } = stage;
  const { room, setDay, key } = buildRoom(scene);
  stage.extraShadow = key; // the first thing to go on a slow computer
  const objects = [make.robot, make.arcade, make.garden, make.tuner, make.maze, make.tank, make.lighthouse, make.tether, make.birds, more.car, more.snow, more.plate].map((f) => f(room));
  const byId = Object.fromEntries(objects.map((o) => [o.id, o]));
  const hits = objects.flatMap((o) => {
    o.state = { hot: 0, live: 1 };
    o.night = (o.night || []).map((l) => ({ l, k: l.isLight ? l.intensity : l.material.opacity }));
    return (o.hits || [o.hit]).map((box) => target(o, box));
  });
  function target(o, [w, h, d, x, y, z]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d));
    m.position.set(x, y, z);
    m.updateMatrixWorld();
    m.userData.o = o;
    o.last = m;
    return m;
  }

  let day = 0, dayGoal = 0, live = calm.matches ? 0 : 1, hover = null, focusHover = null, open = null, opener = null, time = 0, sway = 0;
  const applyDay = () => setDay(day);
  applyDay();
  root.classList.remove("is-loading");
  root.classList.add("is-live");

  /* ---------- choosing an object ---------- */

  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2(), v3 = new THREE.Vector3();
  function pick(e) {
    hits.forEach((h) => {
      const o = h.userData.o;
      if (o.follow && h === o.last) { o.follow.getWorldPosition(h.position); h.updateMatrixWorld(); }
    });
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(v2.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), stage.camera);
    const list = ray.intersectObjects(hits.filter((h) => byId.tether.group.visible || h.userData.o.id !== "tether"), false);
    // The field is large and flat, so anything standing in front of or above it wins.
    const hit = list.find((h) => h.object.userData.o.id !== "robot") || list[0];
    return hit ? hit.object.userData.o : null;
  }

  function show(id, from) {
    const o = byId[id], info = things.find((t) => t.id === id);
    if (!o || !info) return;
    stopDriving();
    open = o;
    opener = from || dock.querySelector(`[data-id="${id}"]`);
    $("#card-title").textContent = info.title;
    $("#card-hook").textContent = info.hook;
    const links = $("#card-links");
    links.textContent = "";
    info.links.forEach((l, i) => {
      const a = document.createElement("a");
      a.href = l.href;
      a.textContent = l.label;
      a.className = i ? "btn" : "btn btn--solid";
      if (l.name) a.setAttribute("aria-label", l.name);
      links.append(a);
    });
    $("#again").textContent = AGAIN[id];
    card.hidden = false;
    root.classList.add("has-card");
    dock.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.id === id));
    shiftFor();
    stage.goTo(o.view, !live);
    o.act();
    card.focus({ preventScroll: true });
  }
  function hide() {
    if (!open) return;
    stopDriving();
    open = null;
    card.hidden = true;
    root.classList.remove("has-card");
    dock.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", "false"));
    shiftFor();
    stage.goTo(null, !live);
    if (opener) opener.focus({ preventScroll: true });
  }
  /* Keep the object clear of the card: right of it on wide screens, above it on tall ones. */
  function shiftFor() {
    stage.shift = !open ? (root.clientWidth > 1000 ? [0.045, 0.005] : [0, 0.03]) : root.clientWidth > 760 ? [0.12, -0.03] : [0, -Math.min(0.24, card.offsetHeight / root.clientHeight / 2)];
  }
  function step(d) {
    const i = things.findIndex((t) => t.id === open.id);
    show(things[(i + d + things.length) % things.length].id, opener);
  }

  /* ---------- dock, card and toolbar buttons ---------- */

  things.forEach((t) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = t.title;
    b.dataset.id = t.id;
    b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", () => show(t.id, b));
    b.addEventListener("focus", () => (focusHover = byId[t.id]));
    b.addEventListener("blur", () => (focusHover = null));
    b.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && (hover = byId[t.id]));
    b.addEventListener("pointerleave", () => (hover = null));
    const li = document.createElement("li");
    li.append(b);
    dock.append(li);
  });
  $("#close").addEventListener("click", hide);
  $("#prev").addEventListener("click", () => step(-1));
  $("#next").addEventListener("click", () => step(1));
  $("#again").addEventListener("click", () => (open.id === "robot" ? (drive ? stopDriving() : startDriving()) : open.act()));

  const act = {
    left: () => stage.rotate(0.25, 0), right: () => stage.rotate(-0.25, 0),
    in: () => stage.zoom(0.82), out: () => stage.zoom(1.22),
    reset: () => (open ? hide() : stage.goTo(null, !live)),
    day: () => {
      dayGoal = dayGoal ? 0 : 1;
      if (!live) day = dayGoal, applyDay();
      document.documentElement.dataset.theme = dayGoal ? "light" : "dark";
      $("#day").setAttribute("aria-label", dayGoal ? "Night time" : "Day time");
      $("#day span").textContent = dayGoal ? "Night" : "Day";
    },
    motion: () => setLive(!live),
  };
  function setLive(on) {
    live = on ? 1 : 0;
    $("#motion").setAttribute("aria-label", live ? "Pause motion" : "Play motion");
    $("#motion path").setAttribute("d", live ? "M8 5v14M16 5v14" : "M8 5l11 7-11 7z");
    $("#motion span").textContent = live ? "Pause" : "Play";
  }
  setLive(live);
  document.querySelectorAll("[data-act]").forEach((b) => b.addEventListener("click", () => act[b.dataset.act]()));
  calm.addEventListener?.("change", () => setLive(!calm.matches));

  /* ---------- mouse and touch ---------- */

  const touches = new Map();
  let moved = 0, pinch = 0;
  canvas.addEventListener("pointerdown", (e) => {
    touches.set(e.pointerId, [e.clientX, e.clientY]);
    moved = touches.size > 1 ? 99 : 0;
    pinch = 0;
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
  });
  canvas.addEventListener("pointermove", (e) => {
    const p = touches.get(e.pointerId);
    if (!p) {
      if (e.pointerType === "mouse") hover = pick(e);
      return;
    }
    const dx = e.clientX - p[0], dy = e.clientY - p[1];
    touches.set(e.pointerId, [e.clientX, e.clientY]);
    moved += Math.abs(dx) + Math.abs(dy);
    if (touches.size === 2) {
      const [a, b] = [...touches.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) stage.zoom(pinch / d);
      pinch = d;
    } else if (moved > 5) {
      stage.fly = null;
      stage.rotate(dx * 0.006, dy * 0.005);
      root.classList.add("is-dragging");
    }
  });
  const up = (e) => {
    if (!touches.delete(e.pointerId)) return;
    root.classList.remove("is-dragging");
    if (e.type === "pointerup" && moved <= 5) {
      const o = pick(e);
      if (o && o === open) o.id === "robot" ? drive || startDriving() : o.act();
      else if (o) show(o.id);
      else hide();
    }
  };
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("pointerleave", () => (hover = null));
  canvas.addEventListener("wheel", (e) => {
    // Zoom while there is room to zoom; after that the page scrolls as usual.
    if (scrollY < 4 && stage.zoom(Math.exp(clamp(e.deltaY, -120, 120) * 0.0016))) e.preventDefault();
  }, { passive: false });

  /* ---------- driving the robot ---------- */

  let drive = null;
  const held = new Set();
  const KEYS = {
    ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
    KeyQ: "ccw", KeyE: "cw", Space: "throw",
  };
  function startDriving() {
    drive = { x: 0, z: 0, turn: 0, throw: false, idle: 0 };
    byId.robot.drive = drive;
    pad.hidden = false;
    root.classList.add("is-driving");
    $("#again").textContent = "Let it drive itself";
  }
  function stopDriving() {
    if (!drive) return;
    drive = byId.robot.drive = null;
    held.clear();
    pad.hidden = true;
    root.classList.remove("is-driving");
    $("#again").textContent = AGAIN.robot;
  }
  function steer(dt) {
    if (!drive) return;
    const x = held.has("right") - held.has("left"), y = held.has("up") - held.has("down");
    // "Up" always means away from you, whichever way the camera looks.
    const a = stage.cam.az;
    drive.x = x * Math.cos(a) - y * Math.sin(a);
    drive.z = -x * Math.sin(a) - y * Math.cos(a);
    drive.turn = held.has("ccw") - held.has("cw");
    drive.throw = held.has("throw");
    drive.idle = held.size ? 0 : drive.idle + dt;
    if (drive.idle > 12) stopDriving(); // it goes back to work on its own
  }
  pad.querySelectorAll("button").forEach((b) => {
    const k = b.dataset.key, off = () => held.delete(k);
    b.addEventListener("pointerdown", (e) => { e.preventDefault(); held.add(k); try { b.setPointerCapture(e.pointerId); } catch (_) {} });
    ["pointerup", "pointercancel", "lostpointercapture", "blur"].forEach((n) => b.addEventListener(n, off));
    b.addEventListener("keydown", (e) => { if (e.code === "Enter" || e.code === "Space") { e.preventDefault(); held.add(k); } });
    b.addEventListener("keyup", (e) => { if (e.code === "Enter" || e.code === "Space") off(); });
    b.addEventListener("contextmenu", (e) => e.preventDefault());
  });
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Escape") return drive ? stopDriving() : hide();
    const k = KEYS[e.code];
    if (!k || !open || open.id !== "robot") return;
    if (k === "throw" && (!drive || e.target.closest("button, a"))) return;
    if (!drive) startDriving();
    held.add(k);
    e.preventDefault();
  });
  addEventListener("keyup", (e) => KEYS[e.code] && held.delete(KEYS[e.code]));
  addEventListener("blur", () => held.clear());

  /* ---------- every frame ---------- */

  function update(dt) {
    time += dt;
    steer(dt);
    if (Math.abs(day - dayGoal) > 0.001) { day = damp(day, dayGoal, 3.5, dt); if (Math.abs(day - dayGoal) < 0.002) day = dayGoal; applyDay(); }
    const hot = hover || focusHover;
    objects.forEach((o) => {
      o.state.hot = damp(o.state.hot, o === hot || o === open ? 1 : 0, 8, dt);
      o.state.live = live;
      o.update(dt, o.state);
      o.night.forEach(({ l, k }) => (l.isLight ? (l.intensity = k * (1 - day * 0.75)) : (l.material.opacity = k * (1 - day * 0.8))));
      if (o.group && o.id !== "tether") o.group.scale.setScalar(1 + (o === hot && o !== open ? 0.035 : 0) * o.state.hot);
    });
    sway = damp(sway, live && !open ? Math.sin(time * 0.22) * 0.05 : 0, 2, dt);
    stage.move(dt, sway);
    // The swinging light hangs between the camera and the bench, so it steps out of close-ups.
    if (!stage.fly || stage.fly.t > 0.45) byId.tether.group.visible = !open || open.id === "tether" || open.id === "robot";
    root.classList.toggle("is-close", stage.cam.r < 21 * stage.fit);
    // The name tag above whatever is pointed at.
    const show = hot && hot !== open && !root.classList.contains("is-dragging");
    tip.classList.toggle("is-on", !!show);
    if (show) {
      v3.set(...hot.label).project(stage.camera);
      tip.textContent = things.find((t) => t.id === hot.id).title;
      const x = clamp(((v3.x + 1) / 2) * stage.w, 70, stage.w - 70), y = clamp(((1 - v3.y) / 2) * stage.h, 40, stage.h - 90);
      tip.style.transform = `translate(${Math.round(x - tip.offsetWidth / 2)}px, ${Math.round(y - tip.offsetHeight)}px)`;
    }
    canvas.style.cursor = hover ? "pointer" : "";
  }

  let last = 0, seen = true;
  const resize = () => { stage.resize(); shiftFor(); };
  new ResizeObserver(resize).observe(root);
  resize();
  stage.goTo(null, true);
  if ("IntersectionObserver" in window) new IntersectionObserver(([e]) => (seen = e.isIntersecting)).observe(root);
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); window.workshopFailed("The 3D view stopped, so here is a picture. Reloading may bring it back."); });
  canvas.addEventListener("webglcontextrestored", () => root.classList.add("is-live"));
  function frame(now) {
    requestAnimationFrame(frame);
    if (!seen || document.hidden) { last = 0; return; }
    const ms = last ? now - last : 16;
    last = now;
    stage.judge(ms);
    update(Math.min(ms / 1000, 0.05));
    stage.render();
  }
  requestAnimationFrame(frame);

  // For tests: run the clock by hand, since hidden tabs barely tick.
  window.diorama = {
    stage, objects, show, hide, act,
    run(seconds) { for (let i = 0; i < seconds * 40; i++) update(1 / 40); stage.gl.shadowMap.needsUpdate = true; stage.render(); },
    get state() { return { open: open && open.id, driving: !!drive, day: dayGoal, live, hover: hover && hover.id, level: stage.level }; },
  };
}
