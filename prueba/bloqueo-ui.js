import { crearVerificador, verificar } from "./bloqueo-lib.js";

const $ = (id) => document.getElementById(id);
let verificador = null;

function pintar(desbloqueado) {
  const cerrado = Boolean(verificador) && !desbloqueado;
  $("candado").hidden = !cerrado;
  document.body.style.overflow = cerrado ? "hidden" : "";
  $("bloq-estado").textContent = verificador ? "El panel está protegido con contraseña." : "El panel no tiene contraseña.";
  $("bloq-poner").hidden = Boolean(verificador);
  $("bloq-activo").hidden = !verificador;
  if (cerrado) $("candado-clave").focus();
}

const mensaje = (t, esError = true) => {
  $("bloq-mensaje").hidden = !t;
  $("bloq-mensaje").textContent = t ?? "";
  $("bloq-mensaje").className = esError ? "error" : "suave";
};

async function desbloquear(clave) {
  if (!(await verificar(clave, verificador))) return false;
  await chrome.storage.session.set({ desbloqueado: true });
  return true;
}

$("candado-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  $("candado-error").hidden = true;
  $("candado-boton").disabled = true;
  $("candado-boton").textContent = "Un momento…";
  const ok = await desbloquear($("candado-clave").value);
  $("candado-boton").disabled = false;
  $("candado-boton").textContent = "Desbloquear";
  $("candado-clave").value = "";
  if (!ok) { $("candado-error").hidden = false; $("candado-error").textContent = "Contraseña incorrecta."; }
});

$("bloq-poner").addEventListener("submit", async (e) => {
  e.preventDefault();
  mensaje();
  const nueva = $("bloq-clave").value;
  if (nueva !== $("bloq-clave2").value) return mensaje("Las dos contraseñas no coinciden.");
  const r = await crearVerificador(nueva);
  if (!r.ok) return mensaje(r.error);
  await chrome.storage.local.set({ bloqueo: r.verificador });
  await chrome.storage.session.set({ desbloqueado: true });
  $("bloq-clave").value = $("bloq-clave2").value = "";
  mensaje("Listo. Se pedirá al abrir oweefly de nuevo.", false);
});

$("bloq-ahora").onclick = () => chrome.storage.session.set({ desbloqueado: false });

$("bloq-quitar").onclick = async () => {
  mensaje();
  const clave = $("bloq-actual").value;
  if (!(await verificar(clave, verificador))) return mensaje("Contraseña incorrecta.");
  await chrome.storage.local.remove("bloqueo");
  $("bloq-actual").value = "";
  mensaje("Contraseña quitada.", false);
};

async function leer() {
  const [{ bloqueo }, { desbloqueado }] = await Promise.all([chrome.storage.local.get("bloqueo"), chrome.storage.session.get("desbloqueado")]);
  verificador = bloqueo ?? null;
  pintar(desbloqueado === true);
}
chrome.storage.onChanged.addListener(leer);
leer();
