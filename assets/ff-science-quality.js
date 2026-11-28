/* Flow Formula — Science page: quality badges (ff-science-quality)
   Rolls the badges upward like a drum as the section scrolls through the
   screen. Progress 0 is the section top reaching 90% of the viewport height
   (80% on mobile), 1 is the section bottom reaching 10%. The badge in the
   middle changes smoothly from the first to the last between 22% and 77%.
   Reduced motion, or the "roll" setting off, leaves a plain static list. */

(function () {
  "use strict";

  if (window.FlowFormulaScienceQuality) return;

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var desktop = window.matchMedia("(min-width: 1024px)");
  var GAP = 4;
  var SCALES = [1, 0.75, 0.62];
  var BLURS = [0, 4, 7];
  var OPACITIES = [1, 0.55, 0.3];
  var FAR = { scale: 0.7, opacity: 0, blur: 10 };
  var OFFSET_SCALES = [1, 0.75, 0.62, 0.55, 0.55];

  // Values for a whole slot distance (0, 1, 2, then everything further)
  function slotValues(n) {
    if (n > 2) return FAR;
    return { scale: SCALES[n], opacity: OPACITIES[n], blur: BLURS[n] };
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function initSection(section) {
    if (!section.classList.contains("science-quality--roll")) return;
    if (reduceMotion.matches) return;

    var viewport = section.querySelector("[data-sq-viewport]");
    var pills = Array.prototype.slice.call(section.querySelectorAll("[data-sq-pill]"));
    var count = pills.length;
    if (!viewport || count < 2) return;

    var pillH = 0;
    var centerY = 0;
    var offsets = [];
    var ticking = false;

    // Distance from the centre to a pill n slots away, as in the reference
    function measure() {
      pillH = pills[0].offsetHeight || (desktop.matches ? 93 : 68);
      centerY = viewport.offsetHeight / 2;
      offsets = [0];
      for (var n = 1; n <= count + 1; n++) {
        var cur = pillH * (OFFSET_SCALES[n - 1] || 0.7);
        var next = pillH * (OFFSET_SCALES[n] || 0.7);
        offsets[n] = offsets[n - 1] + cur / 2 + GAP + next / 2;
      }
    }

    function progress() {
      var rect = section.getBoundingClientRect();
      var vh = window.innerHeight;
      var start = vh * (desktop.matches ? 0.9 : 0.8);
      var total = start - vh * 0.1 + rect.height;
      return total > 0 ? (start - rect.top) / total : 0;
    }

    function render() {
      ticking = false;
      // Removed by the theme editor: let go of the page listeners
      if (!section.isConnected) {
        stop();
        return;
      }
      var p = progress();
      var t = Math.min(Math.max((p - 0.22) / (0.77 - 0.22), 0), 1);
      var current = t * (count - 1);

      pills.forEach(function (pill, i) {
        var d = i - current;
        var abs = Math.abs(d);
        var lo = Math.floor(abs);
        var f = abs - lo;
        var a = slotValues(lo);
        var b = slotValues(lo + 1);
        var offset = lerp(offsets[Math.min(lo, offsets.length - 1)], offsets[Math.min(lo + 1, offsets.length - 1)], f);
        var y = centerY + (d < 0 ? -offset : offset);
        pill.style.transform =
          "translate(-50%, -50%) translateY(" + y.toFixed(2) + "px) scale(" + lerp(a.scale, b.scale, f).toFixed(3) + ")";
        pill.style.opacity = lerp(a.opacity, b.opacity, f).toFixed(3);
        pill.style.filter = "blur(" + lerp(a.blur, b.blur, f).toFixed(2) + "px)";
      });
    }

    function request() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(render);
    }

    function onResize() {
      measure();
      request();
    }

    function stop() {
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", onResize);
      section.classList.remove("is-rolling");
      pills.forEach(function (pill) {
        pill.style.transform = pill.style.opacity = pill.style.filter = "";
      });
    }

    section.classList.add("is-rolling");
    measure();
    render();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", onResize);

    // If the visitor switches to reduced motion mid-visit, fall back to the list
    var onMotionChange = function () {
      if (reduceMotion.matches) stop();
    };
    if (reduceMotion.addEventListener) reduceMotion.addEventListener("change", onMotionChange);
  }

  function init(scope) {
    Array.prototype.forEach.call(scope.querySelectorAll("[data-ff-science-quality]"), function (section) {
      if (section.ffScienceQualityReady) return;
      section.ffScienceQualityReady = true;
      initSection(section);
    });
  }

  window.FlowFormulaScienceQuality = { init: init };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      init(document);
    });
  } else {
    init(document);
  }

  // Theme editor re-renders a section in place when its settings change
  document.addEventListener("shopify:section:load", function (event) {
    init(event.target);
  });
})();
