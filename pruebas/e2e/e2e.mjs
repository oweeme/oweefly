// Prueba de extremo a extremo de la extensión en un Helium sin ventana. Ver pruebas/e2e/ejecutar.sh
import { execFileSync } from "node:child_process";
import { writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [puerto, web] = [process.argv[2], process.argv[3]];
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const fallos = [];
const ok = (nombre, cond, extra = "") => { console.log(cond ? "OK   " : "FALLA", nombre, extra); if (!cond) fallos.push(nombre); };

const ver = await (await fetch(`http://127.0.0.1:${puerto}/json/version`)).json();
const bws = new WebSocket(ver.webSocketDebuggerUrl); await new Promise((r) => (bws.onopen = r));
let bn = 0; const bp = new Map(); const eventos = [];
bws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) bp.get(m.id)?.(m); else eventos.push(m); };
const B = (method, params = {}, sessionId) => new Promise((r) => { bp.set(++bn, r); bws.send(JSON.stringify({ id: bn, method, params, sessionId })); });
async function pagina(url) {
  const { result: { targetId } } = await B("Target.createTarget", { url });
  const { result: { sessionId } } = await B("Target.attachToTarget", { targetId, flatten: true });
  const c = (m, p = {}) => B(m, p, sessionId);
  await c("Runtime.enable"); await c("Page.enable");
  const js = async (x) => { const r = (await c("Runtime.evaluate", { expression: x, awaitPromise: true, returnByValue: true })).result; return r.exceptionDetails ? "ERR " + (r.exceptionDetails.exception?.description ?? "").split("\n")[0] : r.result.value; };
  return { c, js, targetId, sessionId };
}
const errores = (sid) => eventos.filter((m) => m.sessionId === sid && m.method === "Runtime.exceptionThrown").map((m) => m.params.exceptionDetails.exception?.description?.split("\n")[0]);

let sw; for (let i = 0; i < 60 && !sw; i++) { sw = (await (await fetch(`http://127.0.0.1:${puerto}/json/list`)).json()).find((x) => x.url.endsWith("/fondo.js") && !x.url.includes("kmnjoeidihghljjfipmhkcbfhhoblpnm")); await espera(500); }
const base = sw.url.replace("fondo.js", "");

// 1. Todas las páginas de la extensión cargan sin errores
for (const p of ["panel.html", "nueva.html", "editor.html", "lector.html", "grabador.html"]) {
  const pg = await pagina(base + p); await espera(1200);
  if (p === "panel.html") {
    const vistas = await pg.js(`[...document.querySelectorAll('[data-vista]')].map(b=>b.dataset.vista)`);
    for (const v of vistas) { await pg.js(`document.querySelector('[data-vista=${v}]').click()`); await espera(150); }
    ok("panel: recorre todas las vistas", vistas.length >= 14, `(${vistas.length})`);
  }
  ok(`${p} sin errores`, errores(pg.sessionId).length === 0, JSON.stringify(errores(pg.sessionId)));
}

// 2. Pestañas: buscar y cerrar duplicadas
const panel = await pagina(base + "panel.html"); await espera(1000);
for (const u of ["a.html", "a.html#x", "b.html"]) await B("Target.createTarget", { url: `${web}/${u}` });
await espera(1500);
await panel.js(`document.querySelector('[data-vista=pestanas]').click()`);
// Espera (hasta 8 s) a que el texto del botón cumpla la condición: así no depende de lo rápida que vaya la máquina
const textoDup = () => panel.js(`document.getElementById('pest-duplicadas').textContent`);
const hastaDup = async (re) => { for (let i = 0; i < 40; i++) { if (re.test(await textoDup())) return true; await espera(200); } return false; };
ok("pestañas: detecta la duplicada", await hastaDup(/Cerrar 1 duplicada/));
await panel.js(`document.getElementById('pest-duplicadas').click()`);
ok("pestañas: tras cerrarla no quedan", await hastaDup(/Sin duplicadas/));

// 3. Contraseña del panel
await panel.js(`document.querySelector('[data-vista=ajustes]').click()`);
const poner = (id, v) => panel.js(`document.getElementById('${id}').value='${v}'`);
await poner("bloq-clave", "secreto1"); await poner("bloq-clave2", "otra123");
await panel.js(`document.getElementById('bloq-poner').requestSubmit()`); await espera(300);
ok("bloqueo: rechaza contraseñas distintas", /no coinciden/.test(await panel.js(`document.getElementById('bloq-mensaje').textContent`)));
await poner("bloq-clave2", "secreto1");
await panel.js(`document.getElementById('bloq-poner').requestSubmit()`); await espera(2500);
await panel.js(`document.getElementById('bloq-ahora').click()`); await espera(600);
ok("bloqueo: el candado aparece", await panel.js(`!document.getElementById('candado').hidden`));
await poner("candado-clave", "mala1234"); await panel.js(`document.getElementById('candado-form').requestSubmit()`); await espera(2500);
ok("bloqueo: contraseña mala no abre", await panel.js(`!document.getElementById('candado').hidden`));
await poner("candado-clave", "secreto1"); await panel.js(`document.getElementById('candado-form').requestSubmit()`); await espera(2500);
ok("bloqueo: contraseña buena abre", await panel.js(`document.getElementById('candado').hidden`));
await panel.js(`document.getElementById('bloq-actual').value='secreto1';document.getElementById('bloq-quitar').click()`); await espera(2500);

// 4. Lector
await panel.js(`chrome.storage.session.set({lectura:{titulo:'Prueba',url:'http://x/',parrafos:[{t:'h',x:'Titulo'},{t:'p',x:'El navegador oweefly es ligero para desarrolladores que prueban sitios. '.repeat(3)},{t:'p',x:'Un navegador ligero necesita pocas extensiones y mucha velocidad en el trabajo diario. '.repeat(2)},{t:'p',x:'El café estaba frío cuando llegué a casa por la noche esa semana.'},{t:'p',x:'Los desarrolladores usan el navegador para probar herramientas nuevas todos los días.'}]}})`);
const lec = await pagina(base + "lector.html"); await espera(1500);
ok("lector: título, resumen y texto", (await lec.js(`document.getElementById('titulo').textContent+'|'+document.querySelectorAll('#frases li').length+'|'+document.querySelectorAll('article p').length`)) === "Prueba|3|4");

// 5. Copia de seguridad
await panel.js(`chrome.storage.local.set({tareas:[{texto:'t1',hecha:false}]})`);
await panel.js(`document.getElementById('copia-exportar').click()`); await espera(1500);
ok("copia: guarda el archivo", /Guardada en Descargas\/oweefly/.test(await panel.js(`document.getElementById('copia-mensaje').textContent`)));

// 6. Modo presentación: se mantiene al abrir otra pestaña y las herramientas responden desde el panel
const pgWeb = await pagina(`${web}/btn.html`); await espera(1500);
await panel.js(`chrome.runtime.sendMessage({tipo:'presentacion',accion:'activar'})`);
await panel.js(`chrome.tabs.query({url:'${web}/btn.html'}).then(t=>chrome.scripting.executeScript({target:{tabId:t[0].id},func:()=>{window.__oweeAsegurar=true}}).then(()=>chrome.scripting.executeScript({target:{tabId:t[0].id},files:['presentacion.js']})))`); await espera(800);
const q = (js) => pgWeb.js(`(()=>{const h=[...document.documentElement.children].find(e=>(e.getAttribute('style')||'').includes('2147483647'));const s=h.shadowRoot;${js}})()`);
ok("presentación: barra oculta en la página", (await q(`return s.querySelector('.barra').style.display`)) === "none");
await panel.js(`document.querySelector('[data-herr=cuadro]').click()`); await espera(500);
ok("presentación: el panel activa el cuadro", await q(`return s.querySelector('svg').classList.contains('activo')`));
await panel.js(`document.querySelector('[data-herr=puntero]').click()`); await espera(400);
ok("presentación: puntero devuelve los clics a la página", !(await q(`return s.querySelector('svg').classList.contains('activo')`)));
await pgWeb.c("Input.dispatchMouseEvent", { type: "mousePressed", x: 250, y: 320, button: "left", clickCount: 1 });
await pgWeb.c("Input.dispatchMouseEvent", { type: "mouseReleased", x: 250, y: 320, button: "left", clickCount: 1 }); await espera(300);
ok("presentación: el clic llega al botón de la página", (await pgWeb.js(`document.getElementById('b').textContent`)) === "clic");
const otra = await pagina(`${web}/b.html`); await espera(2500);
ok("presentación: se mantiene en una pestaña nueva", await otra.js(`!!document.documentElement.querySelector('div[style*="2147483647"]')`));
await panel.js(`chrome.runtime.sendMessage({tipo:'presentacion',accion:'salio'})`); await espera(1000);
ok("presentación: al salir se quita de todas", !(await otra.js(`!!document.documentElement.querySelector('div[style*="2147483647"]')`)));

// 7. Grabador con cámara falsa: MP4 sin errores de decodificación
const gr = await pagina(base + "grabador.html"); await espera(1200);
await gr.js(`(()=>{const c=document.createElement('canvas');c.width=640;c.height=360;const x=c.getContext('2d');setInterval(()=>{x.fillStyle='hsl('+(Date.now()/20%360)+',60%,35%)';x.fillRect(0,0,640,360)},33);setTimeout(()=>{c.width=800;c.height=450},3000);navigator.mediaDevices.getDisplayMedia=async()=>c.captureStream(30)})()`);
await gr.js(`document.getElementById('audio-sistema').checked=false;document.getElementById('camara').checked=true;document.getElementById('formato').value='mp4';document.getElementById('iniciar').click()`);
await espera(8000);
await gr.js(`document.getElementById('detener').click()`); await espera(3000);
const b64 = await gr.js(`(async()=>{const b=await (await fetch(document.getElementById('vista').src)).blob();const a=new Uint8Array(await b.arrayBuffer());let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(s)})()`);
const archivo = join(mkdtempSync(join(tmpdir(), "oweefly-e2e-")), "rec.mp4");
writeFileSync(archivo, Buffer.from(b64, "base64"));
let malos = -1;
try { execFileSync("ffmpeg", ["-v", "error", "-i", archivo, "-f", "null", "-"], { stdio: ["ignore", "ignore", "pipe"] }); malos = 0; } catch (e) { malos = 999; }
let salida = ""; try { execFileSync("ffmpeg", ["-v", "error", "-i", archivo, "-f", "null", "-"], { stdio: ["ignore", "pipe", "pipe"] }); } catch {}
const r = execFileSync("sh", ["-c", `ffmpeg -v error -i ${archivo} -f null - 2>&1 | grep -v monoton | wc -l`]).toString().trim();
ok("grabador: MP4 con cámara decodifica sin errores (cambio de tamaño incluido)", r === "0", `(${r} líneas de error)`);
ok("grabador: sin excepciones", errores(gr.sessionId).length === 0, JSON.stringify(errores(gr.sessionId)));

console.log(fallos.length ? `\n${fallos.length} FALLOS: ${fallos.join("; ")}` : "\nTODO BIEN");
await B("Browser.close").catch(() => {});
process.exit(fallos.length ? 1 : 0);
