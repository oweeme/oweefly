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
const pol = reg('query', 'HKCU\\Software\\Policies\\Chromium', '/v', 'ExtensionSettings');
ok(pol.stdout.includes(ID) && pol.stdout.includes('force_installed'), 'política de la extensión escrita en el registro', pol.stdout + pol.stderr);
ok(reg('query', 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\oweefly').status === 0, 'aparece en «Aplicaciones instaladas»');

// 2. Arrancar el navegador instalado (sin ventana) con los mismos argumentos que el acceso directo
const args = ['--headless=new', `--user-data-dir=${perfil}`, `--remote-debugging-port=${puerto}`, '--no-first-run',
  '--disable-gpu', `--load-extension=${path.join(dir, 'tema')}`, 'about:blank'];
const nav = spawn(path.join(dir, 'chrome.exe'), args, { stdio: 'ignore' });
let info = null;
for (let i = 0; i < 60 && !info; i++) {
  await esperar(1000);
  try { info = await (await fetch(`http://127.0.0.1:${puerto}/json/version`)).json(); } catch {}
}
ok(info && /^Chrome\/\d+/.test(info.Browser), 'el navegador instalado arranca', info ? info.Browser : 'no respondió');

// 3. La extensión llega al perfil por política
const carpetaExt = path.join(perfil, 'Default', 'Extensions', ID);
let ext = null;
for (let i = 0; i < 90 && !ext; i++) {
  if (fs.existsSync(carpetaExt)) ext = fs.readdirSync(carpetaExt).find((d) => d.startsWith(version + '_'));
  if (!ext) await esperar(1000);
}
ok(!!ext, `la extensión ${version} se instala por política en un perfil nuevo`,
  fs.existsSync(path.join(perfil, 'Default')) ? 'Contenido de Default: ' + fs.readdirSync(path.join(perfil, 'Default')).join(', ') : 'no hay perfil');
if (ext) ok(fs.existsSync(path.join(carpetaExt, ext, 'manifest.json')), 'la extensión instalada tiene su manifest');

spawnSync('taskkill', ['/PID', String(nav.pid), '/T', '/F']);
await esperar(2000);

// 4. Desinstalar en silencio (_?= hace que espere a terminar)
const des = spawnSync(path.join(dir, 'desinstalar.exe'), ['/S', `_?=${dir}`], { encoding: 'utf8' });
ok(des.status === 0, 'desinstalación silenciosa termina bien', `código ${des.status}`);
ok(!fs.existsSync(path.join(dir, 'chrome.exe')), 'la desinstalación borra el navegador');
ok(reg('query', 'HKCU\\Software\\Policies\\Chromium', '/v', 'ExtensionSettings').status !== 0, 'la desinstalación quita la política');
ok(reg('query', 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\oweefly').status !== 0, 'la desinstalación quita la entrada de «Aplicaciones»');
try { fs.rmSync(dir, { recursive: true, force: true }); fs.rmSync(perfil, { recursive: true, force: true }); } catch {}

console.log(fallos ? `\n${fallos} comprobación(es) fallaron` : '\nTODO BIEN');
process.exit(fallos ? 1 : 0);
