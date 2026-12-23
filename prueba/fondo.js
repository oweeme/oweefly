import "./espacios-fondo.js";
import "./captura-fondo.js";
import "./presentacion-fondo.js";
import "./novedades-fondo.js";

chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });

function avisar(mensaje) {
  chrome.notifications.create({
    type: "basic",
    iconUrl: "koi-128.png",
    title: "oweefly",
    message: mensaje,
    requireInteraction: true, // se queda hasta que lo cierres: no se pierde si estabas en otra cosa
  });
}

// Revisa el temporizador guardado. Se ejecuta cada vez que el navegador (o este servicio) arranca,
// así un temporizador que terminó con oweefly cerrado también avisa, y uno que sigue corriendo
// recupera su alarma.
let revisando = null; // evita avisar dos veces si dos eventos llegan a la vez
function revisarTemporizador() {
  revisando ??= comprobar().finally(() => (revisando = null));
  return revisando;
}

async function comprobar() {
  const { fin } = await chrome.storage.local.get("fin");
  if (!fin) return;
  if (fin <= Date.now()) {
    await chrome.storage.local.remove("fin");
    avisar("Terminó el temporizador.");
  } else {
    await chrome.alarms.create("temporizador", { when: fin });
  }
}

chrome.alarms.onAlarm.addListener((alarma) => {
  if (alarma.name === "temporizador") revisarTemporizador();
});
chrome.runtime.onStartup.addListener(revisarTemporizador);
chrome.runtime.onInstalled.addListener(revisarTemporizador);
revisarTemporizador();
