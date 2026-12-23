// Una vez al día pregunta a GitHub si hay una versión nueva de oweefly y la guarda para avisar en el panel.
// Es lo único que oweefly consulta por su cuenta; se apaga en Ajustes («Avisar de versiones nuevas»).
import { API, esMasNueva, leerRelease } from "./novedades-lib.js";

async function buscarNovedad() {
  const { avisarNovedades = true } = await chrome.storage.local.get("avisarNovedades");
  if (!avisarNovedades) return chrome.storage.local.remove("novedad");
  try {
    const r = await fetch(API, { headers: { Accept: "application/vnd.github+json" }, cache: "no-store" });
    if (!r.ok) return;
    const nueva = leerRelease(await r.json());
    const actual = chrome.runtime.getManifest().version;
    if (nueva && esMasNueva(actual, nueva.version)) {
      const { novedad } = await chrome.storage.local.get("novedad");
      await chrome.storage.local.set({ novedad: nueva });
      if (novedad?.version !== nueva.version) {
        chrome.notifications.create("novedad", {
          type: "basic", iconUrl: "koi-128.png", title: "oweefly",
          message: `Hay una versión nueva: ${nueva.version}. Ábrela desde el panel > Ajustes.`,
        });
      }
    } else {
      await chrome.storage.local.remove("novedad");
    }
  } catch { /* sin internet: se intenta otro día */ }
}

chrome.alarms.get("novedades").then((a) => { if (!a) chrome.alarms.create("novedades", { delayInMinutes: 1, periodInMinutes: 24 * 60 }); });
chrome.alarms.onAlarm.addListener((a) => { if (a.name === "novedades") buscarNovedad(); });
chrome.storage.onChanged.addListener((c) => { if (c.avisarNovedades) buscarNovedad(); });
