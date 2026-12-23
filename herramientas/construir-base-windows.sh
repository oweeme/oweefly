#!/bin/sh
# Prepara base/oweefly-win: descarga Helium para Windows (versión fijada), comprueba su huella y le pone la marca de oweefly.
# Se puede ejecutar desde Linux (lo usa GitHub Actions). Necesita curl, unzip y python3 con Pillow y brotli.
set -eu
raiz=$(dirname "$(dirname "$(readlink -f "$0")")")
HELIUM=0.23.4.1
SHA256=62efd7189eb74c92493050660934dfdd51e1bd83a2343a3f3d38e5eebaacbb25
zip="helium_${HELIUM}_x64-windows.zip"
base=${1:-$raiz/base}
mkdir -p "$base"
if [ -d "$base/oweefly-win" ]; then echo "$base/oweefly-win ya existe"; exit 0; fi
if [ ! -f "$base/$zip" ]; then
  echo "• Descargando Helium $HELIUM para Windows"
  curl -fL --retry 3 -o "$base/$zip" "https://github.com/imputnet/helium-windows/releases/download/$HELIUM/$zip"
fi
echo "$SHA256  $base/$zip" | sha256sum -c -
[ -d "$base/helium_${HELIUM}_x64-windows" ] || unzip -q "$base/$zip" -d "$base"
echo "• Poniendo la marca de oweefly"
( cd "$raiz/herramientas" && python3 marca.py "$base/helium_${HELIUM}_x64-windows" "$base/oweefly-win" "$raiz/marca/oweefly-512.png" )
