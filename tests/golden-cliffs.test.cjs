const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const context = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../resources/js/config/golden-cliffs.js'), 'utf8'), context);
const cliffs = context.window.GoldenCliffs;

test('different terrace dimensions reuse the same 32px tiles and keep stairs open', () => {
  for (const [cols, rows, stairCol] of [[9, 6, 4], [5, 4, 1], [14, 8, 11]]) {
    const terrain = cliffs.build({ x: 288, y: 440, cols, rows, stairCol });
    assert.equal(terrain.tiles.length, cols * rows);
    assert.equal(new Set(terrain.tiles.map(t => `${t.x},${t.y}`)).size, cols * rows);
    assert(terrain.tiles.every(t => cliffs.names.includes(t.name)));
    assert.equal(terrain.tiles.filter(t => t.name.startsWith('stairs-')).length, 2);
    const stairX = 288 + stairCol * 32 + 16;
    const blocked = (x, y) => terrain.solids.some(s => x + 10 > s.x && x - 10 < s.x + s.width && y + 7 > s.y && y - 7 < s.y + s.height);
    for (let y = 440 + rows * 32 + 16; y >= 472; y--) assert.equal(blocked(stairX, y), false);
    assert(blocked(304, 440 + (rows - 1) * 32));
    assert(blocked(289, 488));
  }
});

test('invalid dimensions and stair placements fail explicitly', () => {
  for (const spec of [{ cols: 2, rows: 6, stairCol: 1 }, { cols: 9, rows: 3, stairCol: 4 }, { cols: 9, rows: 6, stairCol: 0 }]) {
    assert.throws(() => cliffs.build({ x: 0, y: 0, ...spec }), /Cliff terraces need/);
  }
});

test('a wide terrace can have several stair columns and open gaps in its back rim', () => {
  const terrain = cliffs.build({ x: 0, y: 184, cols: 39, rows: 5, stairCols: [10, 30], northOpen: [[950, 1040]] });
  assert.equal(terrain.tiles.filter(t => t.name.startsWith('stairs-')).length, 4);
  const blocked = (x, y) => terrain.solids.some(s => x + 10 > s.x && x - 10 < s.x + s.width && y + 7 > s.y && y - 7 < s.y + s.height);
  for (const stairX of [10 * 32 + 16, 30 * 32 + 16]) {
    for (let y = 184 + 5 * 32 + 16; y >= 216; y--) assert.equal(blocked(stairX, y), false);
  }
  assert.equal(blocked(995, 186), false); // walk north through the gap
  assert(blocked(600, 186) && blocked(1100, 186)); // the rest of the back rim holds
  assert(blocked(600, 184 + 4 * 32)); // rock face between the stairs
});

test('a see-through tier under another one: no grass fill, no back rim, 2-wide stairs', () => {
  const terrain = cliffs.build({ x: 0, y: 344, cols: 23, rows: 8, stairCols: [12, 13], openTop: true, north: false });
  const names = terrain.tiles.map(t => t.name);
  assert(!names.includes('grass') && !names.includes('grass-b')); // the ground shows through
  assert(!names.some(n => n.startsWith('rim-n'))); // the tier above sits on its back edge
  assert.equal(names.filter(n => n.startsWith('stairs-')).length, 4);
  const blocked = (x, y) => terrain.solids.some(s => x + 10 > s.x && x - 10 < s.x + s.width && y + 7 > s.y && y - 7 < s.y + s.height);
  assert.equal(blocked(200, 346), false); // nothing along the back
  for (let y = 344 + 8 * 32 + 16; y >= 376; y--) assert.equal(blocked(12 * 32 + 32, y), false); // 64px stair gap
  assert(blocked(200, 344 + 7 * 32)); // rock face
  assert(blocked(2, 400)); // side rim
});

test('side rims can open onto a bridge', () => {
  const terrain = cliffs.build({ x: 1504, y: 184, cols: 16, rows: 5, stairCols: [3], westOpen: [[200, 268]] });
  const blocked = (x, y) => terrain.solids.some(s => x + 10 > s.x && x - 10 < s.x + s.width && y + 7 > s.y && y - 7 < s.y + s.height);
  for (let x = 1480; x <= 1560; x++) assert.equal(blocked(x, 234), false); // step off the bridge onto the plateau
  assert(blocked(1504, 192) || blocked(1500, 192)); // rim above the gap holds
  assert(blocked(1500, 275)); // and below it
  const west = cliffs.build({ x: 0, y: 184, cols: 39, rows: 5, stairCols: [10], eastOpen: [[200, 268]] });
  const wBlocked = (x, y) => west.solids.some(s => x + 10 > s.x && x - 10 < s.x + s.width && y + 7 > s.y && y - 7 < s.y + s.height);
  assert.equal(wBlocked(1248, 234), false);
  assert(wBlocked(1248, 275));
});

test('two pieces join into one stepped plateau: no rim where they meet, the deeper piece needs no stairs', () => {
  const deep = cliffs.build({ x: 0, y: 344, cols: 11, rows: 9, stairCols: [], openTop: true, north: false, east: false });
  const shallow = cliffs.build({ x: 352, y: 344, cols: 12, rows: 8, stairCols: [1, 2], openTop: true, north: false, west: false });
  const solids = deep.solids.concat(shallow.solids);
  const blocked = (x, y) => solids.some(s => x + 10 > s.x && x - 10 < s.x + s.width && y + 7 > s.y && y - 7 < s.y + s.height);
  for (let x = 200; x <= 500; x++) assert.equal(blocked(x, 450), false, 'walk across the join at x=' + x);
  assert(!deep.tiles.some(t => t.name === 'rim-e') && !shallow.tiles.some(t => t.name === 'rim-w'));
  assert(blocked(500, 344 + 7 * 32)); // the shallow piece's face
  assert(blocked(200, 344 + 8 * 32)); // the deep piece's face, a row lower: the step
  assert.equal(deep.tiles.filter(t => t.name.startsWith('stairs-')).length, 0);
  assert.throws(() => cliffs.build({ x: 0, y: 0, cols: 9, rows: 6 }), /Cliff terraces need/); // stairs still required unless given as []
});
