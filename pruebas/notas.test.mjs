import assert from "node:assert/strict";
import { test } from "node:test";
import * as n from "../prueba/notas-lib.js";

test("migrar: la nota antigua pasa a ser la primera post-it, sin repetirse", () => {
  assert.deepEqual(n.migrarNotas({ notas: "hola" }, "x"), [{ id: "x", texto: "hola", color: "amarillo" }]);
  assert.deepEqual(n.migrarNotas({ notas: "  " }, "x"), []);
  assert.equal(n.migrarNotas({ postits: [{ id: "a", texto: "b", color: "rosa" }], notas: "vieja" }, "x").length, 1);
  assert.deepEqual(n.migrarNotas({ postits: [null, { texto: 3 }] }, "x"), []);
});

test("colores: cada nota nueva toma uno distinto y uno inválido cae en amarillo", () => {
  assert.equal(n.siguienteColor([]), "amarillo");
  assert.equal(n.siguienteColor([1]), "rosa");
  assert.equal(n.nuevaNota("a", "fucsia").color, "amarillo");
});
