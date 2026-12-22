const $ = (id) => document.getElementById(id);
const MAX = 200, MAX_TEXTO = 20000;
let lista = [];
const guardar = () => chrome.storage.local.set({ snippets: lista });

function pintar() {
  $("lista-snippets").replaceChildren(...lista.map((s) => {
    const li = document.createElement("li");
    const titulo = Object.assign(document.createElement("strong"), { textContent: s.titulo });
    const vista = Object.assign(document.createElement("code"), { textContent: s.texto.split("\n")[0].slice(0, 80) });
    const copiar = Object.assign(document.createElement("button"), { type: "button", textContent: "Copiar" });
    copiar.onclick = async () => { await navigator.clipboard.writeText(s.texto); copiar.textContent = "Copiado"; setTimeout(() => (copiar.textContent = "Copiar"), 1500); };
    let seguro = false;
    const borrar = Object.assign(document.createElement("button"), { type: "button", textContent: "Borrar" });
    borrar.onclick = () => {
      if (!seguro) { seguro = true; borrar.textContent = "¿Seguro?"; setTimeout(() => { seguro = false; borrar.textContent = "Borrar"; }, 3000); return; }
      lista = lista.filter((x) => x !== s); guardar(); pintar();
    };
    const botones = document.createElement("div");
    botones.append(copiar, borrar);
    li.append(titulo, vista, botones);
    return li;
  }));
}

$("nuevo-snippet").addEventListener("submit", (e) => {
  e.preventDefault();
  const titulo = $("snippet-titulo").value.trim(), texto = $("snippet-texto").value;
  if (!titulo || !texto.trim() || lista.length >= MAX) return;
  lista = [{ id: crypto.randomUUID(), titulo: titulo.slice(0, 60), texto: texto.slice(0, MAX_TEXTO) }, ...lista];
  guardar(); pintar();
  $("snippet-titulo").value = $("snippet-texto").value = "";
});

chrome.storage.local.get("snippets").then(({ snippets }) => { lista = Array.isArray(snippets) ? snippets : []; pintar(); });
