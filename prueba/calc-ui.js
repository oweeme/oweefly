import { calcular } from "./calc-lib.js";

const $ = (id) => document.getElementById(id);
const CIENTIFICAS = ["sin(", "cos(", "tan(", "ln(", "log(", "asin(", "acos(", "atan(", "√(", "^", "!", "π", "e", "abs(", "Ans"];
const TECLAS = [
  ["C", "borrar", "op"], ["⌫", "atras", "op"], ["(", "("], [")", ")"],
  ["7"], ["8"], ["9"], ["÷", "÷", "op"],
  ["4"], ["5"], ["6"], ["×", "×", "op"],
  ["1"], ["2"], ["3"], ["−", "-", "op"],
  ["0"], [","], ["=", "igual", "igual"], ["+", "+", "op"],
];
let ans = 0;
let grados = false;
let historial = [];

const entrada = $("calc-entrada");
const guardar = () => chrome.storage.local.set({ calcHistorial: historial, calcGrados: grados, calcCiencia: !$("calc-cientifica").hidden });

function insertar(texto) {
  const [a, b] = [entrada.selectionStart ?? entrada.value.length, entrada.selectionEnd ?? entrada.value.length];
  entrada.setRangeText(texto, a, b, "end");
  entrada.focus();
  vista();
}

// Resultado en vivo mientras se escribe; los errores solo se muestran al pulsar =.
function vista(mostrarError = false) {
  const caja = $("calc-resultado");
  caja.dataset.error = "false";
  if (!entrada.value.trim()) { caja.textContent = ""; return null; }
  const r = calcular(entrada.value.replace(/,/g, "."), { angulos: grados ? "grados" : "radianes", ans });
  if (r.ok) { caja.textContent = r.texto; return r; }
  caja.textContent = mostrarError ? r.error : "";
  caja.dataset.error = String(mostrarError);
  return null;
}

function igual() {
  const r = vista(true);
  if (!r) return;
  historial = [{ e: entrada.value, r: r.texto }, ...historial].slice(0, 15);
  ans = r.valor;
  entrada.value = r.texto;
  pintarHistorial();
  guardar();
}

function pintarHistorial() {
  $("calc-historial").replaceChildren(...historial.map((h) => {
    const li = Object.assign(document.createElement("li"), { textContent: `${h.e} = ${h.r}`, tabIndex: 0, title: "Clic para reutilizar el resultado" });
    const usar = () => { entrada.value = h.r; vista(); entrada.focus(); };
    li.onclick = usar;
    li.onkeydown = (e) => { if (e.key === "Enter") usar(); };
    return li;
  }));
}

function tecla([texto, valor = texto, clase]) {
  const b = Object.assign(document.createElement("button"), { type: "button", textContent: texto, className: clase ?? "" });
  b.setAttribute("aria-label", { atras: "Borrar un carácter", borrar: "Borrar todo", igual: "Calcular" }[valor] ?? texto);
  b.onclick = () => {
    if (valor === "igual") igual();
    else if (valor === "borrar") { entrada.value = ""; vista(); entrada.focus(); }
    else if (valor === "atras") { const p = entrada.selectionStart; if (p) { entrada.setRangeText("", p - 1, p, "end"); vista(); } entrada.focus(); }
    else insertar(valor === "," ? "." : valor);
  };
  return b;
}

$("calc-teclas").replaceChildren(...TECLAS.map(tecla));
$("calc-cientifica").replaceChildren(...CIENTIFICAS.map((t) => tecla([t, t])));
entrada.addEventListener("input", () => vista());
entrada.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); igual(); } });

function pintarModos() {
  $("calc-ciencia").setAttribute("aria-pressed", String(!$("calc-cientifica").hidden));
  $("calc-angulos").setAttribute("aria-pressed", String(grados));
  $("calc-angulos").textContent = grados ? "Grados" : "Radianes";
}
$("calc-ciencia").onclick = () => { $("calc-cientifica").hidden = !$("calc-cientifica").hidden; pintarModos(); guardar(); };
$("calc-angulos").onclick = () => { grados = !grados; pintarModos(); vista(); guardar(); };

chrome.storage.local.get(["calcHistorial", "calcGrados", "calcCiencia"]).then((d) => {
  historial = Array.isArray(d.calcHistorial) ? d.calcHistorial.slice(0, 15) : [];
  grados = Boolean(d.calcGrados);
  $("calc-cientifica").hidden = !d.calcCiencia;
  if (historial[0]) ans = Number(historial[0].r) || 0;
  pintarModos();
  pintarHistorial();
});
