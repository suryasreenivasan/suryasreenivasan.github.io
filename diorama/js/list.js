// Works without 3D: turns js/data.js into the list of things in the workshop.
(function () {
  "use strict";
  var ORDER = ["robot", "arcade", "car", "maze", "snow", "tank", "plate", "garden", "tether", "birds", "lighthouse", "tuner"];
  var extra = window.WORKSHOP || {};
  var things = ORDER.map(function (id) {
    var mine = (window.PROJECTS || []).filter(function (p) { return p.diorama === id && p.status !== "soon"; });
    var first = mine[0] || extra[id];
    if (!first) return null;
    var links = [];
    mine.forEach(function (p, i) {
      if (p.open && p.open.href) links.push({ href: p.open.href, label: i ? p.title : p.open.label || "Open", name: p.title + ": " + (p.open.label || "Open") });
      if (!i && p.source && p.source.href) links.push({ href: p.source.href, label: "Source", name: p.title + ": source code" });
      if (!i && p.extra && p.extra.href) links.push({ href: p.extra.href, label: p.extra.label, name: p.title + ": " + p.extra.label });
    });
    return { id: id, title: first.title, hook: first.hook, links: links };
  }).filter(Boolean);
  window.WORKSHOP_THINGS = things;

  var list = document.getElementById("things");
  things.forEach(function (t) {
    var li = document.createElement("li"), h = document.createElement("h3"), p = document.createElement("p");
    h.textContent = t.title;
    p.textContent = t.hook;
    li.append(h, p);
    if (t.links.length) {
      var row = document.createElement("p");
      row.className = "things__links";
      t.links.forEach(function (l) {
        var a = document.createElement("a");
        a.href = l.href;
        a.textContent = l.label;
        a.setAttribute("aria-label", l.name);
        row.append(a);
      });
      li.append(row);
    }
    list.append(li);
  });
})();
