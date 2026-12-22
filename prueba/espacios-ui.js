import { COLORES, resumen } from "./espacios-lib.js";

const $ = (id) => document.getElementById(id);
let ventanaActual = null;
let editando = false; // mientras se escribe una contraseña o un nombre no se repinta la lista
const peticiones = new Map(); // id del espacio -> abre su campo de contraseña
let grupoActivo = -1; // grupo de la pestaña activa de esta ventana

$("color-espacio").replaceChildren(
  ...Object.keys(COLORES).map((c) => Object.assign(document.createElement("option"), { value: c, textContent: c })),
);

function enviar(accion, datos = {}) {
  return chrome.runtime.sendMessage({ tipo: "espacio", accion, windowId: ventanaActual, ...datos }).then((r) => {
    r ??= { ok: false, error: "La extensión no respondió. Cierra y abre oweefly." };
    $("espacios-error").hidden = r?.ok !== false;
    $("espacios-error").textContent = r?.ok === false ? r.error : "";
    return r;
  });
}

let temporizadorAviso;
function aviso(texto) {
  const caja = $("espacios-aviso");
  caja.textContent = texto;
  caja.hidden = false;
  clearTimeout(temporizadorAviso);
  temporizadorAviso = setTimeout(() => (caja.hidden = true), 6000);
}

function boton(texto, alHacerClic, etiqueta) {
  const b = Object.assign(document.createElement("button"), { type: "button", textContent: texto });
  if (etiqueta) b.setAttribute("aria-label", etiqueta);
  b.onclick = alHacerClic;
  return b;
}

// Cambia la fila de botones por un campo de contraseña. Al aceptar se llama a alAceptar(contraseña).
function pedirClave(botones, aviso, alAceptar) {
  const campo = Object.assign(document.createElement("input"), { type: "password", autocomplete: "off" });
  campo.setAttribute("aria-label", "Contraseña del espacio");
  const nota = Object.assign(document.createElement("p"), { className: "espacio-estado", textContent: aviso });
  const ok = boton("Aceptar", async () => {
    ok.disabled = campo.disabled = true; // derivar la clave tarda un momento
    nota.textContent = "Un momento…";
    const r = await alAceptar(campo.value);
    campo.value = "";
    if (r?.ok) return pintar();
    ok.disabled = campo.disabled = false;
    nota.textContent = r?.error ?? aviso;
    campo.focus();
  });
  const cancelar = boton("Cancelar", () => pintar());
  campo.addEventListener("keydown", (e) => { if (e.key === "Enter") ok.click(); if (e.key === "Escape") pintar(); });
  editando = true;
  botones.replaceChildren(campo, ok, cancelar, nota);
  campo.focus();
}

function tarjeta(espacio, grupoId) {
  const abierto = grupoId != null;
  const fila = document.createElement("li");
  fila.dataset.actual = String(abierto && Number(grupoId) === grupoActivo);

  const punto = document.createElement("span");
  punto.className = "punto";
  punto.style.background = COLORES[espacio.color];
  const nombre = document.createElement("span");
  nombre.className = "espacio-nombre";
  nombre.textContent = espacio.nombre;
  const cabeza = document.createElement("div");
  cabeza.className = "espacio-cabeza";
  cabeza.append(punto, nombre);

  const estado = document.createElement("p");
  estado.className = "espacio-estado";
  estado.textContent = `${abierto ? (Number(grupoId) === grupoActivo ? "Activo" : "Abierto") : "Dormido"} · ${resumen(espacio)}${espacio.bloqueo ? " · con llave" : ""}`;

  const botones = document.createElement("div");
  botones.className = "espacio-botones";
  const alIr = () => espacio.bloqueo && !abierto
    ? pedirClave(botones, "Escribe la contraseña para abrir este espacio.", (c) => enviar("ir", { id: espacio.id, contrasena: c }))
    : enviar("ir", { id: espacio.id });
  peticiones.set(espacio.id, alIr);
  botones.append(boton(abierto ? "Ir" : "Despertar", alIr, `${abierto ? "Ir a" : "Despertar"} ${espacio.nombre}`));
  if (abierto) botones.append(boton("Dormir", () => enviar("dormir", { id: espacio.id }), `Dormir ${espacio.nombre}`));
  botones.append(boton("Renombrar", () => renombrar(fila, nombre, espacio), `Renombrar ${espacio.nombre}`));
  botones.append(espacio.bloqueo
    ? boton("Quitar llave", () => pedirClave(botones, "Escribe la contraseña para quitar la llave.", (c) => enviar("quitarLlave", { id: espacio.id, contrasena: c }).then((r) => { if (r?.ok) aviso(`Llave quitada de "${espacio.nombre}".`); return r; })), `Quitar llave de ${espacio.nombre}`)
    : boton("Poner llave", () => pedirClave(botones, "Elige una contraseña (mínimo 6). Si la olvidas, la lista de pestañas no se puede recuperar. Al dormir o cerrar este espacio se borrará su rastro del historial.", (c) => enviar("ponerLlave", { id: espacio.id, contrasena: c }).then((r) => { if (r?.ok) aviso(`Llave puesta en "${espacio.nombre}". Su lista de pestañas ya está cifrada.`); return r; })), `Poner llave a ${espacio.nombre}`));
  let confirmando = false; // primer clic pide confirmar; el segundo elimina
  const eliminar = boton("Eliminar", () => {
    if (confirmando) return enviar("eliminar", { id: espacio.id });
    confirmando = true;
    eliminar.textContent = "¿Seguro?";
    setTimeout(() => { confirmando = false; eliminar.textContent = "Eliminar"; }, 4000);
  }, `Eliminar ${espacio.nombre}`);
  botones.append(eliminar);

  fila.append(cabeza, estado, botones);
  return fila;
}

function renombrar(fila, nombre, espacio) {
  const campo = Object.assign(document.createElement("input"), { value: espacio.nombre, maxLength: 40 });
  campo.setAttribute("aria-label", "Nuevo nombre");
  nombre.replaceWith(campo);
  editando = true;
  campo.focus();
  campo.select();
  const terminar = () => enviar("renombrar", { id: espacio.id, nombre: campo.value }).then(pintar);
  campo.addEventListener("keydown", (e) => { if (e.key === "Enter") terminar(); if (e.key === "Escape") pintar(); });
  campo.addEventListener("blur", () => setTimeout(() => campo.isConnected && pintar(), 150));
}

async function pintar() {
  editando = false;
  return repintar();
}
const suave = () => { if (!editando) repintar(); };

async function repintar() {
  const { espacios = [] } = await chrome.storage.local.get("espacios");
  const { vinculos = {} } = await chrome.storage.session.get("vinculos");
  const grupoDe = (id) => Object.keys(vinculos).find((v) => vinculos[v] === id) ?? null;
  const [activa] = await chrome.tabs.query({ active: true, windowId: ventanaActual });
  grupoActivo = activa?.groupId ?? -1;
  if (editando) return; // el usuario está escribiendo: no se le quita el campo
  peticiones.clear();
  const aqui = espacios.find((e) => e.id === vinculos[grupoActivo]);
  $("actual").textContent = aqui ? `Estás en: ${aqui.nombre}` : "Esta pestaña no pertenece a ningún espacio.";
  $("puntos").replaceChildren(...espacios.map((e) => {
    const abierta = grupoDe(e.id);
    const b = boton("", async () => {
      // Un espacio con llave dormido pide su contraseña en su tarjeta.
      if (e.bloqueo && abierta == null) {
        document.querySelector("[data-vista=espacios]").click();
        editando = false;
        await repintar();
        peticiones.get(e.id)?.();
      } else enviar("ir", { id: e.id });
    }, `${abierta ? "Ir a" : "Despertar"} ${e.nombre}${e.bloqueo ? " (con llave)" : ""}`);
    b.title = e.nombre;
    b.style.background = COLORES[e.color];
    b.dataset.actual = String(abierta != null && Number(abierta) === grupoActivo);
    b.dataset.dormido = String(abierta == null);
    return b;
  }));
  $("lista-espacios").replaceChildren(...espacios.map((e) => tarjeta(e, grupoDe(e.id))));
}

$("nuevo-espacio").addEventListener("submit", async (evento) => {
  evento.preventDefault();
  const r = await enviar("crear", { nombre: $("nombre-espacio").value, color: $("color-espacio").value });
  if (r?.ok) $("nombre-espacio").value = "";
});

chrome.storage.onChanged.addListener((_c, area) => { if (area === "local" || area === "session") suave(); });
chrome.tabs.onActivated.addListener(suave);
chrome.tabs.onUpdated.addListener((_id, cambio) => { if (cambio.groupId !== undefined) suave(); });
chrome.tabGroups.onUpdated.addListener(suave);
chrome.windows.getCurrent().then((v) => { ventanaActual = v.id; pintar(); });
enviar("reconocer");
