#!/usr/bin/env python3
"""Pone el nombre y el logo de oweefly en una COPIA de Helium, sin compilar.

Uso: marca.py CARPETA_HELIUM CARPETA_SALIDA LOGO.png
Los avisos de copyright de Helium se conservan (GPL-3.0).
"""
import base64, io, json, re, shutil, sys
from pathlib import Path
from PIL import Image
import pak

NOMBRE = b'oweefly'
# Ajustes de fábrica de los perfiles nuevos. Diseño: 0 clásico, 1 compacto, 2 vertical.
ID_EXTENSION = 'kmnjoeidihghljjfipmhkcbfhhoblpnm'   # fijo gracias a la "key" de prueba/manifest.json
AJUSTES = {
    'helium': {'browser': {'layout': 2, 'vertical_right_aligned': True}},
    'side_panel': {'is_right_aligned': True},
    'browser': {'show_home_button': False},
    'session': {'restore_on_startup': 1},   # continuar donde lo dejaste
    'extensions': {'pinned_extensions': [ID_EXTENSION]},
}
FIRMA = ' oweefly by Héctor Martínez (oweeme), based on Helium.'.encode()
FIRMA_ES = ' oweefly de Héctor Martínez (oweeme), basado en Helium.'.encode()
CONSERVAR = re.compile(rb'Copyright|\xc2\xa9|Helium Authors|autores de Helium', re.I)
SERVICIOS = re.compile(rb'Helium services|Helium push server|Helium will (fetch|proxy|automatically check|be able to connect)|'
                       rb'verified by Helium|development of Helium|Helium.{0,12}Terms|privacy policy|terms of use', re.I | re.S)
LOGOS = {
    'chrome_100_percent.pak': (15307, 15309),
    'chrome_200_percent.pak': (15307, 15309),
    'resources.pak': (15150, 15151, 15152, 15187, 15188, 41811),
}

# En la versión de Windows los identificadores de los logos están corridos (se ubicaron por tamaño y color).
LOGOS_WIN = {
    'chrome_100_percent.pak': (15304, 15306),
    'chrome_200_percent.pak': (15304, 15306),
    'resources.pak': (15152, 15187, 15188, 15189, 15190, 41811),
}

def png(logo, tam):
    buf = io.BytesIO()
    logo.resize(tam, Image.LANCZOS).save(buf, 'PNG')
    return buf.getvalue()

def bienvenida(plano, logo):
    """Cambia los dos dibujos de Helium (icono y rótulo) de la pantalla de bienvenida."""
    fin = plano.find(b'["helium-logo"')
    if fin < 0:
        return plano, 0
    dibujos = list(re.finditer(rb"(?<=\(')<svg [^']*</svg>(?='\))", plano[:fin]))[-2:]
    koi = (b'<svg viewBox="0 0 256 256" xmlns="http://www.w3.org/2000/svg">'
           b'<image width="256" height="256" href="data:image/png;base64,'
           + base64.b64encode(png(logo, (256, 256))) + b'"/></svg>')
    for d in reversed(dibujos):
        plano = plano[:d.start()] + koi + plano[d.end():]
    return plano, len(dibujos)

def main(origen, salida, ruta_logo):
    salida = Path(salida)
    if salida.exists():
        sys.exit(f'{salida} ya existe')
    shutil.copytree(origen, salida, symlinks=True)
    logo = Image.open(ruta_logo).convert('RGBA')

    # Lo que se refiere a los servidores o condiciones de Helium debe seguir
    # diciendo "Helium": los datos van a ellos, no a oweefly.
    de_helium = {rid for rid, dato in pak.leer(salida / 'locales' / 'en-US.pak')[1]
                 if SERVICIOS.search(pak.descomprimir(dato)[0])}

    firmas = {rid for rid, dato in pak.leer(salida / 'locales' / 'en-US.pak')[1]
              if b'The Helium Authors' in pak.descomprimir(dato)[0]}

    textos = 0
    for f in (salida / 'locales').glob('*.pak'):
        enc, res, alias = pak.leer(f)
        nuevo = []
        for rid, dato in res:
            plano, tipo = pak.descomprimir(dato)
            if rid not in de_helium and b'Helium' in plano and not CONSERVAR.search(plano):
                dato = pak.comprimir(re.sub(rb'\bHelium\b', NOMBRE, plano), tipo)
                textos += 1
            if rid in firmas:
                # Se conserva el aviso de Helium y se añade el autor de oweefly.
                texto, tipo = pak.descomprimir(dato)
                dato = pak.comprimir(texto + (FIRMA_ES if f.name.startswith('es') else FIRMA), tipo)
            nuevo.append((rid, dato))
        pak.escribir(f, enc, nuevo, alias)

    imagenes = dibujos = 0
    for nombre, ids in (LOGOS_WIN if (salida / 'chrome.exe').exists() else LOGOS).items():
        enc, res, alias = pak.leer(salida / nombre)
        nuevo = []
        for rid, dato in res:
            if nombre == 'resources.pak':
                plano, tipo = pak.descomprimir(dato)
                plano, n = bienvenida(plano, logo)
                if n:
                    dato, dibujos = pak.comprimir(plano, tipo), dibujos + n
            if rid in ids:
                dato = png(logo, Image.open(io.BytesIO(dato)).size)
                imagenes += 1
            nuevo.append((rid, dato))
        pak.escribir(salida / nombre, enc, nuevo, alias)
    logo.resize((256, 256), Image.LANCZOS).save(salida / 'product_logo_256.png')
    (salida / 'initial_preferences').write_text(json.dumps(AJUSTES))
    print(f'textos cambiados: {textos}, imágenes cambiadas: {imagenes}, dibujos de bienvenida: {dibujos}')

if __name__ == '__main__':
    main(*sys.argv[1:4])
