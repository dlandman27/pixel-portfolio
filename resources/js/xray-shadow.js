// xray-shadow.js
// When Dylan walks behind something, draw a dark silhouette of him on top of it
// so he never gets lost behind trees, fences or buildings.
//
// For each object that is stacked above Dylan and overlaps his sprite, a "piece"
// is placed over the overlap. The piece holds a blacked-out copy of the current
// sprite frame and is masked with the object's own image, so the silhouette only
// shows on the object's opaque pixels, not in the transparent gaps around it.
// Called once per frame from GameWorld.update, after z-indexes are settled.

(function (global) {
  "use strict";

  var OPACITY = 0.45;
  var FADE_MS = 120;
  var RESCAN_MS = 400; // how often the candidate list is rebuilt
  var SKIP = ".fishing-rod, .cloud, .nes-balloon, .grab-dust-puff, [class*='ambient-'], .zindex-debug, .xray-layer";

  var layer = null;
  var layerScene = null;
  var candidates = [];
  var lastScan = 0;
  var pieces = new Map(); // occluder element -> piece element
  var canvasMasks = new WeakMap(); // canvas -> { w, h, url }

  function firstUrl(bg) {
    var m = /url\(["']?([^"')]+)["']?\)/.exec(bg || "");
    return m ? m[1] : null;
  }

  // Elements that could ever cover Dylan: positioned, painted with an image.
  function scan(scene) {
    candidates = [];
    var els = scene.querySelectorAll("*");
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.id === "dylan" || el.closest("#dylan") || el.matches(SKIP) || el.closest(".xray-layer")) continue;
      var isMedia = el.tagName === "IMG" || el.tagName === "CANVAS";
      if (!isMedia && !firstUrl(getComputedStyle(el).backgroundImage)) continue;
      candidates.push(el);
    }
  }

  function zOf(el) {
    var z = parseInt(el.style.zIndex, 10);
    if (isNaN(z)) z = parseInt(getComputedStyle(el).zIndex, 10);
    return z;
  }

  // Mask for a piece at (px, py) so it follows the occluder's painted pixels.
  function maskFor(el, cs, ox, oy, px, py) {
    var dx = ox - px;
    var dy = oy - py;
    if (el.tagName === "IMG") {
      if (!el.complete || !el.naturalWidth) return null;
      return { url: el.currentSrc || el.src, size: el.offsetWidth + "px " + el.offsetHeight + "px", repeat: "no-repeat", pos: dx + "px " + dy + "px" };
    }
    if (el.tagName === "CANVAS") {
      var cached = canvasMasks.get(el);
      if (!cached || cached.w !== el.width || cached.h !== el.height) {
        try {
          cached = { w: el.width, h: el.height, url: el.toDataURL() };
        } catch (e) {
          cached = { w: el.width, h: el.height, url: null };
        }
        canvasMasks.set(el, cached);
      }
      if (!cached.url) return null;
      return { url: cached.url, size: el.offsetWidth + "px " + el.offsetHeight + "px", repeat: "no-repeat", pos: dx + "px " + dy + "px" };
    }
    var url = firstUrl(cs.backgroundImage);
    if (!url) return null;
    // Background positions on the map are 0% 0% or px; anything fancier falls
    // back to the object's plain box.
    var bp = cs.backgroundPosition.split(",")[0].trim().split(/\s+/);
    var bx = /px$/.test(bp[0]) ? parseFloat(bp[0]) : bp[0] === "0%" ? 0 : null;
    var by = /px$/.test(bp[1] || "") ? parseFloat(bp[1]) : (bp[1] || "0%") === "0%" ? 0 : null;
    if (bx === null || by === null) return { url: null };
    return {
      url: url,
      size: cs.backgroundSize.split(",")[0].trim(),
      repeat: cs.backgroundRepeat.split(",")[0].trim(),
      pos: dx + bx + "px " + (dy + by) + "px"
    };
  }

  function ensureLayer(scene) {
    if (layer && layerScene === scene && layer.parentNode === scene) return;
    if (layer) layer.remove();
    pieces.clear();
    layer = document.createElement("div");
    layer.className = "xray-layer";
    layer.setAttribute("aria-hidden", "true");
    scene.appendChild(layer);
    layerScene = scene;
  }

  function newPiece() {
    var piece = document.createElement("div");
    piece.className = "xray-piece";
    var ghost = document.createElement("div");
    ghost.className = "xray-ghost";
    piece.appendChild(ghost);
    layer.appendChild(piece);
    // Start transparent and fade in on the next frame.
    requestAnimationFrame(function () {
      piece.style.opacity = OPACITY;
    });
    return piece;
  }

  function dropPiece(el) {
    var piece = pieces.get(el);
    pieces.delete(el);
    if (!piece) return;
    piece.style.opacity = 0;
    setTimeout(function () {
      piece.remove();
    }, FADE_MS);
  }

  function clearAll() {
    pieces.forEach(function (_, el) {
      dropPiece(el);
    });
  }

  function update() {
    var dylan = document.getElementById("dylan");
    var scene = dylan && dylan.parentElement;
    if (!scene || scene === document.body) return;
    ensureLayer(scene);

    var dcs = getComputedStyle(dylan);
    if (dcs.visibility === "hidden" || dcs.display === "none" || parseFloat(dcs.opacity) < 0.5 || !firstUrl(dcs.backgroundImage)) {
      clearAll();
      return;
    }

    var now = performance.now();
    if (now - lastScan > RESCAN_MS || layerScene !== scene) {
      scan(scene);
      lastScan = now;
    }

    // Work in the scene's own (unscaled) pixels; the map may be CSS-scaled.
    var sr = scene.getBoundingClientRect();
    var scale = scene.offsetWidth ? sr.width / scene.offsetWidth : 1;
    var dr = dylan.getBoundingClientRect();
    var dl = (dr.left - sr.left) / scale;
    var dt = (dr.top - sr.top) / scale;
    var dw = dr.width / scale;
    var dh = dr.height / scale;
    var dz = zOf(dylan);
    if (isNaN(dz)) dz = 0;

    var seen = new Set();
    for (var i = 0; i < candidates.length; i++) {
      var el = candidates[i];
      if (!el.isConnected) continue;
      var z = zOf(el);
      if (isNaN(z) || z <= dz) continue;
      var r = el.getBoundingClientRect();
      var ox = (r.left - sr.left) / scale;
      var oy = (r.top - sr.top) / scale;
      var ix = Math.max(dl, ox);
      var iy = Math.max(dt, oy);
      var iw = Math.min(dl + dw, ox + r.width / scale) - ix;
      var ih = Math.min(dt + dh, oy + r.height / scale) - iy;
      if (iw <= 0 || ih <= 0) continue;

      var cs = getComputedStyle(el);
      if (cs.visibility === "hidden" || cs.display === "none" || parseFloat(cs.opacity) < 0.1) continue;
      var mask = maskFor(el, cs, ox, oy, ix, iy);
      if (!mask) continue;

      seen.add(el);
      var piece = pieces.get(el) || newPiece();
      pieces.set(el, piece);
      var ps = piece.style;
      ps.left = ix + "px";
      ps.top = iy + "px";
      ps.width = iw + "px";
      ps.height = ih + "px";
      ps.zIndex = z;
      var maskImage = mask.url ? "url(\"" + mask.url + "\")" : "none";
      ps.webkitMaskImage = ps.maskImage = maskImage;
      ps.webkitMaskSize = ps.maskSize = mask.size || "";
      ps.webkitMaskRepeat = ps.maskRepeat = mask.repeat || "";
      ps.webkitMaskPosition = ps.maskPosition = mask.pos || "";

      var gs = piece.firstChild.style;
      gs.left = dl - ix + "px";
      gs.top = dt - iy + "px";
      gs.width = dw + "px";
      gs.height = dh + "px";
      gs.backgroundImage = dcs.backgroundImage;
      gs.backgroundSize = dcs.backgroundSize;
      gs.backgroundPosition = dcs.backgroundPosition;
    }

    pieces.forEach(function (_, el) {
      if (!seen.has(el)) dropPiece(el);
    });
  }

  global.XrayShadow = { update: update };
})(window);
