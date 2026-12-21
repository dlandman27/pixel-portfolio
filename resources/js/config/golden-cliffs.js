// Modular 32px golden cliff terrain. Each entry is an independently reusable tile
// from resources/images/tiles/golden-cliffs/.
(function (global) {
  "use strict";
  var names = [
    "rim-nw", "rim-n", "rim-ne", "grass",
    "rim-w", "rim-e", "grass-b", "rock",
    "face-upper-left", "face-upper", "face-upper-right", "stairs-upper",
    "face-lower-left", "face-lower", "face-lower-right", "stairs-lower"
  ];
  // spec: { x, y, cols, rows, stairCol | stairCols: [..], northOpen: [[x0, x1], ..],
  //         westOpen / eastOpen: [[y0, y1], ..], openTop, north, west, east }
  // northOpen gaps are world x ranges left walkable in the back rim (e.g. a cave mouth).
  // openTop leaves out the grass fill so the ground (roads, props) shows on the raised top.
  // north: false drops the back rim, for a tier whose back edge meets a higher tier's face.
  // west / east: false drop a side rim, where two pieces join into one stepped plateau
  // (the faces can sit at different depths). stairCols: [] is allowed for a piece
  // reached across such a join.
  function build(spec) {
    var cols = spec.cols, rows = spec.rows;
    var stairs = spec.stairCols || [spec.stairCol];
    var stairless = Array.isArray(spec.stairCols) && spec.stairCols.length === 0;
    if (!Number.isInteger(cols) || cols < 3 || !Number.isInteger(rows) || rows < 4 ||
        !(stairs.length || stairless) || !stairs.every(function (s) { return Number.isInteger(s) && s >= 1 && s < cols - 1; })) {
      throw new Error("Cliff terraces need 3+ columns, 4+ rows and an interior stair column.");
    }
    stairs = stairs.slice().sort(function (a, b) { return a - b; });
    var north = spec.north !== false, west = spec.west !== false, east = spec.east !== false;
    var tiles = [], solids = [];
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var name;
        if (r >= rows - 2) {
          var level = r === rows - 2 ? "upper" : "lower";
          name = stairs.indexOf(c) >= 0 ? "stairs-" + level : "face-" + level +
            (c === 0 ? "-left" : c === cols - 1 ? "-right" : "");
        } else if (r === 0 && north) {
          name = c === 0 && west ? "rim-nw" : c === cols - 1 && east ? "rim-ne" : "rim-n";
        } else {
          name = c === 0 && west ? "rim-w" : c === cols - 1 && east ? "rim-e" :
            spec.openTop ? null : (c + r) % 3 ? "grass" : "grass-b";
        }
        if (name) tiles.push({ name: name, x: spec.x + c * 32, y: spec.y + r * 32 });
      }
    }
    var W = cols * 32, H = rows * 32, faceY = (rows - 2) * 32, rects = [];
    // Back rim, minus any open gaps
    var from = 0;
    (north ? spec.northOpen || [] : []).forEach(function (gap) {
      var a = gap[0] - spec.x, b = gap[1] - spec.x;
      if (a > from) rects.push([from, 0, a - from, 5]);
      from = Math.max(from, b);
    });
    if (north && from < W) rects.push([from, 0, W - from, 5]);
    // Side rims, minus any open gaps (world y ranges, e.g. onto a bridge)
    var top = north ? 5 : 0;
    [[0, spec.westOpen, west], [W - 5, spec.eastOpen, east]].forEach(function (side) {
      if (!side[2]) return;
      var y = top;
      (side[1] || []).forEach(function (gap) {
        var a = gap[0] - spec.y, b = gap[1] - spec.y;
        if (a > y) rects.push([side[0], y, 5, a - y]);
        y = Math.max(y, b);
      });
      if (y < H) rects.push([side[0], y, 5, H - y]);
    });
    // Rock face between the stair columns; each 32px stair column stays open.
    var left = 0;
    stairs.concat([cols]).forEach(function (s) {
      if (s > left) rects.push([left * 32, faceY, (s - left) * 32, 64]);
      left = s + 1;
    });
    rects.forEach(function (b) {
      solids.push({ x: spec.x + b[0], y: spec.y + b[1], width: b[2], height: b[3], tag: "river-terrace" });
    });
    return { x: spec.x, y: spec.y, width: W, height: H, tiles: tiles, solids: solids };
  }
  global.GoldenCliffs = { tileSize: 32, names: names, build: build };
  // World coordinates align with the river grid (originY 312, so grid row r is
  // y 312 + 32r). The land steps down in tiers: the top strip under the north
  // cliffs, then the north-west meadow and the east highlands, then the town, then
  // the beach. Stairs land on the roads. The top strip west of the falls is split
  // by the cave pass: the town hall road runs up between the two cliffs to the cave.
  global.RIVER_TERRACES = [
    { x: 0, y: 184, cols: 29, rows: 5, stairCols: [10] },                              // west of the pass
    { x: 1056, y: 184, cols: 6, rows: 5, stairCols: [2], eastOpen: [[200, 268]] },     // pass to the falls bridge
    { x: 1504, y: 184, cols: 16, rows: 5, stairCols: [3], westOpen: [[200, 268]] },
    // NW meadow (the cottage neighborhood), stepped: the west piece reaches a row
    // further south than the east piece, which has the stairs down to the main road.
    { x: 0, y: 344, cols: 11, rows: 9, stairCols: [], openTop: true, north: false, east: false },
    { x: 352, y: 344, cols: 12, rows: 8, stairCols: [1, 2], openTop: true, north: false, west: false },
    { x: 1568, y: 344, cols: 14, rows: 7, stairCols: [1, 2], openTop: true, north: false }     // east highlands, rows 1-7
  ];
  // The falls pool between them, x 1248-1504, feeding the south river, with a
  // plank bridge across it joining the two top plateaus (deck walkable y 200-268).
  global.RIVER_POOL = { x: 1248, y: 184, width: 256, height: 160, bridge: { y: 184, deckTop: 200, deckBottom: 268 } };
  // The cave pass between the two west cliffs, at town level, x 928-1056 (grid
  // cols 29-32), from the town hall road (cols 30-31) up to the cave mouth.
  global.RIVER_CAVE_PASS = { x: 928, width: 128, top: 184, roadX: 960, roadWidth: 64 };
})(window);
