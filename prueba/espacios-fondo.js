// Espacios: cada espacio es un grupo de pestañas con nombre y color dentro de la misma ventana.
// Solo el espacio activo está desplegado; los demás se pliegan. Se pueden dormir (cerrar sus pestañas
// guardándolas) y despertar después. Todo queda en este equipo.
import { cifrar, claveDeBloque, claveNueva, descifrar, exportarClave, importarClave, validarClave } from "./llave-lib.js";
import { COLORES, COLOR_GRUPO, espacioPorGrupo, nombreLibre, nuevoEspacio, pestanasGuardables, validarNombre } from "./espacios-lib.js";

// Todas las escrituras pasan por una cola, para que dos eventos seguidos no se pisen.
let cola = Promise.resolve();
function serializar(tarea) {
  const resultado = cola.then(tarea);
  cola = resultado.catch(() => {});
  return resultado;
}

const leerEspacios = async () => (await chrome.storage.local.get("espacios")).espacios ?? [];
const guardarEspacios = (espacios) => chrome.storage.local.set({ espacios });
// vinculos: { idDelGrupo: idDelEspacio }. En memoria: los grupos cambian de id al reiniciar.
const leerVinculos = async () => (await chrome.storage.session.get("vinculos")).vinculos ?? {};
const guardarVinculos = (vinculos) => chrome.storage.session.set({ vinculos });

const grupoDe = (vinculos, id) => Object.keys(vinculos).find((g) => vinculos[g] === id);

// Claves de los espacios con llave que están abiertos: solo en memoria, se pierden al cerrar el navegador.
const leerClaves = async () => (await chrome.storage.session.get("claves")).claves ?? {};
async function claveDe(id) {
  const t = (await leerClaves())[id];
  return t ? importarClave(t) : null;
}
async function recordarClave(id, clave) {
  const claves = await leerClaves();
  claves[id] = await exportarClave(clave);
  await chrome.storage.session.set({ claves });
}
async function olvidarClave(id) {
  const claves = await leerClaves();
  delete claves[id];
  await chrome.storage.session.set({ claves });
}

// Borra del historial las direcciones del espacio (solo esas, una por una).
const borrarHistorial = (pestanas) => Promise.all(pestanas.map((p) => chrome.history.deleteUrl({ url: p.url }).catch(() => {})));

async function ventanaNormal(windowId) {
  if (windowId != null) {
    try { return (await chrome.windows.get(windowId)).id; } catch { /* ya no existe */ }
  }
  const w = (await chrome.windows.getAll({ windowTypes: ["normal"] }));
  return (w.find((x) => x.focused) ?? w[0] ?? (await chrome.windows.create({}))).id;
}

// ---------- Insignia: la inicial del espacio sobre el icono de oweefly ----------
chrome.action.setBadgeTextColor({ color: "#252223" });

async function insignia(tab) {
  if (tab?.id == null) return;
  const id = (await leerVinculos())[tab.groupId];
  const espacio = id && (await leerEspacios()).find((e) => e.id === id);
  await chrome.action.setBadgeText({ tabId: tab.id, text: espacio ? [...espacio.nombre][0].toUpperCase() : "" });
  if (espacio) await chrome.action.setBadgeBackgroundColor({ tabId: tab.id, color: COLORES[espacio.color] });
}

async function insigniaGrupo(groupId) {
  for (const tab of await chrome.tabs.query({ groupId })) await insignia(tab);
}

// ---------- Guardar las pestañas de cada espacio abierto ----------
const pendientes = new Map();
function programarGuardado(groupId) {
  if (groupId == null || groupId < 0) return;
  clearTimeout(pendientes.get(groupId));
  pendientes.set(groupId, setTimeout(() => serializar(() => guardarGrupo(groupId)).catch(() => {}), 800));
}
async function programarTodos() {
  for (const g of Object.keys(await leerVinculos())) programarGuardado(Number(g));
}

async function guardarGrupo(groupId) {
  pendientes.delete(groupId);
  const id = (await leerVinculos())[groupId];
  if (!id) return;
  const tabs = await chrome.tabs.query({ groupId }).catch(() => []);
  if (!tabs.length) return; // el grupo ya no existe: se conserva la última copia
  const espacios = await leerEspacios();
  const espacio = espacios.find((e) => e.id === id);
  if (!espacio) return;
  const lista = pestanasGuardables(tabs);
  if (espacio.bloqueo) {
    const clave = await claveDe(id);
    if (!clave) return; // sin la clave no se puede guardar: se conserva la última copia cifrada
    espacio.bloqueo = await cifrar(clave, espacio.bloqueo.sal, lista);
    espacio.cantidad = lista.length;
  } else {
    espacio.pestanas = lista;
  }
  await guardarEspacios(espacios);
}

chrome.tabs.onCreated.addListener((tab) => { programarTodos(); insignia(tab); });
chrome.tabs.onMoved.addListener(() => programarTodos());
chrome.tabs.onAttached.addListener(() => programarTodos());
chrome.tabs.onDetached.addListener(() => programarTodos());
chrome.tabs.onActivated.addListener((info) => chrome.tabs.get(info.tabId).then(insignia).catch(() => {}));
chrome.tabs.onUpdated.addListener((_id, cambio, tab) => {
  if (cambio.groupId !== undefined) { programarTodos(); insignia(tab); }
  if (cambio.url || cambio.title || cambio.status === "complete") programarGuardado(tab.groupId);
  if (cambio.status) insignia(tab);
});
// Al cerrar una ventana, Chromium avisa pestaña por pestaña: eso NO se guarda, o el espacio se vaciaría.
chrome.tabs.onRemoved.addListener((_id, info) => { if (!info.isWindowClosing) programarTodos(); });

// Cuando desaparece un grupo (se cerraron todas sus pestañas) el espacio queda dormido.
chrome.tabGroups.onRemoved.addListener((grupo) =>
  serializar(async () => {
    const vinculos = await leerVinculos();
    const id = vinculos[grupo.id];
    if (id == null) return;
    delete vinculos[grupo.id];
    await guardarVinculos(vinculos);
    await cerrarConLlave(id);
  }),
);

// Al dormirse un espacio con llave: se borra su rastro del historial y se olvida la clave.
async function cerrarConLlave(id) {
  const espacio = (await leerEspacios()).find((e) => e.id === id);
  if (!espacio?.bloqueo) return;
  const clave = await claveDe(id);
  if (clave) await borrarHistorial((await descifrar(clave, espacio.bloqueo)) ?? []);
  await olvidarClave(id);
}

// ---------- Acciones ----------
async function vincular(groupId, id) {
  const vinculos = await leerVinculos();
  for (const g of Object.keys(vinculos)) if (vinculos[g] === id) delete vinculos[g];
  vinculos[groupId] = id;
  await guardarVinculos(vinculos);
  await guardarGrupo(groupId);
  await insigniaGrupo(groupId);
}

// Despliega el espacio, va a su pestaña más reciente y pliega los demás de esa ventana.
async function mostrar(groupId, windowId) {
  const vinculos = await leerVinculos();
  await chrome.tabGroups.update(groupId, { collapsed: false });
  const tabs = await chrome.tabs.query({ groupId });
  const ultima = tabs.reduce((a, b) => ((b.lastAccessed ?? 0) > (a?.lastAccessed ?? -1) ? b : a), null);
  if (ultima) await chrome.tabs.update(ultima.id, { active: true });
  for (const g of await chrome.tabGroups.query({ windowId })) {
    if (g.id !== groupId && String(g.id) in vinculos) await chrome.tabGroups.update(g.id, { collapsed: true }).catch(() => {});
  }
}

async function agrupar(tabIds, windowId, espacio) {
  const groupId = await chrome.tabs.group({ tabIds, createProperties: { windowId } });
  await chrome.tabGroups.update(groupId, { title: espacio.nombre, color: COLOR_GRUPO[espacio.color], collapsed: false });
  return groupId;
}

async function crear(nombre, color, windowId) {
  const r = nuevoEspacio(nombre, color, crypto.randomUUID());
  if (!r.ok) return r;
  const espacios = await leerEspacios();
  if (!nombreLibre(r.espacio.nombre, espacios)) return { ok: false, error: "Ya hay un espacio con ese nombre." };
  const ventana = await ventanaNormal(windowId);
  const tab = await chrome.tabs.create({ windowId: ventana, active: true });
  await guardarEspacios([...espacios, r.espacio]);
  const grupo = await agrupar([tab.id], ventana, r.espacio);
  await vincular(grupo, r.espacio.id);
  await mostrar(grupo, ventana);
  return { ok: true };
}

async function ir(id, contrasena, windowId) {
  const espacio = (await leerEspacios()).find((e) => e.id === id);
  if (!espacio) return { ok: false, error: "Ese espacio ya no existe." };
  const abierto = grupoDe(await leerVinculos(), id);
  if (abierto) {
    try {
      const g = await chrome.tabGroups.get(Number(abierto));
      await chrome.windows.update(g.windowId, { focused: true });
      await mostrar(g.id, g.windowId);
      return { ok: true };
    } catch {
      /* el grupo ya no existe: se despierta como si estuviera dormido */
    }
  }
  let pestanas = espacio.pestanas;
  let claveAbierta = null;
  if (espacio.bloqueo) {
    if (!contrasena) return { ok: false, error: "Escribe la contraseña de este espacio." };
    claveAbierta = await claveDeBloque(String(contrasena), espacio.bloqueo);
    pestanas = await descifrar(claveAbierta, espacio.bloqueo);
    if (!pestanas) return { ok: false, error: "Contraseña incorrecta." };
  }
  const ventana = await ventanaNormal(windowId);
  const urls = pestanas.length ? pestanas.map((p) => p.url) : [undefined];
  const tabIds = [];
  for (const url of urls) tabIds.push((await chrome.tabs.create({ windowId: ventana, active: false, ...(url ? { url } : {}) })).id);
  const grupo = await agrupar(tabIds, ventana, espacio);
  if (claveAbierta) await recordarClave(id, claveAbierta);
  await vincular(grupo, id);
  await mostrar(grupo, ventana);
  return { ok: true };
}

async function ponerLlave(id, contrasena) {
  const v = validarClave(contrasena);
  if (!v.ok) return v;
  const abierto = grupoDe(await leerVinculos(), id);
  if (abierto) await guardarGrupo(Number(abierto));
  const espacios = await leerEspacios();
  const espacio = espacios.find((e) => e.id === id);
  if (!espacio) return { ok: false, error: "Ese espacio ya no existe." };
  if (espacio.bloqueo) return { ok: false, error: "Ese espacio ya tiene llave." };
  const { clave, sal } = await claveNueva(contrasena);
  espacio.bloqueo = await cifrar(clave, sal, espacio.pestanas);
  espacio.cantidad = espacio.pestanas.length;
  espacio.pestanas = [];
  await guardarEspacios(espacios);
  if (abierto) await recordarClave(id, clave);
  return { ok: true };
}

async function quitarLlave(id, contrasena) {
  const espacios = await leerEspacios();
  const espacio = espacios.find((e) => e.id === id);
  if (!espacio?.bloqueo) return { ok: false, error: "Ese espacio no tiene llave." };
  const pestanas = await descifrar(await claveDeBloque(String(contrasena ?? ""), espacio.bloqueo), espacio.bloqueo);
  if (!pestanas) return { ok: false, error: "Contraseña incorrecta." };
  espacio.pestanas = pestanas;
  delete espacio.bloqueo;
  delete espacio.cantidad;
  await guardarEspacios(espacios);
  await olvidarClave(id);
  return { ok: true };
}

async function dormir(id) {
  const abierto = grupoDe(await leerVinculos(), id);
  if (!abierto) return { ok: true };
  await guardarGrupo(Number(abierto));
  const tabs = await chrome.tabs.query({ groupId: Number(abierto) });
  if (!tabs.length) return { ok: true };
  const ventana = tabs[0].windowId;
  // Si todas las pestañas de la ventana son de este espacio, se deja una en blanco: así la ventana no se cierra.
  if ((await chrome.tabs.query({ windowId: ventana })).length === tabs.length) await chrome.tabs.create({ windowId: ventana, active: true });
  await chrome.tabs.remove(tabs.map((t) => t.id));
  return { ok: true };
}

async function eliminar(id) {
  const vinculos = await leerVinculos();
  const abierto = grupoDe(vinculos, id);
  await cerrarConLlave(id);
  if (abierto) {
    delete vinculos[abierto];
    await guardarVinculos(vinculos);
    const tabs = await chrome.tabs.query({ groupId: Number(abierto) });
    // Las pestañas se quedan abiertas, solo salen del grupo.
    if (tabs.length) await chrome.tabs.ungroup(tabs.map((t) => t.id)).catch(() => {});
    for (const t of tabs) await insignia({ ...t, groupId: -1 });
  }
  await guardarEspacios((await leerEspacios()).filter((e) => e.id !== id));
  return { ok: true };
}

async function renombrar(id, nombre) {
  const n = validarNombre(nombre);
  if (!n.ok) return n;
  const espacios = await leerEspacios();
  const espacio = espacios.find((e) => e.id === id);
  if (!espacio) return { ok: false, error: "Ese espacio ya no existe." };
  if (!nombreLibre(n.valor, espacios, id)) return { ok: false, error: "Ya hay un espacio con ese nombre." };
  espacio.nombre = n.valor;
  await guardarEspacios(espacios);
  const abierto = grupoDe(await leerVinculos(), id);
  if (abierto) {
    await chrome.tabGroups.update(Number(abierto), { title: n.valor }).catch(() => {});
    await insigniaGrupo(Number(abierto));
  }
  return { ok: true };
}

// ---------- Reconocer grupos restaurados al abrir el navegador ----------
export async function reconocerGrupos() {
  return serializar(async () => {
    const vinculos = await leerVinculos();
    const espacios = await leerEspacios();
    const usados = new Set(Object.values(vinculos));
    for (const grupo of await chrome.tabGroups.query({})) {
      if (String(grupo.id) in vinculos) continue;
      const id = espacioPorGrupo(grupo.title, espacios, usados);
      if (!id) continue;
      vinculos[grupo.id] = id;
      usados.add(id);
      await guardarVinculos(vinculos);
      await insigniaGrupo(grupo.id);
    }
  });
}

// ---------- Mensajes del panel ----------
const ACCIONES = {
  crear: (m) => crear(m.nombre, m.color, m.windowId),
  ir: (m) => ir(m.id, m.contrasena, m.windowId),
  ponerLlave: (m) => ponerLlave(m.id, m.contrasena),
  quitarLlave: (m) => quitarLlave(m.id, m.contrasena),
  dormir: (m) => dormir(m.id),
  eliminar: (m) => eliminar(m.id),
  renombrar: (m) => renombrar(m.id, m.nombre),
  reconocer: async () => { await reconocerGrupos(); return { ok: true }; },
};

chrome.runtime.onMessage.addListener((mensaje, remitente, responder) => {
  if (remitente.id !== chrome.runtime.id || mensaje?.tipo !== "espacio" || !(mensaje.accion in ACCIONES)) return false;
  const tarea = mensaje.accion === "reconocer" ? ACCIONES.reconocer() : serializar(() => ACCIONES[mensaje.accion](mensaje));
  tarea.then(responder, (e) => responder({ ok: false, error: String(e?.message ?? e) }));
  return true;
});

// Chromium restaura las ventanas poco después de arrancar: se vuelve a mirar cuando aparece una nueva.
const reintentos = [];
chrome.windows.onCreated.addListener(() => {
  reintentos.splice(0).forEach(clearTimeout);
  for (const ms of [2500, 6000, 12000, 20000]) reintentos.push(setTimeout(() => reconocerGrupos().catch(() => {}), ms));
});

chrome.runtime.onStartup.addListener(() => {
  setTimeout(reconocerGrupos, 3000);
  setTimeout(reconocerGrupos, 9000);
});
reconocerGrupos().catch(() => {});
