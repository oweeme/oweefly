#!/bin/sh
# Prepara base/oweefly-prueba: descarga Helium (versión fijada), comprueba su huella y le pone la marca de oweefly.
# Lo usa el flujo de GitHub Actions; también sirve para montar el proyecto desde cero.
# Necesita: curl, tar, xz, python3 con Pillow y brotli.
set -eu
raiz=$(dirname "$(dirname "$(readlink -f "$0")")")
HELIUM=0.23.4.1
SHA256=05ecfa04c5a3297046156afccb72c3962d2108fa46d9566399e03a763d3fd3fa
carpeta="helium-$HELIUM-x86_64_linux"
base=${1:-$raiz/base}
mkdir -p "$base"
if [ -d "$base/oweefly-prueba" ]; then echo "$base/oweefly-prueba ya existe"; exit 0; fi
if [ ! -f "$base/$carpeta.tar.xz" ]; then
  echo "• Descargando Helium $HELIUM"
  curl -fL --retry 3 -o "$base/$carpeta.tar.xz" \
    "https://github.com/imputnet/helium-linux/releases/download/$HELIUM/$carpeta.tar.xz"
fi
echo "$SHA256  $base/$carpeta.tar.xz" | sha256sum -c -
[ -d "$base/$carpeta" ] || tar -C "$base" -xf "$base/$carpeta.tar.xz"
echo "• Poniendo la marca de oweefly"
( cd "$raiz/herramientas" && python3 marca.py "$base/$carpeta" "$base/oweefly-prueba" "$raiz/marca/oweefly-512.png" )
