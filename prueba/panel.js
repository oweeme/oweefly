const $ = (id) => document.getElementById(id);
let tareas = [];
let fin = null; // momento en que termina el temporizador (ms), o null

// Pestañas del panel
function mostrar(vista) {
  document.querySelectorAll("section").forEach((s) => (s.hidden = s.id !== vista));
  document.querySelectorAll("[data-vista]").forEach((b) => b.setAttribute("aria-selected", b.dataset.vista === vista));
  chrome.storage.local.set({ vista });
}
document.querySelectorAll("[data-vista]").forEach((b) => (b.onclick = () => mostrar(b.dataset.vista)));

// Tareas
function pintarTareas() {
  $("lista").replaceChildren(
    ...tareas.map((t, i) => {
      const fila = document.createElement("li");
      const etiqueta = document.createElement("label");
      const marca = document.createElement("input");
      marca.type = "checkbox";
      marca.checked = t.hecha;
      marca.onchange = () => guardarTareas(tareas.map((x, j) => (j === i ? { ...x, hecha: marca.checked } : x)));
      const texto = document.createElement("span");
      texto.textContent = t.texto;
      etiqueta.append(marca, texto);
      const quitar = document.createElement("button");
      quitar.textContent = "×";
      quitar.setAttribute("aria-label", `Quitar ${t.texto}`);
      quitar.onclick = () => guardarTareas(tareas.filter((_, j) => j !== i));
      fila.append(etiqueta, quitar);
      return fila;
    }),
  );
}
function guardarTareas(lista) {
  tareas = lista;
  pintarTareas();
  chrome.storage.local.set({ tareas });
}
$("nueva-tarea").addEventListener("submit", (evento) => {
  evento.preventDefault();
  const texto = $("tarea").value.trim();
  if (!texto) return;
  guardarTareas([...tareas, { texto, hecha: false }]);
  $("tarea").value = "";
});

// Temporizador: el aviso lo da fondo.js, así suena aunque el panel esté cerrado.
function pintarReloj() {
  const resto = fin ? Math.max(0, Math.round((fin - Date.now()) / 1000)) : (Number($("minutos").value) || 0) * 60;
  $("reloj").textContent = `${String(Math.floor(resto / 60)).padStart(2, "0")}:${String(resto % 60).padStart(2, "0")}`;
  $("iniciar").hidden = Boolean(fin);
  $("parar").hidden = !fin;
}
$("minutos").addEventListener("input", pintarReloj);
document.querySelectorAll("[data-min]").forEach((b) => {
  b.onclick = () => {
    $("minutos").value = b.dataset.min;
    pintarReloj();
  };
});
$("iniciar").onclick = async () => {
  const minutos = Number($("minutos").value);
  if (!(minutos >= 1 && minutos <= 600)) return;
  fin = Date.now() + minutos * 60000;
  await chrome.storage.local.set({ fin });
  await chrome.alarms.create("temporizador", { when: fin });
  pintarReloj();
};
$("parar").onclick = async () => {
  fin = null;
  await chrome.alarms.clear("temporizador");
  await chrome.storage.local.remove("fin");
  pintarReloj();
};
chrome.storage.onChanged.addListener((cambios) => {
  if (cambios.fin) {
    fin = cambios.fin.newValue ?? null;
    pintarReloj();
  }
});
setInterval(pintarReloj, 500);

chrome.storage.local.get(["notas", "tareas", "fin", "vista"]).then((datos) => {
  tareas = datos.tareas ?? [];
  fin = datos.fin ?? null;
  pintarTareas();
  pintarReloj();
  mostrar(datos.vista ?? "notas");
});
