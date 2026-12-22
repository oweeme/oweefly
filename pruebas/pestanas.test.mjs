import assert from "node:assert/strict";
import { test } from "node:test";
import * as p from "../prueba/pestanas-lib.js";
import * as l from "../prueba/leer-lib.js";
import * as b from "../prueba/bloqueo-lib.js";
import * as c from "../prueba/copia-lib.js";

const t = (id, url, extra = {}) => ({ id, url, title: url, ...extra });

test("buscar: todas las palabras, sin tildes ni mayúsculas", () => {
  const lista = [{ id: 1, title: "Guía de Programación", url: "https://a.com/x" }, { id: 2, title: "Otra", url: "https://b.com/guia" }];
  assert.deepEqual(p.buscar(lista, "guia programacion").map((x) => x.id), [1]);
  assert.deepEqual(p.buscar(lista, "GUIA").map((x) => x.id), [1, 2]);
  assert.equal(p.buscar(lista, "").length, 2);
  assert.equal(p.buscar(lista, "zzz").length, 0);
});

test("duplicadas: ignora ancla y barra final, conserva fijada o activa", () => {
  const lista = [
    t(1, "https://a.com/x"), t(2, "https://a.com/x/#seccion"), t(3, "https://a.com/x", { active: true }),
    t(4, "https://a.com/y"), t(5, "https://a.com/y?q=1"),
    t(6, "chrome://settings"), t(7, "chrome://settings"),
    t(8, "https://b.com/", { pinned: true }), t(9, "https://b.com"),
  ];
  assert.deepEqual(p.duplicadas(lista).sort((a, b) => a - b), [1, 2, 9]);
});

test("resumir: devuelve frases en orden original y respeta el máximo", () => {
  const texto = "El navegador oweefly es un navegador ligero para desarrolladores. Hoy llovió bastante en la ciudad por la tarde. " +
    "Un navegador ligero necesita pocas extensiones y mucha velocidad. El café estaba frío al llegar a casa esa noche. " +
    "Los desarrolladores usan el navegador para probar sitios y herramientas.";
  const r = l.resumir(texto, 2);
  assert.equal(r.length, 2);
  assert.ok(texto.indexOf(r[0]) < texto.indexOf(r[1]));
  assert.ok(!r.some((f) => f.includes("café")));
  assert.deepEqual(l.resumir("Corto.", 3), []);
});

test("tiempoLectura: mínimo un minuto", () => {
  assert.equal(l.tiempoLectura("hola mundo").minutos, 1);
  assert.equal(l.tiempoLectura("palabra ".repeat(1000)).minutos, 5);
});

test("bloqueo: verifica la contraseña correcta y rechaza la errónea", async () => {
  const r = await b.crearVerificador("secreto1", 1000);
  assert.equal(r.ok, true);
  assert.equal(await b.verificar("secreto1", r.verificador), true);
  assert.equal(await b.verificar("secreto2", r.verificador), false);
  assert.equal(await b.verificar("x", null), false);
  assert.equal((await b.crearVerificador("123")).ok, false);
  assert.ok(!JSON.stringify(r.verificador).includes("secreto1"));
});

test("copia: ida y vuelta, y rechaza lo ajeno", () => {
  const copia = c.armarCopia({ postits: [{ id: "a" }], tareas: [], otra: [1], apps: "no" }, new Date("2026-01-02T00:00:00Z"));
  assert.deepEqual(Object.keys(copia.datos).sort(), ["postits", "tareas"]);
  const r = c.leerCopia(JSON.stringify(copia));
  assert.equal(r.ok, true);
  assert.equal(c.describir(r.datos), "1 notas, 0 tareas");
  assert.equal(c.leerCopia("no json").ok, false);
  assert.equal(c.leerCopia('{"formato":"otro","datos":{}}').ok, false);
  assert.equal(c.leerCopia(JSON.stringify({ formato: "oweefly-copia", datos: { x: [1] } })).ok, false);
  assert.equal(c.nombreCopia(new Date("2026-01-02T00:00:00Z")), "copia-oweefly-2026-01-02.json");
});
