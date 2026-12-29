(function () {
  var parts = [
    "slideshowpure-config.js",
    "slideshowpure-utils.js",
    "slideshowpure-api.js",
    "slideshowpure-backdrop.js",
    "slideshowpure-slide.js",
    "slideshowpure-slideshow.js",
    "slideshowpure-slideshow-extra.js",
    "slideshowpure-init.js"
  ];
  var current = document.currentScript;
  var base = current && current.src ? current.src.replace(/[^/]+$/, "") : "../MediaBar/";
  for (var i = 0; i < parts.length; i += 1) {
    var s = document.createElement("script");
    s.src = base + parts[i];
    s.async = false;
    s.onerror = (function (name) {
      return function () { console.error("MediaBar: failed to load " + name); };
    })(parts[i]);
    (document.head || document.documentElement).appendChild(s);
  }
})();
