import assert from "node:assert/strict";
import { test } from "node:test";
import * as g from "../prueba/grabador-lib.js";

test("formato: el pedido si existe, el otro si no, y vacío si no hay ninguno", () => {
  assert.deepEqual(g.elegirFormato(() => true, "webm"), { mime: "video/webm;codecs=vp9,opus", ext: "webm" });
  assert.deepEqual(g.elegirFormato(() => true, "mp4"), { mime: "video/mp4;codecs=avc1,opus", ext: "mp4" });
  assert.deepEqual(g.elegirFormato((f) => f === "video/webm", "mp4"), { mime: "video/webm", ext: "webm" });
  assert.deepEqual(g.elegirFormato(() => false), { mime: "", ext: "webm" });
});
test("tiempo y nombre de archivo", () => {
  assert.equal(g.formatoTiempo(65), "01:05");
  assert.equal(g.formatoTiempo(3725), "1:02:05");
  assert.equal(g.formatoTiempo(-3), "00:00");
  assert.equal(g.nombreGrabacion(new Date("2026-12-15T10:20:30Z")), "oweefly-grabacion-2026-12-15-10-20-30.webm");
  assert.equal(g.nombreGrabacion(new Date("2026-12-15T10:20:30Z"), "mp4"), "oweefly-grabacion-2026-12-15-10-20-30.mp4");
});

import { posicionBurbuja } from "../prueba/grabador-lib.js";
test("burbuja: esquinas dentro del fotograma", () => {
  const a = posicionBurbuja(1000, 500, "abajo-izquierda", 0.2);
  assert.equal(a.d, 100); assert.ok(a.x > 0 && a.y + a.d < 500);
  const b = posicionBurbuja(1000, 500, "arriba-derecha", 0.2);
  assert.ok(b.x + b.d < 1000 && b.y > 0 && b.y < 50);
});
