import assert from "node:assert/strict";
import { test } from "node:test";
import * as s from "../prueba/sistemas-lib.js";

test("chmod: octal y simbólico, en los dos sentidos", () => {
  assert.match(s.chmodConvertir("755").salida, /^rwxr-xr-x/);
  assert.match(s.chmodConvertir("4755").salida, /setuid/);
  assert.match(s.chmodConvertir("1777").salida, /sticky/);
  assert.match(s.chmodConvertir("rw-r--r--").salida, /^644/);
  assert.match(s.chmodConvertir("-rwxr-x---").salida, /^750/);
  assert.equal(s.chmodConvertir("999").ok, false);
});

test("CIDR: red, difusión y hosts", () => {
  const r = s.cidrCalcular("192.168.1.130/26").salida;
  assert.match(r, /Red:\s+192\.168\.1\.128\/26/); assert.match(r, /Máscara:\s+255\.255\.255\.192/);
  assert.match(r, /Difusión:\s+192\.168\.1\.191/); assert.match(r, /Primer host:\s+192\.168\.1\.129/); assert.match(r, /Hosts útiles:\s+62/); assert.match(r, /Privada \(RFC 1918\): sí/);
  assert.match(s.cidrCalcular("8.8.8.8/32").salida, /Hosts útiles:\s+1/);
  assert.match(s.cidrCalcular("0.0.0.0/0").salida, /Máscara:\s+0\.0\.0\.0/);
  assert.equal(s.cidrCalcular("300.1.1.1/8").ok, false);
  assert.equal(s.cidrCalcular("1.1.1.1/33").ok, false);
});

test("bases numéricas con enteros grandes", () => {
  assert.match(s.basesConvertir("255").salida, /Hex:\s+0xff/);
  assert.match(s.basesConvertir("0b1010").salida, /Decimal: 10/);
  assert.match(s.basesConvertir("0xFFFFFFFFFFFFFFFFFF").salida, /Decimal: 4722366482869645213695/);
  assert.equal(s.basesConvertir("12x").ok, false);
});

test("líneas: ordenar con números, únicas, contar", () => {
  assert.equal(s.lineasOrdenar("b\na10\na2").salida, "a2\na10\nb");
  assert.equal(s.lineasUnicas("a\nb\na").salida, "a\nb");
  assert.match(s.lineasContar("hola mundo\nhola").salida, /Líneas: 2\nÚnicas: 2\nPalabras: 3/);
});

test("cron: próximas ejecuciones y errores", () => {
  const desde = new Date(2026, 0, 1, 10, 0, 0);
  const r = s.cronExplicar("*/15 9-17 * * 1-5", desde).salida.split("\n").slice(1);
  assert.equal(r.length, 5);
  assert.match(r[0], /10:15/); assert.match(r[1], /10:30/);
  assert.match(s.cronExplicar("0 0 1 1 *", desde).salida, /2027/);
  assert.equal(s.cronExplicar("61 * * * *").ok, false);
  assert.equal(s.cronExplicar("* * *").ok, false);
  assert.equal(s.cronExplicar("*/0 * * * *").ok, false);
});

test("cabeceras: sitio sin protecciones suspende y uno bien configurado aprueba", () => {
  const malo = s.evaluarCabeceras({ server: "nginx/1.18.0" }, false);
  assert.equal(malo.nota, "F");
  assert.ok(malo.filas.some((f) => f.nombre.includes("Fuga")));
  const bueno = s.evaluarCabeceras({
    "strict-transport-security": "max-age=31536000; includeSubDomains", "content-security-policy": "default-src 'self'; frame-ancestors 'none'",
    "x-content-type-options": "nosniff", "referrer-policy": "no-referrer", "permissions-policy": "camera=()", "cross-origin-opener-policy": "same-origin",
  });
  assert.equal(bueno.nota, "A");
  assert.equal(s.evaluarCabeceras({ "content-security-policy": "script-src 'unsafe-inline'" }).filas.find((f) => f.nombre.startsWith("Content")).estado, "aviso");
});

test("cookies: señala lo que les falta y no incluye valores", () => {
  const r = s.evaluarCookies([{ name: "sid", value: "SECRETO", domain: "a.com", secure: false, httpOnly: false, sameSite: "no_restriction", session: true }]);
  assert.deepEqual(r[0].problemas, ["sin Secure", "accesible desde JavaScript", "SameSite=None"]);
  assert.ok(!JSON.stringify(r).includes("SECRETO"));
  assert.deepEqual(s.evaluarCookies([{ name: "x", domain: "a.com", secure: true, httpOnly: true, sameSite: "lax", session: false, expirationDate: 2e9 }])[0].problemas, []);
});
