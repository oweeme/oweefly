const $ = (id) => document.getElementById(id);
let accesos = [];

// Reloj con las cifras Owee (U+E040 a U+E049) y la hora normal debajo.
function reloj() {
  const hora = new Date().toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  $("hora-owee").textContent = hora.replace(/\d/g, (d) => String.fromCharCode(0xe040 + Number(d)));
  $("hora-normal").textContent = hora;
}
reloj();
setInterval(reloj, 1000);

$("buscar").addEventListener("submit", (evento) => {
  evento.preventDefault();
  const text = $("texto").value.trim();
  if (text) chrome.search.query({ text, disposition: "CURRENT_TAB" });
});

function icono(url) {
  const ruta = new URL(chrome.runtime.getURL("/_favicon/"));
  ruta.searchParams.set("pageUrl", url);
  ruta.searchParams.set("size", "32");
  return ruta.href;
}

function pintar() {
  document.querySelectorAll(".acceso").forEach((e) => e.remove());
  accesos.forEach(({ nombre, url }, i) => {
    const caja = document.createElement("div");
    caja.className = "acceso";
    const enlace = document.createElement("a");
    enlace.href = url;
    const imagen = document.createElement("img");
    imagen.src = icono(url);
    imagen.alt = "";
    imagen.width = imagen.height = 28;
    const rotulo = document.createElement("span");
    rotulo.textContent = nombre;
    enlace.append(imagen, rotulo);
    const quitar = document.createElement("button");
    quitar.className = "quitar";
    quitar.textContent = "×";
    quitar.setAttribute("aria-label", `Quitar ${nombre}`);
    quitar.onclick = () => guardar(accesos.filter((_, j) => j !== i));
    caja.append(enlace, quitar);
    $("agregar").before(caja);
  });
}

function guardar(lista) {
  accesos = lista;
  pintar();
  return chrome.storage.local.set({ accesos });
}

// Devuelve la dirección completa, o null si no es una página web.
function direccionWeb(texto) {
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(texto) ? texto : `https://${texto}`);
    return ["http:", "https:"].includes(url.protocol) ? url : null;
  } catch {
    return null;
  }
}

$("agregar").onclick = () => {
  $("nuevo").reset();
  $("error").hidden = true;
  $("dialogo").showModal();
};
$("cancelar").onclick = () => $("dialogo").close();
$("nuevo").addEventListener("submit", (evento) => {
  evento.preventDefault();
  const url = direccionWeb($("direccion").value.trim());
  if (!url) {
    $("error").hidden = false;
    return;
  }
  const nombre = $("nombre").value.trim() || url.hostname.replace(/^www\./, "");
  guardar([...accesos, { nombre, url: url.href }]);
  $("dialogo").close();
});

chrome.storage.local.get("accesos").then((datos) => {
  accesos = datos.accesos ?? [];
  pintar();
});
