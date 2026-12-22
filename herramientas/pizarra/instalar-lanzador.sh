#!/bin/sh
# Crea el lanzador «oweefly pizarra» en el menú de aplicaciones (solo en tu carpeta de usuario, sin sudo).
# Después, en Ajustes del sistema > Atajos > Añadir aplicación, elige «oweefly pizarra» y asígnale un atajo (por ejemplo Meta+D).
set -eu
dir=$(dirname "$(readlink -f "$0")")
mkdir -p "$HOME/.local/share/applications"
cat > "$HOME/.local/share/applications/oweefly-pizarra.desktop" <<DESKTOP
[Desktop Entry]
Type=Application
Name=oweefly pizarra
Comment=Dibuja flechas, cuadros y círculos sobre cualquier programa
Exec=python3 $dir/oweefly-pizarra.py alternar
Icon=draw-freehand
Terminal=false
Categories=Utility;
DESKTOP
echo "Lanzador creado. Asígnale un atajo en Ajustes del sistema > Atajos."
