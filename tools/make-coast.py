"""Build the ocean's cliff-and-beach strip from the 32px autotiles.

Usage: python3 tools/make-coast.py <beach-ocean/32px dir> <water tile png> <land-cliffs/32px dir>
Writes resources/images/tiles/ocean-coast.png (2000 x 192) and
resources/js/config/coast.colliders.js (solids for the cliff and the surf).

Rows down from world y=1304 (on the grass tile grid, so the tiles' grass matches
the meadow): grass, a rock cliff face, the sand beach, sandy points of varying
depth, then ocean. Wooden stairs cut through the cliff in a couple of places,
and the dock under the fishing gate is the other way down.
Sand cells pick their tile from grass neighbours and ocean cells from sand
neighbours; tile names list those sides clockwise (top, inner-top-right, right,
inner-bottom-right, bottom, inner-bottom-left, left, inner-top-left). The ocean
tiles' own deep-water colours are swapped for the given water tile (the pond
water), pixel for pixel, so surf and sand stay and the sea matches.
"""
import math, os, sys
from PIL import Image

TILES, WATER_PATH, CLIFFS = sys.argv[1], sys.argv[2], sys.argv[3]
WATER_TILE = Image.open(WATER_PATH).convert("RGBA")
DEEP = {(83, 105, 189, 255), (120, 141, 218, 255), (104, 127, 208, 255)}  # ocean.png
STAIRS_SRC = "resources/images/stairs/stairs-front.png"

T, COLS, ROWS = 32, 63, 6
ORIGIN_Y = 1304
DOCK = (940, 1052)  # dock planks (world x): open through the cliff and the surf
GATE = (900, 1100)  # keep the beach shallow under the fishing gate and dock
STAIRS = [18, 46]   # left column of each two-column staircase
GRASS, CLIFF, STEP, SAND, WATER = "g", "c", "t", "s", "w"

def noise(x, seed):
    # smooth 1D value noise, stable between runs
    def h(i):
        n = (i * 374761393 + seed * 668265263) & 0xFFFFFFFF
        n = (n ^ (n >> 13)) * 1274126177 & 0xFFFFFFFF
        return ((n ^ (n >> 16)) & 0xFFFF) / 0xFFFF
    i, f = int(math.floor(x)), x - math.floor(x)
    f = f * f * (3 - 2 * f)
    return h(i) * (1 - f) + h(i + 1) * f

# Sandy points reaching one or two extra rows into the sea
points = [[False] * COLS for _ in range(2)]
for c in range(COLS):
    x = c * T + T / 2
    if GATE[0] <= x <= GATE[1]:
        continue
    if noise(c / 3.2, 146) > 0.55:
        points[0][c] = True
        if noise(c / 2.1, 19) > 0.6:
            points[1][c] = True
# No one-cell slivers: a lone point or gap in a row reads as a glitch.
for r in (0, 1):
    for c in range(1, COLS - 1):
        if points[r][c] != points[r][c - 1] and points[r][c] != points[r][c + 1]:
            points[r][c] = points[r][c - 1]
for c in range(COLS):  # outer points must stand on inner ones
    if points[1][c] and not points[0][c]:
        points[1][c] = False

steps = {c for s in STAIRS for c in (s, s + 1)}
grid = [[GRASS] * COLS,
        [STEP if c in steps else CLIFF for c in range(COLS)],
        [SAND] * COLS,
        [SAND if points[0][c] else WATER for c in range(COLS)],
        [SAND if points[1][c] else WATER for c in range(COLS)],
        [WATER] * COLS]

def kind(r, c):
    c = max(0, min(COLS - 1, c))
    if r < 0:
        return GRASS
    if r >= ROWS:
        return WATER
    return grid[r][c]

def edge_name(r, c, is_other):
    n, e, s, w = (is_other(kind(r - 1, c)), is_other(kind(r, c + 1)),
                  is_other(kind(r + 1, c)), is_other(kind(r, c - 1)))
    ne, se = is_other(kind(r - 1, c + 1)), is_other(kind(r + 1, c + 1))
    sw, nw = is_other(kind(r + 1, c - 1)), is_other(kind(r - 1, c - 1))
    parts = []
    if n: parts.append("top")
    if ne and not n and not e: parts.append("inner-top-right")
    if e: parts.append("right")
    if se and not s and not e: parts.append("inner-bottom-right")
    if s: parts.append("bottom")
    if sw and not s and not w: parts.append("inner-bottom-left")
    if w: parts.append("left")
    if nw and not n and not w: parts.append("inner-top-left")
    return "_".join(parts)

def tile_path(r, c):
    k = grid[r][c]
    if k == GRASS:
        return os.path.join(TILES, "grass.png")
    if k in (CLIFF, STEP):
        return os.path.join(CLIFFS, "grass/sand-cliff/wall-sand-bottom.png")
    if k == SAND:
        name = edge_name(r, c, lambda o: o == GRASS)
        return os.path.join(TILES, "sand/%s.png" % name if name else "sand.png")
    name = edge_name(r, c, lambda o: o != WATER)
    return os.path.join(TILES, "ocean/%s.png" % name if name else "ocean.png")

def load(path):
    im = Image.open(path).convert("RGBA")
    if os.path.basename(os.path.dirname(path)) == "ocean" or path.endswith("ocean.png"):
        px, wp = im.load(), WATER_TILE.load()
        for y in range(T):
            for x in range(T):
                if px[x, y] in DEEP:
                    px[x, y] = wp[x, y]
    return im

out = Image.new("RGBA", (COLS * T, ROWS * T))
cache = {}
for r in range(ROWS):
    for c in range(COLS):
        p = tile_path(r, c)
        if p not in cache:
            cache[p] = load(p)
        out.paste(cache[p], (c * T, r * T))

# Wooden stairs over the cliff face, two tiles wide
stairs = Image.open(STAIRS_SRC).convert("RGBA").resize((2 * T, T), Image.NEAREST)
for s in STAIRS:
    out.alpha_composite(stairs, (s * T, T))
out.crop((0, 0, 2000, ROWS * T)).save("resources/images/tiles/ocean-coast.png", optimize=True)

def runs(flags):
    c = 0
    while c < COLS:
        if not flags[c]:
            c += 1
            continue
        start = c
        while c < COLS and flags[c] == flags[start]:
            c += 1
        yield start, c

def minus_dock(x0, x1):
    return [(a, b) for a, b in ((x0, min(x1, DOCK[0])), (max(x0, DOCK[1]), x1)) if b > a]

solids = []
# Cliff face: solid from both sides except at the stairs and the dock
for a, b in runs([grid[1][c] == CLIFF for c in range(COLS)]):
    for x0, x1 in minus_dock(a * T, min(b * T, 2000)):
        solids.append((x0, ORIGIN_Y + T + 4, x1 - x0, T - 8, "cliff"))
# Surf: per column, block everything below the last sand row. Feet stop about
# 6px into the first ocean tile. The dock's far end has its own collider.
BOTTOM = 1700
depth = [sum(1 for r in range(ROWS) if grid[r][c] != WATER) for c in range(COLS)]
c = 0
while c < COLS:
    d, start = depth[c], c
    while c < COLS and depth[c] == d:
        c += 1
    y = ORIGIN_Y + d * T + 6
    for x0, x1 in minus_dock(start * T, min(c * T, 2000)):
        solids.append((x0, y, x1 - x0, BOTTOM - y, "shoreline"))
with open("resources/js/config/coast.colliders.js", "w") as f:
    f.write("// Generated by tools/make-coast.py; rerun it instead of editing by hand.\n")
    f.write("// The cliff above the beach and the surf line along the ocean (main map).\n")
    f.write("(function () {\n  var solids = WORLD_COLLIDERS.mainMap.solids;\n")
    for x, y, w, h, tag in solids:
        f.write('  solids.push({ x: %d, y: %d, width: %d, height: %d, tag: "%s" });\n' % (x, y, w, h, tag))
    f.write("})();\n")

print("colliders:", len(solids))
print("\n".join("".join(grid[r]) for r in range(ROWS)))
