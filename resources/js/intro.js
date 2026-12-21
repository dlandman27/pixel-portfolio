// intro.js
// Runs the opening once, in order:
//   1. DYLAN / LANDMAN letters fall in (CSS) while the page loads, and the
//      progress bar fills as images load (capped short of full until window load).
//   2. As soon as the letters have landed AND the page has loaded, the
//      letters tumble away and a circle wipe opens on Dylan.
//   3. Dylan drops in, lands with a dust puff, then the tutorial bubble shows.
// Any key/click/tap during the loader skips ahead as soon as loading is done.

(function (global) {
  // Tells GameWorld/startGame to leave the drop, reveal and tutorial to us.
  global.INTRO_SEQUENCE = true;

  var LETTERS_LANDED_MS = 1100; // last letter's fall ends (see .loader-name span delays)
  var SKIP_MIN_MS = 450; // never cut the letters off before they're readable
  var LEAVE_MS = 380; // letters tumbling away
  var IRIS_MS = 650; // circle wipe opening
  var FULL_HOLD_MS = 250; // let the full bar register before the letters leave
  var REDUCED_MOTION =
    global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var startedAt = performance.now();
  var pageLoaded = false;
  var loadedAt = 0;
  var skipRequested = false;
  var finished = false;
  var shownProgress = 0;
  var progressTimer = null;

  function elapsed() {
    return performance.now() - startedAt;
  }

  function maybeBegin() {
    if (finished || !pageLoaded) return;
    var holdUntil = Math.max(skipRequested ? SKIP_MIN_MS : LETTERS_LANDED_MS, loadedAt + FULL_HOLD_MS);
    if (elapsed() < holdUntil) {
      setTimeout(maybeBegin, holdUntil - elapsed());
      return;
    }
    finished = true;
    begin();
  }

  function begin() {
    var loader = document.querySelector(".loading-screen");
    if (typeof startGame === "function") startGame();
    if (!loader) {
      revealDylan();
      return;
    }
    loader.classList.add("is-ready");
    var status = loader.querySelector(".loader-status");
    if (status) status.textContent = "READY";

    if (REDUCED_MOTION) {
      $(loader).fadeOut(250, function () {
        loader.remove();
        revealDylan();
      });
      return;
    }

    loader.classList.add("is-leaving");
    setTimeout(function () {
      openIris(loader, function () {
        loader.remove();
      });
      // Dylan starts falling as the circle opens around him.
      setTimeout(revealDylan, IRIS_MS * 0.35);
    }, LEAVE_MS);
  }

  // Circle wipe centered on Dylan, growing in chunky 8px steps for a retro feel.
  function openIris(loader, done) {
    var dylan = document.getElementById("dylan");
    var r = dylan ? dylan.getBoundingClientRect() : null;
    var cx = r && r.width ? r.left + r.width / 2 : global.innerWidth / 2;
    var cy = r && r.height ? r.top + r.height * 0.6 : global.innerHeight / 2;
    var maxR = Math.hypot(Math.max(cx, global.innerWidth - cx), Math.max(cy, global.innerHeight - cy)) + 16;
    var t0 = performance.now();

    function frame(now) {
      var t = Math.min(1, (now - t0) / IRIS_MS);
      var eased = t * t * (3 - 2 * t);
      var radius = Math.round((eased * maxR) / 8) * 8;
      var mask =
        "radial-gradient(circle at " + cx + "px " + cy + "px, transparent " + radius + "px, #000 " + (radius + 1) + "px)";
      loader.style.webkitMaskImage = mask;
      loader.style.maskImage = mask;
      if (t < 1) requestAnimationFrame(frame);
      else done();
    }
    requestAnimationFrame(frame);
  }

  function revealDylan() {
    var gw = global.playerController && global.playerController.gameWorld;
    if (gw && typeof gw._playIntroDrop === "function") {
      gw._playIntroDrop();
    } else {
      $("#dylan").css("visibility", "visible");
      if (global.playerController) global.playerController.disableInput = false;
    }
    setTimeout(landingPuff, 430);
    setTimeout(function () {
      if (typeof openTutorial === "function" && getCookie("title-screen") != "true") {
        openTutorial();
      }
    }, 750);
  }

  function landingPuff() {
    var gw = global.playerController && global.playerController.gameWorld;
    var map = document.getElementById("map");
    if (!gw || !gw.player || !map) return;
    var pos = gw.player.getPosition();
    var puff = document.createElement("div");
    puff.className = "grab-dust-puff";
    puff.style.left = pos.x - 16 + "px";
    puff.style.top = pos.y + 10 + "px";
    map.appendChild(puff);
    setTimeout(function () { puff.remove(); }, 600);
  }

  // Only moves forward; a bar that slides back reads as broken.
  function setProgress(p) {
    p = Math.max(0, Math.min(1, p));
    if (p <= shownProgress) return;
    shownProgress = p;
    var bar = document.querySelector(".loader-bar");
    if (!bar) return;
    var pct = Math.round(p * 100);
    bar.style.setProperty("--p", p);
    bar.setAttribute("aria-valuenow", pct);
    var label = document.querySelector(".loader-pct");
    if (label) label.textContent = pct + "%";
  }

  // Real image progress where we can see it, with a slow time-based creep so
  // the bar still moves while scripts and CSS backgrounds load. Never shows 100%
  // until the load event fires.
  function trackProgress() {
    var imgs = document.images;
    var done = 0;
    for (var i = 0; i < imgs.length; i++) if (imgs[i].complete) done++;
    var imageRatio = imgs.length ? done / imgs.length : 0;
    var creep = 1 - Math.exp(-elapsed() / 1800);
    setProgress(Math.min(0.95, Math.max(imageRatio, creep) * 0.95));
  }

  function requestSkip(e) {
    if (finished) return;
    skipRequested = true;
    var loader = document.querySelector(".loading-screen");
    if (loader) loader.classList.add("is-skipping");
    maybeBegin();
  }

  global.addEventListener("keydown", requestSkip);
  global.addEventListener("pointerdown", requestSkip);

  $(function () {
    trackProgress();
    progressTimer = setInterval(trackProgress, 120);
  });

  $(global).load(function () {
    pageLoaded = true;
    loadedAt = elapsed();
    clearInterval(progressTimer);
    setProgress(1);
    maybeBegin();
  });
})(window);
