// dock-pass.js
// The dock on the south beach is a pier: walk onto it from the fishing gate and
// you stay on the deck, or walk along the beach and you pass underneath it.
//
// Which one depends on how Dylan arrives over the dock's footprint: from the
// gate above, he's on the deck and can't step off the sides; from the beach at
// either side, he's under it, kept to the strip of sand, and the dock is drawn
// over him (xray-shadow.js shows his silhouette through the planks).
// Called once per frame from GameWorld.update, after physics.

(function (global) {
  "use strict";

  var FEET = 20;                     // PLAYER_COLLIDER_HEIGHT / 2
  var SPAN = { min: 928, max: 1064 }; // dock footprint (world x of Dylan's centre)
  var DECK = { min: 950, max: 1042 }; // centre x allowed between the dock rails
  var TOP = 1342;                    // feet below this are off the grass, onto the dock
  var LANE = { min: 1374, max: 1404 }; // feet range for the beach strip under the dock
  var Z_OVER = 60;                   // dock above Dylan (49) while he's underneath
  var Z_NORMAL = 14;

  var mode = null; // null | "deck" | "under"
  var prev = null;

  function setDockZ(z) {
    var dock = document.getElementById("dock");
    if (dock && dock.style.zIndex !== String(z)) dock.style.zIndex = z;
  }

  function clamp(gw, pos, x, feetY) {
    if (x === pos.x && feetY === pos.y + FEET) return;
    gw.player.setPosition({ x: x, y: feetY - FEET });
    gw.player.setVelocity({ x: x === pos.x ? gw.player.body.velocity.x : 0, y: feetY === pos.y + FEET ? gw.player.body.velocity.y : 0 });
  }

  function update(gw) {
    if (global.RIVER_MODE) return; // the river world's dock is plain walkable planks
    if (!gw || !gw.player || gw.sceneName !== "mainMap") {
      mode = null;
      prev = null;
      setDockZ(Z_NORMAL);
      return;
    }
    var pos = gw.player.getPosition();
    var feet = pos.y + FEET;
    var inSpan = pos.x > SPAN.min && pos.x < SPAN.max;

    if (!mode && inSpan && feet > TOP && prev) {
      mode = prev.inSpan && prev.feet <= TOP ? "deck" : "under";
    }

    if (mode === "deck") {
      if (feet <= TOP) mode = null;
      else clamp(gw, pos, Math.max(DECK.min, Math.min(DECK.max, pos.x)), feet);
    } else if (mode === "under") {
      if (!inSpan) mode = null;
      else clamp(gw, pos, pos.x, Math.max(LANE.min, Math.min(LANE.max, feet)));
    }

    setDockZ(mode === "under" ? Z_OVER : Z_NORMAL);
    var now = gw.player.getPosition();
    prev = { inSpan: now.x > SPAN.min && now.x < SPAN.max, feet: now.y + FEET };
  }

  global.DockPass = { update: update };
})(window);
