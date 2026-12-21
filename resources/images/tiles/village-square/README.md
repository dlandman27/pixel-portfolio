# Village square kit — assets only

No map or application changes. Generated with built-in imagegen to match the cottage kit's timber, slate, and stone materials. Each subfolder contains individual PNGs, a native atlas, a manifest, the high-resolution source, and its generation prompt.

- **paving/**: 16 tiles, 32×32 each. Muted gray-brown cobbles, worn/moss variations, straight borders, corners and alternate corners. Native atlas: 128×128. South edging reuses north edging rotated 180 degrees. Alternate corners are decorative variants, not a complete concave autotile set.
- **town-hall/**: 16 tiles, 32×32 each, assembled in manifest order as a 4×4 building. Slate roof, finished ridge cap, clock gable, timber walls, window boxes, stone footing and double doors. Native atlas: 128×128. Roof and paired clock/door pieces have fixed joins; this is not an arbitrary-width roof generator.
- **props/**: six transparent 64×64 sprite cells: small fountain, bench, lamp, planter, noticeboard and flower urn. Native atlas: 192×128. Transparent space is retained around each object; size is the sprite cell rather than its occupied footprint. Static sprites, no animation or collision data.
- **courtyard/**: six additional 64×64 sprite cells: shrubs, hedge, flower bed, tree, market cart and entrance steps. Includes a native atlas, manifest, imagegen prompt and an example layout JSON.

`courtyard-preview.png` shows the proposed compact courtyard at 2× nearest-neighbor scale, assembled from these actual assets. `courtyard-preview-native.png` is its 512×448 native version. The fountain is offset to keep the south-to-hall approach open; street connections remain on both sides. This is a standalone design preview, not an edit to the game map. Rebuild with `./build-courtyard-preview.ps1`.

`assembly-preview.png` is a sample composition built from the packaged assets, not a map replacement. For production use, import individual tiles or the native atlases with nearest-neighbor filtering and no atlas padding. Test chosen tile combinations in your editor; the set is not a full terrain autotile ruleset.

Run `./package.ps1` to rebuild individual assets, native atlases, manifests and the preview from the three source atlases. Generation edits removed diagram lines/background haze and finished the roof apex while preserving the tile layout.
