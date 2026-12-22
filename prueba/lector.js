import { resumir, tiempoLectura } from "./leer-lib.js";

const $ = (id) => document.getElementById(id);
const { lectura } = await chrome.storage.session.get("lectura");

if (!lectura) {
  $("titulo").textContent = "No hay nada que leer";
  $("meta").textContent = "Abre una página y pulsa «Leer esta página» en el panel.";
} else {
  const plano = lectura.parrafos.filter((p) => p.t === "p").map((p) => p.x).join("\n\n");
  const { palabras, minutos } = tiempoLectura(plano);
  document.title = `${lectura.titulo} · lectura`;
  $("titulo").textContent = lectura.titulo;
  $("meta").textContent = `${lectura.url} · ${palabras} palabras · ${minutos} min`;
  $("texto").replaceChildren(
    ...lectura.parrafos.map((p) => Object.assign(document.createElement(p.t === "h" ? "h2" : "p"), { textContent: p.x })),
  );
  const frases = resumir(plano, 3);
  if (frases.length) {
    $("frases").replaceChildren(...frases.map((f) => Object.assign(document.createElement("li"), { textContent: f })));
    $("resumen").hidden = false;
  }
  $("copiar").onclick = async () => {
    await navigator.clipboard.writeText(`${lectura.titulo}\n\n${plano}`);
    $("copiar").textContent = "Copiado";
  };
}

let tam = 19;
const poner = (n) => { tam = Math.min(30, Math.max(14, n)); document.querySelector("main").style.fontSize = `${tam}px`; };
$("tam-menos").onclick = () => poner(tam - 2);
$("tam-mas").onclick = () => poner(tam + 2);
