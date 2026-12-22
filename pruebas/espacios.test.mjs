import assert from "node:assert/strict";
import { test } from "node:test";
import * as e from "../prueba/espacios-lib.js";

const esp = (id, urls) => ({ id, nombre: id, color: "verde", pestanas: urls.map((url) => ({ url })) });

test("nombre: limpia espacios y rechaza vacío o demasiado largo", () => {
  assert.equal(e.validarNombre("  Trabajo   Owee ").valor, "Trabajo Owee");
  assert.equal(e.validarNombre("   ").ok, false);
  assert.equal(e.validarNombre("x".repeat(41)).ok, false);
  assert.equal(e.validarNombre(undefined).ok, false);
});

test("nuevoEspacio: valida color y nombre", () => {
  const r = e.nuevoEspacio("Clientes", "azul", "id1", 5);
  assert.deepEqual(r.espacio, { id: "id1", nombre: "Clientes", color: "azul", pestanas: [], creado: 5 });
  assert.equal(e.nuevoEspacio("Clientes", "fucsia", "id1").ok, false);
  assert.equal(e.nuevoEspacio("", "azul", "id1").ok, false);
});

test("pestanasGuardables: solo web, con título recortado y fijadas", () => {
  const r = e.pestanasGuardables([
    { url: "https://oweeme.com/", title: "Owee", pinned: true },
    { url: "chrome://settings", title: "Ajustes" },
    { url: "chrome-extension://abc/nueva.html", title: "Nueva" },
    { url: "about:blank" },
    { url: "http://localhost:3000/x", title: "a".repeat(500) },
    { title: "sin url" },
  ]);
  assert.equal(r.length, 2);
  assert.deepEqual(r[0], { url: "https://oweeme.com/", titulo: "Owee", fijada: true });
  assert.equal(r[1].titulo.length, 200);
  assert.equal(r[1].fijada, false);
});

test("pestanasGuardables: usa la dirección pendiente si la pestaña aún carga", () => {
  const r = e.pestanasGuardables([{ url: "", pendingUrl: "https://example.com/" }, { url: "", pendingUrl: "chrome://x" }]);
  assert.deepEqual(r.map((p) => p.url), ["https://example.com/"]);
});

test("pestanasGuardables: respeta el máximo", () => {
  const muchas = Array.from({ length: 500 }, (_, i) => ({ url: `https://x.com/${i}` }));
  assert.equal(e.pestanasGuardables(muchas).length, e.MAX_PESTANAS);
});

test("nombreLibre: sin repetir nombres, ignorando mayúsculas", () => {
  const lista = [esp("Trabajo", []), esp("Ocio", [])];
  assert.equal(e.nombreLibre("trabajo ", lista), false);
  assert.equal(e.nombreLibre("Trabajo", lista, "Trabajo"), true);
  assert.equal(e.nombreLibre("Estudio", lista), true);
});

test("espacioPorGrupo: reconoce por título y no repite espacios ya usados", () => {
  const lista = [esp("Trabajo", []), esp("Ocio", [])];
  assert.equal(e.espacioPorGrupo("trabajo", lista), "Trabajo");
  assert.equal(e.espacioPorGrupo("Trabajo", lista, new Set(["Trabajo"])), null);
  assert.equal(e.espacioPorGrupo("", lista), null);
  assert.equal(e.COLOR_GRUPO.turquesa, "cyan");
});

test("resumen: singular y plural", () => {
  assert.equal(e.resumen(esp("a", ["https://a.com/"])), "1 pestaña");
  assert.equal(e.resumen(esp("a", [])), "0 pestañas");
});
