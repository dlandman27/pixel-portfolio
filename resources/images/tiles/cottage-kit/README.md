# Modular cottage kit — assets only

24 separate **32×32 PNG tiles**, a native `atlas-32.png` (6 columns × 4 rows, no padding), and `tileset.json`. No application code references this kit.

Two roof materials: terracotta and charcoal slate. Two facades: cream timber and pale blue timber. Each facade includes corner walls, an upper window, lower windows with planters, a door and stone footing.

## Assembly

Build a 3×4 tile cottage (96×128 pixels):

1. Roof top-left, peak, top-right.
2. Roof eave-left, center, eave-right.
3. Facade wall-left, upper-window, wall-right.
4. Facade window-planter-left, door, window-planter-right.

Either roof fits either facade. `assembly-preview.png` demonstrates all four combinations. Individual tiles can be reused, but these gable slopes are designed for a three-tile-wide roof; arbitrary roof widths need additional slope pieces. Doors/windows include their wall background rather than being independent transparent overlays.

The atlas contains terracotta roof pieces in the upper-left 3×2 cells, slate in the upper-right, cream facade in the lower-left, and blue facade in the lower-right.

`source-atlas.png` preserves the original high-resolution artwork. `package.ps1` splits it into native tiles using nearest-neighbor sampling:

```powershell
./package.ps1 -Atlas ./source-atlas.png
```

Created with built-in imagegen, inspired by the user's house references. Exact prompts are in `prompts.txt`.
