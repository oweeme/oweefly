// Prueba con el navegador real: la bienvenida deja elegidos el diseño y el buscador y Helium los respeta.
// Uso: node pruebas/e2e/configurar_navegador.mjs [RUTA_AL_NAVEGADOR]
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const navegador = process.argv[2] || path.join(raiz, 'base', 'oweefly-prueba', 'helium');
const puerto = 9577;
const esp = (ms) => new Promise((r) => setTimeout(r, ms));
let fallos = 0;
const ok = (c, m, extra = '') => { console.log(`${c ? 'OK  ' : 'FALLA'} ${m}${!c && extra ? '\n      ' + extra : ''}`); if (!c) fallos++; };
const MIRAR = `function* t(n){yield n;if(n.shadowRoot)for(const c of n.shadowRoot.children)yield* t(c);for(const c of n.children||[])yield* t(c)};`;

async function leer(perfil, url, expr) {
  const nav = spawn(navegador, ['--headless=new', '--no-sandbox', '--disable-gpu', `--user-data-dir=${perfil}`,
    `--remote-debugging-port=${puerto}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
  try {
    for (let i = 0; i < 60; i++) { try { await fetch(`http://127.0.0.1:${puerto}/json/version`); break; } catch { await esp(500); } }
    const t = await (await fetch(`http://127.0.0.1:${puerto}/json/new?${encodeURIComponent(url)}`, { method: 'PUT' })).json();
    await esp(3500);
    const ws = new WebSocket(t.webSocketDebuggerUrl);
    await new Promise((r) => { ws.onopen = r; });
    const v = await new Promise((r) => {
      ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id === 1) r(d.result?.result?.value ?? JSON.stringify(d.result)); };
      ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: `(async()=>{${MIRAR}${expr}})()`, returnByValue: true, awaitPromise: true } }));
    });
    ws.close();
    await esp(1000);
    return v;
  } finally { nav.kill('SIGTERM'); await esp(2500); }
}
// nombre del buscador actual: la fila bajo «Search engine» en la página de ajustes
const BUSCADOR = `const txt=(function w(n){let r='';if(n.nodeType===3)return n.textContent.trim()?n.textContent.trim()+'\\n':'';if(n.shadowRoot)for(const c of n.shadowRoot.childNodes)r+=w(c);for(const c of n.childNodes)r+=w(c);return r;})(document.body).split('\\n');
const i=txt.findIndex(x=>x.startsWith('The search engine you choose'));return i>=0?txt[i+1]:'';`;
const DISENO = `const r=[...t(document.body)].filter(e=>/RADIO/.test(e.tagName)&&e.hasAttribute('checked')).map(e=>(e.innerText||e.textContent||'').trim()).filter(x=>x);return r.join('|')`;

const casos = [['vertical', 'kagi', 'Kagi', 'Vertical'], ['compacto', 'ecosia', 'Ecosia', 'Compact'], ['clasico', 'startpage', 'Startpage', 'Classic']];
for (const [diseno, buscador, nombre, etiqueta] of casos) {
  const perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'bienvenida-'));
  const r = spawnSync('python3', [path.join(raiz, 'herramientas', 'configurar-inicial.py'), perfil, '--silencioso', '--diseno', diseno, '--buscador', buscador], { encoding: 'utf8' });
  ok(r.status === 0, `la bienvenida escribe el perfil (${diseno}, ${buscador})`, r.stderr);
  const b = await leer(perfil, 'chrome://settings/search', BUSCADOR);
  ok(b.includes(nombre), `Helium muestra ${nombre} como buscador`, `leyó: ${b}`);
  const d = await leer(perfil, 'chrome://settings/appearance', DISENO);
  ok(d.includes(etiqueta), `Helium marca el diseño ${etiqueta}`, `leyó: ${d}`);
  const p = JSON.parse(fs.readFileSync(path.join(perfil, 'Default', 'Preferences'), 'utf8'));
  ok(p.default_search_provider_data?.template_url_data?.short_name === nombre, 'tras abrirlo, la elección sigue en las preferencias (no la reinicia)');
  fs.rmSync(perfil, { recursive: true, force: true });
}
console.log(fallos ? `\n${fallos} comprobación(es) fallaron` : '\nTODO BIEN');
process.exit(fallos ? 1 : 0);
