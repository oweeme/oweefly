// Aviso de versión nueva de oweefly: compara la versión instalada con la última publicada en GitHub.
export const API = "https://api.github.com/repos/oweeme/oweefly/releases/latest";

/** "v0.9.10" → [0, 9, 10]; null si no parece una versión. */
export function partes(v) {
  const m = /^v?(\d+)\.(\d+)\.(\d+)/.exec(String(v ?? "").trim());
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

/** ¿La versión `ultima` es más nueva que `actual`? */
export function esMasNueva(actual, ultima) {
  const a = partes(actual), u = partes(ultima);
  if (!a || !u) return false;
  for (let i = 0; i < 3; i++) if (u[i] !== a[i]) return u[i] > a[i];
  return false;
}

/** Saca {version, url} de la respuesta de GitHub; null si no sirve (borradores y preversiones se ignoran). */
export function leerRelease(r) {
  if (!r || r.draft || r.prerelease || !partes(r.tag_name)) return null;
  const url = typeof r.html_url === "string" && r.html_url.startsWith("https://github.com/oweeme/oweefly/") ? r.html_url : null;
  return url ? { version: r.tag_name.replace(/^v/, ""), url } : null;
}
