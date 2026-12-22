// Ejecutar con: node --test pruebas/
import assert from "node:assert/strict";
import { test } from "node:test";
import * as u from "../prueba/utiles-lib.js";

const b64url = (obj) => Buffer.from(JSON.stringify(obj)).toString("base64url");

test("JSON: formatea, minifica y explica el error", () => {
  assert.equal(u.jsonFormatear('{"a":[1,2]}').salida, '{\n  "a": [\n    1,\n    2\n  ]\n}');
  assert.equal(u.jsonMinificar('{ "a" : [ 1 , 2 ] }').salida, '{"a":[1,2]}');
  const r = u.jsonFormatear('{"a":');
  assert.equal(r.ok, false);
  assert.match(r.error, /JSON no válido/);
});

test("Base64: ida y vuelta con tildes y emojis", () => {
  for (const t of ["hola", "Héctor Martínez", "koi 🐟 volando", ""]) {
    assert.equal(u.base64Decodificar(u.base64Codificar(t).salida).salida, t);
  }
  assert.equal(u.base64Codificar("hola").salida, "aG9sYQ==");
});

test("Base64: acepta base64url sin relleno y rechaza basura", () => {
  assert.equal(u.base64Decodificar("aG9sYQ").salida, "hola");
  assert.equal(u.base64Decodificar("a-_b").ok, false); // bytes que no son UTF-8
  assert.equal(u.base64Decodificar("¡no!").ok, false);
  assert.equal(u.base64Decodificar("a").ok, false);
});

test("URL: codifica, decodifica y rechaza % roto", () => {
  assert.equal(u.urlCodificar("a b&c=ñ").salida, "a%20b%26c%3D%C3%B1");
  assert.equal(u.urlDecodificar("a%20b%26c%3D%C3%B1").salida, "a b&c=ñ");
  assert.equal(u.urlDecodificar("%E0%A4%A").ok, false);
});

test("JWT: lee cabecera y carga, y marca vencido o vigente", () => {
  const token = `${b64url({ alg: "HS256", typ: "JWT" })}.${b64url({ sub: "1", exp: 1700000000 })}.firma`;
  const vencido = u.jwtDecodificar(token, 1800000000000);
  assert.equal(vencido.ok, true);
  assert.match(vencido.salida, /"alg": "HS256"/);
  assert.match(vencido.salida, /Estado: VENCIDO/);
  assert.match(vencido.salida, /la firma no se verifica/);
  assert.match(u.jwtDecodificar(token, 1600000000000).salida, /Estado: vigente/);
});

test("JWT: rechaza lo que no es un JWT", () => {
  assert.equal(u.jwtDecodificar("abc").ok, false);
  assert.equal(u.jwtDecodificar("a.b.c").ok, false);
  assert.equal(u.jwtDecodificar(`${b64url("texto")}.${b64url([1])}.x`).ok, true); // JSON válido, aunque raro
});

test("Fecha: segundos, milisegundos y texto dan el mismo instante", () => {
  const esperado = "2023-11-14T22:13:20.000Z";
  assert.match(u.fechaConvertir("1700000000").salida, new RegExp(esperado));
  assert.match(u.fechaConvertir("1700000000000").salida, new RegExp(esperado));
  assert.match(u.fechaConvertir(esperado).salida, /Unix \(s\): 1700000000/);
  assert.equal(u.fechaConvertir("mañana").ok, false);
  assert.equal(u.fechaConvertir("  ").ok, false);
});

test("UUID: formato v4 y distintos entre sí", () => {
  const a = u.uuidGenerar().salida;
  assert.match(a, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.notEqual(a, u.uuidGenerar().salida);
});

test("Hash: valores conocidos de 'abc'", async () => {
  const { salida } = await u.hashes("abc");
  assert.match(salida, /a9993e364706816aba3e25717850c26c9cd0d89d/);
  assert.match(salida, /ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad/);
});
