import assert from "node:assert/strict";
import { test } from "node:test";
import * as e from "../prueba/editor-lib.js";

test("rectángulo: sin importar el sentido en que se arrastre", () => {
  assert.deepEqual(e.rectangulo({ x: 50, y: 40 }, { x: 10, y: 90 }), { x: 10, y: 40, w: 40, h: 50 });
});
test("flecha: las dos puntas quedan detrás del extremo", () => {
  const [p, q] = e.puntasFlecha({ x: 0, y: 0 }, { x: 100, y: 0 }, 10, Math.PI / 4);
  assert.ok(p.x < 100 && q.x < 100);
  assert.ok(Math.abs(p.y + q.y) < 1e-9); // simétricas
});
test("dentro: recorta lo que se sale de la imagen", () => {
  assert.deepEqual(e.dentro({ x: -10, y: 5, w: 50, h: 500 }, 100, 200), { x: 0, y: 5, w: 40, h: 195 });
  assert.equal(e.dentro({ x: 300, y: 0, w: 10, h: 10 }, 100, 100).w, 0);
});
