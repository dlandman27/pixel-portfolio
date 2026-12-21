// ground-paths.js
// Redraws the map's walking paths as one autotiled shape.
//
// The old paths are overlapping .path rectangles in map.html (now hidden in CSS).
// Here their footprint is snapped to a 32px grid, and each path cell picks its
// tile from its neighbours: plain centre, straight edge, outer corner, or inner
// corner where two paths meet. The result is drawn once into a canvas that sits
// where the old paths were, on the same layer.

(function (global) {
  "use strict";

  var ATLAS_SRC = "resources/images/tiles/path-atlas.png";
  var T = 32; // tile size in map pixels (tiles are native 32px art)
  // Order of tiles in the atlas, left to right
  var TILES = ["center", "top", "bottom", "left", "right", "top-left", "top-right", "bottom-left",
    "bottom-right", "inner-top-left", "inner-top-right", "inner-bottom-left", "inner-bottom-right"];

  var atlas = new Image();
  var ready = false;
  atlas.onload = function () {
    ready = true;
    build();
  };
  atlas.src = ATLAS_SRC;

  // Old path rectangles, in their parent's coordinates. They're display:none,
  // so show each one for a moment to measure it.
  function measure(paths, parent) {
    var pr = parent.getBoundingClientRect();
    var scale = parent.offsetWidth ? pr.width / parent.offsetWidth : 1;
    var rects = [];
    paths.forEach(function (el) {
      var prev = el.style.display;
      el.style.display = "block";
      var r = el.getBoundingClientRect();
      el.style.display = prev;
      if (r.width < 1 || r.height < 1) return;
      rects.push({
        x: (r.left - pr.left) / scale,
        y: (r.top - pr.top) / scale,
        w: r.width / scale,
        h: r.height / scale
      });
    });
    return rects;
  }

  // Grid offset that lines the most rectangle edges up with cell edges.
  function bestOrigin(rects) {
    var best = { x: 0, y: 0 };
    var bestErr = { x: Infinity, y: Infinity };
    for (var o = 0; o < T; o += 2) {
      var ex = 0;
      var ey = 0;
      rects.forEach(function (r) {
        [r.x, r.x + r.w].forEach(function (v) {
          var d = (((v - o) % T) + T) % T;
          ex += Math.min(d, T - d);
        });
        [r.y, r.y + r.h].forEach(function (v) {
          var d = (((v - o) % T) + T) % T;
          ey += Math.min(d, T - d);
        });
      });
      if (ex < bestErr.x) { bestErr.x = ex; best.x = o; }
      if (ey < bestErr.y) { bestErr.y = ey; best.y = o; }
    }
    return best;
  }

  function build() {
    if (!ready || document.querySelector(".ground-paths")) return;
    var paths = Array.prototype.slice.call(document.querySelectorAll("#map .path"));
    if (!paths.length) return;
    var parent = paths[0].parentElement;
    var rects = measure(paths, parent);
    if (!rects.length) return;

    var origin = bestOrigin(rects);
    var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    rects.forEach(function (r) {
      minX = Math.min(minX, r.x); minY = Math.min(minY, r.y);
      maxX = Math.max(maxX, r.x + r.w); maxY = Math.max(maxY, r.y + r.h);
    });
    var gx = Math.floor((minX - origin.x) / T) * T + origin.x;
    var gy = Math.floor((minY - origin.y) / T) * T + origin.y;
    var cols = Math.ceil((maxX - gx) / T) + 1;
    var rows = Math.ceil((maxY - gy) / T) + 1;

    // A cell is path if its centre falls inside any old rectangle.
    var grid = [];
    for (var r = 0; r < rows; r++) {
      grid.push([]);
      for (var c = 0; c < cols; c++) {
        var cx = gx + c * T + T / 2;
        var cy = gy + r * T + T / 2;
        grid[r].push(rects.some(function (q) {
          return cx >= q.x && cx < q.x + q.w && cy >= q.y && cy < q.y + q.h;
        }));
      }
    }
    var at = function (r, c) { return r >= 0 && r < rows && c >= 0 && c < cols && grid[r][c]; };

    // The tile set can't draw a strip one cell wide, so drop any cell that
    // isn't part of a 2x2 block, repeating until nothing changes.
    var changed = true;
    while (changed) {
      changed = false;
      for (r = 0; r < rows; r++) {
        for (c = 0; c < cols; c++) {
          if (!grid[r][c]) continue;
          var inBlock = [[-1, -1], [-1, 0], [0, -1], [0, 0]].some(function (d) {
            var r0 = r + d[0], c0 = c + d[1];
            return at(r0, c0) && at(r0 + 1, c0) && at(r0, c0 + 1) && at(r0 + 1, c0 + 1);
          });
          if (!inBlock) { grid[r][c] = false; changed = true; }
        }
      }
    }

    var canvas = document.createElement("canvas");
    canvas.width = cols * T;
    canvas.height = rows * T;
    var ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    for (r = 0; r < rows; r++) {
      for (c = 0; c < cols; c++) {
        if (!grid[r][c]) continue;
        var n = at(r - 1, c), s = at(r + 1, c), w = at(r, c - 1), e = at(r, c + 1);
        var tile;
        if (!n && !w) tile = "top-left";
        else if (!n && !e) tile = "top-right";
        else if (!s && !w) tile = "bottom-left";
        else if (!s && !e) tile = "bottom-right";
        else if (!n) tile = "top";
        else if (!s) tile = "bottom";
        else if (!w) tile = "left";
        else if (!e) tile = "right";
        else if (!at(r - 1, c - 1)) tile = "inner-top-left";
        else if (!at(r - 1, c + 1)) tile = "inner-top-right";
        else if (!at(r + 1, c - 1)) tile = "inner-bottom-left";
        else if (!at(r + 1, c + 1)) tile = "inner-bottom-right";
        else tile = "center";
        ctx.drawImage(atlas, TILES.indexOf(tile) * T, 0, T, T, c * T, r * T, T, T);
      }
    }

    canvas.className = "ground-paths";
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.left = gx + "px";
    canvas.style.top = gy + "px";
    canvas.style.width = canvas.width + "px";
    canvas.style.height = canvas.height + "px";
    parent.insertBefore(canvas, paths[0]);
  }

  // map.html arrives after this script (helpers.js loads it), so wait for it.
  var pending = false;
  var observer = new MutationObserver(function () {
    if (pending) return;
    pending = true;
    requestAnimationFrame(function () {
      pending = false;
      build();
    });
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
})(window);
