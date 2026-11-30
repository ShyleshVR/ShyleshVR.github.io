/* Shylesh V R — portfolio interactions. Plain JS, no dependencies. */
(function () {
  "use strict";

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(pointer: fine)").matches;
  var root = document.documentElement;

  /* ---------- Theme: drafting paper / blueprint ---------- */
  var themeBtn = $("#theme");
  function themeName() { return root.dataset.theme === "blueprint" ? "blueprint" : "paper"; }
  function syncThemeBtn() {
    var bp = themeName() === "blueprint";
    $(".theme-txt", themeBtn).textContent = bp ? "Paper" : "Blueprint";
    var meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", bp ? "#0B2A5B" : "#F5F8FD");
  }
  themeBtn.addEventListener("click", function () {
    var next = themeName() === "blueprint" ? "paper" : "blueprint";
    root.dataset.theme = next;
    try { localStorage.setItem("svr-theme", next); } catch (e) {}
    syncThemeBtn();
  });
  syncThemeBtn();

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

  /* ---------- Reveal on scroll + counters ---------- */
  var tiles = $$(".tile");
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
    tiles.forEach(function (t) { t.classList.add("reveal"); });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var t = en.target, delay = (tiles.indexOf(t) % 4) * 70;
        setTimeout(function () { t.classList.add("in"); }, delay);
        var n = $(".num", t);
        if (n) { n.textContent = "0" + (n.dataset.suffix || ""); setTimeout(function () { countUp(n); }, delay + 150); }
        io.unobserve(t);
      });
    }, { threshold: 0.15 });
    tiles.forEach(function (t) { io.observe(t); });
  }

  /* ---------- Grid glow: cells light up under the pointer ---------- */
  var glow = $("#glow"), gx = glow.getContext("2d"), cells = new Map(), glowing = false, dpr = 1;
  function sizeGlow() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    glow.width = innerWidth * dpr; glow.height = innerHeight * dpr;
    gx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  sizeGlow(); addEventListener("resize", sizeGlow);
  function glowColor() { return getComputedStyle(root).getPropertyValue("--glow").trim() || "36, 80, 166"; }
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

  if (!reduced) {
    addEventListener("pointermove", function (e) {
      lightAt(e.clientX, e.clientY);
      if (e.pointerType === "mouse" || e.pointerType === "pen") moveCross(e.clientX, e.clientY);
      else { moveCross(e.clientX, e.clientY); clearTimeout(chTimer); chTimer = setTimeout(function () { ch.classList.remove("on"); }, 700); }
    }, { passive: true });
    addEventListener("pointerdown", function (e) {
      lightAt(e.clientX, e.clientY);
      if (e.pointerType === "touch") { moveCross(e.clientX, e.clientY); clearTimeout(chTimer); chTimer = setTimeout(function () { ch.classList.remove("on"); }, 900); }
    }, { passive: true });
    document.addEventListener("mouseleave", function () { ch.classList.remove("on"); });
    addEventListener("blur", function () { ch.classList.remove("on"); });
  }

  /* ---------- Tilt tiles toward the pointer ---------- */
  if (!reduced) {
    tiles.forEach(function (t) {
      var max = t.classList.contains("play") ? 1.2 : Math.max(2, Math.min(7, 2000 / t.offsetWidth));
      function tilt(e) {
        var r = t.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
        t.style.transform = "perspective(900px) rotateX(" + (-py * max).toFixed(2) + "deg) rotateY(" + (px * max).toFixed(2) + "deg)";
      }
      function reset() { t.style.transform = ""; }
      t.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse") tilt(e); });
      t.addEventListener("pointerdown", function (e) { if (e.pointerType !== "mouse") tilt(e); });
      t.addEventListener("pointerleave", reset);
      t.addEventListener("pointerup", function (e) { if (e.pointerType !== "mouse") setTimeout(reset, 250); });
      t.addEventListener("pointercancel", reset);
    });
  }

  /* ---------- The character from the old game walks along the hero ---------- */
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
    if (heroVisible && !reduced) {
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
  function sayHi() {
    talking = 4500;
    var bw = bubble.offsetWidth || 260;
    var left = Math.max(0, Math.min(wx - 40, hero.clientWidth - bw));
    bubble.style.left = left + "px";
    bubble.classList.add("on");
    placeWalker();
  }
  walker.addEventListener("click", sayHi);
  walker.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); sayHi(); } });
  if ("IntersectionObserver" in window) new IntersectionObserver(function (en) { heroVisible = en[0].isIntersecting; }).observe(hero);
  placeWalker();
  requestAnimationFrame(function (t) { last = t; walk(t); });

  /* ======================================================================
     Break my system: a small PayFlow simulation plus the Incident Agent.
     Mirrors the real design: failures before capture are compensated,
     an unknown capture outcome is never guessed (the saga parks), and the
     agent proposes a retry under the same idempotency key for a human to approve.
     ====================================================================== */
  var NS = "http://www.w3.org/2000/svg";
  var packets = $("#packets"), statusEl = $("#status");
  var cOk = $("#c-ok"), cComp = $("#c-comp"), cPark = $("#c-park");
  var chaosBtn = $("#chaos"), agentLog = $("#agent-log"), agentState = $("#agent-state"), agentActions = $("#agent-actions");
  var stats = { ok: 0, comp: 0 }, parked = [], chaos = false, lane = Promise.resolve(), queued = 0;
  var agent = { busy: false, retryList: [] };
  var HOP = reduced ? 60 : 340;
  // On phones the merchant box is hidden and the drawing is cropped so its labels stay readable.
  var narrow = window.matchMedia("(max-width: 560px)");
  function fitDiagram() { $("#diagram").setAttribute("viewBox", narrow.matches ? "110 34 398 202" : "0 0 512 250"); }
  fitDiagram();
  if (narrow.addEventListener) narrow.addEventListener("change", fitDiagram);

  function hex() { return Math.random().toString(16).slice(2, 6); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function setStatus(t) { statusEl.textContent = t; }
  function render() { cOk.textContent = stats.ok; cComp.textContent = stats.comp; cPark.textContent = parked.length; }
  function node(id, cls, ms) {
    var n = $("#n-" + id);
    n.classList.remove("hot", "ok", "bad", "warn");
    if (cls) n.classList.add(cls);
    if (ms) setTimeout(function () {
      n.classList.remove(cls);
      if (id === "r" && chaos) n.classList.add("bad");
    }, ms);
    else if (id === "r" && chaos && !cls) n.classList.add("bad");
  }
  function travel(pathId, back, cls) {
    return new Promise(function (resolve) {
      var p = $("#e-" + pathId), L = p.getTotalLength();
      var c = document.createElementNS(NS, "circle");
      c.setAttribute("r", 5); c.setAttribute("class", "pkt " + (cls || ""));
      packets.appendChild(c);
      var start = performance.now();
      (function f(now) {
        var t = Math.min((now - start) / HOP, 1), e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        var pt = p.getPointAtLength((back ? 1 - e : e) * L);
        c.setAttribute("cx", pt.x); c.setAttribute("cy", pt.y);
        if (t < 1) requestAnimationFrame(f); else { c.remove(); resolve(); }
      })(start);
    });
  }
  function enqueue(job) {
    queued++;
    lane = lane.then(job).catch(function () {}).then(function () { queued--; });
    return lane;
  }

  function payment() {
    var id = "p_" + hex();
    return enqueue(async function () {
      var failAuth = chaos && Math.random() < 0.3;
      var noAnswer = chaos && !failAuth && Math.random() < 0.55;
      setStatus(id + ": authorizing ₹499" + (queued > 1 ? "  (" + (queued - 1) + " queued)" : ""));
      if (!narrow.matches) { node("m", "hot", 400); await travel("mg"); }
      node("g", "hot", 400); await travel("gp");
      node("p", "hot", 600); await travel("pr");
      if (failAuth) {
        node("r", "bad", 900);
        await travel("pr", true, "bad");
        node("p", "warn", 900);
        stats.comp++; render();
        setStatus(id + ": processor said 503 before capture → saga compensated, authorization reversed by key. ₹0 lost.");
        await sleep(250);
        return;
      }
      node("r", "hot", 400); await travel("pr", true);
      setStatus(id + ": authorized, capturing…");
      await travel("pr");
      if (noAnswer) {
        node("r", "bad", 1200);
        await sleep(reduced ? 50 : 450);
        node("p", "warn");
        parked.push(id); render();
        setStatus(id + ": capture got no answer. Outcome unknown, so it is never guessed: saga parked (CAPTURE_UNKNOWN).");
        if (!agent.busy) investigate();
        return;
      }
      node("r", "ok", 500); await travel("pr", true, "ok");
      await travel("pk", false, "ok"); node("k", "hot", 400);
      await travel("kl", false, "ok"); node("l", "ok", 700);
      stats.ok++; render();
      if (!parked.length) node("p", null);
      setStatus(id + ": captured and settled. Debits = credits.");
    });
  }

  $("#pay").addEventListener("click", function () { payment(); });
  $("#burst").addEventListener("click", function () { for (var i = 0; i < 5; i++) payment(); });
  chaosBtn.addEventListener("click", function () {
    chaos = !chaos;
    chaosBtn.setAttribute("aria-pressed", String(chaos));
    chaosBtn.textContent = chaos ? "Chaos: on" : "Chaos: off";
    setStatus(chaos ? "Chaos on: the card processor now drops and refuses calls." : "Chaos off: the processor is answering again.");
    $("#n-r").classList.toggle("bad", chaos);
  });

  /* ----- Incident agent (simulated replay of the real workflow) ----- */
  function line(html, cls) {
    var p = document.createElement("p");
    if (cls) p.className = cls;
    p.innerHTML = html;
    agentLog.appendChild(p);
    agentLog.scrollTop = agentLog.scrollHeight;
    return p;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function pill(text, cls) { agentState.textContent = text; agentState.className = "pill " + (cls || ""); }
  async function toolCall(sig, result, cls) {
    var l = line('<span class="tool">→ ' + sig + '</span>', "caret");
    await sleep(reduced ? 80 : 650 + Math.random() * 400);
    l.className = "";
    line(result, cls || "res");
  }
  var T = function (ms) { return sleep(reduced ? 40 : ms); };

  async function investigate() {
    agent.busy = true;
    agentActions.hidden = true;
    agentLog.innerHTML = "";
    $("#n-a").classList.add("live");
    pill("firing", "firing");
    line("<b>▲ SagaRequiresAttention</b> firing · payment-service", "err");
    await T(500);
    line("runbook SagaRequiresAttention.md · 4 possible causes", "dim");
    await T(400);
    await T(600);
    var list = parked.slice(), n = list.length;
    await toolCall("list_sagas_needing_attention()",
      n + " parked · step capture · last error CAPTURE_UNKNOWN");
    var calls = 9 + Math.floor(Math.random() * 8), lost = 3 + Math.floor(Math.random() * 4);
    await toolCall("get_dependency_status(minutes=15)",
      chaos ? "processor: " + lost + " of " + calls + " calls unanswered · circuit half_open"
            : "processor: answering now · circuit closed");
    await toolCall("get_recent_errors(workload=payment-service, minutes=15)",
      "“Saga " + esc(list[0]) + " parked: CAPTURE_UNKNOWN, no answer within the timeout”", "q");
    await T(500);
    line("diagnosis <b>processor_no_answer</b> · confidence high");
    line("evidence quoted from list_sagas_needing_attention, get_recent_errors", "dim");
    await T(400);
    line("proposal: retry every saga parked for no answer (" + n + " so far) once the processor answers. Each resumes under the same idempotency key, so no capture is made twice.");
    agent.retryList = list;
    await T(300);
    waitForHuman();
  }
  function waitForHuman() {
    pill("waiting for you", "waiting");
    line("waiting for a human to approve…", "dim caret");
    agentActions.hidden = false;
    $("#approve").focus({ preventScroll: true });
  }
  function dropCaret() { $$(".caret", agentLog).forEach(function (c) { c.classList.remove("caret"); }); }

  $("#approve").addEventListener("click", async function () {
    agentActions.hidden = true; dropCaret();
    line("✓ approved by you", "good");
    pill("acting", "firing");
    // Code, not the model, makes the retry list: every saga parked for "no answer" right now.
    var list = parked.slice();
    line("retry list: " + list.length + " saga" + (list.length === 1 ? "" : "s") + " (built by code, checked again one by one)", "dim");
    var retried = 0, skipped = 0;
    for (var i = 0; i < list.length; i++) {
      var id = list[i];
      await T(350);
      if (chaos) {
        skipped++;
        line("re-check " + esc(id) + ": still parked · processor not answering → skipped", "err");
        continue;
      }
      line("re-check " + esc(id) + ": still parked · processor answering → retry", "res");
      await enqueue(async function () {
        node("p", "hot", 500);
        await travel("pr", false, "ok"); node("r", "ok", 500);
        await travel("pr", true, "ok");
        await travel("pk", false, "ok"); node("k", "hot", 300);
        await travel("kl", false, "ok"); node("l", "ok", 600);
      });
      parked.splice(parked.indexOf(id), 1);
      stats.ok++; retried++; render();
      line(esc(id) + " captured · ledger balanced", "good");
    }
    if (skipped && !retried) {
      line(retried + " retried, " + skipped + " skipped. Nothing was forced. Switch chaos off, then approve again.", "dim");
      waitForHuman();
      return;
    }
    if (!parked.length) node("p", null);
    line("incident resolved · ₹0 lost", "good");
    pill("resolved", "resolved");
    $("#n-a").classList.remove("live");
    agent.busy = false;
    if (parked.length) { await T(1200); investigate(); }
  });

  $("#reject").addEventListener("click", async function () {
    agentActions.hidden = true; dropCaret();
    line("✗ rejected. Decision recorded; nothing was changed.", "err");
    line(parked.length + " saga" + (parked.length === 1 ? "" : "s") + " stay parked and the alert keeps firing.", "dim");
    await T(900);
    waitForHuman();
  });
})();
