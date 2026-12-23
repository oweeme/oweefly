#!/bin/sh
# Crea los instaladores de Linux en dist/:  oweefly_VERSION_amd64.deb  y  oweefly-VERSION-x86_64.AppImage
# Uso: herramientas/construir-paquetes.sh [deb|appimage|todo]      (por defecto: todo)
# Necesita base/oweefly-prueba (herramientas/construir-base.sh), dpkg-deb y fakeroot (deb), mksquashfs (AppImage).
# La extensión se firma con clave-extension.pem; si ya existe empaque/oweefly.crx se usa tal cual.
set -eu
raiz=$(dirname "$(dirname "$(readlink -f "$0")")")
que=${1:-todo}
version=$(python3 -c "import json,sys; print(json.load(open(sys.argv[1]))['version'])" "$raiz/prueba/manifest.json")
[ -x "$raiz/base/oweefly-prueba/helium" ] || { echo "Falta base/oweefly-prueba (ejecuta herramientas/construir-base.sh)." >&2; exit 1; }
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$raiz/dist"

if [ ! -f "$raiz/empaque/oweefly.crx" ]; then
  echo "• Empaquetando la extensión $version"
  "$raiz/herramientas/instalar-politica.sh" --probar >/dev/null
fi

# Carpeta con el programa (la misma para el .deb y el AppImage)
programa() {
  d=$1
  mkdir -p "$d/base" "$d/herramientas" "$d/marca"
  cp -a "$raiz/base/oweefly-prueba" "$d/base/"
  cp -a "$raiz/prueba" "$raiz/tema" "$d/"
  cp "$raiz/marca/oweefly-512.png" "$d/marca/"
  cp -a "$raiz/herramientas/pizarra" "$d/herramientas/"
  cp "$raiz/herramientas/configurar-inicial.py" "$raiz/herramientas/buscadores.json" "$raiz/herramientas/ajustes-base.json" "$d/herramientas/"
  rm -rf "$d/herramientas/pizarra/__pycache__"
  cp "$raiz/oweefly" "$d/oweefly"
  cp "$raiz/LICENSE" "$raiz/README.md" "$d/" 2>/dev/null || true
}

sumas() { ( cd "$raiz/dist" && sha256sum "$1" > "$1.sha256" ); }

# ───────────────────────── .deb ─────────────────────────
if [ "$que" = deb ] || [ "$que" = todo ]; then
  echo "• Armando el .deb"
  r="$tmp/deb"
  mkdir -p "$r/DEBIAN" "$r/opt/oweefly" "$r/usr/bin" "$r/usr/share/applications" "$r/usr/share/icons/hicolor/512x512/apps" "$r/usr/share/doc/oweefly"
  programa "$r/opt/oweefly/app"
  cp "$raiz/empaque/oweefly.crx" "$raiz/empaque/actualizacion.xml" "$raiz/empaque/oweefly.json" "$r/opt/oweefly/"
  cp "$raiz/LICENSE" "$r/usr/share/doc/oweefly/copyright" 2>/dev/null || true
  cp "$raiz/marca/oweefly-512.png" "$r/usr/share/icons/hicolor/512x512/apps/oweefly.png"
  cat > "$r/usr/bin/oweefly" <<'SH'
#!/bin/sh
# El perfil va en tu carpeta de usuario (~/.config/oweefly), no junto al programa.
export OWEEFLY_PERFIL="${OWEEFLY_PERFIL:-${XDG_CONFIG_HOME:-$HOME/.config}/oweefly}"
exec /opt/oweefly/app/oweefly "$@"
SH
  cat > "$r/usr/bin/oweefly-pizarra" <<'SH'
#!/bin/sh
exec python3 /opt/oweefly/app/herramientas/pizarra/oweefly-pizarra.py "$@"
SH
  cat > "$r/usr/share/applications/oweefly.desktop" <<'D'
[Desktop Entry]
Type=Application
Name=oweefly
GenericName=Navegador web
Comment=Navegador ligero de oweeme
Exec=oweefly %U
Icon=oweefly
Terminal=false
StartupWMClass=oweefly
Categories=Network;WebBrowser;
MimeType=text/html;text/xml;application/xhtml+xml;x-scheme-handler/http;x-scheme-handler/https;
Actions=nueva-ventana;configurar;

[Desktop Action nueva-ventana]
Name=Nueva ventana
Exec=oweefly --new-window

[Desktop Action configurar]
Name=Elegir diseño y buscador
Exec=oweefly --configurar
D
  cat > "$r/usr/share/applications/oweefly-pizarra.desktop" <<'D'
[Desktop Entry]
Type=Application
Name=oweefly pizarra
Comment=Dibuja flechas, cuadros y círculos sobre cualquier programa
Exec=oweefly-pizarra alternar
Icon=draw-freehand
Terminal=false
Categories=Utility;
D
  chmod 755 "$r/usr/bin/oweefly" "$r/usr/bin/oweefly-pizarra"

  cat > "$r/DEBIAN/postinst" <<'SH'
#!/bin/sh
set -e
if [ "$1" = configure ]; then
  # Extensión fija: el navegador la trae por política y no se puede quitar.
  install -d -m 755 /etc/chromium/policies/managed
  install -m 644 /opt/oweefly/oweefly.json /etc/chromium/policies/managed/oweefly.json
  # Ubuntu 23.10+ / KDE neon restringen el sandbox: perfil de AppArmor solo para oweefly.
  if [ -e /proc/sys/kernel/apparmor_restrict_unprivileged_userns ]; then
    cat > /etc/apparmor.d/oweefly <<'PERFIL'
abi <abi/4.0>,
include <tunables/global>

profile oweefly /opt/oweefly/app/base/oweefly-prueba/helium flags=(default_allow) {
  userns,
  include if exists <local/oweefly>
}
PERFIL
    chmod 644 /etc/apparmor.d/oweefly
    command -v apparmor_parser >/dev/null 2>&1 && apparmor_parser -r /etc/apparmor.d/oweefly || true
  fi
  command -v update-desktop-database >/dev/null 2>&1 && update-desktop-database -q /usr/share/applications || true
  command -v gtk-update-icon-cache >/dev/null 2>&1 && gtk-update-icon-cache -q -t /usr/share/icons/hicolor || true
fi
exit 0
SH
  cat > "$r/DEBIAN/prerm" <<'SH'
#!/bin/sh
set -e
case "$1" in remove|deconfigure) rm -f /etc/chromium/policies/managed/oweefly.json ;; esac
exit 0
SH
  cat > "$r/DEBIAN/postrm" <<'SH'
#!/bin/sh
set -e
case "$1" in
  remove|purge)
    if [ -f /etc/apparmor.d/oweefly ]; then
      command -v apparmor_parser >/dev/null 2>&1 && apparmor_parser -R /etc/apparmor.d/oweefly 2>/dev/null || true
      rm -f /etc/apparmor.d/oweefly
    fi
    command -v update-desktop-database >/dev/null 2>&1 && update-desktop-database -q /usr/share/applications || true ;;
esac
exit 0
SH
  chmod 755 "$r/DEBIAN/postinst" "$r/DEBIAN/prerm" "$r/DEBIAN/postrm"
  tam=$(du -sk "$r" | cut -f1)
  cat > "$r/DEBIAN/control" <<C
Package: oweefly
Version: $version
Architecture: amd64
Maintainer: Héctor Martínez <hector@oweeme.com>
Installed-Size: $tam
Section: web
Priority: optional
Homepage: https://github.com/oweeme/oweefly
Depends: libnss3, libgbm1, libasound2t64 | libasound2, libgtk-3-0t64 | libgtk-3-0, libxkbcommon0, libatk-bridge2.0-0t64 | libatk-bridge2.0-0, libxdamage1, libxrandr2, xdg-utils, ca-certificates
Suggests: python3-pyside6.qtwidgets
Description: Navegador ligero de oweeme basado en Helium
 oweefly es un navegador basado en Helium (Chromium) con un panel propio:
 espacios, notas, tareas, herramientas de desarrollo y seguridad, capturas,
 grabador de pantalla y modo presentación. La extensión viene fija.
 Licencia GPL-3.0.
C
  # Permisos normales: todo legible por todos y editable solo por root (el .crx salía con 600).
  chmod -R u+rwX,go+rX,go-w "$r" && chmod 755 "$r/DEBIAN" "$r/DEBIAN/postinst" "$r/DEBIAN/prerm" "$r/DEBIAN/postrm"
  salida="oweefly_${version}_amd64.deb"
  fakeroot dpkg-deb -Zxz -z6 --root-owner-group -b "$r" "$raiz/dist/$salida" >/dev/null
  sumas "$salida"
  echo "  $salida ($(du -h "$raiz/dist/$salida" | cut -f1))"
fi

# ───────────────────────── AppImage ─────────────────────────
if [ "$que" = appimage ] || [ "$que" = todo ]; then
  echo "• Armando el AppImage"
  TOOL_V=1.9.1
  TOOL_SHA=ed4ce84f0d9caff66f50bcca6ff6f35aae54ce8135408b3fa33abfc3cb384eb0
  tool="$raiz/base/appimagetool-$TOOL_V-x86_64.AppImage"
  if [ ! -f "$tool" ]; then
    curl -fL --retry 3 -o "$tool" "https://github.com/AppImage/appimagetool/releases/download/$TOOL_V/appimagetool-x86_64.AppImage"
  fi
  echo "$TOOL_SHA  $tool" | sha256sum -c - >/dev/null
  chmod +x "$tool"
  RT_SHA=617aa77314d57c8b8e4fae9c3f0b35af7b30d5529cb69e98f64f92510ed98a46
  rt="$raiz/base/runtime-x86_64"
  [ -f "$rt" ] || curl -fL --retry 3 -o "$rt" "https://github.com/AppImage/type2-runtime/releases/download/continuous/runtime-x86_64"
  echo "$RT_SHA  $rt" | sha256sum -c - >/dev/null
  a="$tmp/oweefly.AppDir"
  programa "$a/usr/lib/oweefly"
  cp "$raiz/marca/oweefly-512.png" "$a/oweefly.png"
  cp "$raiz/marca/oweefly-512.png" "$a/.DirIcon"
  cat > "$a/oweefly.desktop" <<'D'
[Desktop Entry]
Type=Application
Name=oweefly
GenericName=Navegador web
Comment=Navegador ligero de oweeme
Exec=oweefly %U
Icon=oweefly
Terminal=false
StartupWMClass=oweefly
Categories=Network;WebBrowser;
MimeType=text/html;text/xml;application/xhtml+xml;x-scheme-handler/http;x-scheme-handler/https;
D
  cat > "$a/AppRun" <<'SH'
#!/bin/sh
# AppImage de oweefly. Perfil en ~/.config/oweefly. Opciones propias: --sin-sandbox, --pizarra [orden].
aqui=$(dirname "$(readlink -f "$0")")
prog="$aqui/usr/lib/oweefly"
export OWEEFLY_PERFIL="${OWEEFLY_PERFIL:-${XDG_CONFIG_HOME:-$HOME/.config}/oweefly}"

if [ "${1:-}" = "--pizarra" ]; then shift; exec python3 "$prog/herramientas/pizarra/oweefly-pizarra.py" "$@"; fi

sin=${OWEEFLY_SIN_SANDBOX:-0}
if [ "${1:-}" = "--sin-sandbox" ]; then sin=1; shift; fi

# Ubuntu 23.10+ / KDE neon solo dejan usar el sandbox a programas con perfil de AppArmor, y un AppImage no puede tenerlo.
bloqueado=0
[ "$(cat /proc/sys/kernel/apparmor_restrict_unprivileged_userns 2>/dev/null || echo 0)" = 1 ] && bloqueado=1
[ "$(cat /proc/sys/kernel/unprivileged_userns_clone 2>/dev/null || echo 1)" = 0 ] && bloqueado=1
if [ "$bloqueado" = 1 ]; then
  if [ "$sin" = 1 ]; then
    echo "oweefly: aviso, se abre SIN sandbox (menos seguro). Mejor instala el .deb." >&2
    set -- --no-sandbox "$@"
  else
    msg="Este sistema bloquea el sandbox de los navegadores para los AppImage.
Opciones:
  • Instala el paquete .deb (lo deja bien configurado), o
  • Abre este AppImage con --sin-sandbox (menos seguro)."
    echo "oweefly: $msg" >&2
    if command -v kdialog >/dev/null 2>&1; then kdialog --title oweefly --sorry "$msg" 2>/dev/null
    elif command -v zenity >/dev/null 2>&1; then zenity --warning --title=oweefly --text="$msg" 2>/dev/null
    elif command -v notify-send >/dev/null 2>&1; then notify-send oweefly "$msg"; fi
    exit 1
  fi
fi
exec "$prog/oweefly" "$@"
SH
  chmod -R u+rwX,go+rX,go-w "$a" && chmod 755 "$a/AppRun"
  salida="oweefly-$version-x86_64.AppImage"
  ARCH=x86_64 "$tool" --appimage-extract-and-run --comp zstd --runtime-file "$rt" "$a" "$raiz/dist/$salida" >"$tmp/appimagetool.log" 2>&1 || { cat "$tmp/appimagetool.log" >&2; exit 1; }
  chmod +x "$raiz/dist/$salida"
  sumas "$salida"
  echo "  $salida ($(du -h "$raiz/dist/$salida" | cut -f1))"
fi
echo "Listo en $raiz/dist"
