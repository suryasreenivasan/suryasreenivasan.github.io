// The scene behind the lower half of the page: every attempt my Mario AI made at level 1-1 on my laptop.
// Left to right is how far Mario got. Front to back is time, 200 attempts to a row. One block is one attempt.
// Plain WebGL, drawn only when something changes. scripts/attempts.py makes the data.
(function () {
  "use strict";

  var stage = document.querySelector("[data-scene]");
  if (!stage || !window.fetch) return;
  var canvas = stage.querySelector("canvas");
  var gl = canvas.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "low-power" });
  if (!gl) return; // the still picture stays

  var ROW = 200, CELL = 24, FLAG = 3161, TOTAL = 31700, ROWS = Math.ceil(TOTAL / ROW), TALL = 0.5;
  var END = FLAG / CELL;

  /* ---------- views: where the camera stands for each part of the page ---------- */

  // look: the point looked at; turn and tilt in degrees; far: distance; from/to: the stretch of the level
  // that stays lit; start/practice: how much each kind of attempt stands out; clear: where, across the window,
  // the scene is fully there, so it stays out of the words.
  var VIEWS = {
    all: { x: 70, y: 0, z: 70, turn: -32, tilt: 34, far: 292, from: 0, to: 9999, start: 1, practice: 1, rows: ROWS, clear: 0.5 },
    stuck: { x: 34, y: 6, z: 40, turn: 24, tilt: 17, far: 128, from: 648, to: 744, start: 1, practice: 1, rows: ROWS, clear: 0.5 },
    practice: { x: 104, y: 2, z: 20, turn: -34, tilt: 24, far: 104, from: 0, to: 9999, start: 0.3, practice: 1, rows: 24, clear: 0.5 },
    flag: { x: 112, y: 4, z: 84, turn: 58, tilt: 21, far: 158, from: 2900, to: 9999, start: 1, practice: 1, rows: ROWS, clear: 0.5 },
    end: { x: 80, y: 0, z: 88, turn: -146, tilt: 22, far: 236, from: 0, to: 9999, start: 1, practice: 1, rows: ROWS, clear: 0.7 },
  };
  var KEYS = Object.keys(VIEWS.all), EASED = KEYS.concat("low");

  /* ---------- drawing ---------- */

  var BOX = "#version 300 es\n" +
    "precision highp float;" +
    "layout(location=0) in vec3 corner; layout(location=1) in vec3 face;" +
    "layout(location=2) in vec4 stack;" + // cell, row, count, kind
    "layout(location=3) in float base;" +
    "uniform mat4 camera; uniform float rows, tall; uniform vec4 pick;" +
    "out vec3 at; out vec3 side; out vec2 on; flat out float kind; flat out float cell; flat out float chosen;" +
    "void main(){" +
    " float shown = clamp(rows - stack.y, 0.0, 1.0);" +
    " float high = (base + corner.y * stack.z) * shown;" +
    " at = vec3(stack.x + 0.09 + corner.x * 0.82, high * tall, stack.y + 0.16 + corner.z * 0.68);" +
    " on = vec2(high, corner.y); side = face; kind = stack.w; cell = stack.x;" +
    " chosen = pick.z > 0.5 && pick.x == stack.x && pick.y == stack.y ? 1.0 : 0.0;" +
    " gl_Position = shown > 0.0 ? camera * vec4(at.x, at.y, -at.z, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);" +
    "}";
  var BOX_COLOR = "#version 300 es\n" +
    "precision highp float;" +
    "in vec3 at; in vec3 side; in vec2 on; flat in float kind; flat in float cell; flat in float chosen;" +
    "uniform vec3 eye; uniform vec2 span, lit, fog, size; uniform float tallscreen, clear;" +
    "out vec4 color;" +
    "void main(){" +
    " vec3 night = vec3(0.0314, 0.0392, 0.0588);" +
    " vec3 tint = kind > 1.5 ? vec3(1.0, 0.478, 0.271) : kind > 0.5 ? vec3(0.42, 0.55, 0.78) : vec3(0.70, 0.76, 0.85);" +
    " float strength = kind > 1.5 ? 1.0 : kind > 0.5 ? lit.y : lit.x;" +
    " float x = cell * 24.0;" +
    " strength *= (x >= span.x && x < span.y) || kind > 1.5 ? 1.0 : 0.22;" +
    " float light = side.y > 0.5 ? 1.0 : abs(side.x) > 0.5 ? 0.36 : 0.6;" +
    " light *= 0.62 + 0.38 * clamp(on.x / 26.0, 0.0, 1.0);" + // tall stacks catch more light
    " float wide = fwidth(on.x);" + // a dark seam between one attempt and the next, until they are too small to tell apart
    " float seam = smoothstep(0.0, max(wide, 0.001) * 1.2, abs(fract(on.x + 0.5) - 0.5) - 0.06);" +
    " if (side.y < 0.5) light *= mix(1.0, mix(0.35, 1.0, seam), clamp(1.0 - wide * 2.2, 0.0, 1.0));" +
    " vec3 c = mix(night, tint * light, strength);" +
    " if (chosen > 0.5) c = vec3(1.0, 0.478, 0.271) * (0.55 + 0.45 * light);" +
    " float haze = smoothstep(fog.x, fog.y, distance(eye, vec3(at.x, at.y, -at.z)));" +
    " vec2 spot = gl_FragCoord.xy / size;" +
    " float veil = tallscreen > 0.1 ? smoothstep(tallscreen - 0.06, tallscreen + 0.1, 1.0 - spot.y) : smoothstep(clear * 0.5, clear, spot.x);" + // the scene fades out behind the words
    " color = vec4(mix(night, mix(c, night, haze * 0.9), 0.07 + 0.93 * veil), 1.0);" +
    "}";
  var LINE = "#version 300 es\n" +
    "precision highp float; layout(location=0) in vec4 at; uniform mat4 camera; out float hot; out vec3 where;" +
    "void main(){ hot = at.w; where = vec3(at.xy, -at.z); gl_Position = camera * vec4(where, 1.0); }";
  var LINE_COLOR = "#version 300 es\n" +
    "precision highp float; in float hot; in vec3 where; uniform vec3 eye; uniform vec2 fog, size; uniform float tallscreen, clear; out vec4 color;" +
    "void main(){ vec3 night = vec3(0.0314,0.0392,0.0588);" +
    " vec3 c = hot > 0.5 ? vec3(1.0,0.478,0.271) : vec3(0.165,0.196,0.259);" +
    " vec2 spot = gl_FragCoord.xy / size;" +
    " float veil = tallscreen > 0.1 ? smoothstep(tallscreen - 0.06, tallscreen + 0.1, 1.0 - spot.y) : smoothstep(clear * 0.5, clear, spot.x);" + // the scene fades out behind the words
    " color = vec4(mix(night, mix(c, night, smoothstep(fog.x, fog.y, distance(eye, where)) * 0.85), 0.07 + 0.93 * veil), 1.0); }";

  function program(vertex, fragment) {
    var p = gl.createProgram();
    [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]].forEach(function (s) {
      var shader = gl.createShader(s[0]);
      gl.shaderSource(shader, s[1]);
      gl.compileShader(shader);
      gl.attachShader(p, shader);
    });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "The scene could not be built");
    var found = { program: p };
    for (var i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) {
      var name = gl.getActiveUniform(p, i).name;
      found[name] = gl.getUniformLocation(p, name);
    }
    return found;
  }

  function box() {
    var out = [];
    // Five faces; nobody sees the underside.
    [[[0, 1, 0], [0, 1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, -1], [0, 0, 0], [1, 0, 0], [0, 1, 0]], [[0, 0, 1], [0, 0, 1], [1, 0, 0], [0, 1, 0]],
      [[-1, 0, 0], [0, 0, 0], [0, 0, 1], [0, 1, 0]], [[1, 0, 0], [1, 0, 0], [0, 0, 1], [0, 1, 0]]].forEach(function (f) {
      [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]].forEach(function (c) {
        for (var k = 0; k < 3; k++) out.push(f[1][k] + f[2][k] * c[0] + f[3][k] * c[1]);
        out.push(f[0][0], f[0][1], f[0][2]);
      });
    });
    return new Float32Array(out);
  }

  function buffer(data) {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  }

  /* ---------- state ---------- */

  var calmQuery = matchMedia("(prefers-reduced-motion: reduce)");
  var calm = calmQuery.matches;
  var now = {}, goal = {}, turnedGoal = 0, wanted = ROWS, replay = null;
  var width = 0, height = 0, quality = 1, slow = 0, asked = 0, last = 0;
  var pick = null, camera = null, eye = [0, 0, 0], view = null;
  var blocks, lines, blockShape, lineShape, count = 0, lineCount = 0;
  var heights = new Uint8Array(140 * ROWS), kinds = new Uint8Array(140 * ROWS * 3);

  var parts = [].slice.call(document.querySelectorAll("[data-view]"));
  var tag = stage.querySelector("[data-tag]");
  var pins = [].slice.call(stage.querySelectorAll("[data-pin]"));
  var dialRows = document.getElementById("dial-attempts"), dialTurn = document.getElementById("dial-turn");
  var saidRows = document.getElementById("said-attempts"), saidTurn = document.getElementById("said-turn");
  var button = document.getElementById("scene-button");

  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var number = function (n) { return Math.round(n).toLocaleString("en-US"); };

  /* ---------- camera ---------- */

  // Scrolling slides from one view to the next. Each part of the page holds its view while it fills the window.
  function aim() {
    var middle = innerHeight / 2, before = null, after = null;
    parts.forEach(function (part) {
      var r = part.getBoundingClientRect(), hold = Math.min(r.height / 2, innerHeight * 0.3);
      var top = r.top + hold, bottom = r.bottom - hold;
      if (top <= middle) before = { key: part.dataset.view, edge: bottom };
      if (!after && bottom >= middle) after = { key: part.dataset.view, edge: top };
    });
    before = before || after;
    after = after || before;
    var t = before === after || before.key === after.key ? 0 : clamp((middle - before.edge) / Math.max(1, after.edge - before.edge), 0, 1);
    if (calm) t = Math.round(t);
    t = t * t * (3 - 2 * t);
    var a = VIEWS[before.key], b = VIEWS[after.key];
    KEYS.forEach(function (k) { goal[k] = a[k] + (b[k] - a[k]) * t; });
    var first = (before.key === "all" ? 1 - t : 0) + (after.key === "all" ? t : 0);
    if (before.key === "all" && after.key === "all") first = 1;
    goal.turn += turnedGoal * first;
    goal.rows = Math.min(goal.rows, first > 0 ? wanted + (ROWS - wanted) * (1 - first) : ROWS);
    if (t === 0 && before.key === after.key) goal.rows = Math.min(VIEWS[before.key].rows, before.key === "all" ? wanted : ROWS);
    view = t < 0.5 ? before.key : after.key;
    // On a phone the scene keeps below the words, wherever they are.
    goal.low = 0.3;
    if (width < 760) parts.forEach(function (part) {
      if (part.dataset.view !== view) return;
      var words = part.querySelector(".part__text").getBoundingClientRect().bottom - canvas.getBoundingClientRect().top;
      goal.low = clamp(words / height, 0.3, 1.1);
    });
  }

  function multiply(a, b) {
    var out = new Float32Array(16);
    for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) for (var k = 0; k < 4; k++) out[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
    return out;
  }

  function point() {
    var narrow = width < 760, aspect = width / height, f = 1 / Math.tan(16 * Math.PI / 180);
    // On a wide window the words stand on the left, so the scene moves right. On a phone it moves down.
    var right = narrow ? 0 : 0.3, down = narrow ? -clamp(now.low, 0.34, 0.62) : -0.04, far = now.far * (narrow ? 1.75 : Math.max(1, 1.62 / aspect));
    var turn = now.turn * Math.PI / 180, tilt = now.tilt * Math.PI / 180;
    var back = [Math.sin(turn) * Math.cos(tilt), Math.sin(tilt), Math.cos(turn) * Math.cos(tilt)];
    var side = [Math.cos(turn), 0, -Math.sin(turn)];
    var up = [back[1] * side[2] - back[2] * side[1], back[2] * side[0] - back[0] * side[2], back[0] * side[1] - back[1] * side[0]];
    eye = [now.x + back[0] * far, now.y + back[1] * far, -now.z + back[2] * far];
    var dot = function (a) { return -(a[0] * eye[0] + a[1] * eye[1] + a[2] * eye[2]); };
    var look = [side[0], up[0], back[0], 0, side[1], up[1], back[1], 0, side[2], up[2], back[2], 0, dot(side), dot(up), dot(back), 1];
    var near = 2, end = 900;
    var lens = [f / aspect, 0, 0, 0, 0, f, 0, 0, -right, -down, (end + near) / (near - end), -1, 0, 0, 2 * end * near / (near - end), 0];
    camera = multiply(lens, look);
    now.fog = [far * 0.85, far * 1.95];
    now.ray = { side: side, up: up, back: back, f: f, aspect: aspect, right: right, down: down };
  }

  function project(x, y, z) {
    var p = [x, y, -z, 1], out = [0, 0, 0, 0];
    for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) out[r] += camera[c * 4 + r] * p[c];
    return out[3] > 0 ? [(out[0] / out[3] + 1) / 2 * width, (1 - out[1] / out[3]) / 2 * height] : null;
  }

  // Which stack is under this spot? Walk along the line of sight until it runs into one.
  function hit(px, py) {
    if (!now.ray) return null;
    var r = now.ray, u = ((px / width * 2 - 1) - r.right) * r.aspect / r.f, v = ((1 - py / height * 2) - r.down) / r.f;
    var d = [0, 1, 2].map(function (k) { return r.side[k] * u + r.up[k] * v - r.back[k]; });
    if (d[1] > -0.01) return null;
    var t = Math.max(0, (40 - eye[1]) / d[1]), stop = -eye[1] / d[1], step = 0.3;
    for (; t <= stop; t += step) {
      var x = Math.floor(eye[0] + d[0] * t), z = Math.floor(-(eye[2] + d[2] * t));
      if (x < 0 || x >= 140 || z < 0 || z >= ROWS || z >= now.rows) continue;
      if (eye[1] + d[1] * t <= heights[z * 140 + x] * TALL && heights[z * 140 + x]) return { cell: x, row: z };
    }
    return null;
  }

  /* ---------- a picture ---------- */

  function resize() {
    var scale = Math.min(devicePixelRatio || 1, 2) * quality;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
  }

  function put(node, spot) {
    var ok = spot && spot[0] > 8 && spot[0] < width - 8 && spot[1] > 70 && spot[1] < height - 8;
    node.hidden = !ok;
    if (ok) node.style.transform = "translate(" + Math.round(spot[0]) + "px," + Math.round(spot[1]) + "px)";
  }

  function draw() {
    point();
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(lines.program);
    gl.bindVertexArray(lineShape);
    gl.uniformMatrix4fv(lines.camera, false, camera);
    gl.uniform3fv(lines.eye, eye);
    gl.uniform2fv(lines.fog, now.fog);
    gl.uniform2f(lines.size, canvas.width, canvas.height);
    gl.uniform1f(lines.tallscreen, width < 760 ? now.low : 0);
    gl.uniform1f(lines.clear, now.clear);
    gl.drawArrays(gl.LINES, 0, lineCount);
    gl.useProgram(blocks.program);
    gl.bindVertexArray(blockShape);
    gl.uniformMatrix4fv(blocks.camera, false, camera);
    gl.uniform3fv(blocks.eye, eye);
    gl.uniform2fv(blocks.fog, now.fog);
    gl.uniform2f(blocks.size, canvas.width, canvas.height);
    gl.uniform1f(blocks.tallscreen, width < 760 ? now.low : 0);
    gl.uniform1f(blocks.clear, now.clear);
    gl.uniform1f(blocks.rows, now.rows);
    gl.uniform1f(blocks.tall, TALL);
    gl.uniform2f(blocks.span, now.from, now.to);
    gl.uniform2f(blocks.lit, now.start, now.practice);
    gl.uniform4f(blocks.pick, pick ? pick.cell : 0, pick ? pick.row : 0, pick ? 1 : 0, 0);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 30, count);

    pins.forEach(function (pin) {
      var at = pin.dataset.pin.split(","), show = pin.dataset.when.split(" ").indexOf(view) >= 0;
      put(pin, show ? project(+at[0] / CELL, +at[1], +at[2]) : null);
    });
    if (pick) {
      var i = pick.row * 140 + pick.cell;
      put(tag, project(pick.cell + 0.5, heights[i] * TALL, pick.row + 0.5));
    } else tag.hidden = true;
  }

  function seen() {
    // Only draw while the scene shows through one of the openings.
    return parts.some(function (part) {
      var r = part.getBoundingClientRect();
      return r.bottom > 0 && r.top < innerHeight;
    });
  }

  function frame(time) {
    asked = 0;
    if (!seen() || document.hidden) { last = 0; return; }
    var gap = last ? time - last : 16;
    last = time;
    // A slow computer gets a smaller picture before it gets a jerky one.
    slow = gap > 45 ? slow + (gap > 120 ? 3 : 1) : Math.max(0, slow - 1);
    if (slow > 6 && quality > 0.45) { quality *= 0.8; slow = 0; resize(); }

    if (replay) {
      wanted = Math.min(ROWS, replay.from + (time - replay.at) / 1000 * 26);
      if (wanted >= ROWS) replay = null;
      sayRows();
    }
    aim();
    var ease = calm ? 1 : 1 - Math.exp(-Math.min(gap, 100) / 170), moving = !!replay;
    EASED.forEach(function (k) {
      if (now[k] === undefined) now[k] = goal[k];
      var left = goal[k] - now[k], small = k === "from" || k === "to" ? 1 : 0.004;
      if (replay && k === "rows") now[k] = goal[k];
      else if (Math.abs(left) < small) now[k] = goal[k];
      else { now[k] += left * ease; moving = true; }
    });
    draw();
    if (moving) wake();
    else last = 0;
  }

  function wake() { if (!asked) asked = requestAnimationFrame(frame); }

  /* ---------- controls ---------- */

  function sayRows() {
    var n = Math.min(TOTAL, Math.round(wanted) * ROW);
    dialRows.value = Math.round(wanted);
    saidRows.textContent = number(n);
    dialRows.setAttribute("aria-valuetext", number(n) + " attempts");
    button.textContent = replay ? "Stop" : "Replay the attempts";
  }

  function sayTurn() {
    dialTurn.value = Math.round(turnedGoal);
    saidTurn.textContent = Math.round(turnedGoal) + "°";
    dialTurn.setAttribute("aria-valuetext", Math.round(turnedGoal) + " degrees");
  }

  function choose(found) {
    if ((found && found.cell) === (pick && pick.cell) && (found && found.row) === (pick && pick.row)) return;
    pick = found;
    if (found) {
      var i = found.row * 140 + found.cell, n = heights[i], first = found.row * ROW + 1;
      var flags = kinds[i * 3 + 2], practice = kinds[i * 3 + 1];
      tag.querySelector("b").textContent = n + (n === 1 ? " attempt" : " attempts") + (flags ? ", at the flag" : " got to " + number(found.cell * CELL) + "–" + number(found.cell * CELL + CELL - 1));
      tag.querySelector("span").textContent = "From no. " + number(first) + "–" + number(Math.min(TOTAL, first + ROW - 1)) + (practice && !flags ? ". " + practice + (practice === 1 ? " was" : " were") + " practice" : "");
    }
    wake();
  }

  function listen() {
    var drag = null, area = document.querySelector('[data-view="all"]');
    dialRows.addEventListener("input", function () { replay = null; wanted = +dialRows.value; sayRows(); wake(); });
    dialTurn.addEventListener("input", function () { turnedGoal = +dialTurn.value; sayTurn(); wake(); });
    button.addEventListener("click", function () {
      if (replay) { replay = null; wanted = Math.round(wanted); }
      else replay = { from: wanted >= ROWS ? 0 : wanted, at: performance.now() };
      sayRows();
      wake();
    });
    stage.addEventListener("pointermove", function (e) {
      if (drag) {
        turnedGoal = clamp(drag.turn - (e.clientX - drag.x) * 0.22, -60, 60);
        sayTurn();
        choose(null);
        wake();
        return;
      }
      if (e.pointerType === "touch") return;
      var r = canvas.getBoundingClientRect();
      choose(e.target.closest("[data-solid]") ? null : hit(e.clientX - r.left, e.clientY - r.top));
    });
    stage.addEventListener("pointerleave", function () { choose(null); });
    area.addEventListener("pointerdown", function (e) {
      if (e.button || e.target.closest("[data-solid]")) return;
      drag = { x: e.clientX, turn: turnedGoal };
      if (e.pointerType !== "touch") e.preventDefault();
    });
    addEventListener("pointerup", function () { drag = null; });
    addEventListener("pointercancel", function () { drag = null; });
    // On a touch screen a tap reads a stack.
    stage.addEventListener("click", function (e) {
      if (e.target.closest("[data-solid]")) return;
      var r = canvas.getBoundingClientRect();
      choose(hit(e.clientX - r.left, e.clientY - r.top));
    });
    addEventListener("scroll", function () { if (pick) choose(null); wake(); }, { passive: true });
    addEventListener("resize", function () { resize(); wake(); });
    document.addEventListener("visibilitychange", wake);
    if (calmQuery.addEventListener) calmQuery.addEventListener("change", function () { calm = calmQuery.matches; replay = calm ? null : replay; wake(); });
    canvas.addEventListener("webglcontextlost", function () { stage.classList.remove("is-live"); });
  }

  function start(data) {
    blocks = program(BOX, BOX_COLOR);
    lines = program(LINE, LINE_COLOR);
    count = data.length / 4;
    var base = new Float32Array(count);
    for (var i = 0; i < count; i++) {
      var spot = data[i * 4 + 1] * 140 + data[i * 4];
      base[i] = heights[spot]; // the kinds stand on top of each other
      heights[spot] += data[i * 4 + 2];
      kinds[spot * 3 + data[i * 4 + 3]] = data[i * 4 + 2];
    }
    blockShape = gl.createVertexArray();
    gl.bindVertexArray(blockShape);
    buffer(box());
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    buffer(data);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, false, 4, 0); gl.vertexAttribDivisor(2, 1);
    buffer(base);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(3, 1);

    // The floor: a line every 500 pixels of the level and every 5,000 attempts, and the flag.
    var l = [], k;
    for (k = 0; k <= 3000; k += 500) l.push(k / CELL, 0, -3, 0, k / CELL, 0, ROWS + 3, 0);
    for (k = 0; k <= 30000; k += 5000) l.push(-3, 0, k / ROW, 0, END + 3, 0, k / ROW, 0);
    l.push(END + 1, 0, -3, 1, END + 1, 0, ROWS + 3, 1);
    lineShape = gl.createVertexArray();
    gl.bindVertexArray(lineShape);
    buffer(new Float32Array(l));
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    lineCount = l.length / 4;

    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0.0314, 0.0392, 0.0588, 1);
    stage.classList.add("is-live");
    document.getElementById("scene-controls").hidden = false;
    resize();
    listen();
    sayRows();
    sayTurn();

    // The first time the scene comes into view, the attempts fill in. Not for people who asked for less motion.
    if (!calm && "IntersectionObserver" in window) {
      wanted = 1;
      new IntersectionObserver(function (seen, watch) {
        if (!seen[0].isIntersecting) return;
        watch.disconnect();
        replay = { from: 0, at: performance.now() };
        wake();
      }, { threshold: 0.35 }).observe(parts[0]);
    }
    wake();
  }

  function load() {
    fetch("assets/attempts.bin").then(function (r) {
      if (!r.ok) throw new Error("no data");
      return r.arrayBuffer();
    }).then(function (b) { start(new Uint8Array(b)); }).catch(function (e) {
      stage.classList.remove("is-live");
      if (window.console) console.warn("3D scene off:", e.message);
    });
  }

  // Nothing is fetched or built until the visitor is on the way down.
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (seen, watch) {
      if (seen[0].isIntersecting) { watch.disconnect(); load(); }
    }, { rootMargin: "1200px" }).observe(stage);
  } else load();
})();
