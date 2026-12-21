"""Mask only the exposed pond-water pixels after bridges and props are drawn."""
from PIL import Image, ImageChops


def save_water_mask(ground, tile, target):
    # Exact RGB matches preserve even single-pixel outlines and shore foam.
    rgb = ground.convert("RGB")
    mask = Image.new("L", ground.size)
    for color in set(tile.convert("RGB").get_flattened_data()):
        diff = ImageChops.difference(rgb, Image.new("RGB", ground.size, color))
        r, g, b = diff.split()
        match = ImageChops.lighter(r, ImageChops.lighter(g, b)).point([255] + [0] * 255)
        mask = ImageChops.lighter(mask, match)
    mask = ImageChops.darker(mask, ground.getchannel("A"))
    mask.convert("1", dither=Image.Dither.NONE).save(target, transparency=0, optimize=True)
