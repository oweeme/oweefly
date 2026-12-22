import { extraerArticulo } from "./leer-lib.js";

const $ = (id) => document.getElementById(id);
const error = (t) => { $("leer-error").hidden = !t; $("leer-error").textContent = t ?? ""; };

// El texto se extrae en la propia página y se muestra en una pestaña de oweefly; el permiso se pide solo para ese sitio.
$("leer-abrir").onclick = async () => {
  error();
  try {
    const [tab] = await chrome.tabs.query({ active: true, windowId: (await chrome.windows.getCurrent()).id });
    if (!/^https?:\/\//.test(tab?.url ?? "")) throw new Error("Abre una página web (http o https) en la pestaña activa.");
    const pedido = { origins: [`${new URL(tab.url).origin}/*`] };
    if (!(await chrome.permissions.contains(pedido)) && !(await chrome.permissions.request(pedido))) throw new Error("Sin permiso para ese sitio.");
    const [r] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: extraerArticulo });
    const articulo = r?.result;
    if (!articulo?.parrafos?.length) throw new Error("No encontré texto que leer en esta página.");
    await chrome.storage.session.set({ lectura: articulo });
    await chrome.tabs.create({ url: chrome.runtime.getURL("lector.html") });
  } catch (e) { error(e.message); }
};
