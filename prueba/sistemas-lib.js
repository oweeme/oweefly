// Herramientas para sistemas y red. Funciones puras: { ok, salida } o { ok:false, error }.
const bien = (salida) => ({ ok: true, salida });
const mal = (error) => ({ ok: false, error });

// ---------- chmod: octal <-> simbólico ----------
const RWX = ["---", "--x", "-w-", "-wx", "r--", "r-x", "rw-", "rwx"];
export function chmodConvertir(texto) {
  const t = texto.trim();
  if (/^[0-7]{3,4}$/.test(t)) {
    const d = t.slice(-3);
    const sim = [...d].map((n) => RWX[+n]).join("");
    const esp = t.length === 4 ? +t[0] : 0;
    const extra = [esp & 4 ? "setuid" : "", esp & 2 ? "setgid" : "", esp & 1 ? "sticky" : ""].filter(Boolean).join(", ");
    return bien(`${sim}${extra ? `  (${extra})` : ""}\nPropietario: ${RWX[+d[0]]}\nGrupo:       ${RWX[+d[1]]}\nOtros:       ${RWX[+d[2]]}`);
  }
  const s = /^[-d]?([r-][w-][x-]){3}$/.exec(t) ? t.slice(-9) : null;
  if (!s) return mal("Usa un número (755, 0644) o permisos como rwxr-xr-x.");
  const oct = [0, 3, 6].map((k) => [...s.slice(k, k + 3)].reduce((a, c, i) => a + (c === "-" ? 0 : [4, 2, 1][i]), 0)).join("");
  return bien(`${oct}\nchmod ${oct} archivo`);
}

// ---------- CIDR IPv4 ----------
const aIp = (n) => [24, 16, 8, 0].map((s) => (n >>> s) & 255).join(".");
export function cidrCalcular(texto) {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\/(\d{1,2})$/.exec(texto.trim());
  if (!m || m.slice(1, 5).some((o) => +o > 255) || +m[5] > 32) return mal("Usa el formato 192.168.1.10/24.");
  const ip = m.slice(1, 5).reduce((a, o) => ((a << 8) | +o) >>> 0, 0);
  const bits = +m[5];
  const mascara = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0;
  const red = (ip & mascara) >>> 0;
  const difusion = (red | ~mascara) >>> 0;
  const hosts = bits >= 31 ? 2 ** (32 - bits) : 2 ** (32 - bits) - 2;
  const privada = (ip >>> 24 === 10) || (ip >>> 20 === 0xac1) || (ip >>> 16 === 0xc0a8);
  return bien([
    `Red:          ${aIp(red)}/${bits}`, `Máscara:      ${aIp(mascara)}`, `Wildcard:     ${aIp(~mascara >>> 0)}`,
    `Difusión:     ${aIp(difusion)}`, `Primer host:  ${bits >= 31 ? aIp(red) : aIp(red + 1)}`, `Último host:  ${bits >= 31 ? aIp(difusion) : aIp(difusion - 1)}`,
    `Hosts útiles: ${hosts.toLocaleString("es")}`, `Privada (RFC 1918): ${privada ? "sí" : "no"}`,
  ].join("\n"));
}

// ---------- Bases numéricas ----------
export function basesConvertir(texto) {
  const t = texto.trim().replace(/_/g, "").toLowerCase();
  if (!/^(0x[0-9a-f]+|0b[01]+|0o[0-7]+|\d+)$/.test(t)) return mal("Escribe un entero: 255, 0xff, 0b1010 o 0o17.");
  const n = BigInt(t);
  return bien(`Decimal: ${n}\nHex:     0x${n.toString(16)}\nBinario: 0b${n.toString(2)}\nOctal:   0o${n.toString(8)}`);
}

// ---------- Líneas de texto ----------
const lineas = (t) => t.replace(/\n$/, "").split("\n");
export const lineasOrdenar = (t) => bien(lineas(t).sort((a, b) => a.localeCompare(b, "es", { numeric: true })).join("\n"));
export const lineasUnicas = (t) => bien([...new Set(lineas(t))].join("\n"));
export const lineasInvertir = (t) => bien(lineas(t).reverse().join("\n"));
export function lineasContar(t) {
  const l = lineas(t);
  return bien(`Líneas: ${l.length}\nÚnicas: ${new Set(l).size}\nPalabras: ${(t.match(/\S+/g) ?? []).length}\nCaracteres: ${[...t].length}\nBytes (UTF-8): ${new TextEncoder().encode(t).length}`);
}

// ---------- Cron ----------
const LIMITES = [[0, 59], [0, 23], [1, 31], [1, 12], [0, 6]];
const NOMBRES = ["minuto", "hora", "día del mes", "mes", "día de la semana"];
function campoCron(texto, [min, max], i) {
  const set = new Set();
  for (const parte of texto.split(",")) {
    const m = /^(\*|\d+|\d+-\d+)(?:\/(\d+))?$/.exec(parte);
    if (!m) throw new Error(`Campo «${NOMBRES[i]}» no válido: ${parte}`);
    const paso = m[2] ? +m[2] : 1;
    if (paso < 1) throw new Error(`Paso no válido en «${NOMBRES[i]}».`);
    let [a, b] = m[1] === "*" ? [min, max] : m[1].includes("-") ? m[1].split("-").map(Number) : m[2] ? [+m[1], max] : [+m[1], +m[1]];
    if (i === 4) { if (a === 7) a = 0; if (b === 7 && a !== 0) b = 6; }
    if (a < min || b > max || a > b) throw new Error(`Valor fuera de rango en «${NOMBRES[i]}» (${min}-${max}).`);
    for (let v = a; v <= b; v += paso) set.add(v);
  }
  return set;
}
export function cronExplicar(texto, desde = new Date()) {
  const campos = texto.trim().split(/\s+/);
  if (campos.length !== 5) return mal("Escribe 5 campos: minuto hora día-mes mes día-semana.");
  let c;
  try { c = campos.map((f, i) => campoCron(f, LIMITES[i], i)); } catch (e) { return mal(e.message); }
  const diaLibre = campos[2] === "*", semLibre = campos[4] === "*";
  const proximas = [];
  const t = new Date(desde); t.setSeconds(0, 0); t.setMinutes(t.getMinutes() + 1);
  for (let k = 0; k < 527040 && proximas.length < 5; k++, t.setMinutes(t.getMinutes() + 1)) {
    const dia = c[2].has(t.getDate()), sem = c[4].has(t.getDay());
    const okDia = diaLibre && semLibre ? true : diaLibre ? sem : semLibre ? dia : dia || sem; // regla de cron: si ambos están, basta uno
    if (c[3].has(t.getMonth() + 1) && okDia && c[1].has(t.getHours()) && c[0].has(t.getMinutes())) proximas.push(new Date(t));
  }
  const f = (d) => d.toLocaleString("es", { weekday: "short", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
  return bien(`Próximas ejecuciones:\n${proximas.length ? proximas.map(f).join("\n") : "Ninguna en el próximo año."}`);
}

// ---------- Cabeceras de seguridad HTTP ----------
// cabeceras: objeto con nombres en minúscula. Devuelve una nota (A-F) y una fila por comprobación.
export function evaluarCabeceras(h, https = true) {
  const filas = [];
  const fila = (nombre, estado, detalle, peso) => filas.push({ nombre, estado, detalle, peso });
  const hsts = h["strict-transport-security"];
  if (!https) fila("HTTPS", "falta", "La página no usa HTTPS.", 25);
  else if (!hsts) fila("Strict-Transport-Security", "falta", "Sin HSTS: el navegador no fuerza HTTPS.", 15);
  else { const edad = +(/max-age=(\d+)/i.exec(hsts)?.[1] ?? 0); edad >= 15552000 ? fila("Strict-Transport-Security", "ok", hsts, 15) : fila("Strict-Transport-Security", "aviso", `max-age bajo (${edad} s); se recomiendan 6 meses o más.`, 15); }
  const csp = h["content-security-policy"];
  if (!csp) fila("Content-Security-Policy", "falta", "Sin CSP: no hay defensa extra contra XSS.", 25);
  else if (/unsafe-inline|unsafe-eval|script-src[^;]*\*/.test(csp)) fila("Content-Security-Policy", "aviso", "Permite 'unsafe-inline', 'unsafe-eval' o comodines en scripts.", 25);
  else fila("Content-Security-Policy", "ok", csp.length > 120 ? `${csp.slice(0, 120)}…` : csp, 25);
  const marco = h["x-frame-options"] || (csp && /frame-ancestors/.test(csp) ? "frame-ancestors" : "");
  marco ? fila("Protección contra clickjacking", "ok", marco, 10) : fila("Protección contra clickjacking", "falta", "Ni X-Frame-Options ni frame-ancestors: la página se puede incrustar.", 10);
  /nosniff/i.test(h["x-content-type-options"] ?? "") ? fila("X-Content-Type-Options", "ok", "nosniff", 10) : fila("X-Content-Type-Options", "falta", "Falta «nosniff».", 10);
  h["referrer-policy"] ? fila("Referrer-Policy", "ok", h["referrer-policy"], 5) : fila("Referrer-Policy", "falta", "Sin política: se envía el referer completo en algunos casos.", 5);
  h["permissions-policy"] ? fila("Permissions-Policy", "ok", "definida", 5) : fila("Permissions-Policy", "falta", "No limita cámara, micrófono, geolocalización, etc.", 5);
  h["cross-origin-opener-policy"] ? fila("Cross-Origin-Opener-Policy", "ok", h["cross-origin-opener-policy"], 5) : fila("Cross-Origin-Opener-Policy", "falta", "No aísla la ventana frente a otras páginas.", 5);
  for (const n of ["server", "x-powered-by"]) if (h[n] && /\d/.test(h[n])) fila(`Fuga de información (${n})`, "aviso", `Revela la versión: ${h[n]}`, 5);
  const perdido = filas.reduce((a, f) => a + (f.estado === "ok" ? 0 : f.estado === "aviso" ? f.peso / 2 : f.peso), 0);
  const puntos = Math.max(0, 100 - perdido);
  return { nota: puntos >= 90 ? "A" : puntos >= 75 ? "B" : puntos >= 60 ? "C" : puntos >= 40 ? "D" : "F", puntos: Math.round(puntos), filas };
}

// Cookies: sin mostrar valores (son secretos). Señala las que les faltan protecciones.
export function evaluarCookies(cookies, https = true) {
  return cookies.map((c) => {
    const problemas = [];
    if (!c.secure && https) problemas.push("sin Secure");
    if (!c.httpOnly) problemas.push("accesible desde JavaScript");
    if (c.sameSite === "no_restriction") problemas.push("SameSite=None");
    if (c.sameSite === "unspecified") problemas.push("sin SameSite");
    const caduca = c.session ? "sesión" : new Date(c.expirationDate * 1000).toLocaleDateString("es");
    return { nombre: c.name, dominio: c.domain, caduca, problemas };
  });
}
