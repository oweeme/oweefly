// Saca de Helium los datos de cada buscador (tal como los guarda en sus preferencias) y los deja en herramientas/buscadores.json.
// Lo usa la bienvenida (configurar-inicial) para dejar elegido el buscador antes del primer arranque.
// Uso: node herramientas/extraer-buscadores.mjs [RUTA_AL_NAVEGADOR]     (por defecto base/oweefly-prueba/helium)
// Hay que repetirlo cuando se cambia de versión de Helium (la lista de buscadores puede cambiar).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const navegador = process.argv[2] || path.join(aqui, '..', 'base', 'oweefly-prueba', 'helium');
const puerto = 9566;
const esp = (ms) => new Promise((r) => setTimeout(r, ms));
const MIRAR = `function* t(n){yield n;if(n.shadowRoot)for(const c of n.shadowRoot.children)yield* t(c);for(const c of n.children||[])yield* t(c)};
const f=p=>{for(const e of t(document.body))if(p(e))return e;return null};const x=e=>(e.innerText||e.textContent||'').trim();`;

async function sesion(perfil, accion) {
  const nav = spawn(navegador, ['--headless=new', '--no-sandbox', '--disable-gpu', `--user-data-dir=${perfil}`,
    `--remote-debugging-port=${puerto}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
  try {
    for (let i = 0; i < 60; i++) { try { await fetch(`http://127.0.0.1:${puerto}/json/version`); break; } catch { await esp(500); } }
    const t = await (await fetch(`http://127.0.0.1:${puerto}/json/new?${encodeURIComponent('chrome://settings/search')}`, { method: 'PUT' })).json();
    await esp(3500);
    const ws = new WebSocket(t.webSocketDebuggerUrl);
    await new Promise((r) => { ws.onopen = r; });
    const res = await new Promise((r) => {
      ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id === 1) r(d.result?.result?.value ?? JSON.stringify(d.result)); };
      ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: `(async()=>{${MIRAR}const esp=ms=>new Promise(r=>setTimeout(r,ms));${accion}})()`, returnByValue: true, awaitPromise: true } }));
    });
    ws.close();
    await esp(1500);
    return res;
  } finally { nav.kill('SIGTERM'); await esp(2500); }
}
const abrirLista = `const b=f(e=>e.tagName==='CR-BUTTON'&&x(e)==='Change');if(!b)return 'ERR sin boton Change';b.click();await esp(1500);`;

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'buscadores-'));
const lista = JSON.parse(await sesion(path.join(tmp, 'lista'),
  `${abrirLista}const o=[];for(const e of t(document.body))if(e.tagName==='CR-RADIO-BUTTON')o.push(x(e));return JSON.stringify(o)`));
console.log('Buscadores:', lista.join(', '));

const salida = {};
for (const nombre of lista) {
  const perfil = path.join(tmp, nombre.replace(/\W+/g, '_'));
  // Elegir el que ya es el predeterminado no escribe nada: se elige antes otro distinto (el primero de la lista que no sea este).
  const otro = lista.find((n) => n !== nombre);
  const elegir = (n) => `${abrirLista}const op=f(e=>e.tagName==='CR-RADIO-BUTTON'&&x(e)===${JSON.stringify(n)});if(!op)return 'ERR sin opcion';op.click();await esp(500);
    const ok=f(e=>e.tagName==='CR-BUTTON'&&x(e)==='Set as default');if(!ok)return 'ERR sin boton Set as default';ok.click();await esp(1500);`;
  const r = await sesion(perfil, `${elegir(otro)}${elegir(nombre).replace(/^/, '').replace('const b=','const b2=').replace('if(!b)return','if(!b2)return').replace('b.click()','b2.click()').replace(/const op=/,'const op2=').replace('if(!op)','if(!op2)').replace('op.click()','op2.click()').replace('const ok=','const ok2=').replace('if(!ok)','if(!ok2)').replace('ok.click()','ok2.click()')}return 'ok'`);
  if (r !== 'ok') { console.log('  ✗', nombre, r); continue; }
  const p = JSON.parse(fs.readFileSync(path.join(perfil, 'Default', 'Preferences'), 'utf8'));
  const datos = p.default_search_provider_data?.template_url_data;
  const guid = p.default_search_provider?.guid;
  if (!datos || !guid) { console.log('  ✗', nombre, 'sin datos'); continue; }
  const clave = nombre.toLowerCase().replace(/^microsoft\s+/, '').replace(/\s+search$/, '').replace(/\W+/g, '');
  salida[clave] = { nombre, guid, template_url_data: datos };
  console.log('  ✓', nombre, '→', clave);
}
fs.writeFileSync(path.join(aqui, 'buscadores.json'), JSON.stringify(salida, null, 1) + '\n');
fs.rmSync(tmp, { recursive: true, force: true });
console.log('Guardado herramientas/buscadores.json con', Object.keys(salida).length, 'buscadores');
