// Sprite Manager - Handles smooth sprite animation using CSS background-position
// This eliminates glitchiness by using a single sprite sheet per direction

var SpriteManager = (function() {
  // Sprite sheet configuration
  // Each direction has its frames in a single image or we use CSS positioning
  var spriteSheets = {
    front: {
      file: "dylan-front-",
      frames: 7,
      width: 32,
      height: 64
    },
    back: {
      file: "dylan-back-",
      frames: 7,
      width: 32,
      height: 64
    },
    left: {
      file: "dylan-left-",
      frames: 7,
      width: 32,
      height: 64
    },
    right: {
      file: "dylan-right-",
      frames: 7,
      width: 32,
      height: 64
    }
  };

  // Preload all sprite images to prevent flicker
  var preloadedImages = {};
  var preloadedBase = null;
  var lastDirection = "front";
  var lastFrame = 2;

  // Folder for the current outfit (skins.js); classic Dylan otherwise.
  // Bump when the frame images change so browsers drop their cached copies.
  var FRAME_VERSION = "?v=2";

  function spriteBase() {
    return typeof Skins !== "undefined" ? Skins.base() : "resources/images/characters/dylan";
  }

  function sheetUrl(direction) {
    return spriteBase() + "/" + spriteSheets[direction].file;
  }
  
  function preloadSprites() {
    var directions = ['front', 'back', 'left', 'right'];
    directions.forEach(function(direction) {
      var sheet = spriteSheets[direction];
      preloadedImages[direction] = [];
      
      for (var i = 1; i <= sheet.frames; i++) {
        var img = new Image();
        img.src = sheetUrl(direction) + i + ".png" + FRAME_VERSION;
        // Decode up front so swapping frames never shows a blank sprite.
        if (img.decode) img.decode().catch(function () {});
        preloadedImages[direction].push(img);
      }
    });
  }

  // Set sprite frame using preloaded image (prevents flicker)
  function setSpriteFrame(direction, frame) {
    var $dylan = $("#dylan");
    var sheet = spriteSheets[direction];
    
    if (!sheet || frame < 1 || frame > sheet.frames) {
      return;
    }

    // Ensure sprites are preloaded for this direction (and for the current outfit)
    if (preloadedBase !== spriteBase() || !preloadedImages[direction] || !preloadedImages[direction].length) {
      preloadedBase = spriteBase();
      preloadSprites();
    }

    // Skip frame 1 for front direction (wrong height)
    if (direction === "front" && frame === 1) {
      frame = 2;
    }

    // Always use the preloaded image object to prevent flicker (if available)
    // The browser caches these, so switching is smoother
    var img =
      preloadedImages[direction] && preloadedImages[direction][frame - 1]
        ? preloadedImages[direction][frame - 1]
        : null;
    var imageUrl = sheetUrl(direction) + frame + ".png" + FRAME_VERSION;
    lastDirection = direction;
    lastFrame = frame;
    if ($dylan[0]) $dylan[0].setAttribute("data-facing", direction);
    
    // Use the preloaded image if available, otherwise use URL
    // Setting background-image with the same URL pattern helps browser cache
    // Match original CSS: background-size: 32px (maintains aspect ratio)
    // Second layer: the pixel ground shadow, behind the sprite and centred on the
    // line where the boots meet the ground (the frame sits centred in the 64px box).
    $dylan.css({
      "background-image": "url(" + imageUrl + "), url(resources/images/characters/dylan-shadow.png)",
      "background-size": sheet.width + "px, 20px 6px",
      "background-repeat": "no-repeat",
      "background-position": "center, 6px 56px"
    });
  }

  // Initialize sprite manager
  function init() {
    preloadSprites();
  }

  return {
    init: init,
    setSpriteFrame: setSpriteFrame,
    // Redraw the current frame, e.g. after the outfit changes.
    refresh: function () { setSpriteFrame(lastDirection, lastFrame); },
    preloadSprites: preloadSprites
  };
})();

