// Modo presentación: se inyecta en la página activa. Ejecutarlo otra vez lo desactiva.
// Halo del cursor, clics, teclas, dibujo (lápiz, cuadro, círculo, flecha), zonas ocultas y contraseñas difuminadas.
(() => {
  // __oweeAsegurar lo pone el fondo al re-inyectar en otra pestaña o página: si ya está activo, no lo apaga.
  const asegurar = window.__oweeAsegurar; delete window.__oweeAsegurar;
  if (window.__oweePresentacion) { if (asegurar) return true; window.__oweePresentacion(); return false; }

  const anfitrion = document.createElement("div");
  anfitrion.setAttribute("style", "all:initial;position:fixed;inset:0;z-index:2147483647;pointer-events:none;");
  const sombra = anfitrion.attachShadow({ mode: "open" });
  sombra.innerHTML = `
    <style>
      * { box-sizing: border-box; font-family: system-ui, sans-serif; }
      svg { position: fixed; inset: 0; width: 100%; height: 100%; pointer-events: none; }
      svg.activo { pointer-events: auto; cursor: crosshair; }
      .halo { position: fixed; width: 44px; height: 44px; margin: -22px 0 0 -22px; border-radius: 50%; background: rgba(255,214,10,.35); border: 2px solid rgba(255,190,0,.9); display: none; pointer-events: none; }
      .teclas { position: fixed; left: 50%; bottom: 28px; transform: translateX(-50%); display: none; padding: 8px 16px; border-radius: 12px; background: rgba(20,20,20,.88); color: #fff; font: 600 22px system-ui; pointer-events: none; }
      .oculta { position: fixed; background: rgba(40,40,40,.55); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); border-radius: 6px; pointer-events: none; }
      .onda { position: fixed; width: 20px; height: 20px; margin: -10px 0 0 -10px; border-radius: 50%; border: 3px solid rgba(255,70,70,.9); transition: all .5s ease-out; pointer-events: none; }
      .barra { position: fixed; top: 10px; left: 50%; transform: translateX(-50%); display: flex; gap: 4px; padding: 5px; border-radius: 14px; background: rgba(25,25,25,.92); box-shadow: 0 4px 16px rgba(0,0,0,.4); pointer-events: auto; }
      .barra { align-items: center; max-width: calc(100vw - 20px); flex-wrap: wrap; }
      .barra button { all: unset; cursor: pointer; padding: 6px 10px; border-radius: 9px; color: #eee; font: 600 13px system-ui; white-space: nowrap; }
      .barra .asa { cursor: grab; color: #aaa; padding: 4px 8px; font: 700 16px system-ui; user-select: none; touch-action: none; }
      .barra .asa:active { cursor: grabbing; }
      .barra button:hover { background: rgba(255,255,255,.14); }
      .barra button[aria-pressed="true"] { background: #e0463c; color: #fff; }
      .barra .sep { width: 1px; background: rgba(255,255,255,.2); margin: 3px 2px; }
    </style>
    <svg id="dibujo"><defs><marker id="punta" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#e0463c"/></marker></defs></svg>
    <div class="halo"></div><div class="teclas"></div>
    <div class="barra" role="toolbar" aria-label="Modo presentación"></div>`;
  document.documentElement.append(anfitrion);

  const $ = (s) => sombra.querySelector(s);
  const svg = $("#dibujo"), halo = $(".halo"), teclas = $(".teclas"), barra = $(".barra");
  const NS = "http://www.w3.org/2000/svg";
  const ROJO = "#e0463c";
  let herramienta = null, forma = null, inicio = null, ocultas = [];

  // ----- contraseñas difuminadas -----
  const estilo = document.createElement("style");
  estilo.textContent = 'input[type="password"], input[autocomplete^="cc-"] { filter: blur(6px) !important; }';
  let proteger = true;
  document.head.append(estilo);

  // ----- barra -----
  const HERR = [["puntero", "↖ Puntero"], ["lapiz", "✎ Lápiz"], ["cuadro", "▭ Cuadro"], ["circulo", "○ Círculo"], ["flecha", "➚ Flecha"], ["ocultar", "▓ Ocultar zona"]];
  const botones = {};
  const boton = (id, texto, alPulsar) => { const b = document.createElement("button"); b.textContent = texto; b.onclick = alPulsar; barra.append(b); botones[id] = b; return b; };
  const asa = Object.assign(document.createElement("span"), { className: "asa", title: "Arrastra para mover la barra", textContent: "⠿" });
  barra.append(asa);
  for (const [id, texto] of HERR) boton(id, texto, () => elegir(id === "puntero" || herramienta === id ? null : id));
  barra.append(Object.assign(document.createElement("span"), { className: "sep" }));
  boton("limpiar", "⌫ Borrar dibujos", () => { svg.querySelectorAll(".trazo").forEach((e) => e.remove()); ocultas.forEach((e) => e.remove()); ocultas = []; });
  boton("proteger", "🔒 Contraseñas ocultas", () => { proteger = !proteger; estilo.disabled = !proteger; pintarBarra(); });
  boton("salir", "✕ Salir", () => { apagar(); chrome.runtime.sendMessage({ tipo: "presentacion", accion: "salio" }).catch(() => {}); });
  function elegir(id) { herramienta = id; svg.classList.toggle("activo", Boolean(id)); pintarBarra(); }
  function pintarBarra() {
    for (const [id] of HERR) botones[id].setAttribute("aria-pressed", String(id === "puntero" ? herramienta === null : herramienta === id));
    botones.proteger.setAttribute("aria-pressed", String(proteger));
    notificar();
  }
  // El panel de oweefly controla esta barra (así no sale en el vídeo de la pestaña): le informa de cada cambio.
  function estadoActual() { return { herramienta: herramienta ?? "puntero", proteger, barra: barra.style.display !== "none" }; }
  function notificar() { try { chrome.runtime.sendMessage({ tipo: "pres-estado", estado: estadoActual() }).catch(() => {}); } catch {} }
  function alMensaje(m, _remitente, responder) {
    if (m?.tipo !== "pres-cmd") return;
    if (m.cmd === "herramienta" && (m.valor === "puntero" || HERR.some(([id]) => id === m.valor))) elegir(m.valor === "puntero" ? null : m.valor);
    else if (m.cmd === "limpiar") botones.limpiar.click();
    else if (m.cmd === "proteger") botones.proteger.click();
    else if (m.cmd === "barra") barra.style.display = barra.style.display === "none" ? "" : "none";
    responder(estadoActual());
  }
  chrome.runtime.onMessage.addListener(alMensaje);
  barra.style.display = "none"; // por defecto la barra no está en la página: se maneja desde el panel y no sale en la grabación
  pintarBarra();

  // ----- mover la barra (la posición se recuerda en las demás páginas) -----
  const poner = (x, y) => {
    const r = barra.getBoundingClientRect();
    Object.assign(barra.style, { transform: "none", left: `${Math.min(Math.max(0, x), innerWidth - r.width)}px`, top: `${Math.min(Math.max(0, y), innerHeight - r.height)}px` });
  };
  let arrastre = null;
  asa.addEventListener("pointerdown", (e) => { const r = barra.getBoundingClientRect(); arrastre = { dx: e.clientX - r.left, dy: e.clientY - r.top }; asa.setPointerCapture(e.pointerId); e.preventDefault(); });
  asa.addEventListener("pointermove", (e) => { if (arrastre) poner(e.clientX - arrastre.dx, e.clientY - arrastre.dy); });
  asa.addEventListener("pointerup", () => {
    if (!arrastre) return;
    arrastre = null;
    const r = barra.getBoundingClientRect();
    try { chrome.storage.local.set({ posPresentacion: { x: r.left / innerWidth, y: r.top / innerHeight } }); } catch {}
  });
  try { chrome.storage.local.get("posPresentacion").then(({ posPresentacion: q }) => { if (q && anfitrion.isConnected) poner(q.x * innerWidth, q.y * innerHeight); }); } catch {}

  // ----- dibujo -----
  const punto = (e) => ({ x: e.clientX, y: e.clientY });
  const crear = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); e.classList.add("trazo"); svg.append(e); return e; };
  svg.addEventListener("pointerdown", (e) => {
    if (!herramienta) return;
    svg.setPointerCapture(e.pointerId);
    inicio = punto(e);
    const base = { stroke: ROJO, "stroke-width": 4, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" };
    if (herramienta === "lapiz") forma = crear("path", { ...base, d: `M${inicio.x} ${inicio.y}` });
    else if (herramienta === "cuadro") forma = crear("rect", { ...base, x: inicio.x, y: inicio.y, width: 0, height: 0, rx: 4 });
    else if (herramienta === "circulo") forma = crear("ellipse", { ...base, cx: inicio.x, cy: inicio.y, rx: 0, ry: 0 });
    else if (herramienta === "flecha") forma = crear("line", { ...base, x1: inicio.x, y1: inicio.y, x2: inicio.x, y2: inicio.y, "marker-end": "url(#punta)" });
    else if (herramienta === "ocultar") { forma = document.createElement("div"); forma.className = "oculta"; sombra.append(forma); ocultas.push(forma); }
  });
  svg.addEventListener("pointermove", (e) => {
    if (!forma) return;
    const p = punto(e), x = Math.min(inicio.x, p.x), y = Math.min(inicio.y, p.y), w = Math.abs(p.x - inicio.x), h = Math.abs(p.y - inicio.y);
    if (herramienta === "lapiz") forma.setAttribute("d", `${forma.getAttribute("d")} L${p.x} ${p.y}`);
    else if (herramienta === "cuadro") { forma.setAttribute("x", x); forma.setAttribute("y", y); forma.setAttribute("width", w); forma.setAttribute("height", h); }
    else if (herramienta === "circulo") { forma.setAttribute("cx", x + w / 2); forma.setAttribute("cy", y + h / 2); forma.setAttribute("rx", w / 2); forma.setAttribute("ry", h / 2); }
    else if (herramienta === "flecha") { forma.setAttribute("x2", p.x); forma.setAttribute("y2", p.y); }
    else if (herramienta === "ocultar") Object.assign(forma.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
  });
  svg.addEventListener("pointerup", () => { forma = null; });

  // ----- cursor, clics y teclas -----
  const mover = (e) => { halo.style.display = "block"; halo.style.left = `${e.clientX}px`; halo.style.top = `${e.clientY}px`; };
  const clic = (e) => {
    if (e.composedPath().includes(anfitrion) && herramienta) return; // dibujar no genera ondas
    const o = document.createElement("div");
    o.className = "onda"; o.style.left = `${e.clientX}px`; o.style.top = `${e.clientY}px`;
    sombra.append(o);
    requestAnimationFrame(() => { o.style.transform = "scale(4)"; o.style.opacity = "0"; });
    setTimeout(() => o.remove(), 600);
  };
  let oculto;
  const tecla = (e) => {
    if (e.key === "Escape" && herramienta) { elegir(null); return; }
    const a = document.activeElement;
    if (a && a.tagName === "INPUT" && a.type === "password") return; // nunca se muestran contraseñas
    const partes = [e.ctrlKey && "Ctrl", e.altKey && "Alt", e.metaKey && "Meta", e.shiftKey && e.key.length > 1 && "Shift"].filter(Boolean);
    if (!["Control", "Alt", "Shift", "Meta"].includes(e.key)) partes.push(e.key === " " ? "Espacio" : e.key.length === 1 ? e.key.toUpperCase() : e.key);
    if (!partes.length) return;
    teclas.textContent = partes.join(" + "); teclas.style.display = "block";
    clearTimeout(oculto); oculto = setTimeout(() => (teclas.style.display = "none"), 1400);
  };
  document.addEventListener("mousemove", mover, true);
  document.addEventListener("mousedown", clic, true);
  document.addEventListener("keydown", tecla, true);

  function apagar() {
    document.removeEventListener("mousemove", mover, true); document.removeEventListener("mousedown", clic, true); document.removeEventListener("keydown", tecla, true);
    estilo.remove(); anfitrion.remove(); delete window.__oweePresentacion;
    try { chrome.runtime.onMessage.removeListener(alMensaje); } catch {}
  }
  window.__oweePresentacion = apagar;
  return true;
})();
