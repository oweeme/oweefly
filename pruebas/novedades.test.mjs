import assert from "node:assert/strict";
import { test } from "node:test";
import { esMasNueva, leerRelease, partes } from "../prueba/novedades-lib.js";

test("partes: lee versiones con o sin v", () => {
  assert.deepEqual(partes("v0.9.10"), [0, 9, 10]);
  assert.deepEqual(partes("1.2.3"), [1, 2, 3]);
  assert.equal(partes("hola"), null);
  assert.equal(partes(undefined), null);
});

test("esMasNueva: compara número a número, no como texto", () => {
  assert.equal(esMasNueva("0.9.5", "0.9.6"), true);
  assert.equal(esMasNueva("0.9.9", "0.9.10"), true);
  assert.equal(esMasNueva("0.9.10", "0.9.9"), false);
  assert.equal(esMasNueva("0.9.5", "0.9.5"), false);
  assert.equal(esMasNueva("0.9.5", "1.0.0"), true);
  assert.equal(esMasNueva("1.0.0", "0.99.99"), false);
  assert.equal(esMasNueva("0.9.5", "basura"), false);
});

test("leerRelease: solo versiones publicadas, con enlace de oweefly", () => {
  const ok = { tag_name: "v0.9.6", html_url: "https://github.com/oweeme/oweefly/releases/tag/v0.9.6", draft: false, prerelease: false };
  assert.deepEqual(leerRelease(ok), { version: "0.9.6", url: ok.html_url });
  assert.equal(leerRelease({ ...ok, draft: true }), null);
  assert.equal(leerRelease({ ...ok, prerelease: true }), null);
  assert.equal(leerRelease({ ...ok, html_url: "https://malo.example/x" }), null);
  assert.equal(leerRelease({ ...ok, tag_name: "nightly" }), null);
  assert.equal(leerRelease(null), null);
});
