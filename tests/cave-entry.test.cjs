const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

function entrance(reducedMotion = false) {
  const context = vm.createContext({
    console, CollisionWorld: function () {},
    matchMedia: () => ({ matches: reducedMotion })
  });
  context.window = context;
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../resources/js/game/game-world.js'), 'utf8'), context);
  const world = new context.GameWorld();
  const handlers = {};
  let physicsSteps = 0;
  world.sceneName = 'mainMap';
  world.player = { setVelocity() {} };
  world.collisionWorld = {
    on(name, handler) { handlers[name] = handler; },
    update() { physicsSteps++; }
  };
  // Keep the real transition/trigger/update logic; isolate DOM and scene assets.
  world.clearColliderDebugOverlays = () => {};
  world.syncToDom = () => {};
  world.updateAnimation = world.updateDoors = world.updateZIndexes = () => {};
  world._buildScene = (name, spawn) => { world.sceneName = name; world.spawn = spawn; };
  world._wireSceneTriggers({ triggers: [{
    tag: 'caveEntrance', nextScene: 'cave', nextSpawn: { x: 1000, y: 1156 }
  }] });
  const enter = () => handlers['enter:caveEntrance']();
  const tick = () => world.update(20, { x: 0, y: -1 });
  return { world, enter, tick, physicsSteps: () => physicsSteps };
}

test('entry fades before changing scenes, freezes walking, and restores visibility inside', () => {
  const { world, enter, tick, physicsSteps } = entrance();
  enter();
  assert.equal(world.sceneName, 'mainMap', 'do not teleport before the fade');
  for (let i = 0; i < 5; i++) tick();
  assert.ok(world._sceneOpacity > 0 && world._sceneOpacity < 1);
  assert.equal(physicsSteps(), 0, 'held movement cannot walk through the entrance during the fade');
  for (let i = 0; i < 40 && world.sceneName === 'mainMap'; i++) tick();
  assert.equal(world.sceneName, 'cave');
  assert.equal(world.spawn.x, 1000);
  assert.equal(world.spawn.y, 1156);
  assert.equal(world._sceneOpacity, 0, 'switch scenes while invisible');
  for (let i = 0; i < 30; i++) tick();
  assert.equal(world._sceneOpacity, 1);
  assert.ok(physicsSteps() > 0, 'movement resumes after the fade');
});

test('repeated entrance events cannot restart the fade', () => {
  const { world, enter, tick } = entrance();
  enter();
  for (let i = 0; i < 30 && world.sceneName === 'mainMap'; i++) { enter(); tick(); }
  assert.equal(world.sceneName, 'cave');
});

test('a different scene change cancels pending cave entry and restores visibility', () => {
  const { world, enter, tick } = entrance();
  enter();
  tick();
  world.changeScene('tent1');
  for (let i = 0; i < 30; i++) tick();
  assert.equal(world.sceneName, 'tent1');
  assert.equal(world._sceneOpacity, 1);
});

test('reduced motion enters immediately and leaves the character visible', () => {
  const { world, enter } = entrance(true);
  enter();
  assert.equal(world.sceneName, 'cave');
  assert.equal(world._sceneOpacity, 1);
});
