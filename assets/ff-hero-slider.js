/* Hero slider: autoplay and mouse dragging on top of native scroll snapping. */
(function () {
  if (window.ffHeroSlider) return;
  window.ffHeroSlider = true;

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

  function init(root) {
    var track = root.querySelector("[data-track]");
    if (!track || track.children.length < 2 || root.ffStop) return;

    var count = track.children.length;
    var timer = null;
    var held = false; // hovered, focused or touched
    var drag = null;
    var moved = false;

    function index() {
      return Math.round(track.scrollLeft / track.clientWidth);
    }
    function goTo(i) {
      track.scrollTo({ left: i * track.clientWidth, behavior: reduced.matches ? "auto" : "smooth" });
    }
    function stop() {
      clearInterval(timer);
      timer = null;
    }
    function start() {
      stop();
      if (root.dataset.autoplay !== "true" || reduced.matches || held || document.hidden) return;
      timer = setInterval(function () {
        goTo((index() + 1) % count);
      }, (Number(root.dataset.speed) || 5) * 1000);
    }
    function hold() {
      held = true;
      stop();
    }
    function release() {
      held = false;
      start();
    }

    root.addEventListener("mouseenter", hold);
    root.addEventListener("mouseleave", release);
    root.addEventListener("focusin", hold);
    root.addEventListener("focusout", release);
    track.addEventListener("touchstart", hold, { passive: true });
    track.addEventListener("touchend", release, { passive: true });
    track.addEventListener("touchcancel", release, { passive: true });

    track.addEventListener("mousedown", function (event) {
      if (event.button !== 0) return;
      moved = false;
      drag = { x: event.pageX, left: track.scrollLeft, index: index() };
    });
    function onMove(event) {
      if (!drag) return;
      var distance = drag.x - event.pageX;
      if (!moved && Math.abs(distance) < 6) return;
      moved = true;
      track.classList.add("is-dragging");
      track.scrollLeft = drag.left + distance;
    }
    function onUp(event) {
      if (!drag) return;
      var distance = drag.x - event.pageX;
      var target = drag.index;
      if (moved && Math.abs(distance) > track.clientWidth * 0.15) target += distance > 0 ? 1 : -1;
      drag = null;
      if (!moved) return;
      goTo(Math.max(0, Math.min(count - 1, target)));
      // Snap again only after the smooth scroll, or it would jump
      setTimeout(function () {
        track.classList.remove("is-dragging");
      }, 500);
    }
    // A drag that ends on a link must not open it
    track.addEventListener(
      "click",
      function (event) {
        if (moved) event.preventDefault();
        moved = false;
      },
      true
    );
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    document.addEventListener("visibilitychange", start);

    root.ffStop = function () {
      stop();
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      document.removeEventListener("visibilitychange", start);
    };
    // Theme editor: show the slide being edited
    root.addEventListener("shopify:block:select", function (event) {
      hold();
      goTo(Array.prototype.indexOf.call(track.children, event.target));
    });
    root.addEventListener("shopify:block:deselect", release);
    start();
  }

  function initAll(scope) {
    scope.querySelectorAll("[data-ff-hero-slider]").forEach(init);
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
    event.target.querySelectorAll("[data-ff-hero-slider]").forEach(function (root) {
      if (root.ffStop) root.ffStop();
    });
  });
})();
