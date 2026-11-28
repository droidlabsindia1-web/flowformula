/* Flow Formula — Science page: results (ff-science-results)
   1. Cards fade up, figures count up and charts fill when they come into view
      (nothing is hidden until this script arms the section; skipped in the
      theme editor and for visitors who prefer reduced motion)
   2. Desktop: the gaps between the cards close as the page scrolls
   3. Small screens: carousel arrows and dots follow the scroll position */

(function () {
  "use strict";

  if (window.FlowFormulaScienceResults) return;

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var desktop = window.matchMedia("(min-width: 1024px)");
  var designMode = !!(window.Shopify && window.Shopify.designMode);
  var hasObserver = "IntersectionObserver" in window;

  function ease(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function tween(duration, step, done) {
    var start = null;
    function frame(now) {
      if (start === null) start = now;
      var t = Math.min((now - start) / duration, 1);
      step(ease(t));
      if (t < 1) requestAnimationFrame(frame);
      else if (done) done();
    }
    requestAnimationFrame(frame);
  }

  /* ---------------------------- 1. Entry ---------------------------- */
  function parseValue(el) {
    var text = el.textContent;
    var m = /^(\d+)(.*)$/.exec(text.trim());
    if (!m) return null;
    return { text: text, digits: m[1], number: parseInt(m[1], 10), suffix: m[2] };
  }

  function pad(n, width, keep) {
    var s = String(n);
    while (keep && s.length < width) s = "0" + s;
    return s;
  }

  function initEntry(section) {
    if (!section.classList.contains("science-results--animate")) return;
    if (designMode || !hasObserver || reduceMotion.matches) return;

    var cards = Array.prototype.slice.call(section.querySelectorAll("[data-sr-card]"));
    cards.forEach(function (card) {
      var valueEl = card.querySelector("[data-sr-value]");
      card.srValue = valueEl ? parseValue(valueEl) : null;
      var chart = card.querySelector("[data-sr-chart]");
      card.srChart = chart;
      if (card.srValue) {
        var v = card.srValue;
        valueEl.textContent = pad(0, v.digits.length, v.digits.charAt(0) === "0") + v.suffix;
      }
      if (chart) chart.style.setProperty("--sr-angle", "0deg");
    });
    section.classList.add("is-armed");

    function play(card) {
      card.classList.add("is-in");
      var v = card.srValue;
      if (v && v.number > 0) {
        var el = card.querySelector("[data-sr-value]");
        var keep = v.digits.charAt(0) === "0";
        setTimeout(function () {
          tween(1400, function (p) {
            el.textContent = pad(Math.round(v.number * p), v.digits.length, keep) + v.suffix;
          }, function () {
            el.textContent = v.text;
          });
        }, 300);
      } else if (v) {
        card.querySelector("[data-sr-value]").textContent = v.text;
      }
      if (card.srChart) {
        var target = parseFloat(card.srChart.getAttribute("data-percent")) * 3.6 || 0;
        setTimeout(function () {
          tween(1200, function (p) {
            card.srChart.style.setProperty("--sr-angle", (target * p).toFixed(2) + "deg");
          });
        }, 400);
      }
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          observer.unobserve(entry.target);
          play(entry.target);
        });
      },
      { threshold: 0.4 }
    );
    cards.forEach(function (card) {
      observer.observe(card);
    });
  }

  /* ------------------------ 2. Closing gaps ------------------------- */
  function initGaps(section) {
    var ticking = false;

    function apply() {
      ticking = false;
      if (!section.isConnected) {
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onScroll);
        return;
      }
      var p = 1;
      if (!reduceMotion.matches && desktop.matches) {
        // Starts once the section top passes the middle of the screen and is
        // finished 300px later, while the cards are still in view
        var start = window.innerHeight * 0.5;
        p = Math.min(Math.max((start - section.getBoundingClientRect().top) / 300, 0), 1);
      }
      section.style.setProperty("--sr-col-gap", 150 - 142 * p + "px");
      section.style.setProperty("--sr-s4-gap", 60 - 52 * p + "px");
    }

    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(apply);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    apply();
  }

  /* -------------------------- 3. Carousel --------------------------- */
  function initCarousel(section) {
    var track = section.querySelector("[data-sr-track]");
    if (!track) return;
    var slides = Array.prototype.slice.call(track.querySelectorAll("[data-sr-slide]"));
    var dots = Array.prototype.slice.call(section.querySelectorAll("[data-sr-dot]"));
    var prev = section.querySelector("[data-sr-prev]");
    var next = section.querySelector("[data-sr-next]");
    if (slides.length < 2) return;
    var ticking = false;

    function current() {
      if (track.scrollLeft + track.clientWidth >= track.scrollWidth - 2) return slides.length - 1;
      var best = 0;
      var bestDist = Infinity;
      slides.forEach(function (slide, i) {
        var d = Math.abs(slide.offsetLeft - 16 - track.scrollLeft);
        if (d < bestDist) {
          bestDist = d;
          best = i;
        }
      });
      return best;
    }

    function sync() {
      ticking = false;
      var i = current();
      dots.forEach(function (dot, n) {
        var on = n === i;
        dot.classList.toggle("is-active", on);
        if (on) dot.setAttribute("aria-current", "true");
        else dot.removeAttribute("aria-current");
      });
      if (prev) prev.disabled = i === 0;
      if (next) next.disabled = i === slides.length - 1;
    }

    function go(i) {
      i = Math.max(0, Math.min(slides.length - 1, i));
      track.scrollTo({
        left: slides[i].offsetLeft - 16,
        behavior: reduceMotion.matches ? "auto" : "smooth"
      });
    }

    track.style.position = "relative";
    track.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(sync);
    }, { passive: true });
    window.addEventListener("resize", sync);
    if (prev) prev.addEventListener("click", function () { go(current() - 1); });
    if (next) next.addEventListener("click", function () { go(current() + 1); });
    dots.forEach(function (dot, n) {
      dot.addEventListener("click", function () { go(n); });
    });
    track.addEventListener("keydown", function (event) {
      if (event.key === "ArrowRight") { go(current() + 1); event.preventDefault(); }
      if (event.key === "ArrowLeft") { go(current() - 1); event.preventDefault(); }
    });
    sync();
  }

  /* ------------------------------------------------------------------ */
  function init(scope) {
    Array.prototype.forEach.call(scope.querySelectorAll("[data-ff-science-results]"), function (section) {
      if (section.ffScienceResultsReady) return;
      section.ffScienceResultsReady = true;
      initEntry(section);
      initGaps(section);
      initCarousel(section);
    });
  }

  window.FlowFormulaScienceResults = { init: init };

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
