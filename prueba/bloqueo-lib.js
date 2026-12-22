// Bloqueo del panel: se guarda solo un verificador (sal + hash PBKDF2), nunca la contraseña.
const ITER = 600000;
const enc = new TextEncoder();
export const MIN_CLAVE = 6;

const aB64 = (buf) => { let s = ""; for (const b of new Uint8Array(buf)) s += String.fromCharCode(b); return btoa(s); };
const deB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function hash(texto, sal, iter) {
  const base = await crypto.subtle.importKey("raw", enc.encode(texto), "PBKDF2", false, ["deriveBits"]);
  return aB64(await crypto.subtle.deriveBits({ name: "PBKDF2", salt: sal, iterations: iter, hash: "SHA-256" }, base, 256));
}

export async function crearVerificador(texto, iter = ITER) {
  if (typeof texto !== "string" || texto.length < MIN_CLAVE) return { ok: false, error: `La contraseña necesita al menos ${MIN_CLAVE} caracteres.` };
  const sal = crypto.getRandomValues(new Uint8Array(16));
  return { ok: true, verificador: { sal: aB64(sal), iter, hash: await hash(texto, sal, iter) } };
}

export async function verificar(texto, v) {
  if (!v || typeof texto !== "string" || !v.sal || !v.hash) return false;
  const h = await hash(texto, deB64(v.sal), v.iter ?? ITER);
  if (h.length !== v.hash.length) return false;
  let d = 0;
  for (let i = 0; i < h.length; i++) d |= h.charCodeAt(i) ^ v.hash.charCodeAt(i);
  return d === 0;
}
