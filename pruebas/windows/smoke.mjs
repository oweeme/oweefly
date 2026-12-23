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

async function textoDePagina(url) {
  try {
    const t = await (await fetch(`http://127.0.0.1:${puerto}/json/new?${encodeURIComponent(url)}`, { method: 'PUT' })).json();
    await esperar(4000);
    const ws = new WebSocket(t.webSocketDebuggerUrl);
    await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
    const res = await new Promise((r) => {
      ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id === 1) r(d.result?.result?.value ?? JSON.stringify(d)); };
      ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: `(function w(n){let t='';if(n.nodeType===3)return n.textContent.trim()?n.textContent.trim()+'\\n':'';if(n.shadowRoot)for(const c of n.shadowRoot.childNodes)t+=w(c);for(const c of n.childNodes)t+=w(c);return t;})(document.body)`, returnByValue: true } }));
    });
    ws.close();
    return String(res);
  } catch (e) { return 'no se pudo leer ' + url + ': ' + e; }
}
const registro = path.join(os.tmpdir(), 'oweefly-navegador.log');
function arrancar(carpetaPerfil) {
  const a = ['--enable-logging=stderr', '--v=0', '--vmodule=*extension*=1,*policy*=1', '--headless=new', `--user-data-dir=${carpetaPerfil}`, `--remote-debugging-port=${puerto}`, '--no-first-run',
    '--disable-gpu', `--load-extension=${path.join(dir, 'tema')}`, 'about:blank'];
  return spawn(path.join(dir, 'chrome.exe'), a, { stdio: ['ignore', 'ignore', fs.openSync(registro, 'a')] });
}
async function esperarNavegador() {
  for (let i = 0; i < 60; i++) {
    await esperar(1000);
    try { return await (await fetch(`http://127.0.0.1:${puerto}/json/version`)).json(); } catch {}
  }
  return null;
}
async function esperarExtension(carpetaPerfil, seg) {
  const c = path.join(carpetaPerfil, 'Default', 'Extensions', ID);
  for (let i = 0; i < seg; i++) {
    if (fs.existsSync(c)) { const e = fs.readdirSync(c).find((d) => d.startsWith(version + '_')); if (e) return e; }
    await esperar(1000);
  }
  return null;
}

if (!fs.existsSync(instalador) || !version) { console.error('Falta el instalador:', instalador); process.exit(2); }
console.log('Instalador:', instalador, '| versión', version);

// 1. Instalar en silencio (sin permisos de administrador)
const inst = spawnSync(instalador, ['/S', `/D=${dir}`], { encoding: 'utf8' });
ok(inst.status === 0, 'instalación silenciosa termina bien', `código ${inst.status} ${inst.error || ''}`);
for (const f of ['chrome.exe', 'oweefly.crx', 'actualizacion.xml', 'desinstalar.exe', 'oweefly.ico', 'prueba\\manifest.json', 'tema\\manifest.json']) {
  ok(fs.existsSync(path.join(dir, f)), `existe ${f}`);
}
const xml = fs.existsSync(path.join(dir, 'actualizacion.xml')) ? fs.readFileSync(path.join(dir, 'actualizacion.xml'), 'utf8') : '';
ok(xml.includes(`version='${version}'`) && /codebase='file:\/\/\/[A-Za-z]:\//.test(xml), 'actualizacion.xml apunta al .crx con la versión', xml);
const pol = reg('query', 'HKCU\\Software\\Policies\\Helium', '/v', 'ExtensionSettings');
ok(pol.stdout.includes(ID) && pol.stdout.includes('force_installed'), 'política de la extensión escrita en el registro', pol.stdout + pol.stderr);
ok(reg('query', 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\oweefly').status === 0, 'aparece en «Aplicaciones instaladas»');

// 2. Arrancar el navegador instalado (sin ventana) con los mismos argumentos que el acceso directo
const nav = arrancar(perfil);
const info = await esperarNavegador();
ok(info && /^Chrome\/\d+/.test(info.Browser), 'el navegador instalado arranca', info ? info.Browser : 'no respondió');

// 3. La extensión llega al perfil por política
let ext = await esperarExtension(perfil, 60);
ok(!!ext, `la extensión ${version} se instala por política de usuario (HKCU) en un perfil nuevo`);
if (!ext) {
  console.log('--- chrome://policy ---\n' + (await textoDePagina('chrome://policy')).slice(0, 3500));
  console.log('--- registro del navegador (extensiones y políticas) ---');
  try { console.log(fs.readFileSync(registro, 'utf8').split(/\r?\n/).filter((l) => /extension|polic|crx|ExtensionSettings|force/i.test(l)).slice(0, 60).map((l) => l.slice(0, 300)).join('\n')); } catch (e) { console.log(String(e)); }
  spawnSync('taskkill', ['/PID', String(nav.pid), '/T', '/F']);
  await esperar(2000);
  // Diagnóstico: ¿funciona con la política de máquina (HKLM, pide administrador)?
  const valor = (pol.stdout.match(/REG_SZ\s+(\{.*\})/) || [])[1];
  if (valor) {
    const w = reg('add', 'HKLM\\Software\\Policies\\Helium', '/v', 'ExtensionSettings', '/t', 'REG_SZ', '/d', valor, '/f');
    console.log('(diagnóstico) política en HKLM:', w.status === 0 ? 'escrita' : 'no se pudo: ' + w.stderr);
    const perfil2 = fs.mkdtempSync(path.join(os.tmpdir(), 'oweefly-perfil2-'));
    const nav2 = arrancar(perfil2);
    await esperarNavegador();
    const e2 = await esperarExtension(perfil2, 60);
    console.log(`(diagnóstico) con HKLM la extensión ${e2 ? 'SÍ' : 'NO'} se instala`);
    if (!e2) console.log('--- chrome://policy (HKLM) ---\n' + (await textoDePagina('chrome://policy')).slice(0, 2500));
    spawnSync('taskkill', ['/PID', String(nav2.pid), '/T', '/F']);
    await esperar(2000);
    reg('delete', 'HKLM\\Software\\Policies\\Helium', '/v', 'ExtensionSettings', '/f');
    try { fs.rmSync(perfil2, { recursive: true, force: true }); } catch {}
  }
} else {
  ok(fs.existsSync(path.join(perfil, 'Default', 'Extensions', ID, ext, 'manifest.json')), 'la extensión instalada tiene su manifest');
  spawnSync('taskkill', ['/PID', String(nav.pid), '/T', '/F']);
  await esperar(2000);
}

// 4. Desinstalar en silencio (_?= hace que espere a terminar)
const des = spawnSync(path.join(dir, 'desinstalar.exe'), ['/S', `_?=${dir}`], { encoding: 'utf8' });
ok(des.status === 0, 'desinstalación silenciosa termina bien', `código ${des.status}`);
ok(!fs.existsSync(path.join(dir, 'chrome.exe')), 'la desinstalación borra el navegador');
ok(reg('query', 'HKCU\\Software\\Policies\\Helium', '/v', 'ExtensionSettings').status !== 0, 'la desinstalación quita la política');
ok(reg('query', 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\oweefly').status !== 0, 'la desinstalación quita la entrada de «Aplicaciones»');
try { fs.rmSync(dir, { recursive: true, force: true }); fs.rmSync(perfil, { recursive: true, force: true }); } catch {}

console.log(fallos ? `\n${fallos} comprobación(es) fallaron` : '\nTODO BIEN');
process.exit(fallos ? 1 : 0);
