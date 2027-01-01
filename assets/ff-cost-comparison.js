/* Flow Formula — Cost comparison (sections/ff-cost-comparison.liquid)
   1. Rotating line in the offer headline (click to pause)
   2. Button with no link scrolls to the product page's add to cart form
   3. Optional fade in when the section scrolls into view

   Can be included once per section on a page: the global guard keeps it to
   a single run, and each section marks itself once initialised. */

(function () {
  "use strict";

  if (window.FlowFormulaCostComparison) return;

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var designMode = !!(window.Shopify && window.Shopify.designMode);

  /* ---------- 1. Rotating line ---------- */
  function initRotate(section) {
    var button = section.querySelector("[data-cost-rotate]");
    if (!button) return;

    var text = button.querySelector("[data-cost-rotate-text]");
    var words = JSON.parse(button.getAttribute("data-words"));
    var index = 0;
    var paused = false;
    var timer = null;

    function next() {
      text.classList.add("is-out");
      window.setTimeout(function () {
        index = (index + 1) % words.length;
        text.textContent = words[index];
        text.classList.remove("is-out");
      }, 250);
    }

    function sync() {
      window.clearInterval(timer);
      button.disabled = reduceMotion.matches;
      button.setAttribute("aria-label", paused ? button.dataset.labelPlay : button.dataset.labelPause);
      if (paused || reduceMotion.matches || document.hidden) return;
      timer = window.setInterval(function () {
        // Section removed by the theme editor
        if (!button.isConnected) return window.clearInterval(timer);
        next();
      }, Number(button.dataset.interval) * 1000);
    }

    button.addEventListener("click", function () {
      paused = !paused;
      sync();
    });
    document.addEventListener("visibilitychange", function () {
      if (button.isConnected) sync();
    });
    sync();
  }

  /* ---------- 2. Scroll to the buy form ---------- */
  function scrollToBuy(event) {
    var target =
      document.querySelector("[data-ff-product] .buybox") ||
      document.querySelector("[data-ff-product]") ||
      document.querySelector('form[action*="/cart/add"]');
    if (!target) return; // No form on this page, follow the link

    event.preventDefault();
    var header = document.querySelector(".site-header, sticky-header, .section-header");
    var position = header ? window.getComputedStyle(header).position : "";
    var offset = position === "sticky" || position === "fixed" ? header.getBoundingClientRect().height : 0;
    var top = target.getBoundingClientRect().top + window.pageYOffset - offset - 16;
    window.scrollTo({ top: Math.max(top, 0), behavior: reduceMotion.matches ? "auto" : "smooth" });

    var add = target.querySelector('[name="add"], button[type="submit"]');
    if (add) add.focus({ preventScroll: true });
  }

  /* ---------- 3. Fade in ---------- */
  function initReveal(section) {
    if (!section.hasAttribute("data-cost-reveal")) return;
    // Show straight away in the theme editor or when motion is reduced
    if (!("IntersectionObserver" in window) || designMode || reduceMotion.matches) return;
    section.setAttribute("data-reveal", "pending");
    new IntersectionObserver(
      function (entries, observer) {
        if (!entries[entries.length - 1].isIntersecting) return;
        section.setAttribute("data-reveal", "shown");
        observer.disconnect();
      },
      { rootMargin: "0px 0px -15% 0px" }
    ).observe(section);
  }

  function init(scope) {
    Array.prototype.forEach.call(scope.querySelectorAll("[data-ff-cost-comparison]"), function (section) {
      if (section.ffCostComparisonReady) return;
      section.ffCostComparisonReady = true;

      var button = section.querySelector("[data-cost-scroll-to-buy]");
      if (button) button.addEventListener("click", scrollToBuy);

      initRotate(section);
      initReveal(section);
    });
  }

  window.FlowFormulaCostComparison = { init: init };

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
