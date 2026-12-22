// Calculadora: analizador de expresiones propio (sin eval). Funciones puras.
const FUNCIONES = {
  sin: (x, g) => Math.sin(g(x)), cos: (x, g) => Math.cos(g(x)), tan: (x, g) => Math.tan(g(x)),
  asin: (x, g) => g.inv(Math.asin(x)), acos: (x, g) => g.inv(Math.acos(x)), atan: (x, g) => g.inv(Math.atan(x)),
  ln: (x) => Math.log(x), log: (x) => Math.log10(x), sqrt: (x) => Math.sqrt(x), cbrt: (x) => Math.cbrt(x),
  abs: (x) => Math.abs(x), exp: (x) => Math.exp(x), floor: (x) => Math.floor(x), ceil: (x) => Math.ceil(x), round: (x) => Math.round(x),
};
const CONSTANTES = { pi: Math.PI, e: Math.E };

export const MAX_EXPRESION = 300;

function tokenizar(texto) {
  const fichas = [];
  const re = /\s*(?:(\d+\.?\d*(?:e[+-]?\d+)?|\.\d+)|([a-zA-Zπ√]+)|(\*\*|[-+*/^%!(),×÷]))/gyi;
  let pos = 0;
  while (pos < texto.length) {
    re.lastIndex = pos;
    const m = re.exec(texto);
    if (!m) { if (!texto.slice(pos).trim()) break; throw new Error(`Carácter no válido: «${texto.slice(pos).trim()[0]}»`); }
    pos = re.lastIndex;
    if (m[1] !== undefined) fichas.push({ t: "num", v: parseFloat(m[1]) });
    else if (m[2] !== undefined) fichas.push({ t: "id", v: m[2].toLowerCase() });
    else fichas.push({ t: "op", v: { "×": "*", "÷": "/", "**": "^" }[m[3]] ?? m[3] });
  }
  return fichas;
}

// angulos: "grados" o "radianes". ans: resultado anterior.
export function calcular(texto, { angulos = "radianes", ans = 0 } = {}) {
  try {
    if (String(texto).length > MAX_EXPRESION) throw new Error("La expresión es demasiado larga.");
    const fichas = tokenizar(String(texto).replace(/π/g, "pi").replace(/√/g, "sqrt"));
    if (!fichas.length) throw new Error("Escribe una operación.");
    const grados = angulos === "grados";
    const g = Object.assign((x) => (grados ? (x * Math.PI) / 180 : x), { inv: (x) => (grados ? (x * 180) / Math.PI : x) });
    let i = 0;
    const ver = () => fichas[i];
    const op = (v) => ver()?.t === "op" && ver().v === v;
    const comer = (v) => { if (!op(v)) throw new Error(`Falta «${v}».`); i++; };

    const suma = () => {
      let a = producto();
      while (op("+") || op("-")) { const o = fichas[i++].v; const b = producto(); a = o === "+" ? a + b : a - b; }
      return a;
    };
    const producto = () => {
      let a = unario();
      for (;;) {
        if (op("*") || op("/") || op("%")) {
          const o = fichas[i++].v; const b = unario();
          if (o !== "*" && b === 0) throw new Error("No se puede dividir entre cero.");
          a = o === "*" ? a * b : o === "/" ? a / b : a % b;
        } else if (ver() && (ver().t === "num" || ver().t === "id" || op("("))) a *= unario(); // 2pi, 3(4+1)
        else return a;
      }
    };
    const unario = () => {
      if (op("-")) { i++; return -unario(); }
      if (op("+")) { i++; return unario(); }
      return potencia();
    };
    const potencia = () => {
      const base = factorial();
      if (op("^")) { i++; return Math.pow(base, unario()); } // asociativa por la derecha; -2^2 = -4
      return base;
    };
    const factorial = () => {
      let a = atomo();
      while (op("!")) {
        i++;
        if (!Number.isInteger(a) || a < 0 || a > 170) throw new Error("El factorial pide un entero entre 0 y 170.");
        let r = 1; for (let k = 2; k <= a; k++) r *= k; a = r;
      }
      return a;
    };
    const atomo = () => {
      const f = fichas[i++];
      if (!f) throw new Error("La expresión está incompleta.");
      if (f.t === "num") return f.v;
      if (f.t === "op" && f.v === "(") { const v = suma(); comer(")"); return v; }
      if (f.t === "id") {
        if (f.v in FUNCIONES) { comer("("); const x = suma(); comer(")"); return FUNCIONES[f.v](x, g); }
        if (f.v in CONSTANTES) return CONSTANTES[f.v];
        if (f.v === "ans") return ans;
        throw new Error(`No conozco «${f.v}».`);
      }
      throw new Error(`No se esperaba «${f.v}».`);
    };

    const valor = suma();
    if (i < fichas.length) throw new Error(`No se esperaba «${fichas[i].v}».`);
    if (!Number.isFinite(valor)) throw new Error("El resultado no es un número real.");
    return { ok: true, valor, texto: formatear(valor) };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

// 12 cifras significativas, sin ruido de coma flotante (0.1+0.2 -> 0.3).
export function formatear(v) {
  const r = Number.parseFloat(v.toPrecision(12));
  if (Object.is(r, -0)) return "0";
  const t = String(r);
  return Math.abs(r) >= 1e15 || (Math.abs(r) < 1e-6 && r !== 0) ? r.toExponential(6).replace(/\.?0+e/, "e") : t;
}
