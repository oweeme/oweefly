// Búsqueda de pestañas y detección de duplicadas: lógica pura.

const sinTildes = (t) => String(t ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// Todas las palabras escritas deben aparecer en el título o en la dirección (sin importar mayúsculas ni tildes).
export function buscar(pestanas, texto) {
  const palabras = sinTildes(texto).split(/\s+/).filter(Boolean);
  if (!palabras.length) return pestanas;
  return pestanas.filter((p) => {
    const pajar = `${sinTildes(p.title)} ${sinTildes(p.url)}`;
    return palabras.every((w) => pajar.includes(w));
  });
}

// Dos pestañas son la misma página si solo cambian el #ancla o la barra final.
export function claveUrl(url) {
  try {
    const u = new URL(url);
    if (!/^https?:$/.test(u.protocol)) return null;
    u.hash = "";
    const ruta = u.pathname.length > 1 ? u.pathname.replace(/\/+$/, "") : u.pathname;
    return `${u.origin}${ruta}${u.search}`;
  } catch {
    return null;
  }
}

// Devuelve los ids que sobran. De cada grupo de iguales se conserva una: la fijada, si no la activa, si no la primera.
export function duplicadas(pestanas) {
  const grupos = new Map();
  for (const p of pestanas) {
    const k = claveUrl(p.url);
    if (!k) continue;
    if (!grupos.has(k)) grupos.set(k, []);
    grupos.get(k).push(p);
  }
  const sobran = [];
  for (const g of grupos.values()) {
    if (g.length < 2) continue;
    const quedar = g.find((p) => p.pinned) ?? g.find((p) => p.active) ?? g[0];
    for (const p of g) if (p !== quedar && !p.pinned) sobran.push(p.id);
  }
  return sobran;
}
