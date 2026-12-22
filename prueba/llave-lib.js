// Cifrado de la lista de pestañas de un espacio: contraseña -> PBKDF2 -> AES-GCM (WebCrypto).
// La contraseña nunca se guarda; solo la clave derivada vive en memoria mientras el espacio está abierto.
export const MIN_CLAVE = 6;
const ITERACIONES = 600000;
const enc = new TextEncoder();
const dec = new TextDecoder();

const aB64 = (buf) => {
  let s = "";
  for (const b of new Uint8Array(buf)) s += String.fromCharCode(b);
  return btoa(s);
};
const deB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export function validarClave(texto) {
  if (typeof texto !== "string" || texto.length < MIN_CLAVE) return { ok: false, error: `La contraseña necesita al menos ${MIN_CLAVE} caracteres.` };
  return { ok: true };
}

async function derivar(texto, sal) {
  const base = await crypto.subtle.importKey("raw", enc.encode(texto), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", salt: sal, iterations: ITERACIONES, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);
}

// Contraseña nueva: sal al azar. Devuelve la clave y la sal (en texto) para guardarla junto al bloque.
export async function claveNueva(texto) {
  const sal = crypto.getRandomValues(new Uint8Array(16));
  return { clave: await derivar(texto, sal), sal: aB64(sal) };
}

// Contraseña escrita por el usuario para un bloque ya existente.
export const claveDeBloque = (texto, bloque) => derivar(texto, deB64(bloque.sal));

export async function cifrar(clave, sal, pestanas) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const datos = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, clave, enc.encode(JSON.stringify(pestanas)));
  return { sal, iv: aB64(iv), datos: aB64(datos) };
}

// Devuelve la lista, o null si la clave no corresponde (contraseña incorrecta) o el bloque está dañado.
export async function descifrar(clave, bloque) {
  try {
    const plano = await crypto.subtle.decrypt({ name: "AES-GCM", iv: deB64(bloque.iv) }, clave, deB64(bloque.datos));
    return JSON.parse(dec.decode(plano));
  } catch {
    return null;
  }
}

export const exportarClave = async (clave) => aB64(await crypto.subtle.exportKey("raw", clave));
export const importarClave = (texto) => crypto.subtle.importKey("raw", deB64(texto), "AES-GCM", true, ["encrypt", "decrypt"]);
