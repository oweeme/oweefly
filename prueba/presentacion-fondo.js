// Modo presentación persistente: mientras esté activo se re-inyecta en cada página y pestaña que abras,
// así las herramientas siguen ahí al grabar. El permiso de "todos los sitios" solo vive mientras presentas.
const TODOS = { origins: ["<all_urls>"] };
const esWeb = (url) => /^https?:\/\//.test(url ?? "");
const activo = async () => (await chrome.storage.session.get("presentando")).presentando === true;

async function inyectar(tabId) {
  try {
    await chrome.scripting.executeScript({ target: { tabId }, func: () => { window.__oweeAsegurar = true; } });
    await chrome.scripting.executeScript({ target: { tabId }, files: ["presentacion.js"] });
  } catch { /* página protegida o cerrada */ }
}

async function activar() {
  await chrome.storage.session.set({ presentando: true });
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  if (tab && esWeb(tab.url)) await inyectar(tab.id);
}

async function desactivar() {
  await chrome.storage.session.set({ presentando: false });
  for (const t of await chrome.tabs.query({})) {
    if (esWeb(t.url)) chrome.scripting.executeScript({ target: { tabId: t.id }, func: () => window.__oweePresentacion?.() }).catch(() => {});
  }
  chrome.permissions.remove(TODOS).catch(() => {});
}

chrome.runtime.onMessage.addListener((m, _remitente, responder) => {
  if (m?.tipo !== "presentacion") return;
  const hacer = m.accion === "activar" ? activar : m.accion === "desactivar" || m.accion === "salio" ? desactivar : null;
  if (!hacer) return;
  hacer().then(() => responder({ ok: true }), (e) => responder({ ok: false, error: e.message }));
  return true;
});

chrome.tabs.onUpdated.addListener(async (id, cambios, tab) => {
  if (cambios.status === "complete" && esWeb(tab.url) && (await activo())) inyectar(id);
});
chrome.tabs.onActivated.addListener(async ({ tabId }) => {
  if (!(await activo())) return;
  const t = await chrome.tabs.get(tabId).catch(() => null);
  if (t && esWeb(t.url)) inyectar(tabId);
});

chrome.commands.onCommand.addListener(async (comando) => {
  if (comando !== "alternar-presentacion") return;
  if (await activo()) return desactivar();
  if (!(await chrome.permissions.contains(TODOS))) {
    chrome.notifications.create({ type: "basic", iconUrl: "koi-128.png", title: "oweefly", message: "Activa el modo presentación una vez desde el panel (Grabar) para dar el permiso. Después podrás usar Alt+Shift+P." });
    return;
  }
  await activar();
});

// Al abrir el navegador el modo está apagado: no se deja el permiso amplio concedido.
chrome.runtime.onStartup.addListener(() => chrome.permissions.remove(TODOS).catch(() => {}));

chrome.commands.onCommand.addListener((c) => { if (c === "mover-burbuja") chrome.runtime.sendMessage({ tipo: "burbuja-esquina" }).catch(() => {}); });
