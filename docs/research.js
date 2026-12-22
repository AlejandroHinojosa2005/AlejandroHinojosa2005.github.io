// The research pages (research/*.html): the row of links under the title stays at the top while you scroll, and the
// section being read is marked in it. Without this script the links still work; they just are not marked.
(function () {
  var bar = document.querySelector(".jump");
  if (!bar) return;
  // (Quarto turns "#part" links into full addresses as the page loads, so this looks at each link's own hash)
  var links = [].filter.call(bar.querySelectorAll("a"), function (a) { return a.hash && a.pathname === location.pathname; });
  var spots = links.map(function (a) { return document.getElementById(decodeURIComponent(a.hash.slice(1))); });
  var waiting = false, now = null;

  // The bar sits just under the menu bar, whose height changes with the screen
  function measure() {
    var h = document.getElementById("quarto-header");
    document.documentElement.style.setProperty("--menu", (h ? h.offsetHeight : 0) + "px");
    document.documentElement.style.setProperty("--jump", bar.offsetHeight + "px");
  }
  function mark() {
    waiting = false;
    var line = bar.getBoundingClientRect().bottom + 40, on = null;
    spots.forEach(function (s, i) { if (s && s.getBoundingClientRect().top <= line) on = links[i]; });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 120) on = links[links.length - 1];
    if (on === now) return;
    links.forEach(function (a) { a.classList.toggle("on", a === on); if (a === on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
    now = on;
    var row = bar.querySelector("p") || bar;                      // on a phone the row scrolls sideways to the marked link
    if (on && row.scrollWidth > row.clientWidth) row.scrollLeft = on.offsetLeft - row.offsetLeft - 60;
  }
  function soon() { if (!waiting) { waiting = true; requestAnimationFrame(mark); } }
  measure(); mark();
  window.addEventListener("resize", function () { measure(); soon(); });
  window.addEventListener("scroll", soon, { passive: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
})();
