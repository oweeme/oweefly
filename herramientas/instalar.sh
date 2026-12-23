#!/bin/sh
# Instalador de oweefly: deja el navegador listo en el menú de aplicaciones.
#   herramientas/instalar.sh               instala todo (pide la contraseña de administrador solo para lo del sistema)
#   herramientas/instalar.sh --sin-sistema solo lo de tu usuario (lanzadores); sin sandbox por AppArmor ni extensión fija
#   herramientas/instalar.sh --quitar      quita lanzadores, política y perfil de AppArmor (no borra tu perfil ni tus datos)
# Funciona desde la carpeta del proyecto o desde el paquete .tar.gz descomprimido. Si mueves la carpeta, vuelve a ejecutarlo.
set -eu
raiz=$(dirname "$(dirname "$(readlink -f "$0")")")
modo=${1:-instalar}
apps="$HOME/.local/share/applications"
perfil="$HOME/.config/oweefly"
icono="$raiz/marca/oweefly-512.png"
[ -x "$raiz/base/oweefly-prueba/helium" ] || { echo "No encuentro el navegador en $raiz/base/oweefly-prueba." >&2; exit 1; }

if [ "$modo" = "--quitar" ]; then
  rm -f "$apps/oweefly.desktop" "$apps/oweefly-pizarra.desktop"
  [ -f /etc/chromium/policies/managed/oweefly.json ] && "$raiz/herramientas/instalar-politica.sh" --quitar || true
  [ -f /etc/apparmor.d/oweefly ] && "$raiz/herramientas/permitir-sandbox.sh" --quitar || true
  command -v update-desktop-database >/dev/null && update-desktop-database "$apps" 2>/dev/null || true
  echo "oweefly quitado del sistema. Tus datos siguen en $perfil (bórralo a mano si quieres)."
  exit 0
fi

mkdir -p "$apps" "$perfil"

# 1. Sandbox: Ubuntu 23.10+ y KDE neon lo bloquean para navegadores sin perfil de AppArmor.
if [ "$modo" != "--sin-sistema" ] && [ "$(cat /proc/sys/kernel/apparmor_restrict_unprivileged_userns 2>/dev/null || echo 0)" = "1" ]; then
  echo "• El sistema restringe el sandbox de los navegadores: se instalará un perfil de AppArmor solo para oweefly."
  "$raiz/herramientas/permitir-sandbox.sh"
fi

# 2. Extensión fija (no se puede quitar), por política del navegador.
if [ "$modo" != "--sin-sistema" ]; then
  echo "• Instalando la extensión de oweefly como parte del navegador."
  "$raiz/herramientas/instalar-politica.sh"
fi

# 3. Lanzador en el menú, con el perfil en ~/.config/oweefly y listo para ser el navegador predeterminado.
cat > "$apps/oweefly.desktop" <<DESKTOP
[Desktop Entry]
Type=Application
Name=oweefly
GenericName=Navegador web
Comment=Navegador ligero de oweeme
Exec=env OWEEFLY_PERFIL=$perfil "$raiz/oweefly" %U
Icon=$icono
Terminal=false
StartupWMClass=oweefly
Categories=Network;WebBrowser;
MimeType=text/html;text/xml;application/xhtml+xml;x-scheme-handler/http;x-scheme-handler/https;
Actions=nueva-ventana;configurar;
[Desktop Action nueva-ventana]
Name=Nueva ventana
Exec=env OWEEFLY_PERFIL=$perfil "$raiz/oweefly" --new-window
[Desktop Action configurar]
Name=Elegir diseño y buscador
Exec=env OWEEFLY_PERFIL=$perfil "$raiz/oweefly" --configurar
DESKTOP

# 4. Pizarra de escritorio (necesita PySide6; si no está, solo se avisa).
if python3 -c "import PySide6.QtWidgets" 2>/dev/null; then
  "$raiz/herramientas/pizarra/instalar-lanzador.sh" >/dev/null
  echo "• Pizarra de escritorio instalada (asígnale un atajo en Ajustes del sistema > Atajos)."
else
  echo "• La pizarra de escritorio necesita PySide6 (pip install --user PySide6); se omite."
fi

command -v update-desktop-database >/dev/null && update-desktop-database "$apps" 2>/dev/null || true
echo
echo "Listo. Busca «oweefly» en el menú de aplicaciones. Tu perfil: $perfil"
echo "Video protegido (Udemy, Netflix): si tienes Google Chrome instalado, ejecuta herramientas/widevine.sh $perfil con oweefly cerrado."
