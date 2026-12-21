# Wooden picket fences — assets only

17 individual 32×32 PNG cells, a 128×160 atlas with no gutters, and `manifest.json`. Match adjoining connection directions on the 32px grid. N = up, E = right, S = down, W = left. The original 12 tile positions are unchanged; five junctions follow them and the final three atlas cells are empty.

| Piece | Connections | Use |
| --- | --- | --- |
| straight-ew | left + right | Horizontal run |
| straight-ns | up + down | Vertical run |
| corner-se | down + right | Top-left enclosure corner |
| corner-sw | down + left | Top-right enclosure corner |
| corner-ne | up + right | Bottom-left enclosure corner |
| corner-nw | up + left | Bottom-right enclosure corner |
| end-e / end-w / end-s / end-n | Named direction only | Finish an open run |
| post | None | Freestanding post |
| gate-ew | left + right | Closed decorative gate |
| cross-nesw | All four | Four-way `+` split |
| tee-new | up + left + right | T with branch up |
| tee-esw | down + left + right | T with branch down |
| tee-nes | up + down + right | T with branch right |
| tee-nsw | up + down + left | T with branch left |

Gate is a static sprite, not an interactive gate. No collisions or runtime logic are included. `assembly-preview.png` demonstrates assembly and is not a map replacement. The native preview is also included.

Generated with built-in imagegen; exact prompt in `prompt.txt`. `source-atlas.png` preserves the original artwork. Packaging builds corners and end caps from the same horizontal/vertical segments and center post, guaranteeing shared connection-edge pixels. The source sheet is reference artwork; use the packaged individual tiles or `atlas-32.png` for actual assembly. Run `./package.ps1` to rebuild with nearest-neighbor sampling. No game-map files use these assets yet.
