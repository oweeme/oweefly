#!/usr/bin/env python3
"""Genera el logo de oweefly: el koi de Owee volando en un cielo con nubes.

El koi y las letras salen del logo original; el cielo y las nubes se dibujan aquí.
Uso: logo.py LOGO_OWEE_512.png SALIDA.png
"""
import sys
from PIL import Image, ImageChops, ImageDraw

N = 2048  # se dibuja grande y se reduce para suavizar los bordes
VERDE = (33, 120, 102)

def mezcla(a, b, t):
    return tuple(round(x + (y - x) * t) for x, y in zip(a, b))

def capas_del_original(ruta):
    """Separa el koi (sin el fondo verde) y las letras."""
    im = Image.open(ruta).convert('RGBA').resize((512, 512))
    koi, letras = Image.new('RGBA', im.size), Image.new('RGBA', im.size)
    for y in range(512):
        for x in range(512):
            r, g, b, a = im.getpixel((x, y))
            dist = ((r - VERDE[0])**2 + (g - VERDE[1])**2 + (b - VERDE[2])**2) ** 0.5
            alfa = min(a, max(0, min(255, round((dist - 25) * 255 / 70))))
            if not alfa:
                continue
            if x < 232 and 190 < y < 245:          # zona de las letras
                letras.putpixel((x, y), (72, 56, 48, alfa))
            elif (x - 256)**2 + (y - 256)**2 < 225**2:  # deja fuera el trazo del círculo
                koi.putpixel((x, y), (r, g, b, alfa))
    return koi, letras

def main(origen, salida):
    cielo = Image.new('RGBA', (N, N))
    d = ImageDraw.Draw(cielo)
    for y in range(N):
        d.line([(0, y), (N, y)], fill=mezcla((74, 152, 218), (186, 227, 247), y / N) + (255,))

    nubes = Image.new('RGBA', (N, N))
    d = ImageDraw.Draw(nubes)
    def nube(cx, cy, e, alfa):
        blanco = (255, 253, 247, alfa)
        for dx, dy, r in ((-70, 8, 34), (-30, -14, 50), (22, -4, 44), (66, 12, 30)):
            d.ellipse([(cx + (dx - r) * e) * 4, (cy + (dy - r) * e) * 4,
                       (cx + (dx + r) * e) * 4, (cy + (dy + r) * e) * 4], fill=blanco)
        d.rounded_rectangle([(cx - 104 * e) * 4, (cy + 6 * e) * 4, (cx + 96 * e) * 4, (cy + 44 * e) * 4],
                            radius=19 * e * 4, fill=blanco)
    nube(130, 420, 1.15, 255)
    nube(405, 455, 0.95, 235)
    nube(105, 95, 0.60, 215)
    nube(470, 205, 0.50, 190)
    cielo.alpha_composite(nubes)

    koi, letras = capas_del_original(origen)
    for capa in (koi, letras):
        cielo.alpha_composite(capa.resize((N, N), Image.LANCZOS))

    mascara = Image.new('L', (N, N))
    ImageDraw.Draw(mascara).ellipse([8, 8, N - 8, N - 8], fill=255)
    cielo.putalpha(ImageChops.multiply(cielo.getchannel('A'), mascara))
    cielo.resize((512, 512), Image.LANCZOS).save(salida)

if __name__ == '__main__':
    main(*sys.argv[1:3])
