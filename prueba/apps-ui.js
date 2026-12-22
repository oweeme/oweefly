// Apps: accesos que se abren en su propia ventana (los mensajeros no se pueden incrustar en el panel).
const $ = (id) => document.getElementById(id);
const PREDETERMINADAS = [
  { nombre: "WhatsApp", url: "https://web.whatsapp.com/" },
  { nombre: "Messenger", url: "https://www.messenger.com/" },
];

const leer = async () => (await chrome.storage.local.get("apps")).apps ?? PREDETERMINADAS;
const guardar = (apps) => chrome.storage.local.set({ apps });
const icono = (url) => `chrome-extension://${chrome.runtime.id}/_favicon/?pageUrl=${encodeURIComponent(url)}&size=32`;

function abrir(app) {
  return chrome.windows.create({ url: app.url, type: "popup", width: 1000, height: 760, focused: true });
}

async function pintar() {
  const apps = await leer();
  $("lista-apps").replaceChildren(...apps.map((app, i) => {
    const fila = document.createElement("li");
    const ir = Object.assign(document.createElement("button"), { type: "button", title: app.url });
    ir.setAttribute("aria-label", `Abrir ${app.nombre}`);
    const img = Object.assign(document.createElement("img"), { src: icono(app.url), alt: "" });
    ir.append(img, app.nombre);
    ir.onclick = () => abrir(app);
    const quitar = Object.assign(document.createElement("button"), { type: "button", textContent: "Quitar", className: "quitar" });
    quitar.setAttribute("aria-label", `Quitar ${app.nombre}`);
    quitar.onclick = async () => guardar((await leer()).filter((_, j) => j !== i));
    fila.append(ir, quitar);
    return fila;
  }));
}

$("nueva-app").addEventListener("submit", async (e) => {
  e.preventDefault();
  let url;
  try { url = new URL($("app-url").value.trim()); } catch { url = null; }
  const error = $("apps-error");
  error.hidden = Boolean(url && url.protocol === "https:");
  if (!url || url.protocol !== "https:") { error.textContent = "Usa una dirección que empiece por https://"; return; }
  await guardar([...(await leer()), { nombre: $("app-nombre").value.trim(), url: url.href }]);
  $("app-nombre").value = $("app-url").value = "";
});

chrome.storage.onChanged.addListener((_c, area) => { if (area === "local") pintar(); });
pintar();
