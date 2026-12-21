/* The woodland preview's entrance, fitted to the original map's coordinates.
   Visuals only: the existing bridge corridor and cave scene trigger stay in charge. */
(function (root) {
  'use strict';
  var state = null;
  var names = {
    cliff: 'north-original-palette/cliff-terrace.png', grotto: 'north-original-palette/stone-grotto.png',
    waterfall: 'north-original-palette/waterfall-cliff.png',
    pine: 'north-original-palette/pine-tree.png', rock: 'north-original-palette/moss-rocks.png',
    foliage: 'north-original-palette/fern-daisies.png', reeds: 'north-original-palette/river-reeds.png',
    water: 'tiles/water.png'
  };
  function hash(x, y) {
    var n = Math.imul(x + 137, 374761393) ^ Math.imul(y + 71, 668265263);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  function riverTop(x) { return 188 + Math.sin(x / 139) * 8 + Math.sin(x / 47) * 3; }
  function riverBottom(x) { return 350 + Math.sin(x / 151 + 1) * 8; }
  function inRiver(x, y) { return y > riverTop(x) && y < riverBottom(x); }
  function canvas(w, h) {
    var c = document.createElement('canvas'); c.width = w; c.height = h; return c;
  }
  function layer(map, c, name, x, y, w, h, z) {
    c.className = 'north-entrance-art'; c.dataset.northObject = name;
    c.setAttribute('aria-hidden', 'true');
    c.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px;z-index:' + z;
    map.appendChild(c); return c;
  }
  function load(path) {
    return new Promise(function (resolve, reject) {
      var image = new Image(); image.onload = function () { resolve(image); };
      image.onerror = function () { reject(new Error('Entrance asset failed: ' + path)); };
      image.src = 'resources/images/' + path;
    });
  }
  function sprite(map, images, name, asset, x, y, w, h, z, crop) {
    var c = canvas(Math.round(w / 2), Math.round(h / 2));
    var ctx = c.getContext('2d', { willReadFrequently: true }); ctx.imageSmoothingEnabled = false;
    var img = images[asset], rect = crop || [0, 0, img.width, img.height];
    ctx.drawImage(img, rect[0], rect[1], rect[2], rect[3], 0, 0, c.width, c.height);
    var data = ctx.getImageData(0, 0, c.width, c.height);
    for (var i = 3; i < data.data.length; i += 4) data.data[i] = data.data[i] < 160 ? 0 : 255;
    ctx.putImageData(data, 0, 0);
    return layer(map, c, name, x, y, w, h, z);
  }
  function terrain(map, images) {
    var tile = canvas(16, 16), t = tile.getContext('2d', { willReadFrequently: true });
    t.imageSmoothingEnabled = false;
    t.drawImage(images.water, 0, 0, 16, 16);
    var data = t.getImageData(0, 0, 16, 16).data, water = [];
    for (var i = 0; i < data.length; i += 4) {
      var rgb = [data[i], data[i + 1], data[i + 2]];
      water.push('rgb(' + rgb.join(',') + ')');
    }
    var c = canvas(1000, 280), ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    for (var y = 0; y < 280; y++) for (var x = 0; x < 1000; x++) {
      var wx = x * 2, wy = y * 2 - 160, top = riverTop(wx), bottom = riverBottom(wx);
      if (inRiver(wx, wy)) {
        ctx.fillStyle = water[(y % 16) * 16 + x % 16];
      } else if (wx >= 952 && wx <= 1040 && wy >= 116) {
        ctx.fillStyle = ['#c5a773', '#c9ac79', '#bfa16e'][Math.floor(hash(x, y) * 3)];
      } else {
        // Leave land transparent over the original CSS grass tileset.
        continue;
      }
      ctx.fillRect(x, y, 1, 1);
      if ((wy > top && wy < top + 3) || (wy > bottom - 3 && wy < bottom)) {
        ctx.fillStyle = '#366656'; ctx.fillRect(x, y, 1, 1);
      }
    }
    layer(map, c, 'river-terrain', 0, -160, 2000, 560, 8);
    var mask = new Path2D();
    mask.moveTo(0, riverTop(0) / 2);
    for (var bank = 0; bank <= 1000; bank++) mask.lineTo(bank, riverTop(bank * 2) / 2);
    for (var bank = 1000; bank >= 0; bank--) mask.lineTo(bank, riverBottom(bank * 2) / 2);
    mask.closePath();
    return { canvas: layer(map, canvas(1000, 200), 'river-ripples', 0, 0, 2000, 400, 9), mask: mask };
  }
  function mountainShore(map) {
    var face = canvas(1000, 200), ctx = face.getContext('2d');
    // A continuous exposed face under the lawn gives the cave terrace height.
    // The bridge deck sits above this continuous ledge; the waterfall also
    // overlaps the cut rather than interrupting the mountain's foundation.
    for (var x = 0; x < 1000; x++) {
      var edge = Math.floor(riverTop(x * 2) / 2);
      var depth = 16 + Math.floor(hash(Math.floor(x / 13), 41) * 4);
      for (var d = 0; d < depth; d++) {
        var grain = hash(Math.floor(x / 2), Math.floor(d / 1.5));
        var crack = hash(Math.floor(x / 5), 7) > .9 && d > 4;
        ctx.fillStyle = d < 2 ? '#2d7156' : d < 4 ? '#aaa88a' :
          d > depth - 4 ? '#525f4e' : crack ? '#626c58' :
          grain > .7 ? '#92947a' : grain > .3 ? '#81866e' : '#737b63';
        ctx.fillRect(x, edge + d, 1, 1);
      }
      // Ground contact shadow and a quiet broken foam line below the rock face.
      ctx.fillStyle = '#214e5c66'; ctx.fillRect(x, edge + depth, 1, 2);
      if (hash(Math.floor(x / 5), 11) > .64) {
        ctx.fillStyle = '#a5d9df88'; ctx.fillRect(x, edge + depth + 2, 1, 1);
      }
    }
    layer(map, face, 'mountain-shore', 0, 0, 2000, 400, 9);
  }
  async function mount(map) {
    if (!map || map.dataset.northEntrance) return;
    map.dataset.northEntrance = 'loading';
    try {
      var keys = Object.keys(names), loaded = await Promise.all(keys.map(function (key) { return load(names[key]); }));
      if (!map.isConnected) return;
      var images = {}; keys.forEach(function (key, i) { images[key] = loaded[i]; });
      var ripples = terrain(map, images);
      mountainShore(map);
      // Two overlapping cliff tiers frame the doorway, with clear space for the falls.
      for (var x = -80, i = 0; x < 2000; x += 136, i++) {
        sprite(map, images, 'cliff-back-' + i, 'cliff', x, -142 + hash(i, 2) * 24, 212, 206, 12);
        if (x > 790 && x < 1100 || x > 1220 && x < 1430) continue;
        sprite(map, images, 'cliff-front-' + i, 'cliff', x - 18, -6 + hash(i, 3) * 16, 204, 174, 14);
      }
      // Join the smaller doorway's east flank to the cliff, behind the lantern
      // and shoulder rocks. Its western edge stays outside the cave corridor.
      sprite(map, images, 'cave-east-cliff', 'cliff', 1028, -34, 216, 216, 14);
      [[730,45,160,130],[1108,28,158,148],[674,117,146,82],[1132,117,130,86],[1460,92,168,114]].forEach(function (p, i) {
        sprite(map, images, 'rock-shoulder-' + i, 'rock', p[0], p[1], p[2], p[3], 16);
      });
      [[54,-132,140,200],[264,-88,112,168],[452,-151,132,198],[642,-102,110,168],
        [785,-164,104,156],[1118,-162,112,170],[1496,-114,126,188],[1736,-140,142,212],[1890,-64,108,164]].forEach(function (p, i) {
        sprite(map, images, 'pine-' + i, 'pine', p[0], p[1], p[2], p[3], 18);
      });
      var falls = sprite(map, images, 'waterfall', 'waterfall', 1236, -112, 226, 348, 20);
      // The doorway is right of the PNG's center. Anchor its actual opening
      // (source x=788/1448) to the bridge center, rather than centering the rocks.
      var grottoWidth = 208;
      var grottoLeft = Math.round(996 - grottoWidth * 788 / 1448);
      sprite(map, images, 'grotto', 'grotto', grottoLeft, 30, grottoWidth, 156, 48);
      for (var bankX = 38, n = 0; bankX < 2000; bankX += 78, n++) {
        if (bankX > 840 && bankX < 1100) continue;
        var treeHeight = 98 + Math.floor(hash(n, 84) * 14);
        sprite(map, images, 'river-bank-tree-' + n, 'pine', bankX,
          riverBottom(bankX) + 24 - treeHeight, treeHeight * 2 / 3, treeHeight, 48);
      }
      [[420,202],[680,208],[1150,205],[1554,207],[1770,210],[355,330],[624,325],[1150,326],[1540,332]].forEach(function (p, i) {
        sprite(map, images, 'river-reeds-' + i, 'reeds', p[0], p[1], 30, 44, 48);
      });
      [[520,264],[738,280],[1180,300],[1630,268]].forEach(function (p, i) {
        sprite(map, images, 'river-islet-' + i, 'rock', p[0], p[1], 48, 30, 15);
      });
      var f = falls.getContext('2d', { willReadFrequently: true }), pixels = f.getImageData(0, 0, falls.width, falls.height), flowing = [];
      for (var at = 0; at < pixels.data.length; at += 4) {
        if (pixels.data[at + 3] && pixels.data[at + 1] > 120 && pixels.data[at + 2] > 140 && pixels.data[at] < pixels.data[at + 1] * .78) flowing.push(at);
      }
      var riverContext = ripples.canvas.getContext('2d');
      state = { map: map, context: riverContext, riverMask: ripples.mask, falls: f, pixels: pixels,
        base: new Uint8ClampedArray(pixels.data), flowing: flowing, width: falls.width, frame: -1 };
      map.classList.add('has-woodland-north'); map.dataset.northEntrance = 'ready';
      update(0);
    } catch (error) {
      map.querySelectorAll('.north-entrance-art').forEach(function (el) { el.remove(); });
      delete map.dataset.northEntrance;
      console.warn('The original entrance is still available.', error);
    }
  }
  function update(now) {
    if (!state || document.hidden || state.map.style.display === 'none') return;
    var reduced = root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var frame = reduced ? 0 : Math.floor(now / 100);
    if (frame === state.frame) return;
    state.frame = frame;
    var c = state.context; c.clearRect(0, 0, 1000, 200);
    var time = reduced ? 0 : now / 1000;
    // Keep the water texture still. Sparse, low-contrast highlights provide
    // a gentle current without moving or shimmering the whole river.
    c.save(); c.clip(state.riverMask);
    for (var y = 100; y < 175; y += 18) for (var x = 8; x < 1000; x += 64) {
      var px = x + Math.floor(time * .7) % 64, py = y + Math.floor(hash(x, y) * 4);
      if (!inRiver(px * 2, py * 2) || px > 467 && px < 531) continue;
      c.fillStyle = hash(x, y) > .7 ? '#d4f5ff30' : '#7ed6f324';
      c.fillRect(px, py, 2 + Math.floor(hash(y, x) * 3), 1);
    }
    c.restore();
    state.flowing.forEach(function (i) {
      var x = i / 4 % state.width, y = Math.floor(i / 4 / state.width);
      var band = ((y - Math.floor(time * 8) + Math.floor(x / 3) * 5) % 19 + 19) % 19;
      var light = band < 3 ? 8 : band < 6 ? -4 : 0;
      for (var channel = 0; channel < 3; channel++) state.pixels.data[i + channel] = state.base[i + channel] + light;
    });
    state.falls.putImageData(state.pixels, 0, 0);
  }
  root.NorthEntrance = { mount: mount, update: update };
})(window);
