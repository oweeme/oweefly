// Modo lectura y resumen local. Todo ocurre en el navegador: ningún texto sale a internet.

const PARADAS = new Set(("de la que el en y a los se del las un por con no una su para es al lo como más pero sus le ya o este sí porque esta entre cuando muy sin sobre también me hasta hay donde quien desde todo nos durante todos uno les ni contra otros ese eso ante ellos e esto mí antes algunos qué unos yo otro otras otra él tanto esa estos mucho quienes nada muchos cual poco ella estar estas algunas algo nosotros " +
  "the of and to in is that it for as with was on are by this be or from at an have not but they which you were their has had can all will one more about").split(" "));

const palabras = (t) => (t.toLowerCase().match(/[a-záéíóúüñ]{3,}/g) ?? []).filter((w) => !PARADAS.has(w));

export function tiempoLectura(texto) {
  const n = (String(texto).match(/\S+/g) ?? []).length;
  return { palabras: n, minutos: Math.max(1, Math.round(n / 200)) };
}

// Resumen extractivo: las frases con más palabras frecuentes, en su orden original.
export function resumir(texto, cuantas = 3) {
  const frases = (String(texto).replace(/\s+/g, " ").match(/[^.!?¿¡]+[.!?]+(?=\s|$)|[^.!?]+$/g) ?? []).map((f) => f.trim()).filter((f, i, a) => f.length >= 30 && a.indexOf(f) === i);
  if (frases.length <= cuantas) return frases;
  const frec = new Map();
  for (const w of palabras(texto)) frec.set(w, (frec.get(w) ?? 0) + 1);
  const puntos = frases.map((f, i) => {
    const ws = palabras(f);
    const suma = ws.reduce((s, w) => s + frec.get(w), 0);
    return { i, p: ws.length ? suma / Math.sqrt(ws.length) : 0 };
  });
  return puntos.sort((a, b) => b.p - a.p).slice(0, cuantas).sort((a, b) => a.i - b.i).map((x) => frases[x.i]);
}

// Se ejecuta DENTRO de la página (chrome.scripting): no puede usar nada de fuera de esta función.
export function extraerArticulo() {
  const quitar = "script,style,noscript,nav,header,footer,aside,form,iframe,svg,canvas,button,[role=navigation],[aria-hidden=true]";
  const candidatos = [...document.querySelectorAll("article, main, [role=main], .post, .content, #content, body")];
  const puntaje = (el) => [...el.querySelectorAll("p")].reduce((s, p) => s + (p.closest(quitar) ? 0 : p.textContent.trim().length), 0);
  let mejor = document.body;
  let max = -1;
  for (const c of candidatos) {
    const s = puntaje(c);
    if (s > max) { max = s; mejor = c; }
  }
  const parrafos = [...mejor.querySelectorAll("h1,h2,h3,p,li,pre,blockquote")]
    .filter((n) => !n.closest(quitar))
    .map((n) => ({ t: /^H\d$/.test(n.tagName) ? "h" : "p", x: n.textContent.replace(/\s+/g, " ").trim() }))
    .filter((n) => n.x.length > (n.t === "h" ? 2 : 40))
    .slice(0, 400);
  return { titulo: document.title, url: location.href, parrafos };
}
