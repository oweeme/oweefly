import { nombreArchivo } from "./captura-lib.js";

const $ = (id) => document.getElementById(id);
let ultima = null;
let descarga = null;
let urlCaptura = "";

async function capturar(completa) {
  try { await capturarSeguro(completa); } catch (e) {
    $("cap-estado").textContent = "";
    $("cap-error").hidden = false;
    $("cap-error").textContent = "No se pudo capturar. Cierra y abre oweefly e inténtalo otra vez.";
  }
}

async function capturarSeguro(completa) {
  $("cap-estado").textContent = "Capturando…";
  const [tab] = await chrome.tabs.query({ active: true, windowId: (await chrome.windows.getCurrent()).id });
  const r = tab ? await chrome.runtime.sendMessage({ tipo: "captura", tabId: tab.id, completa }) : { ok: false, error: "No hay pestaña activa." };
  if (!r) throw new Error("sin respuesta");
  $("cap-error").hidden = r.ok;
  if (!r.ok) { $("cap-error").textContent = r.error; $("cap-estado").textContent = ""; return; }
  ultima = r.datos;
  $("cap-vista").src = r.datos;
  $("cap-vista").hidden = $("cap-acciones").hidden = false;
  urlCaptura = r.url;
  $("cap-carpeta").hidden = true;
  descarga = null;
  $("cap-estado").textContent = (await copiar()) ? "Captura hecha y copiada al portapapeles. Edítala o guárdala." : "Captura hecha. Edítala o guárdala.";
  if (r.recortada) { $("cap-error").hidden = false; $("cap-error").textContent = "La página era muy larga: se guardó solo la parte de arriba."; }
}

$("cap-visible").onclick = () => capturar(false);
$("cap-completa").onclick = () => capturar(true);
async function copiar() {
  try {
    const blob = await (await fetch(ultima)).blob();
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    return true;
  } catch {
    return false;
  }
}
$("cap-copiar").onclick = async () => {
  $("cap-copiar").textContent = (await copiar()) ? "Copiada" : "No se pudo copiar";
  setTimeout(() => ($("cap-copiar").textContent = "Copiar"), 2000);
};
$("cap-carpeta").onclick = () => { if (descarga != null) chrome.downloads.show(descarga); };

$("cap-guardar").onclick = async () => {
  const nombre = nombreArchivo(urlCaptura);
  try {
    descarga = await chrome.downloads.download({ url: ultima, filename: `oweefly/${nombre}`, conflictAction: "uniquify", saveAs: false });
    $("cap-estado").textContent = `Guardada en Descargas/oweefly: ${nombre}`;
    $("cap-carpeta").hidden = false;
  } catch { $("cap-estado").textContent = "No se pudo guardar el archivo."; }
};
$("cap-editar").onclick = async () => {
  await chrome.storage.session.set({ edicion: { datos: ultima, url: urlCaptura } });
  await chrome.tabs.create({ url: chrome.runtime.getURL("editor.html") });
};
