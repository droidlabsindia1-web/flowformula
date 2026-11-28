/* Flow Formula — Science: standards (ff-science-standards)
   1. Heading — blurs in word by word, once, when it comes into view
   2. Cards — fade up in turn on desktop when the section comes into view
   3. Flip cards — hover on a mouse desktop; the + and x buttons everywhere.
      Only the visible face is reachable by keyboard and screen readers.

   Included by the section, so it can load more than once: the global guard
   keeps it to a single run, and sections mark themselves once initialised. */

(function () {
  "use strict";

  if (window.FlowFormulaScienceStandards) return;

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var hoverDesktop = window.matchMedia("(hover: hover) and (min-width: 1024px)");
  var desktop = window.matchMedia("(min-width: 1024px)");
  var hasObserver = "IntersectionObserver" in window;
  var designMode = !!(window.Shopify && window.Shopify.designMode);

  function watch(target, options, done) {
    var observer = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      observer.disconnect();
      done();
    }, options);
    observer.observe(target);
  }

  function initReveal(section) {
    if (!section.classList.contains("science-standards--reveal")) return;
    if (designMode || !hasObserver || reduceMotion.matches) return;
    var target = section.querySelector(".science-standards__head") || section;
    section.classList.add("is-armed");
    watch(target, { threshold: 0.5, rootMargin: "0px 0px -10% 0px" }, function () {
      section.classList.add("is-revealed");
    });
  }

  function initEntry(section) {
    if (designMode || !hasObserver || reduceMotion.matches || !desktop.matches) return;
    var grid = section.querySelector(".science-standards__grid");
    if (!grid) return;
    section.classList.add("is-cards-armed");
    watch(grid, { threshold: 0.15 }, function () {
      section.classList.add("is-cards-in");
    });
  }

  function initCard(card) {
    var open = card.querySelector("[data-ss-open]");
    var close = card.querySelector("[data-ss-close]");
    var front = card.querySelector("[data-ss-front]");
    var back = card.querySelector("[data-ss-back]");
    if (!open || !close || !front || !back) return;

    function setFace(face, visible) {
      face.setAttribute("aria-hidden", visible ? "false" : "true");
      if (visible) face.removeAttribute("inert");
      else face.setAttribute("inert", "");
    }

    // moveFocus is only true for keyboard and click, never for hover
    function flip(flipped, moveFocus) {
      if (card.classList.contains("is-flipped") === flipped) return;
      card.classList.toggle("is-flipped", flipped);
      open.setAttribute("aria-expanded", flipped ? "true" : "false");
      setFace(front, !flipped);
      setFace(back, flipped);
      if (moveFocus) (flipped ? close : open).focus({ preventScroll: true });
    }

    card.ssFlip = flip;

    open.addEventListener("click", function () {
      flip(true, true);
    });
    close.addEventListener("click", function () {
      flip(false, true);
    });
    card.addEventListener("mouseenter", function () {
      if (hoverDesktop.matches) flip(true, false);
    });
    card.addEventListener("mouseleave", function () {
      if (hoverDesktop.matches) flip(false, false);
    });
  }

  function init(scope) {
    Array.prototype.forEach.call(scope.querySelectorAll("[data-ff-science-standards]"), function (section) {
      if (section.ffStandardsReady) return;
      section.ffStandardsReady = true;
      initReveal(section);
      initEntry(section);
      Array.prototype.forEach.call(section.querySelectorAll("[data-ss-card]"), initCard);
    });
  }

  window.FlowFormulaScienceStandards = { init: init };

  // Escape turns any open card back over, returning focus to its + button
  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape") return;
    Array.prototype.forEach.call(document.querySelectorAll("[data-ss-card].is-flipped"), function (card) {
      var hadFocus = card.contains(document.activeElement);
      if (card.ssFlip) card.ssFlip(false, hadFocus);
    });
  });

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
