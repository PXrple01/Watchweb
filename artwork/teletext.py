# Makes a real font from the dots of the teletext letters: python3 artwork/teletext.py
#
# The pages of the teletext edition draw their letters from dots. The words around the song of the
# year are ordinary text, they need the same letters as a font. "rewind/teletext.js" and "osd.js"
# say which dots a letter has, so change a letter there and run this again. Install the tools once:
#
#   pip install fonttools brotli
#
# The tall letters are the ones of double height that teletext used for headlines.
import re
import sys
import unicodedata
from pathlib import Path

from fontTools.fontBuilder import FontBuilder
from fontTools.misc.timeTools import timestampFromString
from fontTools.pens.ttGlyphPen import TTGlyphPen

HOME = Path(__file__).parent.parent
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else HOME / 'rewind'
DOT = 100  # Ten dots are one line of text.


def signs(file):
    """Every sign with its rows. One digit in base 32 holds the five dots of a row."""
    parts = re.search(r'const signs = `(.*?)`', (HOME / file).read_text('utf8'), re.S)[1].split()
    return {sign: [int(digit, 32) for digit in rows] for sign, rows in zip(parts[::2], parts[1::2])}


def cells(rows):
    """The filled quarters of the dots. Steps are rounded off with half dots, like on old sets."""
    on = lambda x, y: 0 <= x < 5 and 0 <= y < len(rows) and rows[y] >> 4 - x & 1
    filled = {(2 * x + i, 2 * y + j) for y in range(len(rows)) for x in range(5) if on(x, y) for i in (0, 1) for j in (0, 1)}
    for y in range(len(rows) - 1):
        for x in range(4):
            a, b, c, d = on(x, y), on(x + 1, y), on(x, y + 1), on(x + 1, y + 1)
            if a and d and not b and not c:
                filled |= {(2 * x + 2, 2 * y + 1), (2 * x + 1, 2 * y + 2)}
            if b and c and not a and not d:
                filled |= {(2 * x + 1, 2 * y + 1), (2 * x + 2, 2 * y + 2)}
    return filled


def outline(filled):
    """Walks around the filled quarters, clockwise around the letter and the other way around its holes."""
    ways = {}
    for x, y in filled:
        for beside, start, end in [((x, y - 1), (x, y), (x + 1, y)), ((x + 1, y), (x + 1, y), (x + 1, y + 1)),
                                   ((x, y + 1), (x + 1, y + 1), (x, y + 1)), ((x - 1, y), (x, y + 1), (x, y))]:
            if beside not in filled:
                ways.setdefault(start, []).append(end)
    while ways:
        first = point = min(ways)
        loop, course = [], None
        while point in ways:
            ends = ways[point]
            # Where two corners meet, the way goes on around the same corner.
            turn = lambda end: (end[0] - point[0]) * (course[0] if course else 0) + (end[1] - point[1]) * (course[1] if course else 0)
            end = min(ends, key=lambda e: abs(turn(e)))
            ends.remove(end)
            if not ends:
                del ways[point]
            step = (end[0] - point[0], end[1] - point[1])
            if step != course:
                loop.append(point)
            course, point = step, end
        if len(loop) > 3:
            yield loop


def glyph(rows, high):
    pen = TTGlyphPen(None)
    for loop in outline(cells(rows)):
        for i, (x, y) in enumerate(loop):
            place = (DOT // 2 + x * DOT // 2, (14 - y) * DOT // 2 * high)
            pen.lineTo(place) if i else pen.moveTo(place)
        pen.closePath()
    return pen.glyph()


letters = {**signs('osd.js'), **signs('rewind/teletext.js')}
letters[' '] = [0]
for name, high in [('teletext', 1), ('teletext-tall', 2)]:
    names = {sign: 'uni%04X' % ord(sign) for sign in letters}
    chars = {ord(sign): name for sign, name in names.items()}
    chars[0xA0] = names[' ']
    # Letters with accents that nobody has drawn look like the ones without.
    for code in [*range(0xC0, 0x180), *range(0x1E00, 0x1F00)]:
        plain = unicodedata.normalize('NFD', chr(code))[0]
        if code not in chars and plain in names:
            chars[code] = names[plain]
    order = ['.notdef', *names.values()]
    font = FontBuilder(1000, isTTF=True)
    font.setupGlyphOrder(order)
    font.setupCharacterMap(chars)
    font.setupGlyf({'.notdef': glyph([31, 17, 17, 17, 17, 17, 31], high), **{names[sign]: glyph(rows, high) for sign, rows in letters.items()}})
    shapes = font.font['glyf']
    font.setupHorizontalMetrics({sign: (6 * DOT, shapes[sign].xMin if shapes[sign].numberOfContours else 0) for sign in order})
    font.setupHorizontalHeader(ascent=800 * high, descent=-200 * high)
    font.setupNameTable({'familyName': 'Kassetto Teletext' + ' Tall' * (high > 1), 'styleName': 'Regular'})
    font.setupOS2(version=4, sTypoAscender=800 * high, sTypoDescender=-200 * high, sTypoLineGap=0, usWinAscent=800 * high,
                  usWinDescent=200 * high, sxHeight=500 * high, sCapHeight=700 * high, fsSelection=0xC0)
    font.setupPost(isFixedPitch=1)
    # The same letters always give the same file.
    font.font['head'].created = font.font['head'].modified = timestampFromString('Fri Dec 25 00:00:00 2026')
    font.font.recalcTimestamp = False
    font.font.flavor = 'woff2'
    font.save(OUT / f'{name}.woff2')
    print(f'{name}.woff2:', len(order), 'signs,', (OUT / f'{name}.woff2').stat().st_size, 'bytes')
