// Copia de seguridad de los datos del panel (notas, tareas, fragmentos, apps) en un archivo JSON.
export const CLAVES = ["postits", "tareas", "snippets", "apps"];
const FORMATO = "oweefly-copia";

export function armarCopia(datos, ahora = new Date()) {
  const salida = {};
  for (const k of CLAVES) if (Array.isArray(datos[k])) salida[k] = datos[k];
  return { formato: FORMATO, version: 1, fecha: ahora.toISOString(), datos: salida };
}

// Devuelve solo las claves conocidas y con forma de lista: nada más entra al almacenamiento.
export function leerCopia(texto) {
  let obj;
  try { obj = JSON.parse(texto); } catch { return { ok: false, error: "El archivo no es un JSON válido." }; }
  if (!obj || obj.formato !== FORMATO || typeof obj.datos !== "object" || obj.datos === null) return { ok: false, error: "No es una copia de oweefly." };
  const datos = {};
  for (const k of CLAVES) if (Array.isArray(obj.datos[k])) datos[k] = obj.datos[k];
  if (!Object.keys(datos).length) return { ok: false, error: "La copia está vacía." };
  return { ok: true, datos, fecha: String(obj.fecha ?? "") };
}

const ROTULOS = { postits: "notas", tareas: "tareas", snippets: "fragmentos", apps: "apps" };
export const describir = (datos) => Object.keys(datos).map((k) => `${datos[k].length} ${ROTULOS[k]}`).join(", ");

export const nombreCopia = (ahora = new Date()) => `copia-oweefly-${ahora.toISOString().slice(0, 10)}.json`;
