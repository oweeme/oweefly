// Lógica pura de las capturas de pantalla.
export const MAX_ALTO = 16000; // más alto que esto el navegador falla o la imagen pesa demasiado
export const MAX_ANCHO = 8000;

export function areaCaptura(contenido, completa) {
  const ancho = Math.min(Math.ceil(contenido.width), MAX_ANCHO);
  const alto = completa ? Math.min(Math.ceil(contenido.height), MAX_ALTO) : Math.ceil(contenido.height);
  return { x: 0, y: 0, width: ancho, height: alto, scale: 1, recortada: completa && contenido.height > MAX_ALTO };
}

export const capturable = (url) => /^https?:\/\//i.test(url ?? "");

export function nombreArchivo(url, ahora = new Date()) {
  let sitio = "captura";
  try { sitio = new URL(url).hostname.replace(/^www\./, "") || sitio; } catch { /* sin dirección válida */ }
  const f = ahora.toISOString().slice(0, 19).replace(/[T:]/g, "-");
  return `oweefly-${sitio.replace(/[^a-z0-9.-]/gi, "_")}-${f}.png`;
}
