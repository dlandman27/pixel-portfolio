// forest.js
// Fills every .tall-tree block on the map with a dense, staggered stand of pine
// trees instead of a flat repeating tile.
//
// Each block gets its own canvas: trees are laid out in overlapping rows (every
// other row shifted half a step), drawn back-to-front so lower trees overlap the
// ones behind them, and the result becomes the block's background image. Trees
// always fit whole inside the block, so edges never show cut-off trees. Blocks
// shorter or narrower than one tree grow upward / outward around their base.
// Collisions and z-index rules are unaffected (they don't read block sizes).

(function (global) {
  "use strict";

  var TREE_SRC = "resources/images/nature/pine-tree.png";
  var SCALE = 2; // world pixels per sprite pixel
  var H_STEP = 0.62; // horizontal spacing as a share of tree width (lower = denser)
  var V_STEP = 0.42; // vertical spacing as a share of tree height
  var JITTER = 2; // sprite pixels of random nudge so rows don't look stamped

  var tree = new Image();
  var ready = false;
  tree.onload = function () {
    ready = true;
    plantAll();
  };
  tree.src = TREE_SRC;

  // Stable pseudo-random in [0, 1) so the forest looks the same on every visit.
  function hash(a, b, c) {
    var n = Math.imul(a + 374761393, 668265263) ^ Math.imul(b + 1442695041, 2246822519) ^ Math.imul(c + 3266489917, 2654435761);
    n = Math.imul(n ^ (n >>> 15), 2246822519);
    return ((n ^ (n >>> 13)) >>> 0) / 4294967296;
  }

  function fitToTree(el) {
    var cs = getComputedStyle(el);
    var minW = tree.width * SCALE;
    var minH = tree.height * SCALE;
    if (el.offsetHeight < minH) {
      el.style.top = parseFloat(cs.top) - (minH - el.offsetHeight) + "px";
      el.style.height = minH + "px";
    }
    if (el.offsetWidth < minW) {
      el.style.left = parseFloat(cs.left) - (minW - el.offsetWidth) / 2 + "px";
      el.style.width = minW + "px";
    }
  }

  function plant(el, seed) {
    fitToTree(el);
    var W = el.offsetWidth;
    var H = el.offsetHeight;
    var cw = Math.round(W / SCALE);
    var ch = Math.round(H / SCALE);
    var tw = tree.width;
    var th = tree.height;
    var hstep = tw * H_STEP;
    var vstep = th * V_STEP;

    var canvas = document.createElement("canvas");
    canvas.width = cw;
    canvas.height = ch;
    var ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    var rows = Math.max(1, Math.floor((ch - th) / vstep) + 1);
    for (var r = 0; r < rows; r++) {
      var rowY = rows === 1 ? ch - th : (r * (ch - th)) / (rows - 1);
      var shift = r % 2 ? hstep / 2 : 0;
      if (cw - tw - shift < 0) shift = 0;
      var cols = Math.floor((cw - tw - shift) / hstep) + 1;
      var startX = shift + (cw - tw - shift - (cols - 1) * hstep) / 2;
      for (var c = 0; c < cols; c++) {
        var jx = (hash(seed, r, c) - 0.5) * 2 * JITTER;
        var jy = (hash(c, seed, r) - 0.5) * 2 * JITTER;
        var x = Math.round(Math.max(0, Math.min(cw - tw, startX + c * hstep + jx)));
        var y = Math.round(Math.max(0, Math.min(ch - th, rowY + jy)));
        if (hash(r, c, seed) < 0.5) {
          ctx.drawImage(tree, x, y);
        } else {
          // Mirrored for variety
          ctx.save();
          ctx.translate(x + tw, y);
          ctx.scale(-1, 1);
          ctx.drawImage(tree, 0, 0);
          ctx.restore();
        }
      }
    }

    el.style.backgroundImage = "url(" + canvas.toDataURL() + ")";
    el.style.backgroundSize = W + "px " + H + "px";
    el.style.backgroundRepeat = "no-repeat";
    el.style.backgroundPosition = "0 0";
    el.style.imageRendering = "pixelated";
    el.setAttribute("data-forest", "1");
  }

  function plantAll() {
    if (!ready) return;
    var blocks = document.querySelectorAll(".tall-tree:not([data-forest])");
    for (var i = 0; i < blocks.length; i++) {
      if (blocks[i].offsetWidth && blocks[i].offsetHeight) plant(blocks[i], i + 1);
    }
  }

  // The map markup arrives later (helpers.js loads map.html), so watch for it.
  var pending = false;
  new MutationObserver(function () {
    if (pending) return;
    pending = true;
    requestAnimationFrame(function () {
      pending = false;
      plantAll();
    });
  }).observe(document.documentElement, { childList: true, subtree: true });

  global.Forest = { plantAll: plantAll };
})(window);
