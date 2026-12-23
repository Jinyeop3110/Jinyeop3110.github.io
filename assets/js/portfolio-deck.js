/* ══════════════════════════════════════════════════════
   Portfolio deck runtime
   ──────────────────────────────────────────────────────
   - scales the fixed 1280x720 stage to the viewport
   - arrow / space / j k navigation, Home / End
   - section tabs built from each slide's data-section
   - g = grid overview, f = fullscreen, p = print
   - deep links via #<slide id> or #s<index>
   ══════════════════════════════════════════════════════ */
(function () {
  "use strict";

  var W = 1280, H = 720;
  var stage = document.querySelector(".stage");
  var viewport = document.querySelector(".viewport");
  var slides = Array.prototype.slice.call(document.querySelectorAll(".slide"));
  if (!stage || !slides.length) return;

  var bar = document.querySelector(".deckbar");
  var tabsEl = bar && bar.querySelector(".tabs");
  var countEl = bar && bar.querySelector(".count");
  var progEl = document.querySelector(".progress");
  var gridBtn = bar && bar.querySelector('[data-act="grid"]');

  var i = 0;
  var sections = [];

  /* ── Sections (one tab per data-section, first slide wins) ── */
  slides.forEach(function (s, n) {
    var name = s.getAttribute("data-section");
    if (!name) return;
    if (!sections.length || sections[sections.length - 1].name !== name) {
      sections.push({ name: name, at: n, pile: s.getAttribute("data-pile") || "0" });
    }
  });

  if (tabsEl) {
    sections.forEach(function (sec) {
      var b = document.createElement("button");
      b.className = "tab";
      b.type = "button";
      b.textContent = sec.name;
      b.style.setProperty("--tab-c", pileColor(sec.pile));
      b.addEventListener("click", function () { go(sec.at); });
      tabsEl.appendChild(b);
      sec.el = b;
    });
  }

  function pileColor(p) {
    var v = getComputedStyle(document.documentElement).getPropertyValue("--pile-" + p);
    return (v && v.trim()) || "#111";
  }

  /* ── Scale the stage ── */
  function fit() {
    if (document.body.classList.contains("grid")) { stage.style.transform = ""; return; }
    var pad = 28;
    var aw = viewport.clientWidth - pad * 2;
    var ah = viewport.clientHeight - pad * 2;
    var k = Math.min(aw / W, ah / H);
    stage.style.transform = "scale(" + k + ")";
  }

  /* ── Navigate ── */
  function go(n, quiet) {
    i = Math.max(0, Math.min(slides.length - 1, n));
    slides.forEach(function (s, k) { s.classList.toggle("on", k === i); });

    var pile = slides[i].getAttribute("data-pile") || "0";
    var c = pileColor(pile);
    if (progEl) {
      progEl.style.width = ((i + 1) / slides.length * 100) + "%";
      progEl.style.setProperty("--prog-c", c);
    }
    if (countEl) countEl.textContent = (i + 1) + " / " + slides.length;

    var cur = null;
    sections.forEach(function (sec) { if (sec.at <= i) cur = sec; });
    sections.forEach(function (sec) {
      if (!sec.el) return;
      var on = sec === cur;
      sec.el.classList.toggle("on", on);
      if (on && sec.el.scrollIntoView) {
        sec.el.scrollIntoView({ block: "nearest", inline: "nearest" });
      }
    });

    if (!quiet) {
      var id = slides[i].id;
      var hash = "#" + (id || ("s" + (i + 1)));
      if (location.hash !== hash) history.replaceState(null, "", hash);
    }
    if (document.body.classList.contains("grid")) {
      slides[i].scrollIntoView({ block: "center", behavior: "smooth" });
    }
  }

  var next = function () { go(i + 1); };
  var prev = function () { go(i - 1); };

  /* ── Grid overview ── */
  function toggleGrid(force) {
    var on = typeof force === "boolean" ? force : !document.body.classList.contains("grid");
    document.body.classList.toggle("grid", on);
    if (gridBtn) gridBtn.textContent = on ? "Slides" : "Overview";
    fit();
    if (on) slides[i].scrollIntoView({ block: "center" });
  }

  slides.forEach(function (s, n) {
    s.addEventListener("click", function () {
      if (document.body.classList.contains("grid")) { go(n); toggleGrid(false); }
    });
  });

  /* ── Click zones (slide mode only) ── */
  document.querySelectorAll(".navzone").forEach(function (z) {
    z.addEventListener("click", function (e) {
      e.stopPropagation();
      if (document.body.classList.contains("grid")) return;
      z.classList.contains("prev") ? prev() : next();
    });
  });

  /* ── Toolbar ── */
  if (bar) {
    bar.addEventListener("click", function (e) {
      var b = e.target.closest("[data-act]");
      if (!b) return;
      var a = b.getAttribute("data-act");
      if (a === "grid") toggleGrid();
      else if (a === "next") next();
      else if (a === "prev") prev();
      else if (a === "full") {
        if (document.fullscreenElement) document.exitFullscreen();
        else document.documentElement.requestFullscreen();
      } else if (a === "print") window.print();
    });
  }

  /* ── Keyboard ── */
  document.addEventListener("keydown", function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var t = e.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;

    switch (e.key) {
      case "ArrowRight": case "ArrowDown": case "PageDown": case " ": case "j":
        e.preventDefault(); next(); break;
      case "ArrowLeft": case "ArrowUp": case "PageUp": case "k":
        e.preventDefault(); prev(); break;
      case "Home": e.preventDefault(); go(0); break;
      case "End": e.preventDefault(); go(slides.length - 1); break;
      case "g": case "Escape": e.preventDefault(); toggleGrid(e.key === "g" ? undefined : false); break;
      case "f": e.preventDefault();
        if (document.fullscreenElement) document.exitFullscreen();
        else document.documentElement.requestFullscreen();
        break;
      case "p": e.preventDefault(); window.print(); break;
    }
  });

  /* ── Touch swipe ── */
  var tx = null, ty = null;
  document.addEventListener("touchstart", function (e) {
    if (e.touches.length !== 1) return;
    tx = e.touches[0].clientX; ty = e.touches[0].clientY;
  }, { passive: true });
  document.addEventListener("touchend", function (e) {
    if (tx === null || document.body.classList.contains("grid")) { tx = null; return; }
    var dx = e.changedTouches[0].clientX - tx;
    var dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) dx < 0 ? next() : prev();
    tx = null;
  }, { passive: true });

  /* ── Start ── */
  function fromHash() {
    var h = decodeURIComponent(location.hash.replace(/^#/, ""));
    if (!h) return 0;
    var byId = slides.findIndex(function (s) { return s.id === h; });
    if (byId >= 0) return byId;
    var m = h.match(/^s(\d+)$/);
    if (m) return parseInt(m[1], 10) - 1;
    return 0;
  }

  window.addEventListener("resize", fit);
  window.addEventListener("hashchange", function () { go(fromHash(), true); });
  fit();
  go(fromHash(), true);
})();
