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

  /* ---------- trailers ---------- */

  // One shared player. Each trailer has its own address (#trailer-tetherlight),
  // so a README or a message can link straight to it.
  var TRAILER_HASH = "#trailer-";
  var player = null;
  var pageTitle = document.title;

  function buildPlayer() {
    var title = el("h2", { class: "trailer__title", id: "trailer-title" });
    var close = el("button", { class: "btn trailer__close", type: "button", text: "Close" });
    var video = el("video", { class: "trailer__video", controls: "", playsinline: "", preload: "metadata" });
    var error = el("p", { class: "trailer__error", role: "alert", hidden: "" });
    var links = el("div", { class: "trailer__links" });
    var dialog = el("dialog", { class: "trailer", "aria-labelledby": "trailer-title" }, [
      el("div", { class: "trailer__bar" }, [title, close]),
      video,
      error,
      links,
    ]);
    document.body.appendChild(dialog);

    video.addEventListener("error", function () {
      if (!video.getAttribute("src")) return;
      error.textContent = "The trailer didn't load. Check your connection and try again.";
      error.hidden = false;
    });
    close.addEventListener("click", function () { dialog.close(); });
    // A click on the dark area around the player closes it.
    dialog.addEventListener("click", function (e) {
      if (e.target === dialog) dialog.close();
    });
    dialog.addEventListener("close", function () {
      if (dialog.open) return; // already reopened with another trailer
      video.pause();
      video.removeAttribute("src");
      video.load();
      document.title = pageTitle;
      if (location.hash.indexOf(TRAILER_HASH) === 0) {
        history.replaceState(null, "", location.pathname + location.search);
      }
    });
    return { dialog: dialog, title: title, video: video, error: error, links: links };
  }

  function openTrailer(p) {
    if (!player) player = buildPlayer();
    player.title.textContent = p.title;
    player.error.hidden = true;
    player.video.poster = p.trailer.poster || "";
    player.video.src = p.trailer.src;
    player.video.setAttribute("aria-label", p.title + " trailer");
    player.links.textContent = "";
    if (p.open && p.open.href) {
      player.links.appendChild(el("a", { class: "btn btn--solid", href: p.open.href, text: p.open.label || "Open" }));
    }
    if (p.source && p.source.href) {
      player.links.appendChild(el("a", { class: "btn", href: p.source.href, text: "Source" }));
    }
    document.title = p.title + " trailer · " + (SITE.name || "");
    if (!player.dialog.open) player.dialog.showModal();
    // Browsers may refuse to start sound before a click; the play button is there either way.
    var started = player.video.play();
    if (started && started.catch) started.catch(function () {});
  }

  function syncTrailer() {
    var match = null;
    if (location.hash.indexOf(TRAILER_HASH) === 0) {
      var wanted = location.hash.slice(TRAILER_HASH.length);
      match = PROJECTS.filter(function (p) { return p.trailer && slug(p.title) === wanted; })[0];
    }
    if (match) openTrailer(match);
    else if (player && player.dialog.open) player.dialog.close();
  }

  /* ---------- projects ---------- */

  // The links under a project: open, one extra, trailer, source.
  function projectLinks(p) {
    var open = p.open || {}, source = p.source || {}, items = [];
    if (open.href) items.push(el("a", { href: open.href, text: open.label || "Open", "aria-label": (open.label || "Open") + ": " + p.title }));
    if (p.extra && p.extra.href) items.push(el("a", { href: p.extra.href, text: p.extra.label, "aria-label": p.extra.label + ": " + p.title }));
    if (p.trailer && p.trailer.src) {
      // Without <dialog> support the link simply opens the video itself.
      var canDialog = typeof HTMLDialogElement === "function";
      items.push(el("a", {
        class: "links-row__trailer",
        href: canDialog ? TRAILER_HASH + slug(p.title) : p.trailer.src,
        "aria-label": "Trailer: " + p.title + (p.trailer.seconds ? ", " + p.trailer.seconds + " seconds" : ""),
        text: "Trailer",
      }));
    }
    if (source.href) items.push(el("a", { href: source.href, text: "Source", "aria-label": "Source code: " + p.title }));
    if (p.status === "soon") items.push(el("span", { class: "soon", text: "Coming soon" }));
    return el("p", { class: "links-row" }, items);
  }

  function details(p) {
    if (!p.body) return null;
    var stats = p.stats && p.stats.length ? el("dl", { class: "stats" }, p.stats.map(function (s) {
      return el("div", null, [el("dt", { text: s.label }), el("dd", { text: s.value })]);
    })) : null;
    var tags = p.tags && p.tags.length ? el("ul", { class: "tags", "aria-label": "Built with" }, p.tags.map(function (t) {
      return el("li", { text: t });
    })) : null;
    return el("details", { class: "details" }, [
      el("summary", null, [
        el("span", { text: "Details" }),
        el("span", { class: "visually-hidden", text: " about " + p.title }),
      ]),
      el("p", { text: p.body }),
      stats,
      tags,
    ]);
  }

  function heading(p, cls) {
    var href = p.open && p.open.href;
    return el("h3", { class: cls, id: "p-" + slug(p.title) }, [
      href ? el("a", { href: href, text: p.title }) : el("span", { text: p.title }),
    ]);
  }

  // A big picture with the name on it. The link in the heading covers the whole picture.
  function buildTile(p) {
    return el("article", { class: "tile" + (p.tile.size ? " tile--" + p.tile.size : ""), "aria-labelledby": "p-" + slug(p.title) }, [
      el("div", { class: "tile__media" }, [
        el("img", { src: p.tile.src, alt: p.tile.alt || "", loading: "lazy", decoding: "async" }),
        heading(p, "tile__title"),
      ]),
      el("p", { class: "tile__hook", text: p.hook }),
      projectLinks(p),
      details(p),
    ]);
  }

  // A line in the list: name on the left, the whole picture on the right.
  function buildRow(p) {
    var img = p.image && p.image.src ? el("img", {
      src: p.image.src, alt: p.image.alt || "", loading: "lazy", decoding: "async",
      width: p.image.width || 800, height: p.image.height || 450,
    }) : null;
    return el("article", { class: "row", "aria-labelledby": "p-" + slug(p.title) }, [
      heading(p, "row__title"),
      el("div", { class: "row__text" }, [el("p", { class: "row__hook", text: p.hook }), projectLinks(p), details(p)]),
      el("div", { class: "row__media" }, [img]),
    ]);
  }

  var wall = document.getElementById("wall");
  var list = document.getElementById("list");
  if (wall && list) {
    PROJECTS.forEach(function (p) {
      if (p.tile) wall.appendChild(buildTile(p));
      else list.appendChild(buildRow(p));
    });
    document.getElementById("more").hidden = !list.children.length;
  }

  /* ---------- opening clip ---------- */

  // A silent clip. It starts by itself only for people who haven't asked for less
  // motion; everyone gets a button to play or pause it.
  var film = document.getElementById("film");
  var filmButton = document.getElementById("film-button");
  if (film && filmButton) {
    var calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    var play = function () {
      var started = film.play();
      if (started && started.catch) started.catch(function () {});
    };
    var syncFilm = function () { filmButton.textContent = film.paused ? "Play" : "Pause"; };
    film.muted = true;
    film.addEventListener("play", syncFilm);
    film.addEventListener("pause", syncFilm);
    filmButton.addEventListener("click", function () {
      if (film.paused) play();
      else film.pause();
    });
    filmButton.hidden = false;
    if (!calm.matches) play();
    if (calm.addEventListener) calm.addEventListener("change", function () { if (calm.matches) film.pause(); });
  }

  if (typeof HTMLDialogElement === "function") {
    window.addEventListener("hashchange", syncTrailer);
    syncTrailer();
  }
})();
