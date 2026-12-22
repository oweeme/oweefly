#!/bin/sh
# Ubuntu 23.10+ / KDE neon bloquea los "user namespaces" que usa el sandbox del navegador, salvo para programas con
# un perfil de AppArmor. Este script instala un perfil solo para el programa de oweefly (no baja ninguna protección general).
# Uso:  herramientas/permitir-sandbox.sh            (instala; pide la contraseña de administrador)
#       herramientas/permitir-sandbox.sh --quitar   (lo deshace)
# Si mueves la carpeta del proyecto, vuelve a ejecutarlo.
set -eu
raiz=$(dirname "$(dirname "$(readlink -f "$0")")")
perfil=/etc/apparmor.d/oweefly

if [ "${1:-}" = "--quitar" ]; then
  sudo apparmor_parser -R "$perfil" 2>/dev/null || true
  sudo rm -f "$perfil"
  echo "Perfil quitado."
  exit 0
fi

tmp=$(mktemp)
trap 'rm -f "$tmp"' EXIT
cat > "$tmp" <<PERFIL
abi <abi/4.0>,
include <tunables/global>

profile oweefly "$raiz/base/oweefly-prueba/helium" flags=(default_allow) {
  userns,
  include if exists <local/oweefly>
}
PERFIL
sudo install -m 644 "$tmp" "$perfil"
sudo apparmor_parser -r "$perfil"
echo "Listo. Ya puedes abrir oweefly desde cualquier terminal o desde el menú."
