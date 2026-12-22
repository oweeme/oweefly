import { COLORES_NOTA, MAX_NOTAS, MAX_TEXTO, migrarNotas, nuevaNota, siguienteColor } from "./notas-lib.js";

const $ = (id) => document.getElementById(id);
let notas = [];
const guardar = () => chrome.storage.local.set({ postits: notas });

function ajustarAlto(campo) {
  campo.style.height = "auto";
  campo.style.height = `${Math.min(Math.max(campo.scrollHeight, 70), 220)}px`;
}

function tarjeta(nota) {
  const caja = document.createElement("article");
  caja.className = "nota";
  caja.style.background = COLORES_NOTA[nota.color];

  const campo = Object.assign(document.createElement("textarea"), { value: nota.texto, placeholder: "Escribe aquí", maxLength: MAX_TEXTO });
  campo.setAttribute("aria-label", "Nota");
  campo.addEventListener("input", () => { nota.texto = campo.value; ajustarAlto(campo); guardar(); });

  const barra = document.createElement("div");
  barra.className = "nota-barra";
  for (const [nombre, valor] of Object.entries(COLORES_NOTA)) {
    const punto = Object.assign(document.createElement("button"), { type: "button", title: nombre });
    punto.setAttribute("aria-label", `Color ${nombre}`);
    punto.style.background = valor;
    punto.onclick = () => { nota.color = nombre; caja.style.background = valor; guardar(); };
    barra.append(punto);
  }
  let confirmando = false; // una nota con texto pide un segundo clic para borrarse
  const borrar = Object.assign(document.createElement("button"), { type: "button", textContent: "Borrar", className: "nota-borrar" });
  borrar.onclick = () => {
    if (nota.texto.trim() && !confirmando) {
      confirmando = true;
      borrar.textContent = "¿Seguro?";
      setTimeout(() => { confirmando = false; borrar.textContent = "Borrar"; }, 4000);
      return;
    }
    notas = notas.filter((n) => n !== nota);
    guardar();
    pintar();
  };
  barra.append(borrar);
  caja.append(campo, barra);
  queueMicrotask(() => ajustarAlto(campo));
  return caja;
}

function pintar() {
  $("lista-notas").replaceChildren(...notas.map(tarjeta));
  $("nueva-nota").disabled = notas.length >= MAX_NOTAS;
}

$("nueva-nota").onclick = () => {
  const nota = nuevaNota(crypto.randomUUID(), siguienteColor(notas));
  notas = [nota, ...notas];
  guardar();
  pintar();
  $("lista-notas").querySelector("textarea")?.focus();
};

chrome.storage.local.get(["postits", "notas"]).then((datos) => {
  notas = migrarNotas(datos, crypto.randomUUID());
  if (!Array.isArray(datos.postits)) guardar();
  pintar();
});
