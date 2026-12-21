# River-palette rock cliff tiles — asset kit only

16 separate **32×32 PNG tiles**, plus `atlas-32.png` (4×4 cells, no padding) and `tileset.json`. `source-atlas.png` preserves the generated source. These assets are not wired into the app.

| Atlas row | Column 0 | Column 1 | Column 2 | Column 3 |
| --- | --- | --- | --- | --- |
| 0 | rim-nw | rim-n | rim-ne | grass |
| 1 | rim-w | rim-e | grass-b | rock |
| 2 | face-upper-left | face-upper | face-upper-right | stairs-upper |
| 3 | face-lower-left | face-lower | face-lower-right | stairs-lower |

Repeat the middle faces horizontally between left/right caps. Stack the upper and lower rows for a 64px cliff. Stack the two stair tiles to cross it. Extend the grassy top using grass fills, rim edges and outer corners. This set supports rectangular terraces; concave corners and diagonal slopes are not included.

`grass.png` and `grass-b.png` both reuse the existing `grass-meadow.png` exactly: base `#73CDA7`, shadow `#54B991`, highlight `#88D9B6`. The generated rim follows that mint palette. Rocks now target the existing map's muted brown/mauve palette: `#644458`, `#805664`, `#996765`, `#B77E6A`, `#D09978`, `#E9B68A`. The folder keeps its original name for continuity; the golden rock coloring has been replaced.

`assembly-preview.png` demonstrates a 9×6 arrangement and is a preview, not a runtime map asset. To repack from the source:

```powershell
./package.ps1 -Atlas ./source-atlas.png
```

Artwork generated with the built-in imagegen tool; prompts are recorded in `prompts.txt`. Packaging uses nearest-neighbor sampling to native resolution.
