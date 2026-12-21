"""Build the river world (the new map below the cave and top river).

Usage:
  python3 tools/make-river-world.py <world-assets 32px dir> <pond-32/tiles dir> \
      <beach-ocean/32px dir> <land-cliffs/32px dir> <moss-cliffs/32px dir> <Honey-Plaza dir> [bridge/32px dir]

Writes:
  resources/images/world/river-ground.png   flat ground layer, placed at world (0, ORIGIN_Y), water cut out
  resources/images/world/*.png              sprites for tall objects (houses, trees, landmarks)
  resources/js/config/river-world.data.js   RIVER_WORLD: size, spawn, solids, objects,
                                            doors and villager routes

The top of the map (mountain, cave, the river along the top and its bridge) stays
as north-entrance.js draws it. A second river branches south off it at a T and
runs to the ocean, splitting the land: the town and square on the west bank, the
countryside on the east. Tiles are 32px and the grid starts at y=312, the top
river's last row, so the junction can be redrawn and everything sits on the same
32px grid as the grass.
"""
import json, math, os, shutil, sys
from PIL import Image
from river_water import cut_water

WA, POND, BEACH, CLIFFS = sys.argv[1:5]
MOSS = sys.argv[5] if len(sys.argv) > 5 else None  # Willowfall-Moss cliffs, 32px dir
HONEY = sys.argv[6] if len(sys.argv) > 6 else None  # Honey-Plaza dir (has 32px/ and whole/)
T = 32
COLS, ROWS = 63, 43          # 2016 x 1376 px of ground
ORIGIN_Y = 312               # world y of grid row 0
OUT_IMG = "resources/images/world"
os.makedirs(OUT_IMG, exist_ok=True)

GRASS, ROAD, PLAZA, WATER, SAND, CLIFF, STAIR = "g", "r", "p", "w", "s", "c", "t"

def h(i, j, k=0):
    n = (i * 374761393 + j * 668265263 + k * 2246822519) & 0xFFFFFFFF
    n = (n ^ (n >> 13)) * 1274126177 & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFF) / 0xFFFF

grid = [[GRASS] * COLS for _ in range(ROWS)]
def fill(c0, r0, c1, r1, k):
    for r in range(max(0, r0), min(ROWS, r1 + 1)):
        for c in range(max(0, c0), min(COLS, c1 + 1)):
            grid[r][c] = k

# --- Layout (columns x rows, inclusive) -------------------------------------
RIVER = (40, 45)                     # the new river's columns
BEACH_ROW, OCEAN_ROW = 32, 35        # sand from row 32, open sea from row 35
CLIFF_ROW = 31                       # bank above the beach

fill(0, BEACH_ROW, COLS - 1, ROWS - 1, SAND)
# Two coves, the harbor, and a longer spit below the lighthouse.
for left, right, shore in [
    (0, 6, 34), (7, 10, 35), (11, 15, 37), (16, 18, 38),
    (19, 21, 37), (22, 24, 35), (25, 27, 34), (28, 33, 36),
    (34, 37, 35), (38, 46, 34), (47, 49, 36), (50, 51, 37),
    (52, 55, 39), (56, 57, 37), (58, 59, 35), (60, 62, 34),
]:
    fill(left, shore, right, ROWS - 1, WATER)

# The inlet bends east, then splits around the lower orchard.
RIVER_ROWS = [
    ((0, 2), (40, 45)), ((3, 4), (41, 46)), ((5, 6), (42, 48)),
    ((7, 9), (43, 48)), ((10, 11), (41, 47)), ((12, 17), RIVER),
    ((18, 19), (39, 44)), ((20, 21), (37, 46)), ((22, 26), (35, 47)),
    ((27, 28), (36, 46)), ((29, 30), (37, 43)), ((31, 32), (38, 42)),
    ((33, ROWS - 1), (37, 44)),
]
def river_span(r):
    for (r0, r1), span in RIVER_ROWS:
        if r0 <= r <= r1: return span
for (r0, r1), (c0, c1) in RIVER_ROWS:
    fill(c0, r0, c1, r1, WATER)
fill(39, 21, 42, 27, GRASS)
fill(38, 22, 43, 26, GRASS)
# First deck row, first water column, last water column. Rails flank two open rows.
BRIDGES = [(14, *RIVER), (24, 35, 37), (24, 44, 47)]
fill(8, CLIFF_ROW, COLS - 1, CLIFF_ROW, CLIFF)  # bank above the south beach, east of the west beach
fill(river_span(CLIFF_ROW)[0], CLIFF_ROW, river_span(CLIFF_ROW)[1], CLIFF_ROW, WATER)  # the river cuts through the bank
fill(0, 0, COLS - 1, 0, WATER)  # row 0 is the top river's last row

ROADS = [
    (30, 1, 31, 3),                  # from the top bridge down to the town hall
    (23, 4, 38, 5),                  # splits round the town hall...
    (23, 6, 24, 13), (37, 6, 38, 13),  # ...and enters the plaza at its top corners
    (30, 20, 31, CLIFF_ROW - 1),     # from the plaza down to the beach
    (0, 14, RIVER[0] - 1, 15),       # main east-west road, west half
    (RIVER[1] + 1, 14, COLS - 1, 15),  # main road, east half (bridge between)
    (8, 24, 34, 25),                 # from the west stairs to the island
    (38, 24, 43, 25), (48, 24, 51, 25),
    (14, 26, 15, 30),
    (50, 2, 51, 30),                 # east road from the top river to the lighthouse
    (52, 3, 56, 4),                  # spur to the ruins
]
for r in ROADS:
    fill(r[0], r[1], r[2], r[3], ROAD)

def check_path_widths():
    """Every path cell must sit in a 2x2 block of path: the path tiles can't draw
    anything one tile wide or tall."""
    same = lambda r, c: 0 <= r < ROWS and 0 <= c < COLS and grid[r][c] in (ROAD, PLAZA, STAIR, STAIRV)
    bad = [(c, r) for r in range(ROWS) for c in range(COLS) if grid[r][c] == ROAD and not any(
        same(r + dr, c + dc) and same(r + dr + 1, c + dc) and same(r + dr, c + dc + 1) and same(r + dr + 1, c + dc + 1)
        for dr in (-1, 0) for dc in (-1, 0))]
    if bad: raise SystemExit("one-tile-wide path cells (col, row): %s" % bad)
# The plaza, Animal Crossing style: paving with grass pockets cut into it for
# flower bushes, benches and flower beds, the town hall across the top.
fill(23, 10, 38, 19, PLAZA)
for c0, r0, c1, r1 in ((25, 10, 26, 11), (35, 10, 36, 11),      # flower bushes, top corners
                       (25, 16, 26, 17), (35, 16, 36, 17),      # benches either side of the fountain
                       (27, 19, 28, 19), (33, 19, 34, 19)):     # flower bushes along the bottom
    fill(c0, r0, c1, r1, GRASS)
# West coast: a cliff down the west edge of the land (col 7) to a sand beach,
# with open water out to the map's left edge. A bank across row 16 closes the top;
# the beach runs into the south beach. Side stairs where the lower west road ends.
CLIFFV, STAIRV = "cv", "tv"
WEST_CLIFF_COL, WEST_TOP, WEST_BOTTOM = 7, 16, 30
WEST_WATER = [((18, 19), 2), ((20, 23), 3), ((24, 27), 4), ((28, 31), 3)]  # water cols 0..n by row; row 17 stays sand under the bank
fill(0, WEST_TOP, WEST_CLIFF_COL, WEST_TOP, CLIFF)
fill(0, WEST_TOP + 1, WEST_CLIFF_COL - 1, CLIFF_ROW, SAND)
for (r0, r1), n in WEST_WATER:
    fill(0, r0, n, r1, WATER)
fill(WEST_CLIFF_COL, WEST_TOP + 1, WEST_CLIFF_COL, WEST_BOTTOM, CLIFFV)
grid[CLIFF_ROW][WEST_CLIFF_COL] = CLIFF  # the corner where the west cliff meets the south bank
grid[24][WEST_CLIFF_COL] = grid[25][WEST_CLIFF_COL] = STAIRV
fill(0, 32, 2, OCEAN_ROW - 1, WATER)  # the sea wraps round the south-west corner
STAIRS = [(30, 31), (50, 51), (14, 15)]  # column pairs cut through the beach bank
for a, b in STAIRS:
    grid[CLIFF_ROW][a] = grid[CLIFF_ROW][b] = STAIR
DOCK = (29, 32, BEACH_ROW + 2, 40)   # cols 29-32, rows 34-40 (bridge-planks.png, 128 x 224)

def kind(r, c):
    c = max(0, min(COLS - 1, c))
    if r < 0: return WATER if RIVER[0] - 2 <= c <= RIVER[1] + 2 else GRASS
    if r >= ROWS: return WATER
    return grid[r][c]

check_path_widths()

# --- Tile name resolution ----------------------------------------------------
CLOCKWISE = ["top", "inner-top-right", "right", "inner-bottom-right", "bottom",
             "inner-bottom-left", "left", "inner-top-left"]
def parts(r, c, other):
    n, e, s, w = other(kind(r - 1, c)), other(kind(r, c + 1)), other(kind(r + 1, c)), other(kind(r, c - 1))
    ne, se, sw, nw = other(kind(r - 1, c + 1)), other(kind(r + 1, c + 1)), other(kind(r + 1, c - 1)), other(kind(r - 1, c - 1))
    on = {"top": n, "right": e, "bottom": s, "left": w,
          "inner-top-right": ne and not n and not e, "inner-bottom-right": se and not s and not e,
          "inner-bottom-left": sw and not s and not w, "inner-top-left": nw and not n and not w}
    return [p for p in CLOCKWISE if on[p]]
def resolve(folder, ps, fill_names=("center", "middle")):
    files = set(os.listdir(folder))
    if not ps:
        for f in fill_names:
            if f + ".png" in files: return os.path.join(folder, f + ".png")
    sides = [p for p in ps if not p.startswith("inner")]
    cands = ["_".join(ps)]
    if len(sides) == len(ps):
        import itertools
        if len(sides) == 4: cands.append("all-sides")
        cands += ["-".join(x) for x in itertools.permutations(sides)]
    for cand in cands:
        if cand + ".png" in files: return os.path.join(folder, cand + ".png")
    # drop inner corners as a last resort
    if len(sides) != len(ps): return resolve(folder, sides, fill_names)
    raise SystemExit("no tile for %s in %s" % (ps, folder))

cache = {}
def tile(path, recolor=False):
    key = (path, recolor)
    if key not in cache:
        im = Image.open(path).convert("RGBA")
        if recolor:  # swap the beach set's deep-water colours for the pond water
            src = Image.open(os.path.join(BEACH, "ocean.png")).convert("RGBA")
            deep = set(src.get_flattened_data())
            px, wp = im.load(), Image.open(os.path.join(POND, "water.png")).convert("RGBA").load()
            for y in range(T):
                for x in range(T):
                    if px[x, y] in deep: px[x, y] = wp[x, y]
        cache[key] = im
    return cache[key]

out = Image.new("RGBA", (COLS * T, ROWS * T))
def put(path, c, r, recolor=False):
    out.alpha_composite(tile(path, recolor), (c * T, r * T))

grass = os.path.join(WA, "coast/grass.png")
sand_tile = os.path.join(BEACH, "sand.png")

def half(base_path, top_path, box):
    """Base tile with part of another tile pasted over it (box in tile px)."""
    im = tile(base_path).copy()
    im.paste(tile(top_path).crop(box), box[:2])
    return im

def moss(name):
    return tile(os.path.join(MOSS, "overlays", "wall", name + ".png")) if os.path.exists(os.path.join(MOSS, "overlays", "wall", name + ".png")) \
        else tile(os.path.join(MOSS, "overlays", "variants", "wall", name + ".png"))

def wide_stairs(n):
    """One staircase n tiles wide: the tile's rails on the outer edges, its steps
    repeated across the middle (rails are the outer 6px, steps the middle 20px)."""
    src = moss("stairs")
    im = Image.new("RGBA", (n * T, T))
    im.paste(src.crop((0, 0, 6, T)), (0, 0))
    x = 6
    while x < n * T - 6:
        w = min(20, n * T - 6 - x)
        im.paste(src.crop((6, 0, 6 + w, T)), (x, 0))
        x += w
    im.paste(src.crop((26, 0, 32, T)), (n * T - 6, 0))
    return im

# Roads use the mint path set (resources/images/tiles/path-atlas.png, 13 tiles,
# the same one ground-paths.js uses on the old map). It needs paths 2+ tiles wide.
PATH_ATLAS = Image.open("resources/images/tiles/path-atlas.png").convert("RGBA")
PATH_TILES = ["center", "top", "bottom", "left", "right", "top-left", "top-right", "bottom-left",
              "bottom-right", "inner-top-left", "inner-top-right", "inner-bottom-left", "inner-bottom-right"]
def put_path(r, c, center=False):
    same = lambda kk: kk in (ROAD, PLAZA, STAIR, STAIRV)
    n, s_, w, e = same(kind(r - 1, c)), same(kind(r + 1, c)), same(kind(r, c - 1)), same(kind(r, c + 1))
    if center: t = "center"
    elif not n and not w: t = "top-left"
    elif not n and not e: t = "top-right"
    elif not s_ and not w: t = "bottom-left"
    elif not s_ and not e: t = "bottom-right"
    elif not n: t = "top"
    elif not s_: t = "bottom"
    elif not w: t = "left"
    elif not e: t = "right"
    elif not same(kind(r - 1, c - 1)): t = "inner-top-left"
    elif not same(kind(r - 1, c + 1)): t = "inner-top-right"
    elif not same(kind(r + 1, c - 1)): t = "inner-bottom-left"
    elif not same(kind(r + 1, c + 1)): t = "inner-bottom-right"
    else: t = "center"
    i = PATH_TILES.index(t)
    out.alpha_composite(PATH_ATLAS.crop((i * T, 0, i * T + T, T)), (c * T, r * T))

late = []  # staircases, drawn after all the ground so later cells don't cover them

def cliff_cell(r, c, k):
    """Mossy cliff between the land and the sand: sand on the low side, grass on
    the high side, then the cliff line from the Willowfall-Moss overlays on top.
    The mossy rim is the land side."""
    x, y = c * T, r * T
    is_cliff = lambda kk: kk in (CLIFF, STAIR, CLIFFV, STAIRV)
    if k in (CLIFFV, STAIRV):  # west cliff: sand to the west, land to the east
        out.alpha_composite(half(sand_tile, grass, (16, 0, 32, 32)), (x, y))
        if k == STAIRV:
            if kind(r - 1, c) != STAIRV:  # draw the whole flight from its top cell
                n = 1
                while kind(r + n, c) == STAIRV: n += 1
                late.append((wide_stairs(n).rotate(90, expand=True), (x, y)))
        else:
            v = h(c, r, 3)
            out.alpha_composite(moss("top_bottom-lit-right" + ("" if v < .5 else "-b" if v < .75 else "-c")), (x, y))
        return
    up, left, right = kind(r - 1, c), kind(r, c - 1), kind(r, c + 1)
    if up in (CLIFFV, STAIRV):  # bottom corner: the west cliff turns east into the south bank
        im = tile(sand_tile).copy(); im.paste(tile(grass).crop((16, 0, 32, 16)), (16, 0))
        out.alpha_composite(im, (x, y)); out.alpha_composite(moss("top_right-lit-inside"), (x, y)); return
    down = kind(r + 1, c)
    if down in (CLIFFV, STAIRV):  # top corner: the bank along row 16 turns south down the west cliff
        im = tile(grass).copy(); im.paste(tile(sand_tile).crop((0, 16, 16, 32)), (0, 16))
        out.alpha_composite(im, (x, y)); out.alpha_composite(moss("bottom_left-lit-outside"), (x, y)); return
    # horizontal bank: land above, sand below
    out.alpha_composite(half(sand_tile, grass, (0, 0, 32, 16)), (x, y))
    if k == STAIR:
        if kind(r, c - 1) != STAIR:  # draw the whole flight from its left cell
            n = 1
            while kind(r, c + n) == STAIR: n += 1
            late.append((wide_stairs(n), (x, y)))
        return
    # runs straight into the water at the river; end caps only where a cliff ends on land
    l, rr = is_cliff(left) or c == 0 or left == WATER, is_cliff(right) or c == COLS - 1 or right == WATER
    if l and rr:
        v = h(c, r, 4)
        name = "right_left-lit-top" + ("" if v < .5 else "-b" if v < .75 else "-c")
    elif l: name = "left-lit-top"
    elif rr: name = "right-lit-top"
    else: name = "right_left-lit-top"
    out.alpha_composite(moss(name), (x, y))
for r in range(ROWS):
    for c in range(COLS):
        k = grid[r][c]
        if r == 0 and not (RIVER[0] - 2 <= c <= RIVER[1] + 2):
            continue  # leave the top river's own bank art alone
        put(grass, c, r)
        if k == ROAD:
            put_path(r, c)
        elif k == PLAZA:
            put_path(r, c, center=True)
            put(resolve(os.path.join(HONEY, "32px/flagstone"), parts(r, c, lambda o: o != PLAZA), ("solid",)), c, r)
        elif k == SAND:
            ps = parts(r, c, lambda o: o in (GRASS, ROAD))
            put(resolve(os.path.join(BEACH, "sand"), ps) if ps else os.path.join(BEACH, "sand.png"), c, r)
        elif k == WATER:
            ps = parts(r, c, lambda o: o not in (WATER,))
            near_sand = any(kind(r + dr, c + dc) in (SAND, STAIR) for dr in (-1, 0, 1) for dc in (-1, 0, 1))
            if not ps:
                put(os.path.join(POND, "water.png"), c, r)
            elif near_sand:
                put(resolve(os.path.join(BEACH, "ocean"), ps), c, r, recolor=True)
            else:
                put(resolve(POND, ps, ("water",)), c, r)
        elif k in (CLIFF, STAIR, CLIFFV, STAIRV):
            cliff_cell(r, c, k)

for im, at in late:
    out.alpha_composite(im, at)

# Draw the main bridge and the two island crossings from the same deck spans.
BR = os.path.join(WA, "..", "..", "..", "bridge", "bridge", "32px", "horizontal")
BR = os.path.join(sys.argv[7], "horizontal") if len(sys.argv) > 7 else os.path.normpath(BR)
for deck, left, right in BRIDGES:
    for rr, rowname in enumerate(("top", "middle", "middle", "bottom"), deck - 1):
        for c in range(left - 1, right + 2):
            col = "left-end" if c < left else "right-end" if c > right else "span"
            piece = tile(os.path.join(BR, col, rowname + ".png"))
            # Short footbridges keep a full-width walking lane and thinner rails.
            y = rr * T
            if (left, right) != RIVER and rowname != "middle":
                piece = piece.resize((T, 12), Image.NEAREST)
                if rowname == "top": y += T - 12
            out.alpha_composite(piece, (c * T, y))

# dock: the long plank pier from the beach into the sea
dock = Image.open("resources/images/roads/bridge-planks-long.png").convert("RGBA")
out.alpha_composite(dock, (DOCK[0] * T, DOCK[2] * T))

# --- Low props drawn into the ground --------------------------------------
def prop(name, c, r, scale=1, dx=0, dy=0):
    im = Image.open(os.path.join(WA, name)).convert("RGBA")
    if scale != 1: im = im.resize((im.width * scale, im.height * scale), Image.NEAREST)
    out.alpha_composite(im, (c * T + dx, r * T + dy))
def area(folder, c0, r0, c1, r1):
    k = "area:" + folder
    for r in range(r0, r1 + 1):
        for c in range(c0, c1 + 1):
            grid[r][c] = k
    for r in range(r0, r1 + 1):
        for c in range(c0, c1 + 1):
            put(resolve(os.path.join(WA, "areas", folder), parts(r, c, lambda o: o != k), ("middle", "center")), c, r)

# farm plots behind a fence on the east bank
area("wheat", 54, 18, 56, 21); area("carrots", 57, 18, 58, 21); area("tomatoes", 59, 18, 60, 21)
for c in range(53, 62): prop("town/fence/right-left.png", c, 17)
# tall grass meadows to walk through
area("tall-grass", 48, 19, 49, 22); area("tall-grass", 15, 19, 19, 22); area("tall-grass", 10, 27, 14, 29)
area("wildflowers", 56, 26, 59, 28)
# plaza furniture (Honey Plaza): flower bushes in the pockets, benches facing the fountain
def honey(name, c, r, dx=0, dy=0):
    out.alpha_composite(Image.open(os.path.join(HONEY, "whole", name + ".png")).convert("RGBA"), (c * T + dx, r * T + dy))
honey("garden/pink-bush", 25, 10); honey("garden/white-bush", 25, 11)
honey("garden/yellow-bush", 35, 10); honey("garden/red-bush", 35, 11)
honey("street/bench-left", 26, 16); honey("street/bench-right", 35, 16)
honey("garden/red-bush", 27, 19); honey("garden/yellow-bush", 33, 19)
# house yards
for (c, r) in ((22, 13), (12, 13), (25, 23), (56, 13)): prop("town/mailbox.png", c, r)
prop("town/well.png", 7, 12); prop("town/flower-bed.png", 18, 13); prop("town/flower-bed.png", 21, 23)
# campfire clearing south-west, off to the side
prop("landmarks/campfire.png", 19, 28)
for c, r in ((18, 27), (20, 27)): prop("nature/fallen-log.png", c, r)
# water life and small details
for c, r in ((45, 9), (36, 22), (45, 27)): prop("nature/lily-pads.png", c, r)
for c, r in ((36, 20), (47, 27), (49, 9), (33, 26), (43, 22), (38, 18)): prop("nature/reeds.png", c, r)
for c, r in ((53, 23), (47, 12), (5, 13), (37, 4), (24, 29)): prop("nature/rocks.png", c, r)
for c, r in ((9, 20), (26, 4), (48, 18), (58, 13), (34, 29), (23, 16)): prop("nature/mushrooms.png", c, r)
prop("landmarks/chest.png", 58, 3)
prop("landmarks/fishing-spot.png", 2, 25); prop("landmarks/fishing-spot.png", 45, 22); prop("landmarks/fishing-spot.png", 33, 37)

# The island's south edge is a fishing stop. Leave the through route open.
honey("street/bench", 40, 26)
for c, r in ((40, 23), (42, 26), (39, 27), (42, 21), (33, 23), (49, 23)):
    if kind(r, c) == GRASS: prop("nature/wildflowers.png", c, r)
for c, r in ((11, 35), (17, 35), (47, 33), (55, 36), (8, 33), (19, 36), (34, 33), (56, 36), (59, 33), (47, 35)):
    prop("nature/rocks.png", c, r)
for c, r in ((20, 38), (35, 36), (49, 38), (57, 38)):
    prop("landmarks/fishing-spot.png", c, r)
boat = Image.open(os.path.join(OUT_IMG, "cutter.png")).convert("RGBA")
for c, r in ((6, 37), (26, 36), (58, 39)):
    out.alpha_composite(boat, (c*T, r*T))
for c, r in ((8, 32), (21, 32), (22, 32), (48, 32), (54, 33), (55, 33)):
    prop("nature/reeds.png", c, r)
for c in (13, 49): prop("town/sign-bottom.png", c, 32)

ground = out.crop((0, 0, 2000, ROWS * T))
ground = cut_water(ground, tile(os.path.join(POND, "water.png")))  # the animated water shows through
ground.save(os.path.join(OUT_IMG, "river-ground.png"), optimize=True)

# --- Tall objects (y-sorted at runtime) ------------------------------------
objects, solids, doors = [], [], []
def obj(sprite, src, x, y, w, h, solid=None):
    dst = os.path.join(OUT_IMG, sprite + ".png")
    if not os.path.exists(dst):
        im = Image.open(src).convert("RGBA")
        im.save(dst)
    objects.append({"s": sprite, "x": x, "y": y, "w": w, "h": h, "base": y + h})
    if solid: solids.append(solid)
def gy(r): return ORIGIN_Y + r * T

HOUSES = [  # sprite, col, row (top-left of 3x3), panel tab it opens. Each door opens straight onto a road.
    ("house-blue", 19, 11, "work", "Apps workshop"),   # on the main road, west of the square
    ("house-red", 9, 11, "contact", "Contact"),       # on the main road, further west
    ("house-straw", 22, 21, "work", "Websites"),       # on the lower west road
    ("house-green", 53, 11, "fishbook", "Fisher's hut"),     # on the main road, east of the river
]
for s, c, r, tab, name in HOUSES:
    x, y = c * T, gy(r)
    obj(s, os.path.join(WA, "..", s + ".png"), x, y, 96, 96, [x + 4, y + 40, 88, 50])
    doors.append({"x": x + 30, "y": y + 96, "w": 36, "h": 30, "tab": tab, "name": name})

def honey_hall(c, r):
    """The Honey Plaza town hall: roof with a clock over a facade of walls,
    arched windows, columns and double doors (8 tiles wide, 5 tall)."""
    Hh = os.path.join(HONEY, "whole", "hall")
    face = ["wall", "window", "column", "door", "door-right", "column", "window", "wall"]
    w = len(face)
    im = Image.new("RGBA", (w * T, 5 * T))
    for i in range(w):
        roof = "roof-left" if i == 0 else "roof-right" if i == w - 1 else "roof-middle"
        im.alpha_composite(Image.open(os.path.join(Hh, roof + ".png")).convert("RGBA"), (i * T, 0))
        im.alpha_composite(Image.open(os.path.join(Hh, face[i] + ".png")).convert("RGBA"), (i * T, 2 * T))
    clock = Image.open(os.path.join(Hh, "clock.png")).convert("RGBA")
    im.alpha_composite(clock, ((w * T - clock.width) // 2, 0))
    im.save(os.path.join(OUT_IMG, "town-hall.png"))
    x, y = c * T, gy(r)
    objects.append({"s": "town-hall", "x": x, "y": y, "w": w * T, "h": 5 * T, "base": y + 5 * T})
    solids.append([x + 4, y + 2 * T, w * T - 8, 3 * T - 10])
    doors.append({"x": x + 3 * T, "y": y + 5 * T - 4, "w": 2 * T, "h": 30, "tab": "home", "name": "Town hall"})

def honey_obj(name, sprite, x, y, solid=None, frames=None):
    src = Image.open(os.path.join(HONEY, "whole", name + ".png")).convert("RGBA")
    src.save(os.path.join(OUT_IMG, sprite + ".png"))
    o = {"s": sprite, "x": x, "y": y, "w": src.width, "h": src.height, "base": y + src.height}
    if frames:
        # all frames side by side in one strip: the page shifts the strip instead of
        # swapping images, so a frame never shows blank while it loads
        strip = Image.new("RGBA", (src.width * frames, src.height))
        for i in range(frames):
            strip.alpha_composite(Image.open(os.path.join(HONEY, "whole", name.replace("frame-0", "frame-%d" % i) + ".png")).convert("RGBA"), (i * src.width, 0))
        strip.save(os.path.join(OUT_IMG, sprite + ".png"))
        o["frames"] = frames
    objects.append(o)
    if solid: solids.append(solid)

def town_hall(c, r, w=6):
    """A wide two-storey building from the kit's modular pieces: three roof rows,
    a row of upper windows, then windows and double doors on the ground floor."""
    B = os.path.join(WA, "buildings")
    im = Image.new("RGBA", (w * T, 5 * T))
    def row(y, folder, names):
        for i, n in enumerate(names):
            im.alpha_composite(Image.open(os.path.join(B, folder, n + ".png")).convert("RGBA"), (i * T, y * T))
    mid = lambda a, b, cc: [a] + [b] * (w - 2) + [cc]
    row(0, "roof-red", mid("top-left", "top", "top-right"))
    row(1, "roof-red", mid("left", "middle", "right"))
    row(2, "roof-red", mid("bottom-left", "bottom", "bottom-right"))
    row(3, "front-window", mid("top-left", "top", "top-right"))
    row(4, "front-window", mid("bottom-left", "bottom", "bottom-right"))
    for i in (w // 2 - 1, w // 2):
        im.paste(Image.open(os.path.join(B, "front-door", "bottom.png")).convert("RGBA"), (i * T, 4 * T))
    im.save(os.path.join(OUT_IMG, "town-hall.png"))
    x, y = c * T, gy(r)
    objects.append({"s": "town-hall", "x": x, "y": y, "w": w * T, "h": 5 * T, "base": y + 5 * T})
    solids.append([x + 4, y + 3 * T, w * T - 8, 2 * T - 10])
    doors.append({"x": x + (w // 2 - 1) * T, "y": y + 5 * T - 4, "w": 2 * T, "h": 30, "tab": "home", "name": "Town hall"})

def big(sprite, src, c, r, scale, solid_frac=(0.2, 0.62, 0.6, 0.3)):
    w = 32 * scale
    x, y = c * T + (T - w) // 2 + T // 2, gy(r) + T - w
    dst = os.path.join(OUT_IMG, sprite + ".png")
    if not os.path.exists(dst):
        Image.open(os.path.join(WA, src)).convert("RGBA").resize((w, w), Image.NEAREST).save(dst)
    objects.append({"s": sprite, "x": x, "y": y, "w": w, "h": w, "base": y + w})
    fx, fy, fw, fh = solid_frac
    solids.append([x + w * fx, y + w * fy, w * fw, w * fh])
honey_hall(27, 5)
fx, fy = 31 * T - 96, gy(12)   # the six-by-four fountain, centred on the plaza
honey_obj("fountain/frame-0", "fountain-0", fx, fy, [fx + 20, fy + 64, 152, 52], frames=4)
honey_obj("street/notices", "notices", 25 * T, gy(8), [25 * T + 8, gy(9) + 8, 48, 20])
honey_obj("shops/popcorn-cart", "popcorn-cart", 35 * T, gy(7), [35 * T + 6, gy(9) + 4, 52, 26])
for c, r in ((23, 10), (38, 10), (23, 19), (38, 19)):
    honey_obj("street/lamp", "lamp", c * T, gy(r) + T - 96, [c * T + 10, gy(r) + T - 14, 12, 12])
for kind_, c, r in (("cherry", 19, 6), ("orange", 19, 17), ("orange", 39, 22), ("cherry", 26, 23)):
    tx, ty = c * T, gy(r) + T - 128
    honey_obj("trees/" + kind_, "tree-" + kind_, tx, ty, [tx + 36, ty + 108, 24, 16])
big("windmill", "landmarks/windmill.png", 58, 9, 3)
big("lighthouse", "landmarks/lighthouse.png", 53, 36, 3)
for shop, col, row in [("parasol", 10, 34), ("wood-cart", 18, 34)]:
    honey_obj("shops/" + shop, shop, col * T, gy(row - 2), [col*T + 8, gy(row), 48, 26])
honey_obj("shops/popcorn-cart", "beach-cart", 20*T, gy(32), [20*T+6, gy(34), 52, 25])
for c in (28, 33):
    honey_obj("street/lamp", "lamp", c*T, gy(33), [c*T+10, gy(35)+18, 12, 12])
big("barn", "landmarks/barn.png", 57, 25, 3)
big("ruins", "landmarks/ruined-arch.png", 56, 2, 3, (0.1, 0.7, 0.8, 0.25))
big("tent", "landmarks/tent.png", 16, 28, 2)

# trees: 64px oaks and pines on free grass, densest along the edges
def free(c, r):
    # a 64px tree covers its own tile, the one to the right and the row below
    if not (0 <= c < COLS and 2 <= r < CLIFF_ROW - 1): return False
    return all(kind(r + dr, c + dc) == GRASS for dr in (0, 1) for dc in (0, 1))
taken = set()
for s, c, r, *_ in HOUSES:
    for rr in range(r - 2, r + 5):
        for cc in range(c - 2, c + 5): taken.add((cc, rr))
for o in objects:
    c0, r0 = int(o["x"] // T), int((o["y"] - ORIGIN_Y) // T)
    for rr in range(r0 - 1, r0 + o["h"] // T + 2):
        for cc in range(c0 - 1, c0 + o["w"] // T + 2): taken.add((cc, rr))
for name, sw in (("oak", "nature/oak.png"), ("pine", "nature/pine.png")):
    dst = os.path.join(OUT_IMG, name + ".png")
    Image.open(os.path.join(WA, sw)).convert("RGBA").resize((64, 64), Image.NEAREST).save(dst)
def density(c, r):
    edge = min(c, COLS - 1 - c)
    if edge <= 3: return 0.95
    if r <= 4: return 0.7
    if 24 <= c <= 37 and 9 <= r <= 20: return 0.0   # keep the square open
    return 0.4
for r in range(1, CLIFF_ROW - 1, 2):
    for c in range((r // 2) % 2, COLS, 2):
        if (c, r) in taken or not free(c, r) or h(c, r, 5) > density(c, r): continue
        x, y = c * T - 16 + int((h(c, r, 7) - .5) * 10), gy(r) - 32
        name = "pine" if h(c, r, 9) < 0.55 else "oak"
        objects.append({"s": name, "x": x, "y": y, "w": 64, "h": 64, "base": y + 62})
        solids.append([x + 22, y + 46, 20, 14])
        for rr in range(r - 1, r + 3):
            for cc in range(c - 1, c + 2): taken.add((cc, rr))

# --- Solids from the tile grid ---------------------------------------------
# Water and the beach bank block, except the bridge, the dock and the stairs.
block = [[False] * COLS for _ in range(ROWS)]
for r in range(1, ROWS):
    for c in range(COLS):
        k = grid[r][c]
        if k in (WATER, CLIFF, CLIFFV): block[r][c] = True
for deck, left, right in BRIDGES:
    for r in range(deck - 1, deck + 3):
        for c in range(left - 1, right + 2):
            block[r][c] = r not in (deck, deck + 1)
for r in range(DOCK[2], DOCK[3] + 1):
    for c in range(DOCK[0], DOCK[1] + 1): block[r][c] = c in (DOCK[0], DOCK[1])  # pier rails
# merge into rectangles, then trim the bottom so Dylan's 14px feet box stops just below the edge
done = [[False] * COLS for _ in range(ROWS)]
for r in range(ROWS):
    for c in range(COLS):
        if not block[r][c] or done[r][c]: continue
        c1 = c
        while c1 + 1 < COLS and block[r][c1 + 1] and not done[r][c1 + 1]: c1 += 1
        r1 = r
        while r1 + 1 < ROWS and all(block[r1 + 1][cc] and not done[r1 + 1][cc] for cc in range(c, c1 + 1)): r1 += 1
        for rr in range(r, r1 + 1):
            for cc in range(c, c1 + 1): done[rr][cc] = True
        x, y, w, hgt = c * T, gy(r), (c1 - c + 1) * T, (r1 - r + 1) * T
        solids.append([x, y + 4, w, max(8, hgt - 16)])
# world edges
solids += [[-40, 300, 40, 1500], [2000, 300, 40, 1500], [0, gy(ROWS) - 8, 2000, 40]]

routes = [  # villagers walk these back and forth; points are where their feet go (world px)
    {"who": "ash", "pts": [[992, 400], [992, 472], [768, 472], [768, 760], [880, 760], [880, 960], [992, 960], [992, 1260]], "speed": 0.7},
    {"who": "finn", "pts": [[60, 818], [860, 818], [860, 900], [1130, 900], [1130, 818], [1950, 818]], "speed": 0.8},
    {"who": "june", "pts": [[860, 690], [1120, 690], [1120, 930], [860, 930], [860, 690]], "speed": 0.5},
    {"who": "pip", "pts": [[300, 1112], [1632, 1112], [1632, 1376]], "speed": 0.6},
]

data = {
    "v": int(__import__("time").time()),  # cache-busts the images on every rebuild
    "originY": ORIGIN_Y, "width": 2000, "height": gy(ROWS),
    "spawn": {"x": 1000, "y": gy(16) + 8},
    "solids": [[round(v) for v in s] for s in solids],
    "objects": [{k: (round(v) if isinstance(v, float) else v) for k, v in o.items()} for o in objects],
    "doors": doors, "routes": routes,
}
with open("resources/js/config/river-world.data.js", "w") as f:
    f.write("// Generated by tools/make-river-world.py; rerun it instead of editing by hand.\n")
    f.write("var RIVER_WORLD = " + json.dumps(data, separators=(",", ":")) + ";\n")
print("objects", len(objects), "solids", len(solids), "size", data["width"], data["height"])
