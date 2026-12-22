import { elegirFormato, formatoTiempo, nombreGrabacion, TAMANOS } from "./grabador-lib.js";

const $ = (id) => document.getElementById(id);
let grabadora = null, trozos = [], flujos = [], t0 = 0, acumulado = 0, reloj = null, contexto = null, trabajador = null, generador = null, ventanaCamara = null, camaraPrevia = null, extension = "webm";

const error = (t) => { $("error").hidden = !t; $("error").textContent = t ?? ""; };
const tiempo = () => (acumulado + (grabadora?.state === "recording" ? (Date.now() - t0) / 1000 : 0));
const pintarReloj = () => ($("reloj").textContent = formatoTiempo(tiempo()));

// Burbuja flotante: una ventana redonda siempre encima (Document Picture-in-Picture). Sirve para verte y moverla a mano.
// Si se graba la pantalla completa sale en el vídeo porque es parte de la pantalla; si se graba una pestaña o ventana
// no sale ahí, y en su lugar se pega la cámara dentro del vídeo (se mueve desde el panel).
// Se abre con un clic propio porque el navegador exige un gesto reciente del usuario.
async function abrirBurbujaFlotante() {
  error();
  if (!("documentPictureInPicture" in window)) { error("Este navegador no permite la ventana flotante."); return; }
  try {
    camaraPrevia ??= await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 640 } });
    ventanaCamara?.close();
    ventanaCamara = await documentPictureInPicture.requestWindow({ width: 240, height: 240 });
    const d = ventanaCamara.document;
    d.body.setAttribute("style", "margin:0;background:#000;overflow:hidden;display:grid;place-items:center;height:100vh");
    const v = Object.assign(d.createElement("video"), { srcObject: camaraPrevia, muted: true, autoplay: true });
    v.setAttribute("style", "height:100vh;width:100vh;object-fit:cover;border-radius:50%;transform:scaleX(-1)");
    d.body.append(v);
    ventanaCamara.addEventListener("pagehide", () => { ventanaCamara = null; $("flotante").textContent = "Abrir burbuja flotante"; alternarCompuesta(true); });
    $("flotante").textContent = "Cerrar burbuja flotante";
    alternarCompuesta(false);
  } catch (e) { error(`No se pudo abrir la burbuja flotante: ${e.message}. Pulsa otra vez.`); }
}
// Si se graba la pantalla completa, la burbuja flotante ya sale en el vídeo: se quita la cámara pegada para no verla doble.
function alternarCompuesta(visible) {
  if (trabajador && pistaPantalla?.getSettings().displaySurface === "monitor") trabajador.postMessage({ ajuste: { visible } });
}
$("flotante").onclick = () => (ventanaCamara ? ventanaCamara.close() : abrirBurbujaFlotante());

// La cámara se pega dentro del propio vídeo (en un Worker), así sale al grabar una pestaña, una ventana o toda la pantalla.
async function conCamara(pantalla) {
  if (!("MediaStreamTrackProcessor" in window && "MediaStreamTrackGenerator" in window)) throw new Error("este navegador no puede mezclar la cámara con el vídeo");
  const camara = camaraPrevia ?? (await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 640 } }));
  if (!flujos.includes(camara)) flujos.push(camara);
  const pp = new MediaStreamTrackProcessor({ track: pantalla.getVideoTracks()[0] });
  const pc = new MediaStreamTrackProcessor({ track: camara.getVideoTracks()[0] });
  generador = new MediaStreamTrackGenerator({ kind: "video" });
  trabajador = new Worker(new URL("compositor.js", import.meta.url), { type: "module" });
  trabajador.postMessage({ pantalla: pp.readable, camara: pc.readable, salida: generador.writable, esquina: $("esquina").value, fraccion: TAMANOS[$("tamano").value] }, [pp.readable, pc.readable, generador.writable]);
  return generador;
}

let pistaPantalla = null;
async function obtenerFlujo() {
  const pantalla = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: $("audio-sistema").checked });
  flujos = [pantalla];
  pistaPantalla = pantalla.getVideoTracks()[0];
  let video = pistaPantalla;
  if ($("camara").checked) {
    const superficie = pistaPantalla.getSettings().displaySurface; // "monitor" = pantalla completa
    // Con la pantalla completa y la burbuja flotante abierta, la ventana flotante ya sale en el vídeo: no se duplica.
    if (superficie === "monitor" && ventanaCamara) video = pistaPantalla;
    else try { video = await conCamara(pantalla); } catch (e) { error(`No se pudo usar la cámara: se graba sin ella. (${e.message})`); }
  }
  let audio = pantalla.getAudioTracks();
  if ($("microfono").checked) {
    try {
      const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
      flujos.push(mic);
      // Se mezclan el sonido de la pantalla y el micrófono en una sola pista.
      contexto = new AudioContext();
      const destino = contexto.createMediaStreamDestination();
      // Un limitador suave evita que la suma de voz y sonido del sistema sature (se veía el pico a 0 dB).
      const limitador = contexto.createDynamicsCompressor();
      limitador.connect(destino);
      for (const f of [pantalla, mic]) if (f.getAudioTracks().length) contexto.createMediaStreamSource(f).connect(limitador);
      flujos.push(destino.stream);
      audio = destino.stream.getAudioTracks();
    } catch { error("No se pudo usar el micrófono: se graba sin él."); }
  }
  return new MediaStream([video, ...audio]);
}

// Libera de verdad la pantalla, el micrófono y la cámara: así desaparece el indicador de micrófono en uso.
function terminar(flujo) {
  clearInterval(reloj);
  for (const f of [...flujos, flujo].filter(Boolean)) f.getTracks().forEach((p) => p.stop());
  contexto?.close(); contexto = null; flujos = [];
  trabajador?.terminate(); trabajador = null; generador?.stop(); generador = null;
  ventanaCamara?.close(); ventanaCamara = null; camaraPrevia?.getTracks().forEach((p) => p.stop()); camaraPrevia = null;
  grabadora = null;
  chrome.storage.session.set({ grabandoCamara: false });
  $("punto").classList.remove("grabando");
  for (const id of ["pausar", "detener"]) $(id).hidden = true;
  $("iniciar").hidden = false;
}

async function guardar(blob, tipo) {
  const url = URL.createObjectURL(blob);
  $("vista").src = url; $("vista").hidden = false;
  try {
    const nombre = nombreGrabacion(new Date(), extension);
    await chrome.downloads.download({ url, filename: `oweefly/${nombre}`, conflictAction: "uniquify", saveAs: false });
    $("estado").textContent = `Guardada en Descargas/oweefly: ${nombre} (${(blob.size / 1048576).toFixed(1)} MB)`;
  } catch { $("estado").textContent = "No se pudo guardar el archivo: usa el menú del vídeo para descargarlo."; }
}

$("iniciar").onclick = async () => {
  error();
  let flujo;
  try { flujo = await obtenerFlujo(); } catch (e) { terminar(); error(e.name === "NotAllowedError" ? "No elegiste ninguna pantalla." : `No se pudo empezar: ${e.message}`); return; }
  const { mime, ext } = elegirFormato((f) => MediaRecorder.isTypeSupported(f), $("formato").value);
  extension = ext;
  trozos = []; acumulado = 0;
  const g = new MediaRecorder(flujo, { ...(mime ? { mimeType: mime } : {}), videoBitsPerSecond: 4_000_000, videoKeyFrameIntervalDuration: 2000 });
  grabadora = g;
  g.ondataavailable = (e) => e.data.size && trozos.push(e.data);
  g.onstop = () => { terminar(flujo); guardar(new Blob(trozos, { type: g.mimeType || "video/webm" })); };
  // Si la persona pulsa «Dejar de compartir» en la barra del navegador, también se guarda.
  pistaPantalla.addEventListener("ended", () => g.state !== "inactive" && g.stop());
  g.start(1000);
  const e = $("esquina").value;
  chrome.storage.session.set({ burbujaInicial: { cx: e.endsWith("derecha") ? 0.86 : 0.14, cy: e.startsWith("arriba") ? 0.18 : 0.82, fraccion: TAMANOS[$("tamano").value] }, grabandoCamara: Boolean(trabajador) });
  t0 = Date.now();
  reloj = setInterval(pintarReloj, 500);
  $("vista").hidden = true; $("iniciar").hidden = true; $("pausar").hidden = $("detener").hidden = false;
  $("punto").classList.add("grabando"); $("estado").textContent = "Grabando…";
};
$("pausar").onclick = () => {
  if (grabadora.state === "recording") { acumulado += (Date.now() - t0) / 1000; grabadora.pause(); $("pausar").textContent = "Reanudar"; $("punto").classList.remove("grabando"); }
  else { t0 = Date.now(); grabadora.resume(); $("pausar").textContent = "Pausar"; $("punto").classList.add("grabando"); }
};
$("detener").onclick = () => { if (grabadora.state === "paused") grabadora.resume(); grabadora.stop(); };
// El panel mueve y cambia de tamaño la burbuja mientras se graba.
chrome.runtime.onMessage.addListener((m) => { if (m?.tipo === "burbuja" && trabajador) trabajador.postMessage({ ajuste: { cx: m.cx, cy: m.cy, fraccion: m.fraccion } }); });
// Alt+Shift+M (con el navegador enfocado) lleva la burbuja a la esquina siguiente.
const ESQ = [[0.14, 0.82], [0.86, 0.82], [0.86, 0.18], [0.14, 0.18]];
let iEsq = 0;
chrome.runtime.onMessage.addListener((m) => {
  if (m?.tipo !== "burbuja-esquina" || !trabajador) return;
  iEsq = (iEsq + 1) % ESQ.length;
  chrome.runtime.sendMessage({ tipo: "burbuja", cx: ESQ[iEsq][0], cy: ESQ[iEsq][1], fraccion: TAMANOS[$("tamano").value] }).catch(() => {});
  trabajador.postMessage({ ajuste: { cx: ESQ[iEsq][0], cy: ESQ[iEsq][1] } });
});
// Si cierran la pestaña, también se sueltan micrófono y cámara.
addEventListener("pagehide", () => terminar());
