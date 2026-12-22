import { CLAVES, armarCopia, leerCopia, describir, nombreCopia } from "./copia-lib.js";

const $ = (id) => document.getElementById(id);
const mensaje = (t, esError = false) => { $("copia-mensaje").hidden = !t; $("copia-mensaje").textContent = t ?? ""; $("copia-mensaje").className = esError ? "error" : "suave"; };
let pendiente = null;

$("copia-exportar").onclick = async () => {
  mensaje();
  try {
    const copia = armarCopia(await chrome.storage.local.get(CLAVES));
    const url = URL.createObjectURL(new Blob([JSON.stringify(copia, null, 2)], { type: "application/json" }));
    const nombre = nombreCopia();
    await chrome.downloads.download({ url, filename: `oweefly/${nombre}`, conflictAction: "uniquify", saveAs: false });
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    mensaje(`Guardada en Descargas/oweefly/${nombre} (${describir(copia.datos) || "sin datos"}).`);
  } catch (e) { mensaje(`No se pudo guardar: ${e.message}`, true); }
};

$("copia-archivo").addEventListener("change", async () => {
  mensaje();
  $("copia-restaurar").hidden = true;
  pendiente = null;
  const archivo = $("copia-archivo").files[0];
  if (!archivo) return;
  if (archivo.size > 5_000_000) return mensaje("El archivo es demasiado grande.", true);
  const r = leerCopia(await archivo.text());
  if (!r.ok) return mensaje(r.error, true);
  pendiente = r.datos;
  mensaje(`La copia trae ${describir(r.datos)}. Al restaurar reemplaza esos datos actuales.`);
  $("copia-restaurar").hidden = false;
});

$("copia-restaurar").onclick = async () => {
  if (!pendiente) return;
  await chrome.storage.local.set(pendiente);
  mensaje("Restaurado. Cierra y abre el panel para ver los cambios.");
  $("copia-restaurar").hidden = true;
  $("copia-archivo").value = "";
  pendiente = null;
};
