// Utilidades para desarrolladores. Funciones puras: sin acceso al navegador, para poder probarlas.
// Todas devuelven { ok: true, salida } o { ok: false, error }.
import { basesConvertir, chmodConvertir, cidrCalcular, cronExplicar, lineasContar, lineasInvertir, lineasOrdenar, lineasUnicas } from "./sistemas-lib.js";

const bien = (salida) => ({ ok: true, salida });
const mal = (error) => ({ ok: false, error });

// ---------- JSON ----------
export function jsonFormatear(texto, sangria = 2) {
  try {
    return bien(JSON.stringify(JSON.parse(texto), null, sangria));
  } catch (e) {
    return mal(`JSON no válido: ${e.message}`);
  }
}

export function jsonMinificar(texto) {
  try {
    return bien(JSON.stringify(JSON.parse(texto)));
  } catch (e) {
    return mal(`JSON no válido: ${e.message}`);
  }
}

// ---------- Base64 (con texto UTF-8) ----------
export function base64Codificar(texto) {
  const bytes = new TextEncoder().encode(texto);
  let binario = "";
  for (const b of bytes) binario += String.fromCharCode(b);
  return bien(btoa(binario));
}

function bytesDeBase64(texto) {
  const limpio = texto.replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(limpio) || limpio.length % 4 === 1) throw new Error("no es Base64");
  const binario = atob(limpio.padEnd(Math.ceil(limpio.length / 4) * 4, "="));
  return Uint8Array.from(binario, (c) => c.charCodeAt(0));
}

export function base64Decodificar(texto) {
  try {
    return bien(new TextDecoder("utf-8", { fatal: true }).decode(bytesDeBase64(texto)));
  } catch (e) {
    return mal(e instanceof TypeError ? "El resultado no es texto UTF-8." : "El texto no es Base64 válido.");
  }
}

// ---------- URL ----------
export function urlCodificar(texto) {
  return bien(encodeURIComponent(texto));
}

export function urlDecodificar(texto) {
  try {
    return bien(decodeURIComponent(texto));
  } catch {
    return mal("Secuencia % no válida.");
  }
}

// ---------- JWT (solo lectura: la firma NO se verifica) ----------
function fechaLegible(segundos) {
  const f = new Date(segundos * 1000);
  return `${f.toISOString()}  (${f.toLocaleString("es")})`;
}

export function jwtDecodificar(token, ahora = Date.now()) {
  const partes = token.trim().split(".");
  if (partes.length !== 3) return mal("Un JWT tiene tres partes separadas por puntos.");
  let cabecera, carga;
  try {
    const leer = (p) => JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytesDeBase64(p)));
    cabecera = leer(partes[0]);
    carga = leer(partes[1]);
  } catch {
    return mal("No se pudo leer el JWT: la cabecera o la carga no son JSON en Base64.");
  }
  const lineas = [`Cabecera\n${JSON.stringify(cabecera, null, 2)}`, `Carga\n${JSON.stringify(carga, null, 2)}`];
  const tiempos = [];
  for (const [campo, nombre] of [["iat", "Emitido"], ["nbf", "Válido desde"], ["exp", "Expira"]]) {
    if (typeof carga?.[campo] === "number") tiempos.push(`${nombre}: ${fechaLegible(carga[campo])}`);
  }
  if (typeof carga?.exp === "number") tiempos.push(carga.exp * 1000 < ahora ? "Estado: VENCIDO" : "Estado: vigente");
  if (tiempos.length) lineas.push(tiempos.join("\n"));
  lineas.push("Aviso: la firma no se verifica aquí. No confíes en el contenido solo por leerlo.");
  return bien(lineas.join("\n\n"));
}

// ---------- Fechas Unix ----------
export function fechaConvertir(texto) {
  const t = texto.trim();
  if (!t) return mal("Escribe un número Unix o una fecha.");
  let ms;
  if (/^-?\d+$/.test(t)) {
    const n = Number(t);
    ms = Math.abs(n) < 1e11 ? n * 1000 : n; // segundos o milisegundos
  } else {
    ms = Date.parse(t);
  }
  if (!Number.isFinite(ms) || Number.isNaN(new Date(ms).getTime())) return mal("No entiendo esa fecha.");
  const f = new Date(ms);
  return bien(
    [
      `UTC:      ${f.toISOString()}`,
      `Local:    ${f.toLocaleString("es")}`,
      `Unix (s): ${Math.floor(ms / 1000)}`,
      `Unix (ms): ${ms}`,
    ].join("\n"),
  );
}

export const fechaAhora = () => fechaConvertir(String(Date.now()));

// ---------- UUID y hashes ----------
export const uuidGenerar = () => bien(crypto.randomUUID());

export async function hashes(texto) {
  const datos = new TextEncoder().encode(texto);
  const lineas = [];
  for (const algoritmo of ["SHA-1", "SHA-256", "SHA-512"]) {
    const resumen = new Uint8Array(await crypto.subtle.digest(algoritmo, datos));
    lineas.push(`${algoritmo}:\n${[...resumen].map((b) => b.toString(16).padStart(2, "0")).join("")}`);
  }
  return bien(lineas.join("\n\n"));
}

// ---------- Contraseñas ----------
const CLASES = { minusculas: "abcdefghijkmnopqrstuvwxyz", mayusculas: "ABCDEFGHJKLMNPQRSTUVWXYZ", numeros: "23456789", simbolos: "!@#$%^&*()-_=+[]{};:,.?" };

// Número al azar sin sesgo (rechazo) usando el generador criptográfico.
function azar(max) {
  const limite = Math.floor(0x100000000 / max) * max;
  const un = new Uint32Array(1);
  do crypto.getRandomValues(un); while (un[0] >= limite);
  return un[0] % max;
}

export function contrasenaGenerar(largo = 20, { simbolos = true } = {}) {
  const clases = [CLASES.minusculas, CLASES.mayusculas, CLASES.numeros, ...(simbolos ? [CLASES.simbolos] : [])];
  if (largo < clases.length || largo > 128) return mal("El largo debe estar entre 4 y 128.");
  const todo = clases.join("");
  const letras = clases.map((c) => c[azar(c.length)]); // al menos una de cada clase
  while (letras.length < largo) letras.push(todo[azar(todo.length)]);
  for (let k = letras.length - 1; k > 0; k--) { const j = azar(k + 1); [letras[k], letras[j]] = [letras[j], letras[k]]; }
  return bien(letras.join(""));
}

export function contrasenaFuerza(texto) {
  if (!texto) return mal("Escribe una contraseña para medirla.");
  const pool = (/[a-z]/.test(texto) ? 26 : 0) + (/[A-Z]/.test(texto) ? 26 : 0) + (/\d/.test(texto) ? 10 : 0) + (/[^a-zA-Z\d]/.test(texto) ? 32 : 0);
  const distintos = new Set(texto).size;
  const bits = Math.round(Math.min(texto.length, distintos * 2) * Math.log2(pool));
  const nivel = bits < 28 ? "muy débil" : bits < 40 ? "débil" : bits < 60 ? "media" : bits < 100 ? "fuerte" : "muy fuerte";
  return bien(`Entropía estimada: ${bits} bits (${nivel}).\nEs un cálculo aproximado: una palabra común o una fecha es más débil de lo que parece.`);
}

// ---------- Expresiones regulares ----------
// Primera línea: /patrón/banderas. El resto: el texto a probar.
export function regexProbar(texto) {
  const [primera, ...resto] = texto.split("\n");
  const m = /^\/(.+)\/([a-z]*)$/s.exec(primera.trim());
  if (!m) return mal("La primera línea debe ser /patrón/banderas, por ejemplo /(\\d+)-(\\w+)/g");
  const cuerpo = resto.join("\n");
  if (cuerpo.length > 5000) return mal("Texto demasiado largo (máx. 5000 caracteres): un patrón mal escrito podría colgar el panel.");
  let re;
  try { re = new RegExp(m[1], m[2].includes("g") ? m[2] : `${m[2]}g`); } catch (e) { return mal(`Patrón no válido: ${e.message}`); }
  const lineas = [];
  for (const r of cuerpo.matchAll(re)) {
    if (lineas.length >= 50) { lineas.push("… (se muestran 50)"); break; }
    const grupos = r.slice(1).map((g, k) => `  grupo ${k + 1}: ${g === undefined ? "(sin valor)" : JSON.stringify(g)}`);
    lineas.push([`#${lineas.length + 1} en ${r.index}: ${JSON.stringify(r[0])}`, ...grupos].join("\n"));
    if (r[0] === "") re.lastIndex++;
  }
  return bien(lineas.length ? `${lineas.length >= 50 ? "50+" : lineas.length} coincidencias\n\n${lineas.join("\n")}` : "Sin coincidencias.");
}

// ---------- Colores ----------
function leerColor(texto) {
  const t = texto.trim().toLowerCase();
  let m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/.exec(t);
  if (m) {
    const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join("") : m[1];
    return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16));
  }
  m = /^rgb\(\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*\)$/.exec(t);
  if (m && m.slice(1).every((n) => +n <= 255)) return m.slice(1).map(Number);
  m = /^hsl\(\s*(\d{1,3})\s*[, ]\s*(\d{1,3})%?\s*[, ]\s*(\d{1,3})%?\s*\)$/.exec(t);
  if (m && +m[2] <= 100 && +m[3] <= 100) {
    const [h, sat, l] = [+m[1] % 360, +m[2] / 100, +m[3] / 100];
    const a = sat * Math.min(l, 1 - l);
    const f = (n) => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); };
    return [f(0), f(8), f(4)];
  }
  return null;
}
const luz = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const lin = (c) => { const x = c / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
const contraste = (a, b) => { const [x, y] = [luz(a), luz(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

export function colorConvertir(texto) {
  const rgb = leerColor(texto);
  if (!rgb) return mal("Usa #1a2b3c, #abc, rgb(26,43,60) o hsl(210,40%,17%).");
  const [r, g, b] = rgb.map((v) => v / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  const h = d === 0 ? 0 : mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  const ratio = (c, nombre) => { const x = contraste(rgb, c); return `Contraste con ${nombre}: ${x.toFixed(2)}:1 (${x >= 7 ? "AAA" : x >= 4.5 ? "AA" : x >= 3 ? "solo texto grande" : "no cumple"})`; };
  return bien([
    `HEX: #${rgb.map((v) => v.toString(16).padStart(2, "0")).join("")}`,
    `RGB: rgb(${rgb.join(", ")})`,
    `HSL: hsl(${Math.round((h * 60 + 360) % 360)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`,
    ratio([255, 255, 255], "blanco"),
    ratio([0, 0, 0], "negro"),
  ].join("\n"));
}

// ---------- URL por partes ----------
export function urlPartes(texto) {
  let u;
  try { u = new URL(texto.trim()); } catch { return mal("No es una URL completa (por ejemplo https://sitio.com/ruta?a=1)."); }
  const params = [...u.searchParams].map(([k, v]) => `  ${k} = ${v}`);
  return bien([
    `Protocolo: ${u.protocol}`, `Usuario: ${u.username || "—"}`, `Servidor: ${u.hostname}`, `Puerto: ${u.port || "(por defecto)"}`,
    `Ruta: ${u.pathname}`, `Fragmento: ${u.hash || "—"}`, `Parámetros (${params.length}):`, ...params,
  ].join("\n"));
}

// ---------- Hex, HTML, mayúsculas ----------
export const hexCodificar = (t) => bien([...new TextEncoder().encode(t)].map((b) => b.toString(16).padStart(2, "0")).join(" "));
export function hexDecodificar(t) {
  const limpio = t.replace(/0x|\s|,/gi, "");
  if (!/^([0-9a-f]{2})*$/i.test(limpio)) return mal("Hex no válido: usa pares de dígitos (48 6f 6c 61).");
  try { return bien(new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(limpio.match(/../g) ?? [], (h) => parseInt(h, 16)))); } catch { return mal("Esos bytes no son texto UTF-8 válido."); }
}

const ENTIDADES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const htmlEscapar = (t) => bien(t.replace(/[&<>"']/g, (c) => ENTIDADES[c]));
export const htmlDesescapar = (t) => bien(t.replace(/&(amp|lt|gt|quot|#39);/g, (_, e) => ({ amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" })[e]));

const palabras = (t) => t.replace(/([a-z\d])([A-Z])/g, "$1 $2").split(/[^\p{L}\d]+/u).filter(Boolean).map((p) => p.toLowerCase());
export function casosConvertir(t) {
  const p = palabras(t);
  if (!p.length) return mal("Escribe algo.");
  const cap = (x) => x[0].toUpperCase() + x.slice(1);
  return bien([`camelCase:  ${p[0] + p.slice(1).map(cap).join("")}`, `PascalCase: ${p.map(cap).join("")}`, `snake_case: ${p.join("_")}`, `kebab-case: ${p.join("-")}`, `CONSTANTE:  ${p.join("_").toUpperCase()}`].join("\n"));
}

// ---------- HMAC ----------
// Primera línea: la clave. El resto: el mensaje.
export async function hmacCalcular(texto) {
  const salto = texto.indexOf("\n");
  if (salto < 1) return mal("Primera línea: la clave. Siguientes líneas: el mensaje.");
  const enc = new TextEncoder();
  const clave = await crypto.subtle.importKey("raw", enc.encode(texto.slice(0, salto)), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const firma = new Uint8Array(await crypto.subtle.sign("HMAC", clave, enc.encode(texto.slice(salto + 1))));
  return bien(`HMAC-SHA256:\n${[...firma].map((b) => b.toString(16).padStart(2, "0")).join("")}`);
}

// ---------- Diferencias entre dos textos ----------
// Los dos textos se separan con una línea que solo tenga ---
export function diferencias(texto) {
  const partes = texto.split(/^---$/m);
  if (partes.length !== 2) return mal("Escribe el texto original, una línea con ---, y el texto nuevo.");
  const [a, b] = partes.map((p) => p.replace(/^\n|\n$/g, "").split("\n"));
  if (a.length > 400 || b.length > 400) return mal("Máximo 400 líneas por texto.");
  const T = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) T[i][j] = a[i] === b[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
  const sal = [];
  let i = 0, j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) { sal.push(`  ${a[i]}`); i++; j++; }
    else if (j < b.length && (i === a.length || T[i][j + 1] >= T[i + 1][j])) sal.push(`+ ${b[j++]}`);
    else sal.push(`- ${a[i++]}`);
  }
  const cambios = sal.filter((l) => l[0] !== " ").length;
  return bien(cambios ? sal.join("\n") : "Los dos textos son iguales.");
}

// ---------- Catálogo para la interfaz ----------
export const HERRAMIENTAS = {
  JSON: { entrada: true, acciones: [["Formatear", jsonFormatear], ["Minificar", jsonMinificar]] },
  JWT: { entrada: true, acciones: [["Decodificar", jwtDecodificar]] },
  Base64: { entrada: true, acciones: [["Codificar", base64Codificar], ["Decodificar", base64Decodificar]] },
  URL: { entrada: true, acciones: [["Codificar", urlCodificar], ["Decodificar", urlDecodificar], ["Partes", urlPartes]] },
  Fecha: { entrada: true, acciones: [["Convertir", fechaConvertir], ["Ahora", fechaAhora]] },
  UUID: { entrada: false, acciones: [["Generar", uuidGenerar]] },
  Hash: { entrada: true, acciones: [["Calcular", hashes]] },
  HMAC: { entrada: true, acciones: [["HMAC-SHA256", hmacCalcular]] },
  Contraseña: { entrada: true, acciones: [["Generar 20", () => contrasenaGenerar(20)], ["Generar 32", () => contrasenaGenerar(32)], ["Sin símbolos", () => contrasenaGenerar(20, { simbolos: false })], ["Medir la de arriba", contrasenaFuerza]] },
  Regex: { entrada: true, acciones: [["Probar", regexProbar]] },
  Color: { entrada: true, acciones: [["Convertir", colorConvertir]] },
  Hex: { entrada: true, acciones: [["A hex", hexCodificar], ["De hex", hexDecodificar]] },
  HTML: { entrada: true, acciones: [["Escapar", htmlEscapar], ["Desescapar", htmlDesescapar]] },
  Mayúsculas: { entrada: true, acciones: [["Convertir", casosConvertir]] },
  Diferencias: { entrada: true, acciones: [["Comparar", diferencias]] },
  Cron: { entrada: true, acciones: [["Explicar", (t) => cronExplicar(t)]] },
  chmod: { entrada: true, acciones: [["Convertir", chmodConvertir]] },
  "IP / CIDR": { entrada: true, acciones: [["Calcular", cidrCalcular]] },
  Bases: { entrada: true, acciones: [["Convertir", basesConvertir]] },
  Líneas: { entrada: true, acciones: [["Ordenar", lineasOrdenar], ["Únicas", lineasUnicas], ["Invertir", lineasInvertir], ["Contar", lineasContar]] },
};
