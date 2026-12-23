#!/bin/sh
# Pasa oweefly a otra versión de Helium: descarga la de Linux y la de Windows, calcula sus huellas SHA-256
# y las deja fijadas en construir-base.sh y construir-base-windows.sh.
# Uso: herramientas/actualizar-helium.sh [VERSION]     (sin versión: la última publicada)
# Después hay que comprobar que la marca y las pruebas siguen bien (README: «Actualizar Helium»).
set -eu
raiz=$(dirname "$(dirname "$(readlink -f "$0")")")
nueva=${1:-$(curl -fsSL https://api.github.com/repos/imputnet/helium-linux/releases/latest | python3 -c "import sys,json;print(json.load(sys.stdin)['tag_name'])")}
actual=$(sed -n 's/^HELIUM=//p' "$raiz/herramientas/construir-base.sh")
echo "Helium: $actual → $nueva"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
curl -fL --retry 3 -o "$tmp/linux.tar.xz" "https://github.com/imputnet/helium-linux/releases/download/$nueva/helium-$nueva-x86_64_linux.tar.xz"
curl -fL --retry 3 -o "$tmp/win.zip" "https://github.com/imputnet/helium-windows/releases/download/$nueva/helium_${nueva}_x64-windows.zip"
sl=$(sha256sum "$tmp/linux.tar.xz" | cut -d' ' -f1)
sw=$(sha256sum "$tmp/win.zip" | cut -d' ' -f1)
sed -i "s/^HELIUM=.*/HELIUM=$nueva/; s/^SHA256=.*/SHA256=$sl/" "$raiz/herramientas/construir-base.sh"
sed -i "s/^HELIUM=.*/HELIUM=$nueva/; s/^SHA256=.*/SHA256=$sw/" "$raiz/herramientas/construir-base-windows.sh"
echo "Linux   $sl"
echo "Windows $sw"
echo "Listo. Reconstruye con:  rm -rf base/oweefly-prueba base/oweefly-win && herramientas/construir-base.sh && herramientas/construir-base-windows.sh"
