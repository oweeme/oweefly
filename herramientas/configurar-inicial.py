#!/usr/bin/env python3
"""Bienvenida de oweefly: deja elegido el diseño del navegador y el buscador.

Escribe las preferencias del perfil ANTES de abrir el navegador (con el navegador cerrado), así Helium las
respeta desde el primer arranque. Solo usa la biblioteca estándar; las preguntas salen con kdialog o zenity.

Uso:  configurar-inicial.py CARPETA_DEL_PERFIL [--diseno clasico|compacto|vertical|dinamico]
                           [--buscador duckduckgo|brave|startpage|ecosia|qwant|kagi|bing|google]
                           [--silencioso] [--forzar]
  Sin opciones pregunta con una ventana. --silencioso no pregunta (usa lo indicado o los valores de fábrica).
  Si el perfil ya existe no toca nada, salvo con --forzar (entonces solo cambia el diseño y el buscador).
"""
import argparse
import copy
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent

DISENOS = [  # clave, valor de Helium, título, explicación
    ('clasico', 0, 'Clásico', 'pestañas arriba, direcciones debajo'),
    ('compacto', 1, 'Compacto', 'pestañas y direcciones en una fila'),
    ('vertical', 2, 'Vertical', 'pestañas en una columna lateral'),
    ('dinamico', 3, 'Dinámico', 'barra que se adapta al navegar'),
]
BUSCADORES = [  # clave, explicación
    ('duckduckgo', 'privado, sin seguimiento'),
    ('brave', 'privado, con su propio índice'),
    ('startpage', 'resultados de Google sin que te rastreen'),
    ('ecosia', 'planta árboles con sus ganancias'),
    ('qwant', 'europeo y privado'),
    ('kagi', 'de pago, sin anuncios'),
    ('bing', 'el de Microsoft'),
    ('google', 'el más usado'),
]


def cargar(nombre):
    return json.loads((AQUI / nombre).read_text(encoding='utf-8'))


def construir(base, buscadores, diseno, buscador):
    """Devuelve las preferencias a escribir. diseno/buscador pueden ser None (valores de fábrica)."""
    prefs = copy.deepcopy(base)
    if diseno is not None:
        valor = {d[0]: d[1] for d in DISENOS}[diseno]
        navegador = prefs.setdefault('helium', {}).setdefault('browser', {})
        navegador['layout'] = valor
        if valor == 2:
            navegador['vertical_right_aligned'] = True   # la columna de pestañas a la derecha, como el panel
        else:
            navegador.pop('vertical_right_aligned', None)
    if buscador is not None:
        b = buscadores[buscador]
        prefs['default_search_provider'] = {'guid': b['guid']}
        prefs['default_search_provider_data'] = {'template_url_data': b['template_url_data']}
    return prefs


def mezclar(destino, origen):
    """Mete origen dentro de destino sin borrar lo demás."""
    for k, v in origen.items():
        if isinstance(v, dict) and isinstance(destino.get(k), dict):
            mezclar(destino[k], v)
        else:
            destino[k] = v


def aplicar(perfil, diseno=None, buscador=None, forzar=False):
    """Escribe las preferencias. Devuelve 'creado', 'cambiado' o 'existe'."""
    archivo = Path(perfil) / 'Default' / 'Preferences'
    prefs = construir(cargar('ajustes-base.json'), cargar('buscadores.json'), diseno, buscador)
    if archivo.exists():
        if not forzar:
            return 'existe'
        actual = json.loads(archivo.read_text(encoding='utf-8'))
        # solo diseño y buscador: lo demás del perfil se respeta
        solo = {}
        if diseno is not None:
            solo['helium'] = {'browser': prefs['helium']['browser']}
            if diseno != 'vertical':
                actual.get('helium', {}).get('browser', {}).pop('vertical_right_aligned', None)
        if buscador is not None:
            solo['default_search_provider'] = prefs['default_search_provider']
            solo['default_search_provider_data'] = prefs['default_search_provider_data']
        mezclar(actual, solo)
        archivo.write_text(json.dumps(actual), encoding='utf-8')
        return 'cambiado'
    archivo.parent.mkdir(parents=True, exist_ok=True)
    archivo.write_text(json.dumps(prefs), encoding='utf-8')
    return 'creado'


# ───────────── ventanas (kdialog o zenity) ─────────────
def herramienta():
    kde = 'kde' in os.environ.get('XDG_CURRENT_DESKTOP', '').lower()
    orden = ['kdialog', 'zenity'] if kde else ['zenity', 'kdialog']
    for h in orden:
        if shutil.which(h):
            return h
    return None


def preguntar(h, titulo, texto, opciones, defecto):
    """opciones: lista de (clave, etiqueta). Devuelve la clave elegida, o None si se cancela."""
    if h == 'kdialog':
        cmd = ['kdialog', '--title', titulo, '--geometry', '640x340', '--radiolist', texto]
        for clave, etiqueta in opciones:
            cmd += [clave, etiqueta, 'on' if clave == defecto else 'off']
    else:
        cmd = ['zenity', '--list', '--radiolist', '--title', titulo, '--text', texto, '--width', '600', '--height', '380',
               '--column', '', '--column', 'clave', '--column', 'Opción', '--hide-column=2', '--print-column=2']
        for clave, etiqueta in opciones:
            cmd += ['TRUE' if clave == defecto else 'FALSE', clave, etiqueta]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        return None
    return r.stdout.strip().split('|')[0] or None


def main():
    ap = argparse.ArgumentParser(description='Bienvenida de oweefly')
    ap.add_argument('perfil')
    ap.add_argument('--diseno', choices=[d[0] for d in DISENOS])
    ap.add_argument('--buscador', choices=[b[0] for b in BUSCADORES])
    ap.add_argument('--silencioso', action='store_true')
    ap.add_argument('--forzar', action='store_true')
    a = ap.parse_args()

    existe = (Path(a.perfil) / 'Default' / 'Preferences').exists()
    if existe and not a.forzar:
        return 0
    diseno, buscador = a.diseno, a.buscador
    if not a.silencioso:
        h = herramienta() if (os.environ.get('DISPLAY') or os.environ.get('WAYLAND_DISPLAY')) else None
        if h is None:
            print('oweefly: no hay pantalla, kdialog ni zenity; se usan los valores de fábrica.', file=sys.stderr)
        else:
            if diseno is None:
                diseno = preguntar(h, 'oweefly', '¿Cómo quieres ver tu navegador?\n(Se puede cambiar después en Ajustes.)',
                                   [(c, f'{t} — {e}') for c, _, t, e in DISENOS], 'clasico')
                if diseno is None:        # cerró la ventana: se queda con lo de fábrica
                    return 0
            if buscador is None:
                buscador = preguntar(h, 'oweefly', '¿Qué buscador quieres usar?\n(Se puede cambiar después en Ajustes.)',
                                     [(c, f'{buscadores_nombre(c)} — {e}') for c, e in BUSCADORES], 'duckduckgo')
    print('oweefly:', aplicar(a.perfil, diseno, buscador, a.forzar), '| diseño:', diseno or 'de fábrica', '| buscador:', buscador or 'de fábrica')
    return 0


def buscadores_nombre(clave):
    return cargar('buscadores.json')[clave]['nombre']


if __name__ == '__main__':
    sys.exit(main())
