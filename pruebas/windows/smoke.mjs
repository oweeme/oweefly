// Prueba de humo del instalador de Windows (se ejecuta en un Windows real, p. ej. el de GitHub Actions).
// Uso: node pruebas/windows/smoke.mjs RUTA\oweefly-VERSION-windows-x64-setup.exe
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const instalador = path.resolve(process.argv[2] || '');
const ID = 'kmnjoeidihghljjfipmhkcbfhhoblpnm';
const version = (instalador.match(/oweefly-(\d+\.\d+\.\d+)-/) || [])[1];
const dir = path.join(os.tmpdir(), 'oweefly-inst');
const perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'oweefly-perfil-'));
const puerto = 9444;
let fallos = 0;
const ok = (c, m, extra = '') => { console.log(`${c ? 'OK  ' : 'FALLA'} ${m}${!c && extra ? '\n      ' + extra : ''}`); if (!c) fallos++; };
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const reg = (...a) => spawnSync('reg', a, { encoding: 'utf8' });
const claveDesinstalar = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\oweefly';

// Habla con una pestaña o worker por DevTools y evalúa una expresión
async function evaluar(wsUrl, expresion) {
  const ws = new WebSocket(wsUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  const v = await new Promise((r) => {
    ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id === 1) r(d.result?.result?.value ?? JSON.stringify(d.result ?? d)); };
    ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: expresion, returnByValue: true, awaitPromise: true } }));
  });
  ws.close();
  return v;
}
const listar = async () => (await fetch(`http://127.0.0.1:${puerto}/json/list`)).json();

if (!fs.existsSync(instalador) || !version) { console.error('Falta el instalador:', instalador); process.exit(2); }
console.log('Instalador:', instalador, '| versión', version);

// 1. Instalar en silencio (sin permisos de administrador)
const inst = spawnSync(instalador, ['/S', `/D=${dir}`], { encoding: 'utf8' });
ok(inst.status === 0, 'instalación silenciosa termina bien', `código ${inst.status} ${inst.error || ''}`);
for (const f of ['chrome.exe', 'desinstalar.exe', 'oweefly.ico', 'LICENSE', 'prueba\\manifest.json', 'tema\\manifest.json']) {
  ok(fs.existsSync(path.join(dir, f)), `existe ${f}`);
}
const man = path.join(dir, 'prueba', 'manifest.json');
const mv = fs.existsSync(man) ? JSON.parse(fs.readFileSync(man, 'utf8')).version : null;
ok(mv === version, `la extensión instalada es la ${version}`, `manifest dice ${mv}`);
ok(reg('query', claveDesinstalar).status === 0, 'aparece en «Aplicaciones instaladas»');

// 2. Arrancar como el acceso directo (sin ventana) y cargar la extensión de oweefly + el tema
const args = ['--headless=new', `--user-data-dir=${perfil}`, `--remote-debugging-port=${puerto}`, '--no-first-run', '--disable-gpu',
  `--load-extension=${path.join(dir, 'prueba')},${path.join(dir, 'tema')}`, 'about:blank'];
const nav = spawn(path.join(dir, 'chrome.exe'), args, { stdio: 'ignore' });
let info = null;
for (let i = 0; i < 60 && !info; i++) {
  await esperar(1000);
  try { info = await (await fetch(`http://127.0.0.1:${puerto}/json/version`)).json(); } catch {}
}
ok(info && /^Chrome\/\d+/.test(info.Browser), 'el navegador instalado arranca', info ? info.Browser : 'no respondió');

// 3. La extensión funciona: su proceso de fondo arranca y responde con su versión
let sw = null;
for (let i = 0; i < 40 && !sw; i++) {
  try { sw = (await listar()).find((t) => t.type === 'service_worker' && t.url.startsWith(`chrome-extension://${ID}/`)); } catch {}
  if (!sw) await esperar(1000);
}
ok(!!sw, 'la extensión de oweefly carga y su proceso de fondo arranca');
if (sw) {
  const v = await evaluar(sw.webSocketDebuggerUrl, 'chrome.runtime.getManifest().version');
  ok(v === version, 'el proceso de fondo responde con la versión correcta', String(v));
}

// 4. Abrir el panel de la extensión en una pestaña y comprobar que se dibuja
try {
  const t = await (await fetch(`http://127.0.0.1:${puerto}/json/new?${encodeURIComponent(`chrome-extension://${ID}/panel.html`)}`, { method: 'PUT' })).json();
  await esperar(4000);
  const texto = await evaluar(t.webSocketDebuggerUrl, 'document.body.innerText');
  ok(typeof texto === 'string' && texto.includes('Nueva nota'), 'el panel de oweefly se abre y muestra contenido', String(texto).slice(0, 200));
} catch (e) { ok(false, 'el panel de oweefly se abre', String(e)); }

spawnSync('taskkill', ['/PID', String(nav.pid), '/T', '/F']);
await esperar(2000);

// 5. Desinstalar en silencio (_?= hace que espere a terminar)
const des = spawnSync(path.join(dir, 'desinstalar.exe'), ['/S', `_?=${dir}`], { encoding: 'utf8' });
ok(des.status === 0, 'desinstalación silenciosa termina bien', `código ${des.status}`);
ok(!fs.existsSync(path.join(dir, 'chrome.exe')), 'la desinstalación borra el navegador');
ok(reg('query', claveDesinstalar).status !== 0, 'la desinstalación quita la entrada de «Aplicaciones»');
try { fs.rmSync(dir, { recursive: true, force: true }); fs.rmSync(perfil, { recursive: true, force: true }); } catch {}

console.log(fallos ? `\n${fallos} comprobación(es) fallaron` : '\nTODO BIEN');
process.exit(fallos ? 1 : 0);
