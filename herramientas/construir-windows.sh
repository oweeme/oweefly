#!/bin/sh
# Crea los paquetes de Windows en dist/:  oweefly-VERSION-windows-x64-setup.exe  y  oweefly-VERSION-windows-x64-portable.zip
# Necesita base/oweefly-win (herramientas/construir-base-windows.sh), zip y makensis (paquete "nsis").
set -eu
raiz=$(dirname "$(dirname "$(readlink -f "$0")")")
version=$(python3 -c "import json,sys; print(json.load(open(sys.argv[1]))['version'])" "$raiz/prueba/manifest.json")
[ -f "$raiz/base/oweefly-win/chrome.exe" ] || { echo "Falta base/oweefly-win (ejecuta herramientas/construir-base-windows.sh)." >&2; exit 1; }
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$raiz/dist"

src="$tmp/oweefly"
echo "• Armando la carpeta de Windows"
cp -a "$raiz/base/oweefly-win" "$src"
cp -a "$raiz/prueba" "$raiz/tema" "$src/"
cp "$raiz/marca/oweefly.ico" "$raiz/marca/oweefly-512.png" "$src/"
cp "$raiz/LICENSE" "$raiz/README.md" "$src/"
mkdir -p "$src/herramientas"
cp "$raiz/herramientas/configurar-inicial.ps1" "$raiz/herramientas/buscadores.json" "$raiz/herramientas/ajustes-base.json" "$src/herramientas/"
# Lanzador de la versión portable. En Windows la extensión se carga desde la carpeta (la política solo vale en equipos de empresa).
cat > "$src/oweefly.bat" <<'BAT'
@echo off
rem oweefly portable: perfil en %LOCALAPPDATA%\oweefly (o donde diga OWEEFLY_PERFIL).
set "PERFIL=%OWEEFLY_PERFIL%"
if not defined PERFIL set "PERFIL=%LOCALAPPDATA%\oweefly"
if /i "%~1"=="--configurar" (
  powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0herramientas\configurar-inicial.ps1" -Perfil "%PERFIL%" -Forzar
  exit /b
)
if not exist "%PERFIL%\Default\Preferences" powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "%~dp0herramientas\configurar-inicial.ps1" -Perfil "%PERFIL%"
start "" "%~dp0chrome.exe" --user-data-dir="%PERFIL%" --load-extension="%~dp0prueba,%~dp0tema" %*
BAT
sed -i 's/$/\r/' "$src/oweefly.bat"

zipf="oweefly-$version-windows-x64-portable.zip"
echo "• Comprimiendo la versión portable"
( cd "$tmp" && rm -f "$raiz/dist/$zipf" && zip -q -r -9 "$raiz/dist/$zipf" oweefly )
( cd "$raiz/dist" && sha256sum "$zipf" > "$zipf.sha256" )

# El instalador no lleva el .bat (usa accesos directos)
rm -f "$src/oweefly.bat"
setup="oweefly-$version-windows-x64-setup.exe"
echo "• Armando el instalador"
makensis -V2 -DVERSION="$version" -DSRC="$src" -DSALIDA="$raiz/dist/$setup" "$raiz/herramientas/windows/oweefly.nsi"
( cd "$raiz/dist" && sha256sum "$setup" > "$setup.sha256" )
echo "Listo: $zipf ($(du -h "$raiz/dist/$zipf" | cut -f1)) y $setup ($(du -h "$raiz/dist/$setup" | cut -f1))"
