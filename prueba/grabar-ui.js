const $ = (id) => document.getElementById(id);
const mostrarError = (t) => { $("grabar-error").hidden = !t; $("grabar-error").textContent = t ?? ""; };

$("abrir-grabador").onclick = () => chrome.tabs.create({ url: chrome.runtime.getURL("grabador.html") });

// ----- modo presentación -----
async function pintar() {
  const { presentando } = await chrome.storage.session.get("presentando");
  $("modo-presentacion").setAttribute("aria-pressed", String(presentando === true));
  $("modo-presentacion").textContent = presentando ? "Quitar modo presentación" : "Activar modo presentación";
  $("pres-herramientas").hidden = presentando !== true;
  if (presentando) pedirEstado();
}

async function pestanaActiva() {
  const [t] = await chrome.tabs.query({ active: true, windowId: (await chrome.windows.getCurrent()).id });
  return t;
}
function pintarEstado(e) {
  const estado = e ?? { herramienta: "puntero", proteger: true, barra: false };
  document.querySelectorAll("[data-herr]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.herr === estado.herramienta)));
  $("pres-proteger").setAttribute("aria-pressed", String(estado.proteger));
  $("pres-barra").setAttribute("aria-pressed", String(estado.barra));
}
// Envía una orden a la página activa; si aún no tiene el modo (página protegida o recién abierta), se ignora.
async function ordenar(cmd, valor) {
  const t = await pestanaActiva();
  if (!t) return;
  try { pintarEstado(await chrome.tabs.sendMessage(t.id, { tipo: "pres-cmd", cmd, valor })); }
  catch { pintarEstado(null); }
}
const pedirEstado = () => ordenar("estado");

document.querySelectorAll("[data-herr]").forEach((b) => (b.onclick = () => ordenar("herramienta", b.dataset.herr)));
$("pres-limpiar").onclick = () => ordenar("limpiar");
$("pres-proteger").onclick = () => ordenar("proteger");
$("pres-barra").onclick = () => ordenar("barra");

chrome.runtime.onMessage.addListener((m, remitente) => {
  if (m?.tipo === "pres-estado" && remitente.tab?.active) pintarEstado(m.estado);
});
chrome.tabs.onActivated.addListener(() => setTimeout(pedirEstado, 400));
chrome.storage.onChanged.addListener((c, area) => {
  if (area !== "session") return;
  if (c.presentando) pintar();
  if (c.grabandoCamara) pintarBurbuja();
});
pintar();

// Una vez activo, sigue en todas las pestañas y páginas hasta que lo quites (botón o Alt+Shift+P).
$("modo-presentacion").onclick = async () => {
  mostrarError();
  try {
    const { presentando } = await chrome.storage.session.get("presentando");
    if (presentando) await chrome.runtime.sendMessage({ tipo: "presentacion", accion: "desactivar" });
    else {
      if (!(await chrome.permissions.request({ origins: ["<all_urls>"] }))) throw new Error("Sin permiso: el modo presentación necesita poder dibujar sobre las páginas.");
      await chrome.runtime.sendMessage({ tipo: "presentacion", accion: "activar" });
    }
  } catch (e) { mostrarError(e.message); }
  pintar();
};

// ----- burbuja de cámara en vivo -----
let iniciada = false;
const burbuja = { cx: 0.12, cy: 0.82, fraccion: 0.22 };
function pintarPunto() {
  const mapa = $("burbuja-mapa"), punto = $("burbuja-punto");
  const d = Math.max(24, Math.min(mapa.clientWidth, mapa.clientHeight) * burbuja.fraccion);
  Object.assign(punto.style, { width: `${d}px`, height: `${d}px`, left: `${burbuja.cx * 100}%`, top: `${burbuja.cy * 100}%` });
}
const enviarBurbuja = () => { pintarPunto(); chrome.runtime.sendMessage({ tipo: "burbuja", ...burbuja }).catch(() => {}); };
async function pintarBurbuja() {
  const { grabandoCamara, burbujaInicial } = await chrome.storage.session.get(["grabandoCamara", "burbujaInicial"]);
  $("burbuja-ctl").hidden = grabandoCamara !== true;
  verme(grabandoCamara === true);
  if (grabandoCamara) { if (burbujaInicial && !iniciada) Object.assign(burbuja, burbujaInicial); iniciada = true; pintarPunto(); enviarBurbuja(); } else iniciada = false;
}
const mover = (e) => {
  const r = $("burbuja-mapa").getBoundingClientRect();
  burbuja.cx = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
  burbuja.cy = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
  enviarBurbuja();
};
$("burbuja-mapa").addEventListener("pointerdown", (e) => { $("burbuja-mapa").setPointerCapture(e.pointerId); mover(e); });
$("burbuja-mapa").addEventListener("pointermove", (e) => { if (e.buttons) mover(e); });
$("burbuja-menos").onclick = () => { burbuja.fraccion = Math.max(0.1, burbuja.fraccion - 0.04); enviarBurbuja(); };
$("burbuja-mas").onclick = () => { burbuja.fraccion = Math.min(0.4, burbuja.fraccion + 0.04); enviarBurbuja(); };
pintarBurbuja();

// Vista en vivo de la cámara dentro del círculo del mapa: así te ves y compruebas dónde queda.
let camaraPanel = null;
async function verme(si) {
  const punto = $("burbuja-punto");
  if (!si) { camaraPanel?.getTracks().forEach((p) => p.stop()); camaraPanel = null; punto.replaceChildren(); return; }
  if (camaraPanel) return;
  try {
    camaraPanel = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 320 } });
    const v = Object.assign(document.createElement("video"), { srcObject: camaraPanel, muted: true, autoplay: true });
    v.setAttribute("style", "position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:50%;transform:scaleX(-1)");
    punto.replaceChildren(v);
  } catch { /* sin vista previa: el círculo sigue sirviendo para mover */ }
}

new ResizeObserver(pintarPunto).observe($("burbuja-mapa"));
