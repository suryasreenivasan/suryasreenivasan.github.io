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

  function trailerButton(p, short) {
    if (!p.trailer || !p.trailer.src) return null;
    // Without <dialog> support the link simply opens the video itself.
    var canDialog = typeof HTMLDialogElement === "function";
    return el("a", {
      class: "btn btn--trailer",
      href: canDialog ? TRAILER_HASH + slug(p.title) : p.trailer.src,
      "aria-label": "Watch trailer: " + p.title + (p.trailer.seconds ? ", " + p.trailer.seconds + " seconds" : ""),
      text: short ? "Trailer" : "Watch trailer",
    });
  }

  // A short silent clip with a still picture behind it. It only plays by itself
  // for people who haven't asked for less motion, and it can always be paused.
  function clip(p) {
    var video = el("video", {
      src: p.image.video, poster: p.image.src, "aria-label": p.image.alt || p.title,
      controls: "", loop: "", playsinline: "", preload: "none",
      width: p.image.width || 800, height: p.image.height || 450,
    });
    video.muted = true;
    var calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!calm.matches) {
      var started = video.play();
      if (started && started.catch) started.catch(function () {});
    }
    if (calm.addEventListener) calm.addEventListener("change", function () { if (calm.matches) video.pause(); });
    return video;
  }

  function buildCard(p, lead) {
    var soon = p.status === "soon";
    var small = !p.featured;
    var id = "p-" + slug(p.title);
    var classes = "card" + (lead ? " card--lead" : "") + (small ? " card--small" : "") + (soon ? " card--soon" : "");

    var media;
    if (p.image && p.image.video) {
      media = el("div", { class: "card__media" }, [clip(p)]);
    } else if (p.image && p.image.src) {
      media = el("div", { class: "card__media" }, [
        el("img", {
          src: p.image.src,
          alt: p.image.alt || "",
          loading: "lazy",
          decoding: "async",
          width: p.image.width || 800,
          height: p.image.height || 450,
        }),
      ]);
    } else {
      media = el("div", { class: "card__media" }, [placeholderArt(p.title)]);
    }

    var head = el("div", { class: "card__head" }, [
      el(small ? "h4" : "h3", { id: id, class: "card__title", text: p.title }),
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
      p.extra && p.extra.href ? el("a", { class: "btn", href: p.extra.href, text: p.extra.label }) : null,
      trailerButton(p, small),
      linkOrDisabled(source.href, "Source", "btn"),
    ]);

    var more = p.body
      ? el("details", { class: "more" }, [
          el("summary", null, [
            el("span", { class: "more__open", text: "Read more" }),
            el("span", { class: "more__close", text: "Show less" }),
            el("span", { class: "visually-hidden", text: " about " + p.title }),
          ]),
          el("p", { class: "card__text", text: p.body }),
          tags,
        ])
      : tags;

    var body = el("div", { class: "card__body" }, [
      head,
      el("p", { class: "card__hook", text: p.hook }),
      stats,
      more,
      actions,
    ]);

    return el("article", { class: classes, "aria-labelledby": id }, [media, body]);
  }

  var cards = document.getElementById("cards");
  var moreCards = document.getElementById("more-cards");
  if (cards && moreCards) {
    var lead = true;
    PROJECTS.forEach(function (p) {
      if (p.featured) {
        cards.appendChild(buildCard(p, lead));
        lead = false;
      } else {
        moreCards.appendChild(buildCard(p, false));
      }
    });
    document.getElementById("more-projects").hidden = !moreCards.children.length;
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

  if (typeof HTMLDialogElement === "function") {
    window.addEventListener("hashchange", syncTrailer);
    syncTrailer();
  }
})();
