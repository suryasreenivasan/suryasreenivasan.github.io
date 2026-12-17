(function () {
  "use strict";

  var SITE = window.SITE || {};
  var LINKS = window.LINKS || [];
  var PROJECTS = window.PROJECTS || [];

  /* ---------- small helpers ---------- */

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (attrs[k] === null || attrs[k] === undefined || attrs[k] === false) return;
        if (k === "text") node.textContent = attrs[k];
        else if (k === "class") node.className = attrs[k];
        else node.setAttribute(k, attrs[k]);
      });
    }
    (children || []).forEach(function (c) {
      if (c) node.appendChild(c);
    });
    return node;
  }

  function slug(s) {
    return String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }

  /* ---------- site text ---------- */

  document.querySelectorAll("[data-site]").forEach(function (node) {
    var key = node.getAttribute("data-site");
    if (SITE[key]) node.textContent = SITE[key];
  });
  if (SITE.name) document.title = SITE.name + " · projects";

  /* ---------- links ---------- */

  var linkList = document.getElementById("link-list");
  if (linkList && LINKS.length) {
    linkList.textContent = "";
    LINKS.forEach(function (l) {
      linkList.appendChild(el("li", null, [el("a", { href: l.href, rel: "me", text: l.label })]));
    });
  }

  /* ---------- project cards ---------- */

  // A drawn placeholder for cards without an image: a few bars of an
  // imaginary "progress" chart, different for each project.
  function placeholderArt(seed) {
    var h = 0;
    for (var i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
    var bars = "";
    for (var b = 0; b < 12; b++) {
      h = (h * 1103515245 + 12345) >>> 0;
      var height = 18 + (h % 60) + b * 3;
      bars += '<rect x="' + (14 + b * 22) + '" y="' + (140 - height) + '" width="14" height="' + height + '" rx="2"/>';
    }
    var wrap = el("div", { class: "card__art", "aria-hidden": "true" });
    wrap.innerHTML =
      '<svg viewBox="0 0 290 160" preserveAspectRatio="xMidYMid slice">' +
      '<g class="art__bars">' + bars + "</g>" +
      '<path class="art__base" d="M8 140H282"/></svg>' +
      '<span class="card__art-label">in progress</span>';
    return wrap;
  }

  function linkOrDisabled(href, label, cls) {
    if (href) {
      return el("a", { class: cls, href: href, text: label });
    }
    // Not available yet: a real element that keyboard users skip, with a clear label.
    return el("span", {
      class: cls + " is-disabled",
      "aria-disabled": "true",
      title: label + ": coming soon",
      text: label,
    });
  }

  function buildCard(p) {
    var soon = p.status === "soon";
    var id = "p-" + slug(p.title);
    var classes = "card" + (p.featured ? " card--featured" : "") + (soon ? " card--soon" : "");

    var media;
    if (p.image && p.image.src) {
      media = el("div", { class: "card__media" }, [
        el("img", {
          src: p.image.src,
          alt: p.image.alt || "",
          loading: p.featured ? "eager" : "lazy",
          decoding: "async",
          width: p.image.width || 800,
          height: p.image.height || 450,
        }),
      ]);
    } else {
      media = el("div", { class: "card__media" }, [placeholderArt(p.title)]);
    }

    var head = el("div", { class: "card__head" }, [
      el("h3", { id: id, class: "card__title", text: p.title }),
      soon ? el("span", { class: "badge", text: "coming soon" }) : null,
    ]);

    var stats = null;
    if (p.stats && p.stats.length) {
      stats = el(
        "dl",
        { class: "stats" },
        p.stats.map(function (s) {
          return el("div", { class: "stat" }, [
            el("dt", { text: s.label }),
            el("dd", { text: s.value }),
          ]);
        })
      );
    }

    var tags = null;
    if (p.tags && p.tags.length) {
      tags = el(
        "ul",
        { class: "tags", "aria-label": "Built with" },
        p.tags.map(function (t) {
          return el("li", { text: t });
        })
      );
    }

    var open = p.open || {};
    var source = p.source || {};
    var actions = el("div", { class: "card__actions" }, [
      linkOrDisabled(open.href, open.label || "Open", "btn btn--solid"),
      linkOrDisabled(source.href, "Source", "btn"),
      p.extra && p.extra.href ? el("a", { class: "card__extra", href: p.extra.href, text: p.extra.label }) : null,
    ]);

    var body = el("div", { class: "card__body" }, [
      head,
      el("p", { class: "card__hook", text: p.hook }),
      el("p", { class: "card__text", text: p.body }),
      stats,
      tags,
      actions,
    ]);

    return el("article", { class: classes, "aria-labelledby": id }, [media, body]);
  }

  var cards = document.getElementById("cards");
  if (cards) {
    PROJECTS.forEach(function (p) {
      cards.appendChild(buildCard(p));
    });
  }

  /* ---------- theme toggle ---------- */

  var root = document.documentElement;
  var toggle = document.querySelector(".theme-toggle");
  var media = window.matchMedia("(prefers-color-scheme: dark)");

  function currentTheme() {
    return root.dataset.theme || (media.matches ? "dark" : "light");
  }

  function syncToggle() {
    var next = currentTheme() === "dark" ? "light" : "dark";
    toggle.setAttribute("aria-label", "Switch to " + next + " theme");
  }

  if (toggle) {
    syncToggle();
    toggle.addEventListener("click", function () {
      var next = currentTheme() === "dark" ? "light" : "dark";
      root.dataset.theme = next;
      try {
        localStorage.setItem("theme", next);
      } catch (e) {}
      syncToggle();
    });
    if (media.addEventListener) media.addEventListener("change", syncToggle);
  }
})();
