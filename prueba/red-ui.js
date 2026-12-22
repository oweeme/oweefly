import { evaluarCabeceras, evaluarCookies } from "./sistemas-lib.js";

const $ = (id) => document.getElementById(id);
const MAX_CUERPO = 100000;

function el(etiqueta, texto, clase) {
  const e = document.createElement(etiqueta);
  if (texto !== undefined) e.textContent = texto; // nunca innerHTML: lo que llega de un sitio es dato, no código
  if (clase) e.className = clase;
  return e;
}

// Pide permiso para ese sitio solo cuando hace falta (y la persona lo ve).
async function permiso(url, extra = {}) {
  const origins = [`${new URL(url).origin}/*`];
  const pedido = { origins, ...extra };
  return (await chrome.permissions.contains(pedido)) || chrome.permissions.request(pedido);
}

async function paginaActual() {
  const [tab] = await chrome.tabs.query({ active: true, windowId: (await chrome.windows.getCurrent()).id });
  if (!tab || !/^https?:\/\//.test(tab.url ?? "")) throw new Error("Abre una página web (http o https) en la pestaña activa.");
  return tab.url;
}

function mostrarError(e) {
  $("red-resultado").replaceChildren(el("p", e.message ?? String(e), "error"));
}

$("red-cabeceras").onclick = async () => {
  try {
    const url = await paginaActual();
    if (!(await permiso(url))) throw new Error("Sin permiso para leer las cabeceras de ese sitio.");
    $("red-resultado").replaceChildren(el("p", "Analizando…"));
    const r = await fetch(url, { cache: "no-store", credentials: "omit" });
    const h = Object.fromEntries([...r.headers].map(([k, v]) => [k.toLowerCase(), v]));
    const ev = evaluarCabeceras(h, new URL(url).protocol === "https:");
    const filas = ev.filas.map((f) => {
      const li = el("li", undefined, `estado-${f.estado}`);
      li.append(el("strong", `${{ ok: "✓", aviso: "!", falta: "✗" }[f.estado]} ${f.nombre}`), el("span", f.detalle));
      return li;
    });
    $("red-resultado").replaceChildren(el("h3", `Nota ${ev.nota} (${ev.puntos}/100) · ${new URL(url).hostname}`), Object.assign(el("ul", undefined, "lista-seguridad"), {}), el("p", "Revisión de la página tal como la sirve el servidor, sin iniciar sesión.", "suave"));
    $("red-resultado").querySelector("ul").append(...filas);
  } catch (e) { mostrarError(e); }
};

$("red-cookies").onclick = async () => {
  try {
    const url = await paginaActual();
    if (!(await permiso(url, { permissions: ["cookies"] }))) throw new Error("Sin permiso para ver las cookies de ese sitio.");
    const lista = evaluarCookies(await chrome.cookies.getAll({ url }), new URL(url).protocol === "https:");
    const filas = lista.map((c) => {
      const li = el("li", undefined, c.problemas.length ? "estado-aviso" : "estado-ok");
      li.append(el("strong", `${c.problemas.length ? "!" : "✓"} ${c.nombre}`), el("span", `${c.dominio} · caduca: ${c.caduca}${c.problemas.length ? ` · ${c.problemas.join(", ")}` : ""}`));
      return li;
    });
    const ul = el("ul", undefined, "lista-seguridad");
    ul.append(...filas);
    $("red-resultado").replaceChildren(el("h3", `${lista.length} cookies`), lista.length ? ul : el("p", "Esta página no tiene cookies."), el("p", "Los valores no se muestran: son secretos.", "suave"));
  } catch (e) { mostrarError(e); }
};

$("http-enviar").onclick = async () => {
  const salida = $("http-salida");
  try {
    const url = $("http-url").value.trim();
    let u;
    try { u = new URL(url); } catch { throw new Error("Escribe una URL completa (https://…)."); }
    if (!/^https?:$/.test(u.protocol)) throw new Error("Solo http y https.");
    if (!(await permiso(url))) throw new Error("Sin permiso para hacer peticiones a ese sitio.");
    const cabeceras = {};
    for (const linea of $("http-cabeceras").value.split("\n").filter((l) => l.trim())) {
      const i = linea.indexOf(":");
      if (i < 1) throw new Error(`Cabecera mal escrita: «${linea}» (usa Nombre: valor).`);
      cabeceras[linea.slice(0, i).trim()] = linea.slice(i + 1).trim();
    }
    const metodo = $("http-metodo").value;
    const control = new AbortController();
    const reloj = setTimeout(() => control.abort(), 20000);
    const t0 = performance.now();
    salida.textContent = "Enviando…";
    const r = await fetch(url, { method: metodo, headers: cabeceras, credentials: "omit", cache: "no-store", signal: control.signal, ...(["GET", "HEAD"].includes(metodo) ? {} : { body: $("http-cuerpo").value }) });
    const texto = await r.text();
    clearTimeout(reloj);
    let cuerpo = texto.slice(0, MAX_CUERPO);
    if ((r.headers.get("content-type") ?? "").includes("json")) { try { cuerpo = JSON.stringify(JSON.parse(texto), null, 2).slice(0, MAX_CUERPO); } catch { /* se deja tal cual */ } }
    salida.textContent = [`${r.status} ${r.statusText} · ${Math.round(performance.now() - t0)} ms · ${texto.length} bytes`, "", ...[...r.headers].map(([k, v]) => `${k}: ${v}`), "", cuerpo, texto.length > MAX_CUERPO ? "\n… (recortado)" : ""].join("\n");
  } catch (e) {
    salida.textContent = e.name === "AbortError" ? "La petición tardó más de 20 s y se canceló." : `Error: ${e.message}`;
  }
};
