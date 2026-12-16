"""
Ilustraciones de Everkinetic (CC BY-SA 4.0) que solo existen como PNG en el repositorio original
(src/images-ai): se convierten en máscaras como las SVG (trazo opaco, fondo transparente) para
que la app las pinte con el color del tema.

Uso: python3 scripts/import-raster-illustrations.py   (requiere Pillow)
Escribe public/ill/<clave>-1.png y, si hay segunda postura, <clave>-2.png.
"""
import io
import pathlib
import subprocess
import urllib.parse

from PIL import Image, ImageOps

COMMIT = '6f3ce86eb79b17e7bbaf588b7960149725bc8fc7'
BASE = f'https://raw.githubusercontent.com/everkinetic/data/{COMMIT}/src/images-ai/'
OUT = pathlib.Path(__file__).resolve().parent.parent / 'public' / 'ill'
HEIGHT = 560

# clave → archivos de origen (inicio y, si existe, final). Mismas claves que src/db/seed/illustrations.ts.
SOURCES = {
    '0003': ['0003-F.ai.png', '0003-S.ai.png'],
    '0006': ['0006-F.ai.png', '0006-S.ai.png'],
    '0012': ['0012-F.ai.png', '0012-S.ai.png'],
    '0047': ['0047-F.ai.png', '0047-S.ai.png'],
    '0084': ['0084-F.ai.png', '0084-S.ai.png'],
    '0089': ['0089-F.ai.png', '0089-S.ai.png'],
    '0108': ['0108-F.ai.png'],
    'running': ['running.ai.png'],
    'treadmill': ['treadmill.ai.png'],
    'walking': ['walking.ai.png'],
    'elliptical': ['elliptical.ai.png'],
    'rowing': ['rowing.ai.png'],
    'stationary-bike': ['stationary-bike.ai.png'],
    'swimming': ['swimming.ai.png'],
}


def to_mask(data: bytes) -> Image.Image:
    img = Image.open(io.BytesIO(data)).convert('RGBA')
    # Fondo transparente o blanco → transparente; el trazo (oscuro) → opaco.
    white = Image.new('RGBA', img.size, (255, 255, 255, 255))
    flat = Image.alpha_composite(white, img).convert('L')
    alpha = ImageOps.invert(flat).point(lambda v: 0 if v < 40 else min(255, int(v * 1.25)))
    box = alpha.getbbox()
    if not box:
        raise ValueError('imagen vacía')
    alpha = alpha.crop(box)
    w, h = alpha.size
    alpha = alpha.resize((max(1, round(w * HEIGHT / h)), HEIGHT), Image.LANCZOS)
    out = Image.new('LA', alpha.size, 0)
    out.putalpha(alpha)
    return out


for key, files in SOURCES.items():
    for i, name in enumerate(files, start=1):
        # curl usa los certificados del sistema (el Python de python.org no siempre los trae).
        data = subprocess.run(['curl', '-sfL', '-m', '60', BASE + urllib.parse.quote(name)], check=True, capture_output=True).stdout
        mask = to_mask(data)
        mask.save(OUT / f'{key}-{i}.png', optimize=True)
print(f'{len(SOURCES)} ilustraciones PNG en public/ill')
