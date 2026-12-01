/* Break my system: the playground simulation and the incident agent replay. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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
  var narrow = window.matchMedia("(max-width: 640px)");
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
