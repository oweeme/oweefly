// Worker que pega la cámara (círculo) sobre el vídeo de la pantalla y entrega un solo flujo de vídeo.
// Va en un Worker para que no lo frene el navegador cuando la pestaña del grabador queda en segundo plano.
import { posicionBurbuja } from "./grabador-lib.js";

let ajuste = null; // { cx, cy, fraccion }: centro del círculo (0 a 1) y su tamaño; el panel lo cambia en vivo
onmessage = async ({ data }) => {
  if (data.ajuste) { ajuste = { ...ajuste, ...data.ajuste }; return; }
  const { pantalla, camara, salida, esquina, fraccion } = data;
  ajuste = { cx: null, cy: null, fraccion };
  const escritor = salida.getWriter();
  let fPantalla = null, fCamara = null, lienzo = null, ctx = null, ocupado = false, ultimo = 0;

  async function dibujar() {
    if (!fPantalla || ocupado || performance.now() - ultimo < 30) return;
    ocupado = true; ultimo = performance.now();
    try {
      // El tamaño de salida se fija con el primer fotograma: si la pantalla cambia de tamaño a media grabación
      // (barra de «compartiendo», zoom, redimensionar), el codificador se corrompe. Cada fotograma se encaja con barras.
      if (!lienzo) {
        const par = (n) => Math.max(2, Math.round(n / 2) * 2);
        lienzo = new OffscreenCanvas(par(fPantalla.displayWidth), par(fPantalla.displayHeight));
        ctx = lienzo.getContext("2d");
      }
      const w = lienzo.width, h = lienzo.height;
      const k = Math.min(w / fPantalla.displayWidth, h / fPantalla.displayHeight);
      const dw = Math.round(fPantalla.displayWidth * k), dh = Math.round(fPantalla.displayHeight * k);
      ctx.fillStyle = "#000"; ctx.fillRect(0, 0, w, h);
      ctx.drawImage(fPantalla, Math.round((w - dw) / 2), Math.round((h - dh) / 2), dw, dh);
      if (fCamara && ajuste.visible !== false) {
        let { x, y, d } = posicionBurbuja(w, h, esquina, ajuste.fraccion);
        if (ajuste.cx !== null) {
          d = Math.round(Math.min(w, h) * ajuste.fraccion);
          x = Math.min(Math.max(0, Math.round(ajuste.cx * w - d / 2)), w - d);
          y = Math.min(Math.max(0, Math.round(ajuste.cy * h - d / 2)), h - d);
        }
        const cw = fCamara.displayWidth, ch = fCamara.displayHeight, lado = Math.min(cw, ch);
        ctx.save();
        ctx.beginPath(); ctx.arc(x + d / 2, y + d / 2, d / 2, 0, Math.PI * 2); ctx.clip();
        ctx.translate(x + d, y); ctx.scale(-1, 1); // espejo, como se ve uno mismo
        ctx.drawImage(fCamara, (cw - lado) / 2, (ch - lado) / 2, lado, lado, 0, 0, d, d);
        ctx.restore();
        ctx.beginPath(); ctx.arc(x + d / 2, y + d / 2, d / 2, 0, Math.PI * 2);
        ctx.lineWidth = Math.max(3, d * 0.03); ctx.strokeStyle = "#fff"; ctx.stroke();
      }
      const salidaFrame = new VideoFrame(lienzo, { timestamp: Math.round(performance.now() * 1000) });
      await escritor.write(salidaFrame);
      salidaFrame.close();
    } catch { /* un fotograma perdido no detiene la grabación */ }
    ocupado = false;
  }

  const leer = async (flujo, poner) => {
    const lector = flujo.getReader();
    for (;;) {
      const { value, done } = await lector.read();
      if (done) return;
      poner(value);
      dibujar();
    }
  };
  const camaraLeyendo = camara ? leer(camara, (f) => { fCamara?.close(); fCamara = f; }).catch(() => {}) : null;
  await leer(pantalla, (f) => { fPantalla?.close(); fPantalla = f; }).catch(() => {});
  fPantalla?.close(); fCamara?.close();
  await escritor.close().catch(() => {});
  postMessage("fin");
  void camaraLeyendo;
};
