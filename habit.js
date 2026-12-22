// Research page: "How a network pointed to habit", in four steps (look, find, name, test).
// Data: habit.json, made by rnn/habit_widget.py in the IGT-Modeling repository. Every chance shown is a held-out
// prediction: each pick is predicted by a fit (or a network) that never saw it. The landscape draws each deck's
// chance p as a well of depth log(4p): a deck at 25% (a plain guess) sits on the flat line, likelier decks sink
// below it, unlikelier ones rise above it. Nothing is sent anywhere.
(function () {
  var LETTERS = ["A", "B", "C", "D"], SHAPES = ["rect", "circ", "tri", "diam"];
  var W = 600, H = 230, Y0 = 92, SCALE = 62, SIG = 34, XS = [90, 230, 370, 510];
  var NS = "http://www.w3.org/2000/svg";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function depth(p) { return Math.max(-1.0, Math.min(Math.log(4), Math.log(4 * Math.max(p, 1e-4)))); }
  function surfaceY(P, x) {
    var y = Y0;
    for (var j = 0; j < 4; j++) y += depth(P[j]) * SCALE * Math.exp(-Math.pow(x - XS[j], 2) / (2 * SIG * SIG));
    return y;
  }
  function path(P) {
    var d = "M0," + surfaceY(P, 0).toFixed(1);
    for (var x = 4; x <= W; x += 4) d += " L" + x + "," + surfaceY(P, x).toFixed(1);
    return d;
  }
  function pct(v) { return Math.round(100 * v) + "%"; }
  function money(win, loss) {
    var s = "won $" + win.toLocaleString("en-US");
    if (loss < 0) s += ", lost $" + (-loss).toLocaleString("en-US");
    return s;
  }

  function build(fig, DATA) {
    var state = { step: 1, player: null, t: 2, timer: null, shown: false };
    var panels = fig.querySelectorAll(".hb-panel"), tabs = fig.querySelectorAll(".hb-tab");
    var land = fig.querySelector(".hb-land"), chart = fig.querySelector(".hb-chart");
    var landBox = fig.querySelector(".hb-landbox"), chartBox = fig.querySelector(".hb-chartbox");
    var readEl = fig.querySelector(".hb-read"), stripEl = fig.querySelector(".hb-strip");
    readEl.innerHTML = '<span class="r-t">trial <b></b></span><span class="r-p">picked <b></b></span>' +
      '<span class="r-o"></span><span class="r-c">chance of <b></b>:</span>' +
      '<span class="r-n">NOVA <b></b></span><span class="r-h">NOVA + habit <b></b></span><span class="r-w">network <b></b></span>';
    var slot = {};
    ["t", "p", "c", "n", "h", "w"].forEach(function (k) { slot[k] = readEl.querySelector(".r-" + k + " b"); });
    slot.o = readEl.querySelector(".r-o");
    var playBtn = fig.querySelector(".hb-play"), nextBtn = fig.querySelector(".hb-other"), slider = fig.querySelector(".hb-slider");
    var keyEl = fig.querySelector(".hb-landkey");

    // ---------- the landscape ----------
    var svg = el("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": "Each deck's chance drawn as a well: the deeper the well, the likelier the deck." }, land);
    var fill = el("path", { "class": "hb-fill" }, svg);
    var ghost = el("path", { "class": "hb-ghost" }, svg);
    var line = el("path", { "class": "hb-line" }, svg);
    el("line", { x1: 0, x2: W, y1: Y0, y2: Y0, "class": "hb-chance" }, svg);
    var ring = el("circle", { r: 9, "class": "hb-ring" }, svg);
    var ringLabel = el("text", { "class": "hb-small hb-ringlabel", "text-anchor": "start" }, svg);
    ringLabel.textContent = "network";
    var ball = el("circle", { r: 8, "class": "hb-ball" }, svg);
    var labels = [], probs = [];
    for (var j = 0; j < 4; j++) {
      var g = el("text", { x: XS[j], y: H - 22, "text-anchor": "middle", "class": "hb-deck" }, svg);
      g.textContent = LETTERS[j];
      labels.push(g);
      var p = el("text", { x: XS[j], y: H - 6, "text-anchor": "middle", "class": "hb-small" }, svg);
      probs.push(p);
    }

    // ---------- the strip: one square per pick, filled where the network expected it more than NOVA did ----------
    var cells = [];
    for (var t = 2; t <= 100; t++) {
      var c = document.createElement("button");
      c.type = "button"; c.className = "hb-cell"; c.setAttribute("aria-label", "trial " + t);
      (function (tt) { c.onclick = function () { stop(); show(tt); }; })(t);
      stripEl.appendChild(c); cells.push(c);
    }

    function usingHabit() { return state.step === 3; }
    function show(t) {
      var pl = state.player, i = t - 2, j = pl.c[t - 1] - 1;
      var nova = pl.nova[i].map(function (v) { return v / 1000; }), habit = pl.habit[i].map(function (v) { return v / 1000; });
      var net = pl.net[i] / 1000;
      var P = usingHabit() ? habit : nova;
      state.t = t; slider.value = t;
      line.setAttribute("d", path(P));
      line.setAttribute("class", "hb-line" + (usingHabit() ? " habit" : ""));
      fill.setAttribute("d", path(P) + " L" + W + "," + H + " L0," + H + " Z");
      ghost.setAttribute("d", usingHabit() ? path(nova) : "");
      var yb = Y0 + depth(P[j]) * SCALE;
      ball.setAttribute("cx", XS[j]); ball.setAttribute("cy", yb - 8);
      var yr = Y0 + depth(net) * SCALE;
      ring.setAttribute("cx", XS[j]); ring.setAttribute("cy", yr - 9);
      ringLabel.setAttribute("x", XS[j] + 14); ringLabel.setAttribute("y", yr - 5);
      for (var k = 0; k < 4; k++) {
        probs[k].textContent = pct(P[k]);
        labels[k].setAttribute("class", "hb-deck" + (k === j ? " on" : ""));
      }
      // Fixed slots: every trial fills the same cells, so the readout keeps one height and the strip below stays put
      slot.t.textContent = t; slot.p.textContent = LETTERS[j]; slot.c.textContent = LETTERS[j];
      slot.o.textContent = money(pl.win[t - 1], pl.loss[t - 1]);
      slot.n.textContent = pct(nova[j]); slot.h.textContent = pct(habit[j]); slot.w.textContent = pct(net);
      readEl.classList.toggle("habit", usingHabit());
      cells.forEach(function (cl, ci) { cl.classList.toggle("now", ci === i); });
    }
    function paintStrip() {
      var pl = state.player;
      cells.forEach(function (cl, i) {
        var j = pl.c[i + 1] - 1;
        var ref = usingHabit() ? pl.habit[i][j] : pl.nova[i][j];
        cl.classList.toggle("win", pl.net[i] > ref);
      });
    }
    function newPlayer() {
      var P = DATA.players, k;
      do { k = Math.floor(Math.random() * P.length); } while (P.length > 1 && P[k] === state.player);
      state.player = P[k];
      paintStrip();
      show(2);
    }
    function tick() {
      if (state.t >= 100) { stop(); return; }
      show(state.t + 1);
      state.timer = setTimeout(tick, 260);
    }
    function play() {
      if (state.t >= 100) show(2);
      playBtn.textContent = "Pause";
      if (reduce) { show(100); stop(); return; }
      tick();
    }
    function stop() { clearTimeout(state.timer); state.timer = null; playBtn.textContent = "Play"; }
    playBtn.onclick = function () { if (state.timer) stop(); else play(); };
    nextBtn.onclick = function () { stop(); newPlayer(); play(); };
    slider.oninput = function () { stop(); show(+slider.value); };

    // ---------- the chart: extra likelihood of the picks, compared with NOVA, by how often the deck was picked before ----------
    var rows = DATA.samples.replication438.by_count;
    function gainPct(r, key) { return 100 * (Math.exp(r[key + "_gain"] / r.choices) - 1); }
    function drawChart(withHabit) {
      chart.innerHTML = "";
      var CW = 600, CH = 250, L = 46, R = 10, T = 14, B = 46, lo = -4, hi = 6;
      var s = el("svg", { viewBox: "0 0 " + CW + " " + CH, role: "img",
        "aria-label": "Bars: how much likelier the picks were under the network" + (withHabit ? " and under NOVA + habit" : "") + " than under NOVA, by how many times the person had picked that deck before." }, chart);
      var y = function (v) { return T + (hi - v) / (hi - lo) * (CH - T - B); };
      for (var v = lo; v <= hi; v += 2) {
        el("line", { x1: L, x2: CW - R, y1: y(v), y2: y(v), "class": v === 0 ? "hb-zero" : "hb-grid" }, s);
        var tl = el("text", { x: L - 6, y: y(v) + 4, "text-anchor": "end", "class": "hb-small" }, s);
        tl.textContent = (v > 0 ? "+" : "") + v + "%";
      }
      var n = rows.length, slot = (CW - L - R) / n, bw = withHabit ? slot * 0.3 : slot * 0.42;
      rows.forEach(function (r, i) {
        var cx = L + slot * (i + 0.5);
        var series = [["net", "hb-bar-net"]];
        if (withHabit) series.push(["habit", "hb-bar-habit"]);
        series.forEach(function (sr, si) {
          var g = gainPct(r, sr[0]);
          var x = withHabit ? cx - bw - 2 + si * (bw + 4) : cx - bw / 2;
          var y1 = y(Math.max(g, 0)), y2 = y(Math.min(g, 0));
          var rect = el("rect", { x: x.toFixed(1), y: y1.toFixed(1), width: bw.toFixed(1), height: Math.max(1, y2 - y1).toFixed(1), "class": sr[1] }, s);
          var tt = el("title", {}, rect);
          tt.textContent = (sr[0] === "net" ? "Network" : "NOVA + habit") + ", " + r.choices.toLocaleString() + " picks: " +
            (g > 0 ? "+" : "") + g.toFixed(1) + "% (z = " + r[sr[0] + "_z"].toFixed(2) + ")";
          var vl = el("text", { x: (x + bw / 2).toFixed(1), y: (g >= 0 ? y1 - 4 : y2 + 12).toFixed(1), "text-anchor": "middle", "class": "hb-val" }, s);
          var gs = g.toFixed(1); if (gs === "-0.0") gs = "0.0";
          vl.textContent = (g > 0 && gs !== "0.0" ? "+" : "") + gs;
        });
        var xl = el("text", { x: cx, y: CH - B + 18, "text-anchor": "middle", "class": "hb-small" }, s);
        xl.textContent = r.hi >= 99 ? r.lo + "+" : r.lo + "–" + r.hi;
      });
      var xt = el("text", { x: L + (CW - L - R) / 2, y: CH - 6, "text-anchor": "middle", "class": "hb-small" }, s);
      xt.textContent = "times the person had already picked that deck";
    }

    // ---------- the steps ----------
    function go(step) {
      state.step = step;
      panels.forEach(function (p) { p.hidden = +p.dataset.step !== step; });
      tabs.forEach(function (b) { var on = +b.dataset.step === step; b.classList.toggle("on", on); b.setAttribute("aria-selected", on ? "true" : "false"); });
      landBox.hidden = !(step === 1 || step === 3);
      chartBox.hidden = !(step === 2 || step === 3);
      keyEl.innerHTML = step === 3
        ? '<span><i class="k-line"></i>NOVA + habit</span><span><i class="k-ghost"></i>NOVA</span><span><i class="k-ring"></i>network</span><span><i class="k-ball"></i>the deck picked</span><span><i class="k-chance"></i>a plain guess, 25%</span>'
        : '<span><i class="k-line"></i>NOVA</span><span><i class="k-ring"></i>network</span><span><i class="k-ball"></i>the deck picked</span><span><i class="k-chance"></i>a plain guess, 25%</span>';
      keyEl.classList.toggle("habit", step === 3);
      fig.querySelector(".hb-habitkey").hidden = step !== 3;
      fig.querySelector(".hb-nav").hidden = step === 4;
      fig.querySelector(".hb-striplabel").textContent = step === 3
        ? "Each square is one pick. Filled: the network expected it more than NOVA + habit did."
        : "Each square is one pick. Filled: the network expected it more than NOVA did.";
      if (step === 2 || step === 3) drawChart(step === 3);
      if (state.player) { paintStrip(); show(state.t); }
    }
    tabs.forEach(function (b) { b.onclick = function () { go(+b.dataset.step); }; });
    fig.querySelectorAll(".hb-next").forEach(function (b) { b.onclick = function () { go(Math.min(4, state.step + 1)); window.scrollTo({ top: fig.getBoundingClientRect().top + window.pageYOffset - 90, behavior: reduce ? "auto" : "smooth" }); }; });

    go(1);
    newPlayer();
    // Start the replay the first time the figure comes into view
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting && !state.shown) { state.shown = true; play(); io.disconnect(); } });
      }, { threshold: 0.4 });
      io.observe(land);
    }
  }

  function init() {
    var fig = document.querySelector(".hb");
    if (!fig) return;
    fetch("/habit.json").then(function (r) { return r.json(); })
      .then(function (d) { build(fig, d); })
      .catch(function () { var r = fig.querySelector(".hb-read"); if (r) r.textContent = "Could not load the data for this figure."; });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
