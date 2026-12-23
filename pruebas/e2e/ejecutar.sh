#!/bin/sh
# Prueba de extremo a extremo: abre un Helium sin ventana con una copia de la extensión y comprueba lo que se puede
# comprobar sin pantalla. Uso: pruebas/e2e/ejecutar.sh   (necesita node, ffmpeg y python3)
set -eu
raiz=$(dirname "$(dirname "$(dirname "$(readlink -f "$0")")")")
t=$(mktemp -d)
trap 'pkill -f "user-data-dir=$t/perfil" 2>/dev/null || true; pkill -f "http.server 8767" 2>/dev/null || true; rm -rf "$t"' EXIT
cp -r "$raiz/prueba" "$t/ext"
python3 - "$t/ext/manifest.json" <<'PY'
import json,sys
p=sys.argv[1]; m=json.load(open(p)); m.pop('key',None); m['host_permissions']=['<all_urls>']; m['optional_host_permissions']=[]; json.dump(m,open(p,'w'))
PY
mkdir -p "$t/web"
echo '<meta charset=utf-8><title>A</title><p>a</p>' > "$t/web/a.html"; echo '<meta charset=utf-8><title>B</title><p>b</p>' > "$t/web/b.html"
echo '<meta charset=utf-8><title>Btn</title><button id=b style="position:fixed;left:200px;top:300px;width:120px;height:40px" onclick="this.textContent=&quot;clic&quot;">Pulsar</button>' > "$t/web/btn.html"
(cd "$t/web" && python3 -m http.server 8767 >/dev/null 2>&1 &)
mkdir -p "$t/home"
# En servidores con el sandbox restringido (GitHub Actions) el navegador de prueba necesita --no-sandbox; es solo para esta prueba.
extra=""
[ "$(cat /proc/sys/kernel/apparmor_restrict_unprivileged_userns 2>/dev/null || echo 0)" = "1" ] && [ -n "${CI:-}" ] && extra="--no-sandbox --disable-gpu"
HOME="$t/home" "$raiz/base/oweefly-prueba/helium-wrapper" $extra --headless=new --remote-debugging-port=9344 --user-data-dir="$t/perfil" \
  --load-extension="$t/ext" --no-first-run --use-fake-ui-for-media-stream --use-fake-device-for-media-stream about:blank >"$t/navegador.log" 2>&1 &
# Espera a que el navegador responda (hasta 60 s); si no arranca, enseña su registro
for i in $(seq 1 60); do curl -fs http://127.0.0.1:9344/json/version >/dev/null 2>&1 && break; sleep 1; done
curl -fs http://127.0.0.1:9344/json/version >/dev/null 2>&1 || { echo "El navegador de prueba no arrancó:"; tail -30 "$t/navegador.log"; exit 1; }
node "$raiz/pruebas/e2e/e2e.mjs" 9344 http://127.0.0.1:8767
