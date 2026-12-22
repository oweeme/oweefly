#!/bin/sh
# Presta a oweefly el componente Widevine (video protegido: Udemy, Netflix...) de un Chrome
# instalado en este equipo. Es un componente de Google: no se incluye en oweefly ni se redistribuye.
#
# Uso: widevine.sh CARPETA_DEL_PERFIL      (por ejemplo ~/.config/oweefly)
# Repetir cuando Chrome actualice su Widevine. Cerrar oweefly antes.
set -eu

perfil=${1:?Uso: widevine.sh CARPETA_DEL_PERFIL}
origen=/opt/google/chrome/WidevineCdm

[ -f "$origen/manifest.json" ] || { echo "No encuentro Widevine en $origen (¿está instalado Google Chrome?)" >&2; exit 1; }
if pgrep -f -- "--user-data-dir=$perfil" >/dev/null 2>&1; then
    echo "Cierra oweefly antes de continuar." >&2; exit 1
fi

version=$(sed -n 's/.*"version": *"\([^"]*\)".*/\1/p' "$origen/manifest.json" | head -1)
destino="$perfil/WidevineCdm/$version"
mkdir -p "$destino"
cp -a "$origen/." "$destino/"
printf '{"Path":"%s"}' "$destino" > "$perfil/WidevineCdm/latest-component-updated-widevine-cdm"
echo "Widevine $version instalado en $destino"
