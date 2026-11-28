/* Flow Formula — About page media (ff-about-video, ff-about-cta)
   1. Video — Play loads and plays the video (or a YouTube / Vimeo embed)
      and hides the cover; the cover returns when it ends, and the video
      pauses once it scrolls off screen
   2. Call to action — blurs the heading in word by word, once, when the
      banner comes into view (shown straight away in the theme editor and
      for visitors who prefer reduced motion)

   Included by each section, so it can load more than once per page: the
   global guard keeps it to a single run, and sections mark themselves once
   initialised. */

(function () {
  "use strict";

  if (window.FlowFormulaAboutMedia) return;

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var hasObserver = "IntersectionObserver" in window;

  /* ------------------------------------------------------------------ *
   * 1. Video
   * ------------------------------------------------------------------ */
  function initVideo(section) {
    var button = section.querySelector("[data-video-play]");
    if (!button) return;
    var source = section.getAttribute("data-source");
    var media = section.querySelector(".about-video__media");
    var videos = Array.prototype.slice.call(section.querySelectorAll("video[data-video]"));

    // The one that is showing at this screen size (desktop or mobile cut)
    function activeVideo() {
      for (var i = 0; i < videos.length; i++) {
        if (videos[i].offsetParent !== null) return videos[i];
      }
      return videos[0];
    }

    function load(video) {
      if (video && video.dataset.src) {
        video.src = video.dataset.src;
        video.removeAttribute("data-src");
      }
    }

    function stop() {
      section.classList.remove("is-playing");
      videos.forEach(function (video) {
        video.removeAttribute("controls");
      });
      button.focus({ preventScroll: true });
    }

    function playEmbed() {
      var id = section.getAttribute("data-video-id");
      if (!id || !media) return;
      var frame = media.querySelector("iframe");
      if (!frame) {
        frame = document.createElement("iframe");
        frame.src =
          source === "youtube"
            ? "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&playsinline=1&rel=0"
            : "https://player.vimeo.com/video/" + id + "?autoplay=1&dnt=1";
        frame.allow = "autoplay; encrypted-media; fullscreen; picture-in-picture";
        frame.allowFullscreen = true;
        frame.title = button.getAttribute("aria-label") || "Video";
        media.appendChild(frame);
      }
      section.classList.add("is-playing");
      frame.focus();
    }

    button.addEventListener("click", function () {
      if (source === "youtube" || source === "vimeo") {
        playEmbed();
        return;
      }
      var video = activeVideo();
      if (!video) return;
      load(video);
      video.setAttribute("controls", "");
      section.classList.add("is-playing");
      var playing = video.play();
      if (playing && playing.catch) playing.catch(stop);
      video.focus({ preventScroll: true });
    });

    videos.forEach(function (video) {
      video.addEventListener("ended", stop);
    });

    // Pause when the page moves on, so it doesn't keep talking off screen
    if (hasObserver && videos.length) {
      new IntersectionObserver(
        function (entries) {
          if (entries[0].isIntersecting) return;
          videos.forEach(function (video) {
            if (!video.paused) video.pause();
          });
        },
        { threshold: 0 }
      ).observe(section);
    }
  }

  /* ------------------------------------------------------------------ *
   * 2. Call to action
   * ------------------------------------------------------------------ */
  var designMode = !!(window.Shopify && window.Shopify.designMode);

  function initCta(section) {
    if (!section.classList.contains("about-cta--reveal")) return;
    // In the theme editor, or without an observer, just show it
    if (designMode || !hasObserver || reduceMotion.matches) return;
    var target = section.querySelector(".about-cta__content") || section;
    section.classList.add("is-armed");
    var observer = new IntersectionObserver(
      function (entries) {
        if (!entries[0].isIntersecting) return;
        observer.disconnect();
        section.classList.add("is-revealed");
      },
      { threshold: 0.5, rootMargin: "0px 0px -10% 0px" }
    );
    observer.observe(target);
  }

  /* ------------------------------------------------------------------ */
  function init(scope) {
    var map = [
      ["[data-ff-about-video]", initVideo],
      ["[data-ff-about-cta]", initCta]
    ];
    map.forEach(function (pair) {
      Array.prototype.forEach.call(scope.querySelectorAll(pair[0]), function (section) {
        if (section.ffAboutReady) return;
        section.ffAboutReady = true;
        pair[1](section);
      });
    });
  }

  window.FlowFormulaAboutMedia = { init: init };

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
