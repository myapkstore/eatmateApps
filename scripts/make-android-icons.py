"""Gives each APK its own launcher icon + splash (black/gold). Usage: python3 scripts/make-android-icons.py client|admin
Admin icons carry a gold ADMIN ribbon so the two apps are instantly distinguishable on the home screen.
Runs in CI after `npx cap add android`. Only touches image/colour files in res/ — package id, signing and manifest are NOT changed."""
import os, sys
from PIL import Image, ImageDraw, ImageFont

APP = sys.argv[1] if len(sys.argv) > 1 else 'client'
RES = os.environ.get('RES_DIR', 'android/app/src/main/res')
LOGO = Image.open(os.path.join(os.path.dirname(__file__), '..', 'src', 'assets', 'logo.png')).convert('RGBA')
BLACK, GOLD = (9, 9, 9, 255), (232, 184, 47, 255)

def logo_at(px): return LOGO.resize((px, px), Image.LANCZOS)

def ribbon(c, size):                                   # ADMIN badge along the bottom edge
    d = ImageDraw.Draw(c); h = int(size * 0.2); y = size - h - int(size * 0.1)
    d.rounded_rectangle((int(size * .2), y, int(size * .8), y + h), radius=h // 2, fill=GOLD)
    try: f = ImageFont.load_default(size=int(h * .62))
    except TypeError: f = ImageFont.load_default()
    d.text((size // 2, y + h // 2), 'ADMIN', fill=BLACK, font=f, anchor='mm')

def foreground(size):                                  # adaptive layer: inside the 66% safe zone
    c = Image.new('RGBA', (size, size), (0, 0, 0, 0)); d = int(size * (0.52 if APP == 'admin' else 0.66))
    off = ((size - d) // 2, int((size - d) // 2 - (size * .06 if APP == 'admin' else 0)))
    c.alpha_composite(logo_at(d), off)
    if APP == 'admin': ribbon_adaptive(c, size)
    return c

def ribbon_adaptive(c, size):
    d = ImageDraw.Draw(c); h = int(size * .11); y = int(size * .70)
    d.rounded_rectangle((int(size * .3), y, int(size * .7), y + h), radius=h // 2, fill=GOLD)
    try: f = ImageFont.load_default(size=int(h * .66))
    except TypeError: f = ImageFont.load_default()
    d.text((size // 2, y + h // 2), 'ADMIN', fill=BLACK, font=f, anchor='mm')

def legacy(size, round_=False):
    c = Image.new('RGBA', (size, size), BLACK); d = int(size * ((0.62 if APP == 'admin' else 0.80) if round_ else (0.66 if APP == 'admin' else 0.88)))
    c.alpha_composite(logo_at(d), ((size - d) // 2, int((size - d) // 2 - (size * .05 if APP == 'admin' else 0))))
    if APP == 'admin': ribbon(c, size)
    if round_:
        m = Image.new('L', (size * 4, size * 4), 0); ImageDraw.Draw(m).ellipse((0, 0, size * 4 - 1, size * 4 - 1), fill=255)
        c.putalpha(m.resize((size, size), Image.LANCZOS))
    return c

def splash(w, h):
    c = Image.new('RGBA', (w, h), BLACK); d = int(min(w, h) * 0.42)
    c.alpha_composite(logo_at(d), ((w - d) // 2, (h - d) // 2)); return c

n = 0
for root, _, files in os.walk(RES):
    for f in files:
        p = os.path.join(root, f)
        if f not in ('ic_launcher.png', 'ic_launcher_round.png', 'ic_launcher_foreground.png', 'splash.png'): continue
        w, h = Image.open(p).size
        img = foreground(w) if f == 'ic_launcher_foreground.png' else legacy(w, f == 'ic_launcher_round.png') if f.startswith('ic_launcher') else splash(w, h)
        img.convert('RGBA' if f != 'splash.png' else 'RGB').save(p); n += 1

bg = os.path.join(RES, 'values', 'ic_launcher_background.xml')
if os.path.isdir(os.path.dirname(bg)):
    open(bg, 'w').write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#090909</color>\n</resources>\n')
print(f'[{APP}] replaced {n} image files')
