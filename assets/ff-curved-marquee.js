/* Curved marquee: draws the S-shaped band and scrolls the text along it. */
(function () {
  if (window.ffCurvedMarquee) return;
  window.ffCurvedMarquee = true;

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  var mobile = window.matchMedia("(max-width: 767px)");
  var BLEED = 60; // the path runs past both edges so letters don't pop in and out
  var STEPS = 80;

  function init(root) {
    if (root.ffStop) return;
    var data = root.dataset;
    var line = root.querySelector("[data-line]");
    var band = root.querySelector("[data-band-path]");
    var below = root.querySelector("[data-below]");
    var measure = root.querySelector("[data-measure]");
    var textPath = root.querySelector("[data-text-path]");
    var unit = data.text.trim() + " \u2022 ";
    var unitWidth = 0;
    var offset = 0;
    var last = 0;
    var frame = null;
    var visible = false;

    function draw() {
      var width = root.clientWidth;
      if (!width) return;
      var small = mobile.matches;
      var curve = Number(small ? data.curveMobile : data.curve);
      var half = Number(small ? data.bandMobile : data.band);
      var height = (curve + half) * 2;

      function points(shift) {
        var list = [];
        for (var i = 0; i <= STEPS; i++) {
          var x = -BLEED + ((width + BLEED * 2) * i) / STEPS;
          var y = height / 2 + Math.sin((x / width) * Math.PI * 2) * curve + shift;
          list.push(x.toFixed(1) + "," + y.toFixed(1));
        }
        return list;
      }
      var bottom = points(half);
      line.setAttribute("d", "M" + points(0).join("L"));
      band.setAttribute("d", "M" + points(-half).concat(bottom.slice().reverse()).join("L") + "Z");
      // Starts 1px inside the band so no gap shows between the two
      below.setAttribute(
        "d",
        "M" + points(half - 1).join("L") + "L" + (width + BLEED) + "," + (height + 1) + "L" + -BLEED + "," + (height + 1) + "Z"
      );

      measure.textContent = unit;
      unitWidth = measure.getComputedTextLength();
      if (!unitWidth) return;
      var copies = Math.ceil(line.getTotalLength() / unitWidth) + 1;
      textPath.textContent = unit.repeat(copies);
      offset = offset % unitWidth;
      textPath.setAttribute("startOffset", -offset);
    }

    function tick(now) {
      // Capped so a paused tab doesn't jump ahead
      var elapsed = Math.min(now - last, 100) / 1000;
      last = now;
      if (unitWidth) {
        offset = (offset + elapsed * Number(data.speed)) % unitWidth;
        textPath.setAttribute("startOffset", -offset);
      }
      frame = requestAnimationFrame(tick);
    }
    function update() {
      cancelAnimationFrame(frame);
      frame = null;
      if (!visible || reduced.matches) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }

    var resize = new ResizeObserver(draw);
    var seen = new IntersectionObserver(function (entries) {
      visible = entries[entries.length - 1].isIntersecting;
      update();
    });
    resize.observe(root);
    seen.observe(root);
    reduced.addEventListener("change", update);
    if (document.fonts) {
      // Letter widths change once the brand font arrives
      document.fonts.ready.then(draw);
      document.fonts.addEventListener("loadingdone", draw);
    }
    draw();

    root.ffStop = function () {
      cancelAnimationFrame(frame);
      resize.disconnect();
      seen.disconnect();
      reduced.removeEventListener("change", update);
      if (document.fonts) document.fonts.removeEventListener("loadingdone", draw);
    };
  }

  function initAll(scope) {
    scope.querySelectorAll("[data-ff-curved-marquee]").forEach(init);
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      initAll(document);
    });
  } else {
    initAll(document);
  }
  document.addEventListener("shopify:section:load", function (event) {
    initAll(event.target);
  });
  document.addEventListener("shopify:section:unload", function (event) {
    event.target.querySelectorAll("[data-ff-curved-marquee]").forEach(function (root) {
      if (root.ffStop) root.ffStop();
    });
  });
})();
