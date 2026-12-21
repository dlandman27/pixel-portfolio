# Golden terrace and fences

These overlays are mounted by `resources/js/river-world.js` in `?world=river` mode. They survive regeneration of the ground image.

The walkable terrace is at world (288, 448), northwest of the plaza. Its stairs face south. The perimeter and rock face have colliders, with a 36px stair opening.

## Reusing the fences

Edit `FENCE_RUNS` near the top of `river-world.js`. Coordinates are world pixels, measured from the top-left of each 48px sprite cell. Every run automatically gets collision and player depth sorting.

```js
{ x: 736, y: 1152, tile: "horizontal", count: 3, dx: 40, dy: 0 }
```

Horizontal sections use a 40px stride to overlap end posts. For individual corners, posts, or gates, use `count: 1, dx: 0, dy: 0`. Vertical sections use `dx: 0, dy: 40`; align corners visually because their rails sit lower in the cell than straight horizontal sections. Gates are closed decorative barriers, not interactive entrances.

The transparent atlas `resources/images/world/golden-fences.png` contains six square cells:

| | Column 0 | Column 1 | Column 2 |
| --- | --- | --- | --- |
| Row 0 | `horizontal` | `vertical` | `northEast` |
| Row 1 | `northWest` | `post` | `gate` |

The example runs sit along the terrace's back edge and beside the lower meadow. Neither blocks a road or the terrace stairs.

## Artwork provenance

Created with the built-in imagegen tool. Final assets: `resources/images/world/golden-terrace.png` and `resources/images/world/golden-fences.png`.

Terrace generation specification: isolated top-down 16-bit RPG grassy terrace, chunky golden ochre rock face and dark crevices, grassy lip, centered south-facing stone staircase, sparse flowers, no buildings or trees, transparent background, intended 3:2 display. Style guided by the user's cliff reference.

Final terrace extraction prompt:

> Remove ONLY the brown background outside this terrace. Make all exterior pixels fully transparent alpha, no colored matte, no glow or shadow outside. Preserve the terrace artwork exactly including grassy top, golden rock face and centered stone stairs. This must be an isolated transparent PNG game sprite. Keep full terrace visible.

Fence generation specification: matching warm honey-ochre timber, chunky capped posts, two rails, dark pixel outlines and upper-left golden highlights. Six equal square cells in a 1536x1024 atlas: horizontal, vertical, north-east corner, north-west corner, end post, closed braced gate. No ground or labels; transparent gaps.

Final fence extraction prompt:

> Prepare this exact six-cell fence sprite atlas for use in a game. Remove ALL white and gray background and ALL soft shadows: these pixels must have alpha ZERO, completely transparent. Include the empty gaps between rails. Preserve all wooden fence pixels and their exact positions. Keep identical 1536x1024 dimensions and 3 by 2 cell layout. Hard pixel edges only, no translucent haze or shadows, no white opaque or translucent background. This is background extraction only; do not redesign or move any fence.
