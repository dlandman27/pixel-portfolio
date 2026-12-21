"""Cut the exposed pond-water pixels out of the ground after bridges and props are drawn,
so the animated water can sit underneath it without a mask."""
from PIL import Image, ImageChops


def cut_water(ground, tile):
    # Exact RGB matches preserve even single-pixel outlines and shore foam.
    rgb = ground.convert("RGB")
    mask = Image.new("L", ground.size)
    px = tile.convert("RGB")
    for color in set(getattr(px, "get_flattened_data", px.getdata)()):
        diff = ImageChops.difference(rgb, Image.new("RGB", ground.size, color))
        r, g, b = diff.split()
        match = ImageChops.lighter(r, ImageChops.lighter(g, b)).point([255] + [0] * 255)
        mask = ImageChops.lighter(mask, match)
    out = ground.copy()
    out.putalpha(ImageChops.subtract(ground.getchannel("A"), mask))
    return out
