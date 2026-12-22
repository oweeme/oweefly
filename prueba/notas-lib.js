// Notas tipo post-it: lógica pura.
export const COLORES_NOTA = {
  amarillo: "#e8d98a",
  rosa: "#e8b4c8",
  verde: "#b5d9a8",
  azul: "#a8cbe8",
  violeta: "#c9b8e8",
  naranja: "#e8c09a",
};
export const MAX_NOTAS = 100;
export const MAX_TEXTO = 5000;

const nombres = Object.keys(COLORES_NOTA);

export const nuevaNota = (id, color = "amarillo") => ({ id, texto: "", color: color in COLORES_NOTA ? color : "amarillo" });

// Cada nota nueva toma el siguiente color de la lista, para que se distingan.
export const siguienteColor = (notas) => nombres[notas.length % nombres.length];

// Antes había una sola nota de texto (clave "notas"): pasa a ser la primera post-it.
export function migrarNotas({ postits, notas }, nuevoId) {
  if (Array.isArray(postits)) return postits.filter((n) => n && typeof n.texto === "string").slice(0, MAX_NOTAS);
  if (typeof notas === "string" && notas.trim()) return [{ ...nuevaNota(nuevoId), texto: notas.slice(0, MAX_TEXTO) }];
  return [];
}
