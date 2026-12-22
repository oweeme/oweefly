import assert from "node:assert/strict";
import { test } from "node:test";
import * as u from "../prueba/utiles-lib.js";

test("contraseña: largo, todas las clases y sin repetirse", () => {
  const a = u.contrasenaGenerar(20).salida;
  assert.equal(a.length, 20);
  assert.match(a, /[a-z]/); assert.match(a, /[A-Z]/); assert.match(a, /\d/); assert.match(a, /[^a-zA-Z\d]/);
  assert.notEqual(a, u.contrasenaGenerar(20).salida);
  assert.match(u.contrasenaGenerar(20, { simbolos: false }).salida, /^[a-zA-Z\d]+$/);
  assert.equal(u.contrasenaGenerar(2).ok, false);
});

test("fuerza: muy débil para 'aaaa', fuerte para una larga y variada", () => {
  assert.match(u.contrasenaFuerza("aaaaaa").salida, /muy débil/);
  assert.match(u.contrasenaFuerza("Tr0ub4dor&3-xQ!9zLm").salida, /fuerte/);
  assert.equal(u.contrasenaFuerza("").ok, false);
});

test("regex: coincidencias, grupos y errores", () => {
  const r = u.regexProbar("/(\\d+)-(\\w+)/g\nab 12-xy y 7-z");
  assert.match(r.salida, /2 coincidencias/);
  assert.match(r.salida, /"12-xy"/);
  assert.match(r.salida, /grupo 2: "z"/);
  assert.match(u.regexProbar("/a/\nbbb").salida, /Sin coincidencias/);
  assert.equal(u.regexProbar("sin barras").ok, false);
  assert.match(u.regexProbar("/(/\nx").error, /no válido/);
  assert.equal(u.regexProbar("/a*/g\nbbb").ok, true); // coincidencias vacías no cuelgan
});

test("color: hex, rgb y hsl dan lo mismo; contraste", () => {
  const a = u.colorConvertir("#ff0000").salida;
  assert.match(a, /HEX: #ff0000/); assert.match(a, /hsl\(0, 100%, 50%\)/);
  assert.match(u.colorConvertir("rgb(255, 0, 0)").salida, /#ff0000/);
  assert.match(u.colorConvertir("hsl(0,100%,50%)").salida, /#ff0000/);
  assert.match(u.colorConvertir("#fff").salida, /negro: 21\.00:1 \(AAA\)/);
  assert.equal(u.colorConvertir("rgb(300,0,0)").ok, false);
});

test("URL por partes", () => {
  const r = u.urlPartes("https://u@sitio.com:8080/a/b?x=1&y=a%20b#top").salida;
  assert.match(r, /Servidor: sitio\.com/); assert.match(r, /Puerto: 8080/); assert.match(r, /y = a b/); assert.match(r, /Fragmento: #top/);
  assert.equal(u.urlPartes("no es url").ok, false);
});

test("hex, HTML y mayúsculas", () => {
  assert.equal(u.hexCodificar("Hola ñ").salida, "48 6f 6c 61 20 c3 b1");
  assert.equal(u.hexDecodificar("48 6f 6c 61 20 c3 b1").salida, "Hola ñ");
  assert.equal(u.hexDecodificar("zz").ok, false);
  assert.equal(u.hexDecodificar("ff").ok, false);
  assert.equal(u.htmlEscapar(`<a href="x">&'`).salida, "&lt;a href=&quot;x&quot;&gt;&amp;&#39;");
  assert.equal(u.htmlDesescapar(u.htmlEscapar(`<b>"x"&</b>`).salida).salida, `<b>"x"&</b>`);
  const c = u.casosConvertir("miVariable nueva-cosa").salida;
  assert.match(c, /camelCase:  miVariableNuevaCosa/); assert.match(c, /snake_case: mi_variable_nueva_cosa/); assert.match(c, /CONSTANTE:  MI_VARIABLE_NUEVA_COSA/);
});

test("HMAC-SHA256: valor conocido (RFC 4231, caso 2 adaptado)", async () => {
  const r = await u.hmacCalcular("Jefe\nwhat do ya want for nothing?");
  assert.match(r.salida, /^HMAC-SHA256:\n[0-9a-f]{64}$/);
  assert.equal((await u.hmacCalcular("sin salto")).ok, false);
  const rfc = await u.hmacCalcular("Jefe\nwhat do ya want for nothing?");
  assert.equal(rfc.salida.split("\n")[1], "5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843");
});

test("diferencias: líneas añadidas, quitadas e iguales", () => {
  const r = u.diferencias("a\nb\nc\n---\na\nx\nc").salida;
  assert.equal(r, "  a\n+ x\n- b\n  c");
  assert.match(u.diferencias("a\n---\na").salida, /iguales/);
  assert.equal(u.diferencias("sin separador").ok, false);
});
