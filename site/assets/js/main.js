/* Shylesh V R — hanging bento, zoom-to-page, exploded view and small delights.
   Plain JS, no dependencies. The playground simulation lives in sim.js. */
(function () {
  "use strict";

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(pointer: fine)").matches;
  var root = document.documentElement;
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  console.log(
    "%c SVR %c Hello, fellow engineer. Hand-written HTML, CSS and JS, no framework.\n" +
    "Source: https://github.com/ShyleshVR/ShyleshVR.github.io · say hi: shyleshvr13012004@gmail.com",
    "background:#8EC5FF;color:#062048;font-weight:bold;border-radius:3px;padding:2px 4px",
    "color:#2450A6"
  );

  /* ---------- Theme: blueprint (default) / drafting paper ---------- */
  var themeBtn = $("#theme");
  function isBlueprint() { return root.dataset.theme === "blueprint"; }
  function syncTheme() {
    $(".theme-txt", themeBtn).textContent = isBlueprint() ? "Paper" : "Blueprint";
    var meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", isBlueprint() ? "#0A2654" : "#F5F8FD");
  }
  themeBtn.addEventListener("click", function () {
    root.dataset.theme = isBlueprint() ? "paper" : "blueprint";
    try { localStorage.setItem("svr-theme", root.dataset.theme); } catch (e) {}
    syncTheme();
  });
  syncTheme();

  /* ---------- Chennai clock ---------- */
  var clock = $("#clock");
  function tick() {
    try {
      clock.textContent = "Chennai · " + new Date().toLocaleTimeString("en-IN", {
        timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit"
      }) + " IST";
    } catch (e) { clock.textContent = "Chennai · IST"; }
  }
  tick(); setInterval(tick, 20000);

  /* ---------- Counters ---------- */
  function countUp(el) {
    var to = +el.dataset.to, suffix = el.dataset.suffix || "";
    if (reduced) { el.textContent = to + suffix; return; }
    var start = performance.now(), dur = 1400;
    (function step(now) {
      var p = Math.min((now - start) / dur, 1), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(to * e) + suffix;
      if (p < 1) requestAnimationFrame(step);
    })(start);
  }
  if ("IntersectionObserver" in window && !reduced) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var n = en.target;
        n.textContent = "0" + (n.dataset.suffix || "");
        setTimeout(function () { countUp(n); }, 500);
        cio.unobserve(n);
      });
    }, { threshold: 0.4 });
    $$(".num").forEach(function (n) { cio.observe(n); });
  }

  /* ---------- Grid glow ---------- */
  var glow = $("#glow"), gx = glow.getContext("2d"), cells = new Map(), glowing = false;
  function sizeGlow() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    glow.width = innerWidth * dpr; glow.height = innerHeight * dpr;
    gx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  sizeGlow(); addEventListener("resize", sizeGlow);
  function glowColor() { return getComputedStyle(root).getPropertyValue("--glow").trim() || "142, 197, 255"; }
  var gc = glowColor();
  new MutationObserver(function () { gc = glowColor(); }).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  function lightAt(x, y) {
    var cx = Math.floor(x / 20), cy = Math.floor(y / 20);
    for (var dx = -1; dx <= 1; dx++) for (var dy = -1; dy <= 1; dy++) {
      var k = (cx + dx) + "," + (cy + dy), v = dx === 0 && dy === 0 ? 1 : 0.4;
      if ((cells.get(k) || 0) < v) cells.set(k, v);
    }
    if (!glowing) { glowing = true; requestAnimationFrame(drawGlow); }
  }
  function drawGlow() {
    gx.clearRect(0, 0, innerWidth, innerHeight);
    cells.forEach(function (a, k) {
      var p = k.split(","), i = +p[0], j = +p[1];
      gx.fillStyle = "rgba(" + gc + "," + (a * 0.22).toFixed(3) + ")";
      gx.fillRect(i * 20 + 1, j * 20 + 1, 19, 19);
      var na = a - 0.025;
      if (na <= 0) cells.delete(k); else cells.set(k, na);
    });
    if (cells.size) requestAnimationFrame(drawGlow); else glowing = false;
  }

  /* ---------- Drafting crosshair ---------- */
  var ch = $("#crosshair"), chH = $(".ch-h", ch), chV = $(".ch-v", ch), chXY = $(".ch-xy", ch), chTimer;
  function moveCross(x, y) {
    chH.style.transform = "translateY(" + y + "px)";
    chV.style.transform = "translateX(" + x + "px)";
    var lx = x + 12, ly = y + 12;
    if (lx > innerWidth - 110) lx = x - 104;
    if (ly > innerHeight - 30) ly = y - 28;
    chXY.style.transform = "translate(" + lx + "px," + ly + "px)";
    chXY.textContent = "x " + Math.round(x + scrollX) + "  y " + Math.round(y + scrollY);
    ch.classList.add("on");
  }

  /* ---------- Pointer state shared by glow, crosshair and the hanging stage ---------- */
  var ptx = 0, pty = 0;
  if (!reduced) {
    addEventListener("pointermove", function (e) {
      lightAt(e.clientX, e.clientY);
      moveCross(e.clientX, e.clientY);
      if (e.pointerType !== "mouse") { clearTimeout(chTimer); chTimer = setTimeout(function () { ch.classList.remove("on"); }, 700); }
      if (e.pointerType === "mouse") { ptx = e.clientX / innerWidth - 0.5; pty = e.clientY / innerHeight - 0.5; }
    }, { passive: true });
    addEventListener("pointerdown", function (e) {
      lightAt(e.clientX, e.clientY);
      if (e.pointerType !== "mouse") { moveCross(e.clientX, e.clientY); clearTimeout(chTimer); chTimer = setTimeout(function () { ch.classList.remove("on"); }, 900); }
    }, { passive: true });
    document.addEventListener("mouseleave", function () { ch.classList.remove("on"); ptx = pty = 0; });
    addEventListener("blur", function () { ch.classList.remove("on"); });
  }

  /* ======================================================================
     The hanging bento: tiles float at different depths, the whole stage
     tilts toward the pointer and swings when you scroll.
     ====================================================================== */
  var space = $("#space"), stage = $("#stage"), tiles = $$(".hang");
  // On phones the 3D is much shallower, so near tiles never grow past the screen edges.
  var phone = window.matchMedia("(max-width: 640px)");
  var tune = {};
  function retune() {
    tune = phone.matches
      ? { depth: 0.2, float: 4, lift: 0, baseX: 4, baseY: 0, swayY: 1.5, swing: 5, wobble: 0.4 }
      : { depth: 0.85, float: 16, lift: 70, baseX: 6, baseY: -4, swayY: 6, swing: 10, wobble: 1 };
  }
  retune();
  if (phone.addEventListener) phone.addEventListener("change", retune);
  var st = tiles.map(function (el, i) {
    var s = { el: el, depth: +(el.dataset.depth || 60), ph: i * 1.7, hover: 0, hoverT: 0, enter: reduced ? 1 : 0 };
    el.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") s.hoverT = 1; });
    el.addEventListener("pointerleave", function () { s.hoverT = 0; });
    el.addEventListener("focus", function () { s.hoverT = 1; });
    el.addEventListener("blur", function () { s.hoverT = 0; });
    return s;
  });
  var rx = 6, ry = -4, swing = 0, lastY = scrollY, spaceTop = 0, paused = false, t0 = performance.now();
  function measure() { spaceTop = space.getBoundingClientRect().top + scrollY; }
  measure(); addEventListener("resize", measure); addEventListener("load", measure);
  function easeOutBack(x) { var c1 = 1.4, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }

  function frame(now) {
    requestAnimationFrame(frame);
    if (paused || document.hidden || reduced) return;
    var t = (now - t0) / 1000;

    // scroll swing: the tiles lag behind the scroll like things on wires
    var v = scrollY - lastY; lastY = scrollY;
    swing += (clamp(v * 0.35, -tune.swing, tune.swing) - swing) * 0.1;

    var tRY = tune.baseY + (finePointer ? ptx * 22 : Math.sin(t * 0.45) * tune.swayY);
    var tRX = tune.baseX - (finePointer ? pty * 15 : 0) + swing;
    rx += (tRX - rx) * 0.07; ry += (tRY - ry) * 0.07;
    stage.style.transform = "rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg)";
    space.style.perspectiveOrigin = "50% " + Math.round(scrollY + innerHeight / 2 - spaceTop) + "px";

    for (var i = 0; i < st.length; i++) {
      var s = st[i];
      if (s.enter < 1) s.enter = clamp((t - 0.15 - i * 0.07) / 0.9, 0, 1);
      s.hover += (s.hoverT - s.hover) * 0.12;
      var ent = easeOutBack(s.enter);
      var z = -900 + (s.depth * tune.depth + Math.sin(t * 0.9 + s.ph) * tune.float + s.hover * tune.lift + 900) * ent;
      var wob = (1 - s.hover) * tune.wobble;
      var rzz = Math.sin(t * 0.6 + s.ph) * 0.9 * wob;
      var rxx = Math.cos(t * 0.7 + s.ph) * 2.2 * wob;
      s.el.style.transform = "translateZ(" + z.toFixed(1) + "px) rotateX(" + rxx.toFixed(2) + "deg) rotateZ(" + rzz.toFixed(2) + "deg)";
      s.el.style.opacity = s.enter < 1 ? Math.min(1, s.enter * 1.6).toFixed(2) : "";
      s.el.style.setProperty("--lift", Math.max(10, z).toFixed(0));
    }
  }
  requestAnimationFrame(frame);

  /* ======================================================================
     Zoom a tile into a near-full page, and back.
     ====================================================================== */
  var sheet = $("#sheet"), scroller = $("#sheet-scroll"), crumb = $("#crumb"), backBtn = $("#back");
  var current = null, fromTile = null, pushed = false, busy = false;
  var DUR = reduced ? 0 : 560;

  function targetRect() {
    var vw = document.documentElement.clientWidth, vh = window.visualViewport ? visualViewport.height : innerHeight;
    var m = vw < 640 ? 8 : 18, w = Math.min(vw - 2 * m, 1160);
    return { l: (vw - w) / 2, t: m, w: w, h: vh - 2 * m };
  }
  function place(r, radius) {
    sheet.style.left = r.l + "px"; sheet.style.top = r.t + "px";
    sheet.style.width = r.w + "px"; sheet.style.height = r.h + "px";
    if (radius != null) sheet.style.borderRadius = radius + "px";
  }
  function rectOf(el) {
    var r = el.getBoundingClientRect();
    if (r.width < 2 || r.bottom < 0 || r.top > innerHeight) {
      return { l: innerWidth / 2 - 40, t: innerHeight / 2 - 30, w: 80, h: 60 };
    }
    return { l: r.left, t: r.top, w: r.width, h: r.height };
  }
  function showPage(name, anchor) {
    $$(".page", sheet).forEach(function (p) { p.hidden = p.id !== "page-" + name; });
    var page = $("#page-" + name);
    crumb.textContent = page.dataset.crumb || name;
    scroller.scrollTop = 0;
    current = name;
    if (name === "payflow") exploded.update();
    if (anchor) {
      var a = $("#" + anchor);
      if (a) setTimeout(function () { scroller.scrollTo({ top: a.offsetTop - 30, behavior: reduced ? "auto" : "smooth" }); }, DUR + 80);
    }
  }

  function open(name, tile, anchor, viaHistory) {
    if (!$("#page-" + name) || busy) return;
    if (current) { // already on a page: switch in place
      showPage(name, anchor);
      if (!viaHistory) { history.pushState({ page: name }, "", "#" + name); pushed = true; }
      return;
    }
    busy = true;
    fromTile = tile || $('.hang[data-open="' + name + '"]');
    var from = fromTile ? rectOf(fromTile) : targetRect();
    showPage(name, anchor);
    sheet.hidden = false;
    scroller.scrollTop = 0;
    sheet.classList.remove("anim", "ready");
    place(from, 16);
    void sheet.offsetWidth;
    sheet.classList.add("anim");
    place(targetRect(), 18);
    paused = true;
    space.classList.add("away");
    if (fromTile) fromTile.classList.add("picked");
    document.body.classList.add("locked");
    space.setAttribute("aria-hidden", "true");
    if (!viaHistory) { history.pushState({ page: name }, "", "#" + name); pushed = true; }
    setTimeout(function () {
      sheet.classList.add("ready");
      sheet.classList.remove("anim");
      backBtn.focus({ preventScroll: true });
      busy = false;
      if (name === "payflow") exploded.update();
    }, DUR * 0.7);
  }

  function close() {
    if (!current || busy) return;
    busy = true;
    sheet.classList.remove("ready");
    space.classList.remove("away");
    var tile = fromTile;
    setTimeout(function () {
      sheet.classList.add("anim");
      place(tile ? rectOf(tile) : targetRect(), 16);
      setTimeout(function () {
        sheet.hidden = true;
        sheet.classList.remove("anim");
        space.removeAttribute("aria-hidden");
        if (tile) { tile.classList.remove("picked"); tile.focus({ preventScroll: true }); }
        document.body.classList.remove("locked");
        current = null; fromTile = null; paused = false; busy = false;
      }, DUR);
    }, reduced ? 0 : 140);
  }

  function requestClose() {
    if (pushed) history.back();           // popstate does the closing
    else { history.replaceState(null, "", location.pathname + location.search); close(); }
  }

  addEventListener("popstate", function () {
    var name = location.hash.slice(1);
    if (name && $("#page-" + name)) { if (current !== name) open(name, null, null, true); }
    else { pushed = false; close(); }
  });

  // Tiles: click or Enter/Space opens; links and the little character inside keep working
  tiles.forEach(function (el) {
    el.addEventListener("click", function (e) {
      if (e.target.closest("a, .walker, .bubble, button")) return;
      open(el.dataset.open, el, el.dataset.anchor);
    });
    el.addEventListener("keydown", function (e) {
      if (e.target !== el) return;
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(el.dataset.open, el, el.dataset.anchor); }
    });
  });
  $$("[data-nav]").forEach(function (a) {
    a.addEventListener("click", function (e) { e.preventDefault(); open(a.dataset.nav); });
  });
  $$("[data-goto]").forEach(function (b) {
    b.addEventListener("click", function () { open(b.dataset.goto); });
  });
  $("[data-home]").addEventListener("click", function (e) { e.preventDefault(); if (current) requestClose(); else scrollTo({ top: 0 }); });
  backBtn.addEventListener("click", requestClose);
  addEventListener("keydown", function (e) {
    if (!current) return;
    if (e.key === "Escape") { requestClose(); return; }
    // keyboard scrolling for the page, even when focus sits on the Back button
    if (scroller.contains(document.activeElement) && document.activeElement !== scroller) return;
    var h = scroller.clientHeight, by = { PageDown: h * 0.9, PageUp: -h * 0.9, ArrowDown: 60, ArrowUp: -60, " ": h * 0.9 }[e.key];
    if (e.key === "Home") by = -scroller.scrollTop;
    if (e.key === "End") by = scroller.scrollHeight;
    if (by == null || (e.key === " " && document.activeElement.tagName === "BUTTON")) return;
    e.preventDefault();
    scroller.scrollBy({ top: by, behavior: reduced ? "auto" : "smooth" });
  });
  addEventListener("resize", function () { if (current && !busy) place(targetRect()); });

  /* ======================================================================
     Exploded view on the PayFlow page: scrolling pulls the layers apart,
     and the chapter you're reading lights up its layer.
     ====================================================================== */
  var exploded = (function () {
    var box = $("#explode"), stack = $("#ex-stack"), cap = $("#ex-caption");
    var plates = $$(".plate", stack), chapters = $$(".chapter", box);
    var names = ["ledger", "kafka + outbox", "payment", "gateway", "incident agent"];
    var mobile = window.matchMedia("(max-width: 640px)");
    var e = 0, eT = 0, active = null, raf = 0;

    function compute() {
      var cr = scroller.getBoundingClientRect(), vh = scroller.clientHeight;
      if (!vh || sheet.hidden) return false;        // not laid out yet
      var top = box.getBoundingClientRect().top - cr.top;
      eT = clamp((vh * 0.7 - top) / (vh * 0.8), 0, 1);
      var zone = mobile.matches ? 250 + (vh - 250) / 2 : vh / 2, best = null, bd = Infinity;
      chapters.forEach(function (c) {
        var r = c.getBoundingClientRect(), mid = r.top - cr.top + r.height / 2, d = Math.abs(mid - zone);
        if (d < bd) { bd = d; best = c; }
      });
      active = bd < vh * 0.42 ? best : null;
      return true;
    }
    function render() {
      e += (eT - e) * (reduced ? 1 : 0.14);
      var gap = 10 + e * (mobile.matches ? 36 : 74);
      var layer = active ? +active.dataset.layer : null;
      stack.style.setProperty("--gap", gap.toFixed(1) + "px");
      stack.style.setProperty("--pk", e > 0.35 ? "1" : "0");
      stack.style.transform = "rotateX(" + (58 - e * 6).toFixed(1) + "deg) rotateZ(" + (-38 + e * 14).toFixed(1) + "deg)";
      stack.classList.toggle("focus", layer !== null && layer >= 0);
      plates.forEach(function (p, i) {
        var on = layer === i;
        p.classList.toggle("on", on);
        p.style.transform = "translateZ(" + (i * gap + (on ? 26 : 0)).toFixed(1) + "px)";
      });
      chapters.forEach(function (c) { c.classList.toggle("on", c === active); });
      cap.textContent = e < 0.06 ? "assembled · scroll to pull it apart"
        : layer === null ? "five layers, one payment"
        : layer < 0 ? "every layer, under load"
        : "layer " + (layer === 4 ? 5 : 4 - layer) + " of 5 · " + names[layer];
      if (Math.abs(eT - e) > 0.002) raf = requestAnimationFrame(render); else raf = 0;
    }
    function update() {
      if (current !== "payflow") return;
      if (!compute()) return;
      if (!isFinite(e)) e = 0;
      if (!raf) raf = requestAnimationFrame(render);
    }
    scroller.addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    return { update: update };
  })();

  /* ---------- Open a page straight from the address, e.g. /#payflow ---------- */
  var initial = location.hash.slice(1);
  if (initial && $("#page-" + initial)) {
    history.replaceState({ page: initial }, "", "#" + initial);
    setTimeout(function () { open(initial, null, null, true); }, 300);
  }

  /* ---------- The character from the old game walks along the hero tile ---------- */
  var walker = $("#walker"), bubble = $("#bubble"), hero = $(".t-hero");
  var wx = 24, wdir = 1, wframe = 0, talking = 0, heroVisible = true, last = 0;
  function placeWalker() {
    var f = talking > 0 ? 0 : Math.floor(wframe) % 4;
    walker.style.left = wx + "px";
    walker.style.backgroundPosition = (-f * 16) + "px 0";
    walker.style.transform = wdir > 0 ? "scale(3)" : "translateX(48px) scale(-3, 3)";
  }
  function walk(now) {
    var dt = Math.min(now - last, 50); last = now;
    if (heroVisible && !reduced && !paused) {
      if (talking > 0) { talking -= dt; if (talking <= 0) bubble.classList.remove("on"); }
      else {
        var maxX = hero.clientWidth - 72;
        wx += wdir * dt * 0.045;
        if (wx > maxX) { wx = maxX; wdir = -1; }
        if (wx < 16) { wx = 16; wdir = 1; }
        wframe += dt * 0.008;
      }
      placeWalker();
    }
    requestAnimationFrame(walk);
  }
  function sayHi(e) {
    if (e) e.stopPropagation();
    talking = 4500;
    var bw = bubble.offsetWidth || 260;
    bubble.style.left = Math.max(0, Math.min(wx - 40, hero.clientWidth - bw)) + "px";
    bubble.classList.add("on");
    placeWalker();
  }
  walker.addEventListener("click", sayHi);
  walker.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); sayHi(e); } });
  if ("IntersectionObserver" in window) new IntersectionObserver(function (en) { heroVisible = en[0].isIntersecting; }).observe(hero);
  placeWalker();
  requestAnimationFrame(function (t) { last = t; walk(t); });
})();
