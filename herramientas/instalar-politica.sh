#!/bin/sh
# Instala la extensión de oweefly por política del navegador: queda fijada, sin botón de quitar ni de desactivar.
# Uso:  herramientas/instalar-politica.sh            (instala o actualiza; pide la contraseña de administrador)
#       herramientas/instalar-politica.sh --quitar   (deshace todo)
#       herramientas/instalar-politica.sh --probar   (solo prepara los archivos en una carpeta temporal, sin tocar el sistema)
# Después de cambiar el código de la extensión hay que volver a ejecutarlo (sube la versión en prueba/manifest.json antes).
set -eu

raiz=$(dirname "$(dirname "$(readlink -f "$0")")")
ID=kmnjoeidihghljjfipmhkcbfhhoblpnm
DESTINO=/opt/oweefly
POLITICAS=/etc/chromium/policies/managed
modo=${1:-instalar}

if [ "$modo" = "--quitar" ]; then
  sudo rm -f "$POLITICAS/oweefly.json"
  sudo rm -rf "$DESTINO"
  echo "Política quitada. Al abrir oweefly con ./oweefly vuelve a cargarse como extensión normal."
  exit 0
fi

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
if [ -f "$raiz/paquete/oweefly.crx" ] && [ ! -f "$raiz/clave-extension.pem" ]; then
  # Paquete de distribución: ya trae la extensión empaquetada (la clave privada no viaja con ella).
  cp "$raiz/paquete/oweefly.crx" "$tmp/oweefly.crx"
else
  cp -r "$raiz/prueba" "$tmp/oweefly"
  "$raiz/base/oweefly-prueba/helium" --headless=new --no-sandbox --user-data-dir="$tmp/perfil" \
    --pack-extension="$tmp/oweefly" --pack-extension-key="$raiz/clave-extension.pem" >/dev/null 2>&1 || true
fi
[ -f "$tmp/oweefly.crx" ] || { echo "No se pudo empaquetar la extensión." >&2; exit 1; }
version=$(python3 -c "import json,sys; print(json.load(open(sys.argv[1]))['version'])" "$raiz/prueba/manifest.json")

cat > "$tmp/actualizacion.xml" <<XML
<?xml version='1.0' encoding='UTF-8'?>
<gupdate xmlns='http://www.google.com/update2/response' protocol='2.0'>
  <app appid='$ID'>
    <updatecheck codebase='file://$DESTINO/oweefly.crx' version='$version'/>
  </app>
</gupdate>
XML
cat > "$tmp/oweefly.json" <<JSON
{
  "ExtensionSettings": {
    "$ID": {
      "installation_mode": "force_installed",
      "update_url": "file://$DESTINO/actualizacion.xml?v=$version",
      "override_update_url": true,
      "toolbar_pin": "force_pinned"
    }
  }
}
JSON

if [ "$modo" = "--probar" ]; then
  mkdir -p "$raiz/empaque"
  cp "$tmp/oweefly.crx" "$tmp/actualizacion.xml" "$tmp/oweefly.json" "$raiz/empaque/"
  echo "Archivos preparados en $raiz/empaque (versión $version). No se ha tocado el sistema."
  exit 0
fi

echo "Se pedirá la contraseña de administrador para escribir en $DESTINO y $POLITICAS."
sudo install -d -m 755 "$DESTINO" "$POLITICAS"
sudo install -m 644 "$tmp/oweefly.crx" "$tmp/actualizacion.xml" "$DESTINO/"
sudo install -m 644 "$tmp/oweefly.json" "$POLITICAS/oweefly.json"
echo "Listo (versión $version). Cierra oweefly del todo y ábrelo otra vez: la extensión ya no se podrá quitar."
