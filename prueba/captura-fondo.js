// Captura de pantalla con el depurador: permite la página completa, no solo lo visible.
// Mientras dura (menos de un segundo) el navegador muestra su aviso de "depurando".
import { areaCaptura, capturable } from "./captura-lib.js";

const comando = (destino, metodo, params) => chrome.debugger.sendCommand(destino, metodo, params);

async function capturar(tabId, completa) {
  const tab = await chrome.tabs.get(tabId);
  if (!capturable(tab.url)) return { ok: false, error: "Solo se pueden capturar páginas web (http o https)." };
  const destino = { tabId };
  try {
    await chrome.debugger.attach(destino, "1.3");
  } catch {
    return { ok: false, error: "No se pudo capturar: otra herramienta (como las de desarrollo) está usando esta pestaña." };
  }
  try {
    const { cssContentSize } = await comando(destino, "Page.getLayoutMetrics");
    const area = areaCaptura(cssContentSize, completa);
    const { recortada, ...clip } = area;
    const r = await comando(destino, "Page.captureScreenshot", completa
      ? { format: "png", captureBeyondViewport: true, clip }
      : { format: "png" });
    return { ok: true, datos: `data:image/png;base64,${r.data}`, url: tab.url, recortada };
  } catch (e) {
    return { ok: false, error: `No se pudo capturar: ${e?.message ?? e}` };
  } finally {
    await chrome.debugger.detach(destino).catch(() => {});
  }
}

chrome.runtime.onMessage.addListener((m, remitente, responder) => {
  if (remitente.id !== chrome.runtime.id || m?.tipo !== "captura") return false;
  capturar(m.tabId, Boolean(m.completa)).then(responder);
  return true;
});
