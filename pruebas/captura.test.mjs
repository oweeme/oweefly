import assert from "node:assert/strict";
import { test } from "node:test";
import * as c from "../prueba/captura-lib.js";

test("área: página completa y recorte de páginas enormes", () => {
  assert.deepEqual(c.areaCaptura({ width: 1000.4, height: 3000.2 }, true), { x: 0, y: 0, width: 1001, height: 3001, scale: 1, recortada: false });
  const enorme = c.areaCaptura({ width: 20000, height: 50000 }, true);
  assert.equal(enorme.height, c.MAX_ALTO);
  assert.equal(enorme.width, c.MAX_ANCHO);
  assert.equal(enorme.recortada, true);
});

test("capturable: solo páginas web", () => {
  assert.equal(c.capturable("https://a.com"), true);
  assert.equal(c.capturable("chrome://settings"), false);
  assert.equal(c.capturable(undefined), false);
});

test("nombreArchivo: limpio y con fecha", () => {
  assert.equal(c.nombreArchivo("https://www.oweeme.com/x", new Date("2026-12-13T10:20:30Z")), "oweefly-oweeme.com-2026-12-13-10-20-30.png");
  assert.match(c.nombreArchivo("nada"), /^oweefly-captura-/);
});
