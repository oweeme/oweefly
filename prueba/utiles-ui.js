import { HERRAMIENTAS } from "./utiles-lib.js";

const $ = (id) => document.getElementById(id);

$("herramienta").replaceChildren(
  ...Object.keys(HERRAMIENTAS).map((nombre) => Object.assign(document.createElement("option"), { value: nombre, textContent: nombre })),
);

function mostrarAcciones() {
  const herramienta = HERRAMIENTAS[$("herramienta").value];
  $("entrada").hidden = !herramienta.entrada;
  $("acciones").replaceChildren(
    ...herramienta.acciones.map(([etiqueta, funcion]) => {
      const boton = document.createElement("button");
      boton.textContent = etiqueta;
      boton.onclick = async () => {
        const resultado = await funcion($("entrada").value);
        $("utiles-error").hidden = resultado.ok;
        $("utiles-error").textContent = resultado.ok ? "" : resultado.error;
        $("salida").value = resultado.ok ? resultado.salida : "";
      };
      return boton;
    }),
  );
  chrome.storage.local.set({ herramienta: $("herramienta").value });
}

$("herramienta").addEventListener("change", mostrarAcciones);
$("copiar").onclick = () => navigator.clipboard.writeText($("salida").value);

chrome.storage.local.get("herramienta").then(({ herramienta }) => {
  if (herramienta in HERRAMIENTAS) $("herramienta").value = herramienta;
  mostrarAcciones();
});
