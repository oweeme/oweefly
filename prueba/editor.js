import { COLORES_EDITOR, GROSORES, dentro, puntasFlecha, rectangulo } from "./editor-lib.js";
import { nombreArchivo } from "./captura-lib.js";

const $ = (id) => document.getElementById(id);
const lienzo = $("lienzo");
const ctx = lienzo.getContext("2d");
const HERRAMIENTAS = { lapiz: "Lápiz", resaltador: "Resaltador", flecha: "Flecha", rect: "Rectángulo", elipse: "Elipse", texto: "Texto", difuminar: "Difuminar", recortar: "Recortar" };

let imagen = null, urlOrigen = "";
let ops = [];            // lo dibujado, en orden; deshacer quita el último
let recorte = null;      // {x,y,w,h}: se aplica al guardar y al copiar
let herramienta = "flecha", color = COLORES_EDITOR[0], grosor = GROSORES[1];
let actual = null;       // operación en curso

const estado = (t) => ($("estado").textContent = t);

function trazo(op) {
  ctx.save();
  ctx.strokeStyle = ctx.fillStyle = op.color;
  ctx.lineWidth = op.grosor;
  ctx.lineCap = ctx.lineJoin = "round";
  if (op.tipo === "lapiz" || op.tipo === "resaltador") {
    if (op.tipo === "resaltador") { ctx.globalAlpha = 0.35; ctx.lineWidth = op.grosor * 3; ctx.lineCap = "butt"; }
    ctx.beginPath();
    op.puntos.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    if (op.puntos.length === 1) ctx.lineTo(op.puntos[0].x + 0.1, op.puntos[0].y);
    ctx.stroke();
  } else if (op.tipo === "flecha") {
    ctx.beginPath(); ctx.moveTo(op.a.x, op.a.y); ctx.lineTo(op.b.x, op.b.y); ctx.stroke();
    const [p, q] = puntasFlecha(op.a, op.b, 10 + op.grosor * 3);
    ctx.beginPath(); ctx.moveTo(op.b.x, op.b.y); ctx.lineTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.closePath(); ctx.fill();
  } else if (op.tipo === "rect") {
    const r = rectangulo(op.a, op.b); ctx.strokeRect(r.x, r.y, r.w, r.h);
  } else if (op.tipo === "elipse") {
    const r = rectangulo(op.a, op.b); ctx.beginPath(); ctx.ellipse(r.x + r.w / 2, r.y + r.h / 2, r.w / 2, r.h / 2, 0, 0, Math.PI * 2); ctx.stroke();
  } else if (op.tipo === "texto") {
    ctx.font = `600 ${op.grosor * 4 + 14}px Inter, sans-serif`; ctx.textBaseline = "top";
    op.texto.split("\n").forEach((l, i) => ctx.fillText(l, op.a.x, op.a.y + i * (op.grosor * 4 + 18)));
  }
  ctx.restore();
}

// Pixelado: irreversible a simple vista, a diferencia de un desenfoque suave.
function pixelar(op) {
  const r = dentro(rectangulo(op.a, op.b), lienzo.width, lienzo.height);
  if (r.w < 2 || r.h < 2) return;
  const bloque = Math.max(8, Math.round(Math.min(r.w, r.h) / 6));
  const chico = document.createElement("canvas");
  chico.width = Math.max(1, Math.ceil(r.w / bloque)); chico.height = Math.max(1, Math.ceil(r.h / bloque));
  chico.getContext("2d").drawImage(lienzo, r.x, r.y, r.w, r.h, 0, 0, chico.width, chico.height);
  ctx.save(); ctx.imageSmoothingEnabled = false;
  ctx.drawImage(chico, 0, 0, chico.width, chico.height, r.x, r.y, chico.width * bloque, chico.height * bloque);
  ctx.restore();
}

function dibujar() {
  ctx.drawImage(imagen, 0, 0);
  for (const op of [...ops, ...(actual ? [actual] : [])]) {
    if (op.tipo === "difuminar") pixelar(op);
    else if (op.tipo === "recortar") continue;
    else trazo(op);
  }
  const r = actual?.tipo === "recortar" ? rectangulo(actual.a, actual.b) : recorte;
  if (r && r.w > 1) { // oscurece lo que se va a quitar
    ctx.save(); ctx.fillStyle = "rgba(0,0,0,.55)";
    ctx.fillRect(0, 0, lienzo.width, r.y); ctx.fillRect(0, r.y + r.h, lienzo.width, lienzo.height);
    ctx.fillRect(0, r.y, r.x, r.h); ctx.fillRect(r.x + r.w, r.y, lienzo.width, r.h);
    ctx.strokeStyle = "#fff"; ctx.setLineDash([8, 6]); ctx.lineWidth = 2; ctx.strokeRect(r.x, r.y, r.w, r.h); ctx.restore();
  }
  $("quitar-recorte").hidden = !recorte;
}

// Imagen final: sin la capa de recorte y ya recortada.
function exportar() {
  const hold = recorte; const a = actual;
  recorte = null; actual = null; dibujar();
  const r = hold ?? { x: 0, y: 0, w: lienzo.width, h: lienzo.height };
  const salida = document.createElement("canvas");
  salida.width = r.w; salida.height = r.h;
  salida.getContext("2d").drawImage(lienzo, r.x, r.y, r.w, r.h, 0, 0, r.w, r.h);
  recorte = hold; actual = a; dibujar();
  return new Promise((ok) => salida.toBlob(ok, "image/png"));
}

function punto(e) {
  const r = lienzo.getBoundingClientRect();
  return { x: ((e.clientX - r.left) * lienzo.width) / r.width, y: ((e.clientY - r.top) * lienzo.height) / r.height };
}

lienzo.addEventListener("pointerdown", (e) => {
  if (e.button !== 0) return;
  const p = punto(e);
  if (herramienta === "texto") return pedirTexto(p, e);
  lienzo.setPointerCapture(e.pointerId);
  actual = herramienta === "lapiz" || herramienta === "resaltador"
    ? { tipo: herramienta, color, grosor, puntos: [p] }
    : { tipo: herramienta, color, grosor, a: p, b: p };
  dibujar();
});
lienzo.addEventListener("pointermove", (e) => {
  if (!actual) return;
  const p = punto(e);
  if (actual.puntos) actual.puntos.push(p); else actual.b = p;
  dibujar();
});
lienzo.addEventListener("pointerup", () => {
  if (!actual) return;
  const op = actual; actual = null;
  if (op.tipo === "recortar") {
    const r = dentro(rectangulo(op.a, op.b), lienzo.width, lienzo.height);
    if (r.w > 8 && r.h > 8) { ops.push({ tipo: "recortar", anterior: recorte }); recorte = r; estado(`Recorte: ${Math.round(r.w)} × ${Math.round(r.h)} px. Se aplica al guardar o copiar.`); }
  } else ops.push(op);
  dibujar();
});

function pedirTexto(p, e) {
  const caja = $("texto"), r = lienzo.getBoundingClientRect();
  caja.style.display = "block";
  caja.style.left = `${e.clientX - r.left}px`; caja.style.top = `${e.clientY - r.top}px`;
  caja.value = ""; caja.focus();
  const poner = () => {
    const t = caja.value.trim();
    caja.style.display = "none";
    if (t) { ops.push({ tipo: "texto", color, grosor, a: p, texto: t }); dibujar(); }
  };
  caja.onkeydown = (ev) => { if (ev.key === "Enter") poner(); if (ev.key === "Escape") { caja.value = ""; poner(); } };
  caja.onblur = poner;
}

function deshacer() {
  const op = ops.pop();
  if (op?.tipo === "recortar") recorte = op.anterior;
  dibujar();
}

function botones() {
  const hacer = (cont, items, activo, alElegir, etiqueta) => {
    cont.replaceChildren(...items.map(([clave, texto, estilo]) => {
      const b = Object.assign(document.createElement("button"), { type: "button", textContent: texto ?? "" });
      b.setAttribute("aria-label", etiqueta(clave));
      if (estilo) { b.className = "color"; b.style.background = estilo; }
      b.setAttribute("aria-pressed", String(clave === activo()));
      b.onclick = () => { alElegir(clave); botones(); };
      return b;
    }));
  };
  hacer($("herramientas"), Object.entries(HERRAMIENTAS), () => herramienta, (v) => (herramienta = v), (k) => HERRAMIENTAS[k]);
  hacer($("colores"), COLORES_EDITOR.map((c) => [c, "", c]), () => color, (v) => (color = v), (c) => `Color ${c}`);
  hacer($("grosores"), GROSORES.map((g, i) => [g, ["Fino", "Medio", "Grueso"][i]]), () => grosor, (v) => (grosor = v), (g) => `Grosor ${g}`);
}

$("deshacer").onclick = deshacer;
$("quitar-recorte").onclick = () => { recorte = null; dibujar(); };
document.addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && document.activeElement !== $("texto")) { e.preventDefault(); deshacer(); } });

$("copiar").onclick = async () => {
  try { await navigator.clipboard.write([new ClipboardItem({ "image/png": await exportar() })]); estado("Copiada al portapapeles."); }
  catch { estado("No se pudo copiar al portapapeles."); }
};
$("guardar").onclick = async () => {
  try {
    const url = URL.createObjectURL(await exportar());
    const nombre = nombreArchivo(urlOrigen);
    await chrome.downloads.download({ url, filename: `oweefly/${nombre}`, conflictAction: "uniquify", saveAs: false });
    estado(`Guardada en Descargas/oweefly: ${nombre}`);
  } catch { estado("No se pudo guardar el archivo."); }
};

const { edicion } = await chrome.storage.session.get("edicion");
if (!edicion) estado("No hay ninguna captura para editar. Haz una desde el panel.");
else {
  urlOrigen = edicion.url;
  imagen = new Image();
  imagen.src = edicion.datos;
  await imagen.decode();
  lienzo.width = imagen.naturalWidth; lienzo.height = imagen.naturalHeight;
  botones();
  dibujar();
}
