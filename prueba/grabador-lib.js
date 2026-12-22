// Lógica pura del grabador de pantalla.
const FORMATOS = {
  mp4: [["video/mp4;codecs=avc1,opus", "mp4"], ["video/mp4;codecs=avc1", "mp4"], ["video/mp4", "mp4"]],
  webm: [["video/webm;codecs=vp9,opus", "webm"], ["video/webm;codecs=vp8,opus", "webm"], ["video/webm", "webm"]],
};
// Devuelve el mejor formato disponible del tipo pedido; si no hay, cae al otro tipo.
export function elegirFormato(soportado, preferido = "webm") {
  const orden = [...(FORMATOS[preferido] ?? []), ...FORMATOS[preferido === "mp4" ? "webm" : "mp4"]];
  const hallado = orden.find(([mime]) => soportado(mime));
  return hallado ? { mime: hallado[0], ext: hallado[1] } : { mime: "", ext: "webm" };
}

export function formatoTiempo(segundos) {
  const s = Math.max(0, Math.floor(segundos));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  const dos = (n) => String(n).padStart(2, "0");
  return h ? `${h}:${dos(m)}:${dos(r)}` : `${dos(m)}:${dos(r)}`;
}

export const nombreGrabacion = (ahora = new Date(), ext = "webm") => `oweefly-grabacion-${ahora.toISOString().slice(0, 19).replace(/[T:]/g, "-")}.${ext}`;

export const ESQUINAS = ["abajo-izquierda", "abajo-derecha", "arriba-izquierda", "arriba-derecha"];
export const TAMANOS = { pequena: 0.16, mediana: 0.22, grande: 0.3 };

// Círculo de la cámara dentro del fotograma: diámetro como fracción del lado menor, con un margen.
export function posicionBurbuja(ancho, alto, esquina = "abajo-izquierda", fraccion = TAMANOS.mediana) {
  const d = Math.round(Math.min(ancho, alto) * fraccion);
  const margen = Math.round(d * 0.14);
  const x = esquina.endsWith("derecha") ? ancho - d - margen : margen;
  const y = esquina.startsWith("arriba") ? margen : alto - d - margen;
  return { x, y, d };
}
