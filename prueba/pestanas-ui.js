import { buscar, duplicadas } from "./pestanas-lib.js";

const $ = (id) => document.getElementById(id);
let todas = [];

async function cargar() {
  todas = await chrome.tabs.query({});
  pintar();
}

function pintar() {
  const lista = buscar(todas, $("pest-buscar").value);
  const sobran = duplicadas(todas);
  $("pest-duplicadas").textContent = sobran.length ? `Cerrar ${sobran.length} duplicada${sobran.length === 1 ? "" : "s"}` : "Sin duplicadas";
  $("pest-duplicadas").disabled = !sobran.length;
  $("pest-cuenta").textContent = `${lista.length} de ${todas.length} pestañas`;
  $("pest-lista").replaceChildren(
    ...lista.slice(0, 200).map((p) => {
      const fila = document.createElement("li");
      const b = document.createElement("button");
      b.type = "button";
      const titulo = Object.assign(document.createElement("strong"), { textContent: p.title || p.url });
      let host = p.url;
      try { host = new URL(p.url).host || p.url; } catch {}
      const sub = Object.assign(document.createElement("span"), { textContent: host });
      b.append(titulo, sub);
      b.onclick = async () => {
        await chrome.tabs.update(p.id, { active: true });
        await chrome.windows.update(p.windowId, { focused: true });
      };
      const x = Object.assign(document.createElement("button"), { type: "button", textContent: "×" });
      x.setAttribute("aria-label", `Cerrar ${p.title || p.url}`);
      x.onclick = () => chrome.tabs.remove(p.id);
      fila.append(b, x);
      return fila;
    }),
  );
}

$("pest-buscar").addEventListener("input", pintar);
$("pest-duplicadas").onclick = async () => {
  const sobran = duplicadas(todas);
  if (sobran.length) await chrome.tabs.remove(sobran);
};

let t;
const refrescar = () => { clearTimeout(t); t = setTimeout(cargar, 150); };
for (const ev of ["onCreated", "onRemoved", "onUpdated", "onMoved", "onAttached", "onDetached"]) chrome.tabs[ev].addListener(refrescar);
cargar();
