import assert from "node:assert/strict";
import { test } from "node:test";
import { calcular } from "../prueba/calc-lib.js";

const v = (t, o) => calcular(t, o).texto;

test("aritmética básica, precedencia y paréntesis", () => {
  assert.equal(v("2+3*4"), "14");
  assert.equal(v("(2+3)*4"), "20");
  assert.equal(v("10/4"), "2.5");
  assert.equal(v("7%3"), "1");
  assert.equal(v("0.1+0.2"), "0.3");
  assert.equal(v("2×3÷6"), "1");
});

test("potencias: asociativa por la derecha y el menos va después", () => {
  assert.equal(v("2^3^2"), "512");
  assert.equal(v("-2^2"), "-4");
  assert.equal(v("2**10"), "1024");
});

test("funciones, constantes y multiplicación implícita", () => {
  assert.equal(v("sqrt(16)+abs(-3)"), "7");
  assert.equal(v("ln(e)"), "1");
  assert.equal(v("log(1000)"), "3");
  assert.equal(v("2pi"), "6.28318530718");
  assert.equal(v("3(4+1)"), "15");
  assert.equal(v("5!"), "120");
  assert.equal(v("ans*2", { ans: 21 }), "42");
});

test("trigonometría en grados y en radianes", () => {
  assert.equal(v("sin(90)", { angulos: "grados" }), "1");
  assert.equal(v("cos(180)", { angulos: "grados" }), "-1");
  assert.equal(v("sin(pi/2)"), "1");
  assert.equal(v("asin(1)", { angulos: "grados" }), "90");
});

test("errores claros y nada de ejecutar código", () => {
  assert.match(calcular("1/0").error, /cero/);
  assert.match(calcular("2+").error, /incompleta/);
  assert.match(calcular("(2+3").error, /Falta/);
  assert.match(calcular("foo(2)").error, /foo/);
  assert.match(calcular("alert(1)").error, /alert/);
  assert.equal(calcular("process.exit()").ok, false);
  assert.match(calcular("(-1)!").error, /factorial/);
  assert.equal(calcular("").ok, false);
  assert.equal(calcular("9".repeat(400)).ok, false);
  assert.equal(calcular("ln(-1)").ok, false);
});

test("números grandes y pequeños", () => {
  assert.equal(v("10^20"), "1e+20");
  assert.equal(v("1/3"), "0.333333333333");
});
