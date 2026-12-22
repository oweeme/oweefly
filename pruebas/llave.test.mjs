import assert from "node:assert/strict";
import { test } from "node:test";
import * as l from "../prueba/llave-lib.js";
import { resumen } from "../prueba/espacios-lib.js";

const lista = [{ url: "https://banco.example/cuenta", titulo: "Mi banco ñ", fijada: true }, { url: "https://b.com/", titulo: "B", fijada: false }];

test("cifrar y descifrar con la contraseña correcta; el bloque no deja ver las direcciones", async () => {
  const { clave, sal } = await l.claveNueva("secreta1");
  const bloque = await l.cifrar(clave, sal, lista);
  assert.deepEqual(await l.descifrar(clave, bloque), lista);
  assert.ok(!JSON.stringify(bloque).includes("banco"));
});

test("contraseña incorrecta o bloque alterado: null", async () => {
  const { clave, sal } = await l.claveNueva("secreta1");
  const bloque = await l.cifrar(clave, sal, lista);
  assert.equal(await l.descifrar(await l.claveDeBloque("otra-clave", bloque), bloque), null);
  assert.equal(await l.descifrar(await l.claveDeBloque("secreta1", bloque), bloque) !== null, true);
  assert.equal(await l.descifrar(clave, { ...bloque, datos: bloque.datos.slice(0, -4) + "AAAA" }), null);
});

test("cada cifrado usa un vector distinto y la clave se puede guardar y recuperar", async () => {
  const { clave, sal } = await l.claveNueva("secreta1");
  const a = await l.cifrar(clave, sal, lista);
  const b = await l.cifrar(clave, sal, lista);
  assert.notEqual(a.iv, b.iv);
  const recuperada = await l.importarClave(await l.exportarClave(clave));
  assert.deepEqual(await l.descifrar(recuperada, a), lista);
});

test("validarClave y resumen de espacio con llave", () => {
  assert.equal(l.validarClave("12345").ok, false);
  assert.equal(l.validarClave("123456").ok, true);
  assert.equal(resumen({ pestanas: [], cantidad: 3, bloqueo: {} }), "3 pestañas");
});
