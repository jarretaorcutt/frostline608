"""Build showcase-depth.js: how near each part of the three machine pictures is to the camera.

Run: python src/depth.py   (needs Pillow and numpy; only rerun if the artwork changes)
Coordinates are pixels in the 1672 x 941 artwork. On a flat floor, nearness grows in a straight
line from the horizon to the bottom of the picture, so a standing part takes the nearness of the
floor where it meets it.
"""
from base64 import b64encode
from io import BytesIO
from pathlib import Path
import json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

W, H = 1672, 941
Y, X = np.mgrid[0:H, 0:W].astype(float)


def mask(poly, grow=0):
    im = Image.new('L', (W, H))
    ImageDraw.Draw(im).polygon(poly, fill=255)
    if grow:
        im = im.filter(ImageFilter.MaxFilter(grow * 2 + 1))
    return np.asarray(im) > 127


def room(horizon, wall):
    return (np.maximum(Y, wall) - horizon) / (H - horizon)


def stand(z, poly, base, near, grow=5):
    """An upright part: each column is as near as its foot on the base line."""
    foot = np.interp(X[0], [p[0] for p in base], [p[1] for p in base])
    m = mask(poly, grow)
    z[m] = np.broadcast_to(near(foot), z.shape)[m]


def slope(z, poly, corners, grow=0):
    """A flat top through three (x, y, nearness) corners."""
    a = np.array([[x, y, 1] for x, y, _ in corners], float)
    k = np.linalg.solve(a, np.array([c[2] for c in corners], float))
    m = mask(poly, grow)
    z[m] = (k[0] * X + k[1] * Y + k[2])[m]


def garage():
    h = 120
    near = lambda y: (y - h) / (H - h)
    z = room(h, 385)
    stand(z, [(472, 170), (1000, 262), (1075, 276), (1312, 150), (1312, 700), (1040, 832), (985, 815), (472, 690)], [(472, 690), (1030, 835), (1312, 700)], near)
    slope(z, [(470, 172), (600, 120), (760, 84), (1000, 92), (1308, 146), (1072, 280), (1000, 270)], [(472, 172, near(690)), (1035, 272, near(835)), (1312, 146, near(700))], 4)
    return z


def window():
    h = 60
    near = lambda y: (y - h) / (H - h)
    top = lambda y: 1.35 * near(y)          # The bench top is closer to eye level than the floor.
    z = room(h, 385)
    m = mask([(20, 690), (430, 540), (640, 480), (1340, 560), (1645, 610), (1645, 660), (1290, 925), (1260, 925), (20, 730)], 4)
    z[m] = top(np.minimum(Y, np.interp(X[0], [20, 1270, 1645], [690, 885, 612])[None, :]))[m]
    stand(z, [(430, 372), (445, 240), (478, 232), (1050, 272), (1338, 208), (1342, 610), (1062, 748), (975, 745), (440, 664)], [(435, 660), (1055, 748), (1340, 625)], top)
    slope(z, [(445, 246), (480, 232), (755, 172), (1338, 206), (1060, 284)], [(445, 240, top(660)), (1055, 280, top(748)), (1338, 206, top(625))], 3)
    return z


def chiller():
    h = 215
    near = lambda y: (y - h) / (H - h)
    z = room(h, 455)
    stand(z, [(30, 0), (172, 0), (178, 525), (30, 525)], [(30, 525), (178, 525)], near, 3)
    stand(z, [(1570, 0), (1640, 0), (1655, 485), (1565, 485)], [(1565, 485), (1655, 485)], near, 3)
    stand(z, [(312, 560), (318, 480), (345, 405), (380, 340), (430, 338), (434, 280), (490, 262), (500, 210), (560, 178), (745, 190), (790, 148), (880, 110), (940, 106), (960, 148), (1010, 168),
              (1060, 194), (1135, 204), (1158, 180), (1200, 154), (1342, 188), (1342, 362), (1372, 400), (1412, 430), (1412, 545), (1372, 560), (1382, 670), (1060, 735), (690, 775), (605, 775), (335, 728), (345, 680)],
          [(315, 715), (610, 778), (1400, 655)], near)
    # The pipework on top sits behind the front of the shell.
    back = mask([(430, 338), (434, 280), (490, 262), (500, 210), (560, 178), (745, 190), (790, 148), (880, 110), (960, 106), (1135, 204), (1150, 340), (780, 372), (560, 380)], 2)
    z[back] -= .07
    return z


def pack(z):
    z = (z - z.min()) / (z.max() - z.min())
    im = Image.fromarray((z * 255).astype('uint8')).resize((836, 470), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.6))
    out = BytesIO()
    im.save(out, 'webp', lossless=True, quality=100, method=6)
    return im, 'data:image/webp;base64,' + b64encode(out.getvalue()).decode()


if __name__ == '__main__':
    maps = {}
    for make in (garage, window, chiller):
        maps[make.__name__] = pack(make())[1]
    target = Path(__file__).resolve().parents[1] / 'showcase-depth.js'
    target.write_text('/* Made by src/depth.py. Nearness of each picture, dark is far. */\nconst SHOWCASE_DEPTH=' + json.dumps(maps) + ';\n', encoding='utf-8', newline='\n')
    print({k: len(v) for k, v in maps.items()})
