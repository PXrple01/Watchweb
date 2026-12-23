# Draws the title lettering of the manga shelf: python3 artwork/lettering.py
#
# The words become outlines, so the page needs no extra fonts. The six fonts are open and
# only needed for drawing. Install them and the tools once, from the main folder:
#
#   pip install fonttools brotli
#   npm install --no-save @fontsource/anton @fontsource/lilita-one @fontsource/kanit \
#     @fontsource/grenze-gotisch @fontsource/dela-gothic-one @fontsource/black-han-sans
#
# A new manga needs two things here: its logo and its strip, see the end of the file.
import math
import sys
from pathlib import Path

from fontTools.misc.transform import Transform
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

HOME = Path(__file__).parent.parent
# python3 artwork/lettering.py FONTS OUT  reads the fonts and writes the files elsewhere.
FONTS = Path(sys.argv[1]) if len(sys.argv) > 1 else HOME / 'node_modules'
OUT = Path(sys.argv[2]) if len(sys.argv) > 2 else HOME


def font(name, file):
    return TTFont(FONTS / f'@fontsource/{name}/files/{name}-{file}.woff2')


def word(source, text, size, track=0, skew=0, place=None):
    """Outlines of a word and its box. place(i) may return (dx, dy, rotation, scale) of single letters."""
    shapes, names = source.getGlyphSet(), source.getBestCmap()
    unit = size / source['head'].unitsPerEm
    short = lambda v: ('%.1f' % v).rstrip('0').rstrip('.') or '0'
    x, path, box = 0, '', None
    for i, letter in enumerate(text):
        shape = shapes[names[ord(letter)]]
        wide = shape.width * unit
        dx, dy, turn, k = place(i) if place else (0, 0, 0, 1)
        move = Transform().translate(x + dx + wide / 2, dy).rotate(math.radians(turn)).scale(k, k).translate(-wide / 2, 0).scale(unit, -unit)
        if skew:
            move = Transform(1, 0, -math.tan(math.radians(skew)), 1, 0, 0).transform(move)
        pen, bounds = SVGPathPen(shapes, short), BoundsPen(shapes)
        shape.draw(TransformPen(pen, move))
        shape.draw(TransformPen(bounds, move))
        path += pen.getCommands()
        if bounds.bounds:
            a, b = box or bounds.bounds, bounds.bounds
            box = (min(a[0], b[0]), min(a[1], b[1]), max(a[2], b[2]), max(a[3], b[3]))
        x += wide * k + track
    return path, box


def spark(x, y, r):
    """A twinkling star with four points"""
    k = r * .16
    return (f'M{x} {y - r}Q{x + k:.1f} {y - k:.1f} {x + r} {y}Q{x + k:.1f} {y + k:.1f} {x} {y + r}'
            f'Q{x - k:.1f} {y + k:.1f} {x - r} {y}Q{x - k:.1f} {y - k:.1f} {x} {y - r}z')


def logo(name, title, fonts, box, body):
    """Saves a logo. It is twice as large as its drawing, for sharp screens."""
    left, top, right, bottom = [round(v) for v in box]
    wide, high = right - left, bottom - top
    (OUT / f'assets/{name}-logo.svg').write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{left} {top} {wide} {high}" width="{2 * wide}" height="{2 * high}">\n'
        f'  <title>{title}</title>\n  <!-- Own lettering, outlined from the open font {fonts}. See artwork/lettering.py. -->\n{body}\n</svg>\n', encoding='utf8')
    print(name, wide, high)


def strip(name, title, letters, source, note):
    """Saves the strip beside the title: Japanese or Korean, written from top to bottom."""
    out, y = '', 0
    for letter in letters:
        path, (left, top, right, bottom) = word(source, letter, 24)
        middle = f'{-(left + right) / 2:.1f} {-(top + bottom) / 2:.1f}'
        if letter == 'ー':
            # This one stands upright in vertical writing.
            out += f'<path transform="translate(12 {y + 12:.1f}) rotate(90) translate({middle})" d="{path}"/>'
            y += 25
            continue
        k = min(1, 23.5 / (right - left))
        high = (bottom - top) * k
        if letter != '!':
            high = max(high, 17)
        out += f'<path transform="translate(12 {y + high / 2 + 1:.1f}) scale({k:.3f}) translate({middle})" d="{path}"/>'
        y += high + 3.5
    (OUT / f'books/{name}-kana.svg').write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="{y:.0f}" viewBox="0 0 24 {y:.0f}" fill="#fff6e4">\n'
        f'  <title>{title}</title>\n  <!-- Lettering outlined from the open font {note}. -->\n  {out}\n</svg>\n', encoding='utf8')
    print(name, 'strip', round(y))


# --- Blue Lock: one hard kick cuts through the word. ---------------------------------------
path, (x0, y0, x1, y1) = word(font('anton', 'latin-400-normal'), 'BLUE LOCK', 100, 2.5, 12)
ink, far = '#0a1240', 60
cut = lambda x: y0 + (y1 - y0) * (.66 - .30 * (x - x0) / (x1 - x0))
upper = f'M{x0 - far} {y0 - far}H{x1 + far}V{cut(x1 + far) - 1.7:.1f}L{x0 - far} {cut(x0 - far) - 1.7:.1f}z'
lower = f'M{x0 - far} {y1 + far}H{x1 + far}V{cut(x1 + far) + 1.7:.1f}L{x0 - far} {cut(x0 - far) + 1.7:.1f}z'
swoosh = (f'M{x0 + 34:.0f} {y1 + 22:.0f}Q{(x0 + x1) / 2:.0f} {y1 + 8:.0f} {x1 - 6:.0f} {y1 + 11:.0f}'
          f'Q{(x0 + x1) / 2:.0f} {y1 + 17:.0f} {x0 + 34:.0f} {y1 + 22:.0f}z')
logo('bluelock', 'Blue Lock', 'Anton', (x0 - 11, y0 - 9, x1 + 17, y1 + 31), f'''  <defs><path id="w" d="{path}"/><path id="s" d="{swoosh}"/><clipPath id="u"><path d="{upper}"/></clipPath><clipPath id="l"><path d="{lower}"/></clipPath></defs>
  <g fill="{ink}" stroke="{ink}" stroke-width="13" stroke-linejoin="round"><use href="#w" x="6" y="7"/><use href="#w"/><use href="#s"/></g>
  <g clip-path="url(#u)"><use href="#w" x="3.5" fill="#fff8ea"/></g><g clip-path="url(#l)"><use href="#w" x="-3.5" fill="#a9d4ff"/></g><use href="#s" fill="#fff8ea"/>''')
strip('bluelock', 'ブルーロック', 'ブルーロック', font('dela-gothic-one', 'japanese-400-normal'), 'Dela Gothic One')

# --- Pick Me Up!: letters that hop, like a prize in a capsule machine. ---------------------
title, narrow = 'PICK ME UP!', .80
hop, turn = [2, -3, 3, -2, 0, 2, -4, 0, -4, 2, -7], [5, -3, 4, -5, 0, 3, -4, 0, 5, -3, -9]
path, (x0, y0, x1, y1) = word(font('lilita-one', 'latin-400-normal'), title, 100, -1.5,
                              place=lambda i: (-i * .4, hop[i], turn[i], 1.06 if title[i] == 'P' else 1))
small, (left, _, right, _) = word(font('kanit', 'latin-900-italic'), 'INFINITE GACHA', 21, 1.4)
ink, wide = '#210a3d', (x1 - x0) * narrow
x, y = wide / 2 - (right - left) / 2, y1 + 29
ribbon = f'M{x - 16:.0f} {y - 21:.0f}H{x + right - left + 20:.0f}l-9 14 9 14H{x - 16:.0f}l9-14z'
logo('pickmeup', 'Pick Me Up!', 'Lilita One and Kanit', (-17, y0 - 15, wide + 22, y + 13), f'''  <defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#fffbe0"/><stop offset=".5" stop-color="#ffe04a"/><stop offset=".52" stop-color="#ffc21f"/><stop offset="1" stop-color="#ff9a2b"/></linearGradient>
  <path id="w" transform="scale({narrow} 1) translate({-x0:.1f} 0)" d="{path}"/><path id="k" d="{spark(wide + 3, y0 + 4, 15)}{spark(-3, y1 - 1, 10)}"/></defs>
  <g fill="#ff2e8f" stroke="#ff2e8f" stroke-width="13" stroke-linejoin="round"><use href="#w" x="4" y="8"/></g>
  <g fill="{ink}" stroke="{ink}" stroke-width="14" stroke-linejoin="round"><use href="#w"/></g><use href="#w" fill="url(#g)"/>
  <g stroke="{ink}" stroke-width="7" stroke-linejoin="round" paint-order="stroke"><path d="{ribbon}" fill="#ff2e8f"/><use href="#k" fill="#fffbe0"/></g>
  <path transform="translate({x - left:.1f} {y:.1f})" d="{small}" fill="#fffbe0"/>''')
strip('pickmeup', '픽 미 업!', '픽미업!', font('black-han-sans', 'korean-400-normal'), 'Black Han Sans')

# --- Overgeared: forged letters, still hot at the edge, on a blade. ------------------------
path, (x0, y0, x1, y1) = word(font('grenze-gotisch', 'latin-900-normal'), 'Overgeared', 100, 1.5)
ink, y = '#1c1013', 21
blade = f'M{x0 - 4:.0f} {y + 1:.0f}l24-9H{x1 - 44:.0f}v18H{x0 + 20:.0f}z'
hilt = (f'M{x1 - 45:.0f} {y - 17:.0f}q7 5 7 17t-7 17q-5-3-6-8V{y - 9:.0f}q1-5 6-8z'
        f'M{x1 - 38:.0f} {y - 5:.0f}h31v10h-31zM{x1 - 5:.0f} {y - 8:.0f}a8.500 8.500 0 1 1-.1 0z')
logo('overgeared', 'Overgeared', 'Grenze Gotisch', (x0 - 13, y0 - 11, x1 + 17, 46), f'''  <defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#ffffff"/><stop offset=".46" stop-color="#dfe9ee"/><stop offset=".5" stop-color="#8fa9b8"/><stop offset=".74" stop-color="#f4f1e6"/><stop offset="1" stop-color="#ffd9a0"/></linearGradient><path id="w" d="{path}"/></defs>
  <g fill="{ink}" stroke="{ink}" stroke-width="11" stroke-linejoin="round"><path d="{blade}{hilt}"/></g>
  <path d="{blade}" fill="#eef4f6"/><path d="M{x0 + 22:.0f} {y + 1:.0f}H{x1 - 44:.0f}v8H{x0 + 20:.0f}z" fill="#8fa9b8"/><path d="{hilt}" fill="#ffb11f"/>
  <g fill="#ff8a1f" stroke="#ff8a1f" stroke-width="17" stroke-linejoin="round"><use href="#w" x="2" y="3"/></g>
  <g fill="{ink}" stroke="{ink}" stroke-width="11" stroke-linejoin="round"><use href="#w"/><use href="#w" x="3" y="4"/></g><use href="#w" fill="url(#g)"/>''')
strip('overgeared', '템빨', '템빨', font('black-han-sans', 'korean-400-normal'), 'Black Han Sans')
