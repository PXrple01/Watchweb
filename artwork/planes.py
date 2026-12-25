# Takes a banner apart into planes: python3 artwork/planes.py MODEL NAME MASK.png [MASK.png ...]
#
# NAME is a banner in assets/ without its ending. Every mask is a picture of the same size:
# white where the figure is, black everywhere else. A mask painted by hand may be off by a few
# pixels, this script finds the exact edge. With several masks the nearest figure comes last.
# The results are depth/NAME.webp (the place behind the figures) and depth/NAME-1.webp and so
# on (the figures). MODEL is the network that paints what was hidden: lama_fp32.onnx from
# https://huggingface.co/Carve/LaMa-ONNX (Apache 2.0). More about it is in tiefe.md.
#
#   pip install numpy opencv-python-headless pillow pymatting onnxruntime
import sys
from pathlib import Path

import cv2
import numpy as np
import onnxruntime
from PIL import Image
from pymatting import estimate_alpha_cf

HOME = Path(__file__).parent.parent
model, name, *masks = sys.argv[1:]
network = onnxruntime.InferenceSession(model, providers=['CPUExecutionProvider'])


def read(path, mode):
    return np.asarray(Image.open(path).convert(mode), np.float32) / 255


def disk(radius):
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * radius + 1, 2 * radius + 1))


def grow(area, radius):
    return cv2.dilate(area.astype(np.uint8), disk(radius)).astype(np.float32)


def outline(picture, rough):
    """The exact, soft edge. Only the strip around the rough edge is in question."""
    sure = cv2.erode((rough > .85).astype(np.uint8), disk(4), borderValue=1)
    maybe = grow(rough > .15, 4)
    known = np.where(sure > 0, 1., np.where(maybe > 0, .5, 0.))
    alpha = estimate_alpha_cf(picture.astype(np.float64), known, cg_kwargs={'maxiter': 600, 'rtol': 1e-5})
    # What is nearly clear or nearly solid becomes really clear or solid.
    return np.clip((alpha - .035) / .93, 0, 1).astype(np.float32)


def look(picture, hole):
    """The network sees 512 x 512 pixels at once and fills the hole in them."""
    height, width = hole.shape
    small = np.clip(cv2.resize(picture, (512, 512), interpolation=cv2.INTER_AREA), 0, 1)
    open_ = (cv2.resize(hole, (512, 512), interpolation=cv2.INTER_LINEAR) > .02).astype(np.float32)
    out = network.run(None, {'image': small.transpose(2, 0, 1)[None], 'mask': open_[None, None]})[0][0].transpose(1, 2, 0)
    out = np.clip(out / 255 if out.max() > 2 else out, 0, 1)
    return np.clip(cv2.resize(out, (width, height), interpolation=cv2.INTER_CUBIC), 0, 1)


def paint(picture, hole):
    """First the whole hole in small, then a strip along its edge in full size. Nobody sees more of it."""
    height, width = hole.shape
    ys, xs = np.where(hole > 0)
    wide, high = max(np.ptp(xs) * 1.7, np.ptp(ys) * 1.5, 512), max(np.ptp(ys) * 1.5, 512)
    left, top = int(np.clip(xs.mean() - wide / 2, 0, max(0, width - wide))), int(np.clip(ys.mean() - high / 2, 0, max(0, height - high)))
    box = np.s_[top:int(min(height, top + high)), left:int(min(width, left + wide))]
    out = picture.copy()
    out[box] = np.where(hole[box][..., None] > 0, look(picture[box], hole[box]), picture[box])
    rest = hole * (1 - cv2.erode(hole.astype(np.uint8), disk(84), borderValue=1))
    steps = lambda length: np.unique(np.linspace(0, max(0, length - 512), int(np.ceil(max(0, length - 512) / 300)) + 1).astype(int))
    for y in steps(height):
        for x in steps(width):
            tile = np.s_[y:y + 512, x:x + 512]
            if not rest[tile].any():
                continue
            fresh = look(out[tile], rest[tile])
            # The middle of a tile is finished now, the next tile continues from there.
            keep = np.zeros(rest[tile].shape, bool)
            keep[0 if y == 0 else 60:None if y + 512 >= height else 452, 0 if x == 0 else 60:None if x + 512 >= width else 452] = True
            keep &= rest[tile] > 0
            out[tile][keep] = fresh[keep]
            rest[tile][keep] = 0
    return out


def save(colours, alpha, file, quality):
    picture = np.dstack([colours * (alpha > 0)[..., None], alpha])
    Image.fromarray((np.clip(picture, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA').save(HOME / 'depth' / file, quality=quality, method=6, alpha_quality=92)


rest = read(HOME / f'assets/{name}.webp', 'RGB')
unit, covered = rest.shape[1] / 1920, np.zeros(rest.shape[:2], np.float32)
for number in range(len(masks), 0, -1):
    alpha = outline(rest, read(masks[number - 1], 'L'))
    painted = paint(rest, grow(alpha > .03, 8))
    # The painted ground reaches a little below the figure. Its edge is soft, so nobody finds it.
    soft = cv2.GaussianBlur(grow(alpha > .03, 5), (0, 0), 1.6)[..., None]
    ground = rest * (1 - soft) + painted * soft
    # At a soft edge both colours are mixed. This takes the ground out of it again.
    solid = alpha[..., None]
    figure = np.clip(np.where(solid > .02, (rest - (1 - solid) * ground) / np.maximum(solid, .02), rest), 0, 1)
    # A soft shadow lies below every figure, as if the planes were lying on top of each other.
    fallen = cv2.warpAffine(alpha, np.float32([[1, 0, 0], [0, 1, 10 * unit]]), alpha.shape[::-1], borderMode=cv2.BORDER_REPLICATE)
    shadow = cv2.GaussianBlur(fallen, (0, 0), 9 * unit, borderType=cv2.BORDER_REPLICATE) * .2
    both = alpha + (1 - alpha) * shadow
    save(figure * (alpha / np.maximum(both, 1e-4))[..., None], np.where(both < .012, 0, both), f'{name}-{number}.webp', 82)
    rest, covered = ground, np.maximum(covered, soft[..., 0])
save(rest, covered, f'{name}.webp', 72)
print(name, len(masks) + 1, 'pictures')
