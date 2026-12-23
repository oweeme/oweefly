#!/bin/sh
# Crea el paquete distribuible: dist/oweefly-VERSION-linux-x64.tar.gz
# Lleva el navegador (Helium con la marca de oweefly), la extensión ya empaquetada y los instaladores.
# NO lleva tu perfil, tus datos ni la clave privada de la extensión.
set -eu
raiz=$(dirname "$(dirname "$(readlink -f "$0")")")
version=$(python3 -c "import json,sys; print(json.load(open(sys.argv[1]))['version'])" "$raiz/prueba/manifest.json")
nombre="oweefly-$version-linux-x64"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

echo "• Empaquetando la extensión $version"
"$raiz/herramientas/instalar-politica.sh" --probar >/dev/null
mkdir -p "$tmp/$nombre/paquete"
cp "$raiz/empaque/oweefly.crx" "$tmp/$nombre/paquete/"

echo "• Copiando el navegador (puede tardar)"
mkdir -p "$tmp/$nombre/base"
cp -a "$raiz/base/oweefly-prueba" "$tmp/$nombre/base/"
cp -a "$raiz/prueba" "$raiz/tema" "$raiz/marca" "$tmp/$nombre/"
rm -rf "$tmp/$nombre/marca/__pycache__"
mkdir -p "$tmp/$nombre/herramientas"
for f in instalar.sh instalar-politica.sh permitir-sandbox.sh widevine.sh; do cp "$raiz/herramientas/$f" "$tmp/$nombre/herramientas/"; done
cp -a "$raiz/herramientas/pizarra" "$tmp/$nombre/herramientas/"
cp "$raiz/herramientas/configurar-inicial.py" "$raiz/herramientas/buscadores.json" "$raiz/herramientas/ajustes-base.json" "$tmp/$nombre/herramientas/"
cp "$raiz/oweefly" "$tmp/$nombre/"
[ -f "$raiz/LICENSE" ] && cp "$raiz/LICENSE" "$tmp/$nombre/" || true
[ -f "$raiz/README.md" ] && cp "$raiz/README.md" "$tmp/$nombre/" || true

mkdir -p "$raiz/dist"
echo "• Comprimiendo"
tar -C "$tmp" -czf "$raiz/dist/$nombre.tar.gz" "$nombre"
( cd "$raiz/dist" && sha256sum "$nombre.tar.gz" > "$nombre.tar.gz.sha256" )
echo "Listo: $raiz/dist/$nombre.tar.gz ($(du -h "$raiz/dist/$nombre.tar.gz" | cut -f1))"
echo "Para instalarlo: descomprímelo donde quieras y ejecuta  $nombre/herramientas/instalar.sh"
