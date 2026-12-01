/* Flow Formula — Article product bar (sections/ff-article.liquid)
   Slides the product bar up once the reader has scrolled past the post's
   header and image, and tucks it away again at the end of the section so
   it never covers the footer.

   Included by the section, so it can load more than once: the global guard
   keeps it to a single run, and sections mark themselves once initialised. */

(function () {
  "use strict";

  if (window.FlowFormulaArticle) return;

  function initBar(section) {
    var bar = section.querySelector("[data-fa-bar]");
    var end = section.querySelector("[data-fa-end]");
    var head = section.querySelector(".ff-article__hero") || section.querySelector(".ff-article__head");
    if (!bar || !head) return;

    var pastHead = false;
    var atEnd = false;

    function render() {
      var show = pastHead && !atEnd;
      bar.classList.toggle("is-visible", show);
      // Keep the hidden bar out of the tab order
      if (show) bar.removeAttribute("inert");
      else bar.setAttribute("inert", "");
    }

    if (!("IntersectionObserver" in window)) {
      pastHead = true;
      render();
      return;
    }

    new IntersectionObserver(function (entries) {
      var entry = entries[0];
      // Past the header once it has left through the top of the screen
      pastHead = !entry.isIntersecting && entry.boundingClientRect.top < 0;
      render();
    }).observe(head);

    if (end) {
      new IntersectionObserver(function (entries) {
        var entry = entries[0];
        atEnd = entry.isIntersecting || entry.boundingClientRect.top < 0;
        render();
      }).observe(end);
    }

    render();
  }

  function init(scope) {
    Array.prototype.forEach.call(scope.querySelectorAll("[data-ff-article]"), function (section) {
      if (section.ffArticleReady) return;
      section.ffArticleReady = true;
      initBar(section);
    });
  }

  window.FlowFormulaArticle = { init: init };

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
