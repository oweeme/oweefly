// Geometría del editor de capturas (funciones puras).
export const rectangulo = (a, b) => ({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) });

// Dos puntas de la flecha en el extremo b.
export function puntasFlecha(a, b, largo = 18, abertura = Math.PI / 7) {
  const ang = Math.atan2(b.y - a.y, b.x - a.x);
  return [ang + Math.PI - abertura, ang + Math.PI + abertura].map((t) => ({ x: b.x + largo * Math.cos(t), y: b.y + largo * Math.sin(t) }));
}

// Limita un rectángulo a la imagen.
export function dentro(r, ancho, alto) {
  const x = Math.max(0, Math.min(r.x, ancho)), y = Math.max(0, Math.min(r.y, alto));
  return { x, y, w: Math.max(0, Math.min(r.x + r.w, ancho) - x), h: Math.max(0, Math.min(r.y + r.h, alto) - y) };
}

export const COLORES_EDITOR = ["#e0463c", "#f0a030", "#f2d94e", "#4fae5a", "#3a8fe0", "#ffffff", "#111111"];
export const GROSORES = [3, 6, 12];
