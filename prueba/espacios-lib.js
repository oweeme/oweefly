// Lógica de los Espacios (escritorios). Funciones puras, sin acceso al navegador.

// Colores suaves de OweeKoi (los de las carpetas de la paleta).
export const COLORES = {
  rojo: "#cf8a84",
  naranja: "#c9906c",
  amarillo: "#b0a05a",
  verde: "#7db083",
  turquesa: "#5aada8",
  azul: "#6aa3d0",
  violeta: "#9a8fd0",
  rosa: "#c885a8",
};

export const MAX_PESTANAS = 200;

export function validarNombre(texto) {
  const valor = String(texto ?? "").replace(/\s+/g, " ").trim();
  if (!valor) return { ok: false, error: "Escribe un nombre." };
  if (valor.length > 40) return { ok: false, error: "Máximo 40 caracteres." };
  return { ok: true, valor };
}

export function nuevoEspacio(nombre, color, id, ahora = Date.now()) {
  const n = validarNombre(nombre);
  if (!n.ok) return n;
  if (!(color in COLORES)) return { ok: false, error: "Color no válido." };
  return { ok: true, espacio: { id, nombre: n.valor, color, pestanas: [], creado: ahora } };
}

// Solo se guardan páginas web: las internas (chrome://, extensiones) no se pueden reabrir de forma fiable.
export function pestanasGuardables(pestanas) {
  return pestanas
    // Una pestaña que aún está cargando todavía no tiene url: se usa la dirección a la que va.
    .map((p) => ({ ...p, url: p.url || p.pendingUrl || "" }))
    .filter((p) => /^https?:\/\//i.test(p.url))
    .slice(0, MAX_PESTANAS)
    .map((p) => ({ url: p.url, titulo: String(p.title ?? "").slice(0, 200), fijada: Boolean(p.pinned) }));
}

// Colores de los grupos de pestañas de Chromium equivalentes a los de cada espacio.
export const COLOR_GRUPO = { rojo: "red", naranja: "orange", amarillo: "yellow", verde: "green", turquesa: "cyan", azul: "blue", violeta: "purple", rosa: "pink" };

const clave = (n) => String(n ?? "").trim().toLowerCase();

// Los espacios se reconocen por el nombre de su grupo, así que no puede haber dos con el mismo nombre.
export const nombreLibre = (nombre, espacios, exceptoId = null) =>
  !espacios.some((e) => e.id !== exceptoId && clave(e.nombre) === clave(nombre));

// Al reabrir el navegador los grupos cambian de identificador: se reconocen por su título.
export function espacioPorGrupo(titulo, espacios, yaVinculados = new Set()) {
  const e = espacios.find((x) => !yaVinculados.has(x.id) && clave(x.nombre) === clave(titulo));
  return e ? e.id : null;
}

// Un espacio con llave no guarda su lista en claro: la cantidad se guarda aparte.
export const resumen = (espacio) => {
  const n = espacio.bloqueo ? (espacio.cantidad ?? 0) : espacio.pestanas.length;
  return `${n} ${n === 1 ? "pestaña" : "pestañas"}`;
};
