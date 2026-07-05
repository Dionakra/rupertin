/* Definición de todos los módulos de cálculo.
   compute(v) -> { results[], note?, table?, draw?(cv), svg?(string) }
   svg: plantilla a escala 1:1 (mm) para descargar/imprimir PDF. */
import { RAD, toRad, fmt, mmToFracIn, fracInToMm, PIPE_SIZES, DENS } from "./pipes.js";
import { FLANGES, studBoltLen, PIPE_SPANS, DENS_DATA } from "./data.js";
import {
  npsToInches, findByDe, bwFittingDims, swThreadedDims,
  blankThickness, gasketDims, BPE_TUBE, valveF2F
} from "./fittingData.js";
import { PROFILES, DENS_FULL, UNITS, convertTemp } from "./profiles.js";
import {
  drawPipe, drawElbow, drawGore, drawCone, drawEccentric, drawBranch,
  drawInjerto, drawMitreCut, drawOffset, drawTank, drawElbowBranch, drawTurn,
  drawElbowCut, drawManifold,
  svgDevTemplate, svgCone, svgGore
} from "./draw.js";

/* Convierte un NPS textual ("4", "1 1/2", "2 1/2") a pulgadas numéricas. */
function evalNPS(s) {
  s = s.trim();
  if (s.includes(" ")) {
    const [a, b] = s.split(" ");
    return parseFrac(a) + parseFrac(b);
  }
  return parseFrac(s);
}
function parseFrac(s) {
  if (s.includes("/")) { const [n, d] = s.split("/"); return Number(n) / Number(d); }
  return Number(s);
}

export const MODULES = [
  /* === OFFSET SIMPLE === */
  /* SYSTEM.md §3.1 — Travel = O/sin(θ), Run = O/tan(θ).
     Constantes (multiplicador) = csc θ (travel) y cot θ (run).
     Ej. referencia: offset 100 mm a 45° => Travel=141.4, Run=100.0. */
  {
    id: "offset", group: "Cálculos", label: "Offset simple", icon: "offset",
    desc: "Desfase entre dos tubos paralelos con codo a un ángulo.",
    color: "sky",
    inputs: [
      { id: "O", label: "Offset (O)", unit: "mm", def: 150, hint: "Distancia perpendicular entre ejes" },
      { id: "ang", label: "Ángulo del accesorio (θ)", unit: "°", def: 45, hint: "22.5 / 30 / 45 / 60 / 90 habituales" },
      { id: "n", label: "Nº de cortes (opcional)", def: 0, hint: "0 = un solo codo. >0 = gajos" }
    ],
    compute(v) {
      const b = toRad(v.ang);
      if (Math.abs(Math.sin(b)) < 1e-6) return { results: [{ k: "Error", v: "θ no puede ser 0° ni 180°", u: "" }] };
      const travel = v.O / Math.sin(b);
      const run = v.O / Math.tan(b);
      const csc = 1 / Math.sin(b);   // multiplicador travel = O × csc
      const cot = 1 / Math.tan(b);   // multiplicador run   = O × cot
      const res = [
        { k: "Travel (diagonal)", v: fmt(travel, 1), u: "mm" },
        { k: "Run (avance)", v: fmt(run, 1), u: "mm" },
        { k: "Multiplicador Travel (csc θ)", v: fmt(csc, 3), u: "" },
        { k: "Multiplicador Run (cot θ)", v: fmt(cot, 3), u: "" }
      ];
      if (v.n > 0) {
        // como codo a gajos: deflexión por junta = θ / (n+1), etc. (referencia a módulo gajos)
        const joints = v.n + 1, delta = v.ang / joints, cut = delta / 2;
        res.push({ k: "Deflexión por junta", v: fmt(delta, 3), u: "°" });
        res.push({ k: "Ángulo de corte/bisel", v: fmt(cut, 3), u: "°" });
      }
      return {
        results: res,
        note: "Travel = O / sen(θ) = " + fmt(v.O, 1) + " × " + fmt(csc, 3) + " = " + fmt(travel, 1) + " mm.  Run = O / tan(θ) = " + fmt(run, 1) + " mm.",
        draw: (cv) => drawOffset(cv, v, { travel, run, O: v.O, ang: v.ang })
      };
    }
  },

  /* === OFFSET ROLLING (3D) === */
  /* SYSTEM.md §3.2 — True offset = √(V²+H²), Rolling angle = atan(H/V).
     Luego Travel/Run con el ángulo del accesorio elegido.
     Ej. referencia: V=300, H=400, accesorio 45° => True=500, Roll=53.13°, Travel=707.1. */
  {
    id: "rolling", group: "Cálculos", label: "Offset rolling (3D)", icon: "rolling",
    desc: "Desfase combinado vertical+horizontal (3D). Calcula el true offset y el ángulo de giro.",
    color: "sky",
    inputs: [
      { id: "V", label: "Desfase vertical (V)", unit: "mm", def: 300 },
      { id: "H", label: "Desfase horizontal (H)", unit: "mm", def: 400 },
      { id: "ang", label: "Ángulo del accesorio (θ)", unit: "°", def: 45, hint: "Ángulo del codo que vas a usar" }
    ],
    compute(v) {
      const b = toRad(v.ang);
      if (Math.abs(Math.sin(b)) < 1e-6) return { results: [{ k: "Error", v: "θ no puede ser 0° ni 180°", u: "" }] };
      const trueOff = Math.hypot(v.V, v.H);
      const roll = Math.atan2(v.H, v.V) * RAD;  // ángulo del plano del offset
      const travel = trueOff / Math.sin(b);
      const run = trueOff / Math.tan(b);
      const csc = 1 / Math.sin(b), cot = 1 / Math.tan(b);
      return {
        results: [
          { k: "True offset (√V²+H²)", v: fmt(trueOff, 1), u: "mm" },
          { k: "Rolling angle (atan H/V)", v: fmt(roll, 2), u: "°" },
          { k: "Travel (diagonal)", v: fmt(travel, 1), u: "mm" },
          { k: "Run (avance)", v: fmt(run, 1), u: "mm" },
          { k: "Multiplicador Travel", v: fmt(csc, 3), u: "" },
          { k: "Multiplicador Run", v: fmt(cot, 3), u: "" }
        ],
        note: "Marca el tubo girándolo " + fmt(roll, 2) + "° desde la vertical para alinear el plano del offset, luego corta el codo a " + fmt(v.ang, 0) + "° con true offset = " + fmt(trueOff, 1) + " mm.",
        draw: (cv) => drawOffset(cv, v, { travel, run, O: trueOff, ang: v.ang, isRolling: true })
      };
    }
  },

  /* === CONSTANTES POR ÁNGULO === */
  /* SYSTEM.md §3.1 — tabla de multiplicadores csc/cot para los ángulos estándar.
     Valores de trigonometría pura (seno/tangente). */
  {
    id: "constantes", group: "Cálculos", label: "Constantes por ángulo", icon: "tabla",
    desc: "Tabla de multiplicadores (travel = O×csc, run = O×cot) para ángulos estándar.",
    color: "sky",
    inputs: [],
    compute() {
      const angs = [5.625, 11.25, 15, 22.5, 30, 45, 60, 72, 90];
      const rows = angs.map(a => {
        const r = toRad(a);
        const s = Math.sin(r), t = Math.tan(r);
        return [a, fmt(1 / s, 3), fmt(1 / t, 3)];
      });
      return {
        table: {
          headers: ["Ángulo θ", "Travel = O × (csc θ)", "Run = O × (cot θ)"],
          rows
        },
        note: "Uso: multiplica el offset por la constante para obtener Travel o Run sin calculadora. Ej: O=150 mm a 45° → Travel = 150 × 1.414 = 212 mm."
      };
    }
  },

  /* === TAKE-OFF / GANANCIA === */
  /* SYSTEM.md §3.4 — Take-off (descuento) por accesorio.
     Regla de campo para codos de fábrica LR/SR (ASME B16.9 center-to-end):
       90° LR: take-off ≈ 1.5 × NPS
       90° SR: take-off ≈ 1.0 × NPS
       45° LR: take-off ≈ 0.625 × NPS  (aproximación de campo — verificar con tabla B16.9)
     NPS se interpreta en pulgadas; el resultado se devuelve en mm.
     Ej. referencia: codo 90° LR DN100 (4") → take-off = 1.5×4" = 6" = 152.4 mm. */
  {
    id: "takeoff", group: "Cálculos", label: "Take-off / ganancia", icon: "takeoff",
    desc: "Descuento por accesorio (center-to-end) a restar de la medida centro a centro.",
    color: "sky",
    inputs: [
      { id: "size", label: "Diámetro nominal", type: "select-size" },
      { id: "fam", label: "Tipo de codo", type: "select", options: ["90° LR (1.5·NPS)", "90° SR (1.0·NPS)", "45° LR (0.625·NPS)", "90° 3D (3·NPS)", "90° 5D (5·NPS)", "Personalizado"], def: "90° LR (1.5·NPS)" },
      { id: "kN", label: "Factor / multiplicador de NPS", def: 1.5, hint: "Solo si 'Personalizado'" },
      { id: "c2c", label: "Medida centro a centro (C-C)", unit: "mm", def: 0, hint: "0 = solo calcular take-off" }
    ],
    compute(v) {
      // select-size guarda values.de; recuperamos el NPS buscando por DE.
      const p = PIPE_SIZES.find(x => x.de === v.de) || PIPE_SIZES[12];
      const npsStr = p.nps.replace(/"/, "");
      const nps = evalNPS(npsStr);  // pulgadas
      let k = 1.5;
      if (v.fam.startsWith("90° SR")) k = 1.0;
      else if (v.fam.startsWith("45°")) k = 0.625;
      else if (v.fam.startsWith("90° 3D")) k = 3;
      else if (v.fam.startsWith("90° 5D")) k = 5;
      else if (v.fam.startsWith("Personalizado")) k = v.kN;
      const takeoff = k * nps * 25.4;  // mm
      const res = [
        { k: "NPS", v: p.nps + " (" + fmt(nps, 3) + " in)", u: "" },
        { k: "Factor aplicado", v: fmt(k, 3), u: "× NPS" },
        { k: "Take-off (por accesorio)", v: fmt(takeoff, 1), u: "mm" }
      ];
      if (v.c2c > 0) {
        const cutLen = v.c2c - 2 * takeoff;
        res.push({ k: "Longitud de corte (C-C − 2·take-off)", v: fmt(cutLen, 1), u: "mm" });
        res.push({ k: "Descuento total (2 accesorios)", v: fmt(2 * takeoff, 1), u: "mm" });
      }
      return {
        results: res,
        note: "Take-off = " + fmt(k, 3) + " × NPS (" + fmt(nps, 3) + " in) = " + fmt(takeoff, 1) + " mm.  " +
          (v.fam.startsWith("45°") ? "⚠ La constante 0.625×NPS es una aproximación de campo para el 45° LR; para trabajo crítico verifica la tabla ASME B16.9." : "")
      };
    }
  },

  /* === TUBO RECTO === */
  {
    id: "tubo", group: "Tubería", label: "Tubo recto", icon: "tubo",
    desc: "Tramo recto de tubería: diámetro interior, peso, áreas y capacidad.",
    color: "sky",
    inputs: [
      { id: "size", label: "Diámetro nominal (DN/NPS)", type: "select-size" },
      { id: "sch", label: "Schedule / espesor", type: "select-sch" },
      { id: "de", label: "Diámetro exterior (DE)", unit: "mm" },
      { id: "e", label: "Espesor (e)", unit: "mm" },
      { id: "L", label: "Longitud (L)", unit: "m", def: 6 },
      { id: "mat", label: "Material", type: "select", options: Object.keys(DENS), def: "acero_carbono" },
      { id: "Q", label: "Caudal (opcional)", unit: "m³/h", def: 0, hint: "0 = no calcular velocidad" }
    ],
    compute(v) {
      const de = v.de / 1000, e = v.e / 1000, di = de - 2 * e, rho = DENS[v.mat];
      const Am = Math.PI / 4 * (de * de - di * di);
      const Af = Math.PI / 4 * di * di;
      const pml = rho * Am, ptot = pml * v.L;
      const cap = Af * v.L * 1000;
      const res = [
        { k: "Diámetro interior (DI)", v: fmt(di * 1000), u: "mm" },
        { k: "Peso por metro", v: fmt(pml, 2), u: "kg/m" },
        { k: "Peso total", v: fmt(ptot, 1), u: "kg" },
        { k: "Sección metálica", v: fmt(Am * 1e6, 1), u: "mm²" },
        { k: "Sección de flujo", v: fmt(Af * 1e6, 1), u: "mm²" },
        { k: "Capacidad (volumen)", v: fmt(cap, 0), u: "L" },
        { k: "Área externa", v: fmt(Math.PI * de * v.L, 2), u: "m²" },
        { k: "Área interna", v: fmt(Math.PI * di * v.L, 2), u: "m²" }
      ];
      if (v.Q > 0) {
        const Q = v.Q / 3600, vel = Q / Af, Re = (vel * di) / 1e-6;
        res.push({ k: "Velocidad", v: fmt(vel, 2), u: "m/s" });
        res.push({ k: "Nº Reynolds", v: fmt(Re, 0), u: "" });
        res.push({ k: "Régimen", v: Re < 2300 ? "Laminar" : Re < 4000 ? "Transición" : "Turbulento", u: "" });
      }
      return { results: res, draw: (cv) => drawPipe(cv, v, di) };
    }
  },

  /* === CODO DE FÁBRICA === */
  {
    id: "codo", group: "Accesorios", label: "Codo de fábrica", icon: "codo",
    desc: "Codo curvo de radio largo/corto (LR/SR/3D/5D). Desarrollo y peso.",
    color: "sky",
    inputs: [
      { id: "size", label: "Diámetro nominal", type: "select-size" },
      { id: "sch", label: "Schedule", type: "select-sch" },
      { id: "de", label: "DE", unit: "mm" },
      { id: "e", label: "Espesor", unit: "mm" },
      { id: "fam", label: "Familia de radio", type: "select", options: ["Corto (1.0·DE)", "Largo (1.5·DE)", "3D (3·DE)", "5D (5·DE)", "Personalizado"], def: "Largo (1.5·DE)" },
      { id: "kR", label: "Factor R/DE (personalizado)", def: 1.5 },
      { id: "ang", label: "Ángulo total del codo", unit: "°", def: 90 },
      { id: "rho", label: "Peso lineal (opcional)", unit: "kg/m", def: 0, hint: "0 = calcular con material" }
    ],
    compute(v) {
      const k = v.fam.startsWith("Corto") ? 1 : v.fam.startsWith("Largo") ? 1.5 : v.fam.startsWith("3D") ? 3 : v.fam.startsWith("5D") ? 5 : v.kR;
      const R = k * v.de, th = toRad(v.ang), arc = R * th;
      const pml = v.rho > 0 ? v.rho : (DENS.acero_carbono * Math.PI / 4 * (Math.pow(v.de, 2) - Math.pow(v.de - 2 * v.e, 2))) / 1e6;
      return {
        results: [
          { k: "Factor R/DE", v: fmt(k, 2), u: "" },
          { k: "Radio de curvatura R", v: fmt(R, 1), u: "mm" },
          { k: "Desarrollo (centro)", v: fmt(arc, 1), u: "mm" },
          { k: "Longitud intradós", v: fmt((R - v.de / 2) * th, 1), u: "mm" },
          { k: "Longitud extradós", v: fmt((R + v.de / 2) * th, 1), u: "mm" },
          { k: "Peso aprox.", v: fmt((pml * arc) / 1000, 2), u: "kg" },
          { k: "Tangencia orientativa", v: fmt(Math.max(1.5 * v.de, R * 0.2), 0), u: "mm" }
        ],
        draw: (cv) => drawElbow(cv, v, R)
      };
    }
  },

  /* === CODO A GAJOS === */
  {
    id: "gajos", group: "Accesorios", label: "Codo a gajos (mitre)", icon: "gajos",
    desc: "Codo soldado por gajos. Ángulo de bisel, cortes y plantilla de un gajo.",
    color: "emerald",
    inputs: [
      { id: "de", label: "DE", unit: "mm", def: 114.3 },
      { id: "e", label: "Espesor", unit: "mm", def: 6 },
      { id: "ang", label: "Ángulo total del codo", unit: "°", def: 90 },
      { id: "ng", label: "Nº de gajos completos", def: 3, hint: "Más 2 medios gajos en los extremos" },
      { id: "kR", label: "Factor R/DE", def: 1.5 },
      { id: "stub", label: "Margen de espiga (plantilla)", unit: "mm", def: 30 }
    ],
    compute(v) {
      const R = v.kR * v.de, n = v.ng, joints = n + 1, delta = v.ang / joints, cut = delta / 2;
      const Lgore = R * toRad(delta), Lhalf = R * toRad(delta / 2);
      const cutback = (v.de / 2) * Math.tan(toRad(cut));
      return {
        results: [
          { k: "Radio R", v: fmt(R, 1), u: "mm" },
          { k: "Nº de juntas (cortes)", v: joints, u: "" },
          { k: "Deflexión por junta", v: fmt(delta, 3), u: "°" },
          { k: "Ángulo de corte/bisel", v: fmt(cut, 3), u: "°" },
          { k: "Cutback lateral", v: fmt(cutback, 1), u: "mm" },
          { k: "Longitud gajo completo", v: fmt(Lgore, 1), u: "mm" },
          { k: "Longitud medio gajo", v: fmt(Lhalf, 1), u: "mm" },
          { k: "Desarrollo total", v: fmt(R * toRad(v.ang), 1), u: "mm" }
        ],
        note: "Cada gajo se corta por ambos extremos a " + fmt(cut, 3) + "° (espejo). El primero y último son medios gajos.",
        draw: (cv) => drawGore(cv, v, delta, cut, R),
        svg: svgGore({ de: v.de, Lg: Lgore, cut, title: "Gajo codo " + v.ang + "°" })
      };
    }
  },

  /* === REDUCCIÓN CONCÉNTRICA === */
  {
    id: "redconc", group: "Accesorios", label: "Reducción concéntrica", icon: "redconc",
    desc: "Reducción cónica concéntrica. Ángulo y plantilla (sector de cono).",
    color: "emerald",
    inputs: [
      { id: "d1", label: "Diámetro mayor (D1)", unit: "mm", def: 219.1 },
      { id: "d2", label: "Diámetro menor (D2)", unit: "mm", def: 114.3 },
      { id: "L", label: "Longitud (L)", unit: "mm", def: 200 },
      { id: "e", label: "Espesor", unit: "mm", def: 6 }
    ],
    compute(v) {
      const rb = v.d1 / 2, rs = v.d2 / 2;
      const semi = Math.atan2(rb - rs, v.L);
      const slant = Math.sqrt(v.L * v.L + (rb - rs) * (rb - rs));
      const Rg = rb / Math.sin(semi), Rp = rs / Math.sin(semi);
      const phi = Math.sin(semi) * 360;
      const areaLateral = Math.PI * (rb + rs) * slant;
      const peso = (7850 * areaLateral * v.e) / 1e9;
      return {
        results: [
          { k: "Semi-ángulo del cono", v: fmt(semi * RAD, 3), u: "°" },
          { k: "Ángulo total del cono", v: fmt(2 * semi * RAD, 3), u: "°" },
          { k: "Generatriz (slant)", v: fmt(slant, 1), u: "mm" },
          { k: "Radio sector grande (Rg)", v: fmt(Rg, 1), u: "mm" },
          { k: "Radio sector pequeño (Rp)", v: fmt(Rp, 1), u: "mm" },
          { k: "Ángulo del sector", v: fmt(phi, 2), u: "°" },
          { k: "Área lateral", v: fmt(areaLateral / 1e6, 3), u: "m²" },
          { k: "Peso aprox.", v: fmt(peso, 2), u: "kg" }
        ],
        note: "Plantilla: sector de " + fmt(phi, 2) + "° entre radios " + fmt(Rp, 1) + " mm y " + fmt(Rg, 1) + " mm.",
        draw: (cv) => drawCone(cv, Rg, Rp, phi),
        svg: svgCone({ Rg, Rp, phi, title: "Reducción concéntrica " + fmt(v.d1, 0) + "→" + fmt(v.d2, 0) })
      };
    }
  },

  /* === REDUCCIÓN EXCÉNTRICA === */
  {
    id: "redecc", group: "Accesorios", label: "Reducción excéntrica", icon: "redecc",
    desc: "Reducción cónica excéntrica (un lado alineado). Plantilla por líneas paralelas.",
    color: "emerald",
    inputs: [
      { id: "d1", label: "Diámetro mayor (D1)", unit: "mm", def: 219.1 },
      { id: "d2", label: "Diámetro menor (D2)", unit: "mm", def: 114.3 },
      { id: "L", label: "Longitud (L)", unit: "mm", def: 300 },
      { id: "offset", label: "Offset (desplazamiento)", unit: "mm", def: 52.4, hint: "Lado alineado: offset = (D1−D2)/2" },
      { id: "e", label: "Espesor", unit: "mm", def: 6 },
      { id: "N", label: "Divisiones de la plantilla", def: 24 }
    ],
    compute(v) {
      const rb = v.d1 / 2, rs = v.d2 / 2, o = v.offset;
      const g = (theta) => Math.sqrt(v.L * v.L + (rb - rs) * (rb - rs) + o * o - 2 * (rb - rs) * o * Math.sin(theta));
      let mn = 1e9, mx = -1e9;
      for (let i = 0; i <= v.N; i++) { const gi = g((2 * Math.PI * i) / v.N); mn = Math.min(mn, gi); mx = Math.max(mx, gi); }
      return {
        results: [
          { k: "Offset", v: fmt(o, 1), u: "mm" },
          { k: "Ángulo lado inclinado", v: fmt(Math.atan2(o, v.L) * RAD, 3), u: "°" },
          { k: "Generatriz mín. (alineado)", v: fmt(mn, 1), u: "mm" },
          { k: "Generatriz máx. (opuesto)", v: fmt(mx, 1), u: "mm" },
          { k: "Diferencia (desnivel)", v: fmt(mx - mn, 1), u: "mm" },
          { k: "Ancho plantilla (π·D1)", v: fmt(Math.PI * v.d1, 0), u: "mm" }
        ],
        note: "Base = π·D1 = " + fmt(Math.PI * v.d1, 0) + " mm. Curva superior = desarrollo del extremo menor.",
        draw: (cv) => drawEccentric(cv, v, o, rb, rs),
        svg: svgDevTemplate({ W: Math.PI * v.d1, h: g, mn, mx, stub: 0, N: v.N, title: "Reducción excéntrica " + fmt(v.d1, 0) + "→" + fmt(v.d2, 0) })
      };
    }
  },

  /* === INTERSECCIÓN TUBO-RAMA (TEE / Y) con espesor y chaflán === */
  {
    id: "rama", group: "Plantillas", label: "Intersección tubo-rama", icon: "rama",
    desc: "Plantilla de corte de la RAMA soldada a un tubo MADRE. Tee (90°) o Y, con espesor y chaflán.",
    color: "amber",
    inputs: [
      { id: "dm", label: "DE tubo madre (header)", unit: "mm", def: 168.3 },
      { id: "dr", label: "DE rama (branch)", unit: "mm", def: 114.3 },
      { id: "e_r", label: "Espesor de la rama", unit: "mm", def: 6, hint: "Para curva interior (chaflán)" },
      { id: "beta", label: "Ángulo de la rama (β)", unit: "°", def: 90, hint: "90 = tee recto; 45 = Y común" },
      { id: "chafl", label: "Ángulo de chaflán (bisel)", unit: "°", def: 30, hint: "Ángulo de bisel de soldadura" },
      { id: "stub", label: "Espiga (stub) a añadir", unit: "mm", def: 50 },
      { id: "N", label: "Divisiones de la plantilla", def: 48 }
    ],
    compute(v) {
      const R = v.dm / 2, r = v.dr / 2;
      if (r > R) return { results: [{ k: "Error", v: "La rama debe ser ≤ que el madre", u: "" }] };
      const b = toRad(v.beta);
      if (Math.abs(Math.sin(b)) < 1e-6) return { results: [{ k: "Error", v: "β no puede ser 0° ni 180°", u: "" }] };
      const r_i = v.e_r > 0 ? Math.max(0, r - v.e_r) : r;
      const h = (theta) => (Math.sqrt(Math.max(0, R * R - (r * Math.cos(theta)) * (r * Math.cos(theta)))) - r * Math.sin(theta) * Math.cos(b)) / Math.sin(b);
      const hInner = r_i < r ? (theta) => (Math.sqrt(Math.max(0, R * R - (r_i * Math.cos(theta)) * (r_i * Math.cos(theta)))) - r_i * Math.sin(theta) * Math.cos(b)) / Math.sin(b) : null;
      let mn = 1e9, mx = -1e9;
      for (let i = 0; i <= v.N; i++) { const hi = h((2 * Math.PI * i) / v.N); mn = Math.min(mn, hi); mx = Math.max(mx, hi); }
      const bevelAxial = v.e_r > 0 && v.chafl > 0 ? v.e_r / Math.tan(toRad(v.chafl)) : 0;
      return {
        results: [
          { k: "R tubo madre", v: fmt(R, 1), u: "mm" },
          { k: "R rama (exterior)", v: fmt(r, 1), u: "mm" },
          { k: "R rama (interior)", v: fmt(r_i, 1), u: "mm" },
          { k: "Ancho plantilla (π·Dr)", v: fmt(Math.PI * v.dr, 0), u: "mm" },
          { k: "Profundidad máx. de corte", v: fmt(mx - mn, 1), u: "mm" },
          { k: "Marca 0°", v: fmt(h(0), 1), u: "mm" },
          { k: "Marca 90°", v: fmt(h(Math.PI / 2), 1), u: "mm" },
          { k: "Marca 180°", v: fmt(h(Math.PI), 1), u: "mm" },
          { k: "Marca 270°", v: fmt(h(3 * Math.PI / 2), 1), u: "mm" },
          { k: "Chaflán (offset axial)", v: fmt(bevelAxial, 1), u: "mm" }
        ],
        note: "θ=0°/180° = alineados con el eje del tubo madre (corte más profundo). Línea roja = exterior (marcado), línea azul = interior (chaflán " + fmt(v.chafl, 0) + "°).",
        draw: (cv) => drawBranch(cv, v, h, mx, mn, { hInner }),
        svg: svgDevTemplate({ W: Math.PI * v.dr, h, mn, mx, stub: v.stub, N: v.N, inner: hInner ? { h: hInner } : null, title: "Rama " + fmt(v.dr, 0) + " sobre madre " + fmt(v.dm, 0) + " β=" + fmt(v.beta, 0) + "°" })
      };
    }
  },

  /* === INJERTO DE TUBO A TUBO (3D, con offset, azimut y chaflán) === */
  {
    id: "injerto", group: "Plantillas", label: "Injerto de tubo a tubo", icon: "injerto",
    desc: "Injerto de una rama sobre un tubo madre con offset (cota) y azimut. Modos: al eje, al top, al bop o a cota. Plantilla con espesor y chaflán.",
    color: "rose",
    inputs: [
      { id: "dm", label: "DE tubo madre (header)", unit: "mm", def: 219.1 },
      { id: "dr", label: "DE rama (branch)", unit: "mm", def: 114.3 },
      { id: "e_r", label: "Espesor de la rama", unit: "mm", def: 6, hint: "Para curva interior (chaflán)" },
      { id: "beta", label: "Ángulo rama−eje madre (β)", unit: "°", def: 45, hint: "Ángulo entre ejes. 90 = perpendicular" },
      { id: "alfa", label: "Azimut plano del injerto (α)", unit: "°", def: 90, hint: "Dirección hacia donde se inclina la rama, desde la horizontal" },
      { id: "modo", label: "Modo de injerto", type: "select",
        options: ["Injerto al eje", "Injerto al top", "Injerto al bop", "Injerto a cota"],
        def: "Injerto al eje",
        hint: "eje=0; top=+(R−r) en α; bop=−(R−r); cota=manual (c, φ)" },
      { id: "c", label: "Distancia de offset / cota (c)", unit: "mm", def: 20, hint: "Sólo modo 'a cota'" },
      { id: "fi", label: "Ángulo del offset desde horizontal (φ)", unit: "°", def: 90, hint: "Sólo modo 'a cota'. 90=vertical, 0=horizontal" },
      { id: "chafl", label: "Ángulo de chaflán (bisel)", unit: "°", def: 30 },
      { id: "stub", label: "Espiga (stub) a añadir", unit: "mm", def: 50 },
      { id: "N", label: "Divisiones de la plantilla", def: 48 }
    ],
    compute(v) {
      const R = v.dm / 2, r = v.dr / 2;
      if (r > R) return { results: [{ k: "Error", v: "La rama debe ser ≤ que el madre", u: "" }] };
      const b = toRad(v.beta);
      if (Math.abs(Math.sin(b)) < 1e-6) return { results: [{ k: "Error", v: "β no puede ser 0° ni 180°", u: "" }] };

      // Offset (ey, ez) en la sección transversal (Y horizontal, Z vertical) según modo
      let c = 0, phi = v.alfa, modoDesc = "";
      if (v.modo === "Injerto al eje") { c = 0; modoDesc = "Al eje (offset = 0)"; }
      else if (v.modo === "Injerto al top") { c = R - r; phi = v.alfa; modoDesc = "Al top (offset = R − r = " + fmt(R - r, 1) + " mm, en el plano del injerto)"; }
      else if (v.modo === "Injerto al bop") { c = R - r; phi = v.alfa + 180; modoDesc = "Al bop (offset = −(R − r) = " + fmt(-(R - r), 1) + " mm, opuesto al plano)"; }
      else { c = v.c; phi = v.fi; modoDesc = "A cota (c = " + fmt(v.c, 1) + " mm, φ = " + fmt(v.fi, 1) + "° desde horizontal)"; }

      const ey = c * Math.cos(toRad(phi));
      const ez = c * Math.sin(toRad(phi));
      // Δ = ángulo entre dirección del offset y dirección del plano del injerto (α)
      const dDelta = phi - v.alfa;
      const E = c * Math.cos(toRad(dDelta));   // offset proyectado sobre el plano del injerto
      const F = c * Math.sin(toRad(dDelta));   // offset perpendicular al plano del injerto
      const eMax = R - r;
      const fits = Math.abs(F) <= r - 1e-6 && c <= eMax + 1e-6; // la rama debe caber

      // Altura de corte exterior: t(θ) = [√(R² − (F − r·cosθ)²) − E − r·cosβ·senθ] / senβ
      // (θ=0 => alineado con el eje del madre => corte más profundo)
      const cosb = Math.cos(b), sinb = Math.sin(b);
      const h = (theta) => {
        const arg = R * R - Math.pow(F - r * Math.cos(theta), 2);
        if (arg < 0) return NaN;
        return (Math.sqrt(arg) - E - r * cosb * Math.sin(theta)) / sinb;
      };
      const r_i = v.e_r > 0 ? Math.max(0, r - v.e_r) : r;
      const hInner = r_i < r ? (theta) => {
        const arg = R * R - Math.pow(F - r_i * Math.cos(theta), 2);
        if (arg < 0) return NaN;
        return (Math.sqrt(arg) - E - r_i * cosb * Math.sin(theta)) / sinb;
      } : null;
      let mn = 1e9, mx = -1e9;
      for (let i = 0; i <= v.N; i++) { const hi = h((2 * Math.PI * i) / v.N); if (isFinite(hi)) { mn = Math.min(mn, hi); mx = Math.max(mx, hi); } }
      const bevelAxial = v.e_r > 0 && v.chafl > 0 ? v.e_r / Math.tan(toRad(v.chafl)) : 0;

      return {
        results: [
          { k: "R tubo madre", v: fmt(R, 1), u: "mm" },
          { k: "R rama (exterior)", v: fmt(r, 1), u: "mm" },
          { k: "R rama (interior)", v: fmt(r_i, 1), u: "mm" },
          { k: "Modo", v: v.modo, u: "" },
          { k: "Offset aplicado (c)", v: fmt(c, 1), u: "mm" },
          { k: "φ offset (desde horizontal)", v: fmt(phi, 1), u: "°" },
          { k: "E (offset en plano injerto)", v: fmt(E, 1), u: "mm" },
          { k: "F (offset ⟂ plano)", v: fmt(F, 1), u: "mm" },
          { k: "Offset máx. admisible", v: fmt(eMax, 1), u: "mm" },
          { k: "¿Cabe la rama?", v: fits ? "Sí" : "No (ajusta c/φ/α)", u: "" },
          { k: "Ancho plantilla (π·Dr)", v: fmt(Math.PI * v.dr, 0), u: "mm" },
          { k: "Profundidad de corte", v: fmt(mx - mn, 1), u: "mm" },
          { k: "Marca 0°", v: fmt(h(0), 1), u: "mm" },
          { k: "Marca 90°", v: fmt(h(Math.PI / 2), 1), u: "mm" },
          { k: "Marca 180°", v: fmt(h(Math.PI), 1), u: "mm" },
          { k: "Marca 270°", v: fmt(h(3 * Math.PI / 2), 1), u: "mm" },
          { k: "Chaflán (offset axial)", v: fmt(bevelAxial, 1), u: "mm" }
        ],
        note: modoDesc + ".  ·  t(θ) = [√(R² − (F − r·cosθ)²) − E − r·cosβ·senθ] / senβ, con E=c·cos(φ−α), F=c·sen(φ−α).  θ=0°/180° = alineados con el eje del madre (corte más profundo); θ=90°/270° = perpendiculares." +
          (fits ? "" : "  ⚠ La rama no cabe: ajusta c, φ o α."),
        draw: (cv) => drawInjerto(cv, v, { h, hInner, mx, mn, R, r, r_i, ey, ez, alfa: v.alfa, beta: v.beta }),
        svg: svgDevTemplate({ W: Math.PI * v.dr, h, mn, mx, stub: v.stub, N: v.N, inner: hInner ? { h: hInner } : null, title: "Injerto rama " + fmt(v.dr, 0) + " sobre madre " + fmt(v.dm, 0) + " β=" + fmt(v.beta, 0) + "° " + v.modo })
      };
    }
  },

  /* === CORTE OBLICUO === */
  {
    id: "corte", group: "Plantillas", label: "Corte oblicuo de tubo", icon: "corte",
    desc: "Plantilla para cortar el extremo de un tubo a un ángulo de bisel.",
    color: "amber",
    inputs: [
      { id: "de", label: "DE", unit: "mm", def: 114.3 },
      { id: "ang", label: "Ángulo de corte (respecto al eje)", unit: "°", def: 30, hint: "90° = corte recto" },
      { id: "stub", label: "Longitud mínima del tubo", unit: "mm", def: 200 }
    ],
    compute(v) {
      const r = v.de / 2, a = toRad(v.ang), amp = r * Math.tan(Math.PI / 2 - a);
      const h = (theta) => v.stub + amp - amp * Math.cos(theta);
      const mn = v.stub, mx = v.stub + 2 * amp;
      return {
        results: [
          { k: "Radio", v: fmt(r, 1), u: "mm" },
          { k: "Semi-amplitud del corte", v: fmt(amp, 1), u: "mm" },
          { k: "Cutback total (mayor−menor)", v: fmt(2 * amp, 1), u: "mm" },
          { k: "Lado mayor (tubo+stub)", v: fmt(v.stub + amp, 1), u: "mm" },
          { k: "Lado menor (stub)", v: fmt(v.stub, 1), u: "mm" },
          { k: "Ancho plantilla (π·DE)", v: fmt(Math.PI * v.de, 0), u: "mm" }
        ],
        note: "La curva de corte desarrollada es una sinusoidal de amplitud " + fmt(amp, 1) + " mm.",
        draw: (cv) => drawMitreCut(cv, v, amp),
        svg: svgDevTemplate({ W: Math.PI * v.de, h, mn, mx, stub: 0, N: 96, title: "Corte oblicuo " + v.ang + "° DE" + fmt(v.de, 0) })
      };
    }
  },

  /* === PÉRDIDAS DE CARGA === */
  {
    id: "perdidas", group: "Hidráulica", label: "Pérdidas de carga", icon: "perdidas",
    desc: "Fricción (Darcy–Weisbach/Colebrook) + accesorios (K). Presión y potencia.",
    color: "sky",
    inputs: [
      { id: "Q", label: "Caudal", unit: "m³/h", def: 50 },
      { id: "di", label: "Diámetro interior (DI)", unit: "mm", def: 150 },
      { id: "L", label: "Longitud recta", unit: "m", def: 120 },
      { id: "rug", label: "Rugosidad (ε)", unit: "mm", def: 0.045, hint: "Acero nuevo≈0.045; usado≈0.15; PVC≈0.0015" },
      { id: "nu", label: "Viscosidad cinemática", unit: "m²/s", def: 1e-6, hint: "Agua 20°C≈1e-6" },
      { id: "rho", label: "Densidad", unit: "kg/m³", def: 1000 },
      { id: "Ktot", label: "Σ K accesorios", def: 5, hint: "Ver tabla 'Coeficientes K y Le/D'" }
    ],
    compute(v) {
      const di = v.di / 1000, A = (Math.PI / 4) * di * di, Q = v.Q / 3600;
      const vel = Q / A, Re = (vel * di) / v.nu, relrug = v.rug / 1000 / di;
      const f = Re < 2300 ? 64 / Re : 0.25 / Math.pow(Math.log10(relrug / 3.7 + 5.74 / Math.pow(Re, 0.9)), 2);
      const hf = (f * v.L / di) * (vel * vel) / (2 * 9.81);
      const hm = (v.Ktot * vel * vel) / (2 * 9.81);
      const htot = hf + hm;
      return {
        results: [
          { k: "Velocidad", v: fmt(vel, 2), u: "m/s" },
          { k: "Nº Reynolds", v: fmt(Re, 0), u: "" },
          { k: "Régimen", v: Re < 2300 ? "Laminar" : Re < 4000 ? "Transición" : "Turbulento", u: "" },
          { k: "Factor fricción f", v: fmt(f, 4), u: "" },
          { k: "Pérdida por fricción", v: fmt(hf, 2), u: "m" },
          { k: "Pérdida por accesorios", v: fmt(hm, 2), u: "m" },
          { k: "Pérdida total", v: fmt(htot, 2), u: "m c.c." },
          { k: "Caída de presión", v: fmt((v.rho * 9.81 * htot) / 1e5, 3), u: "bar" },
          { k: "Potencia hidráulica", v: fmt((v.rho * 9.81 * Q * htot) / 1000, 2), u: "kW" }
        ]
      };
    }
  },

  /* === COEFICIENTES K / Le/D === */
  {
    id: "leq", group: "Hidráulica", label: "Coeficientes K y Le/D", icon: "leq",
    desc: "Tabla de referencia de coeficientes de resistencia (K) y longitud equivalente.",
    color: "sky",
    inputs: [],
    compute() {
      const rows = [
        ["Codo 90° LR (roscado)", 0.3, 30], ["Codo 90° SR (roscado)", 0.5, 30],
        ["Codo 45° (roscado)", 0.2, 16], ["Codo 90° fábrica (soldado LR)", 0.3, 14],
        ["Codo 90° a gajos (3 gajos)", 0.4, 20], ["Curva 90° R=1.5D", 0.2, 10],
        ["Tee paso recto", 0.2, 10], ["Tee derivación (rama)", 1.0, 60],
        ["Reducción concéntrica", 0.2, 15], ["Reducción excéntrica", 0.2, 15],
        ["Válvula de compuerta abierta", 0.15, 8], ["Válvula de globo abierta", 10, 300],
        ["Válvula de retención (check)", 2.0, 100], ["Válvula de bola abierta", 0.05, 3],
        ["Válvula mariposa abierta", 0.3, 40], ["Entrada de tanque (en bordes)", 0.5, 20],
        ["Salida de tanque", 1.0, 30], ["Filtro (tempor.)", 1.5, 100]
      ];
      return { table: { headers: ["Accesorio", "K", "Le/D"], rows } };
    }
  },

  /* === TABLA DE TUBERÍAS === */
  {
    id: "tabla", group: "Referencia", label: "Tabla de tuberías", icon: "tabla",
    desc: "Dimensiones ASME B36.10M: DN/NPS, DE y espesores STD, XS, XXS.",
    color: "sky",
    inputs: [],
    compute() {
      return {
        table: {
          headers: ["DN", "NPS", "DE (mm)", "STD (mm)", "XS (mm)", "XXS (mm)"],
          rows: PIPE_SIZES.map(p => [p.dn, p.nps, p.de, p.sch.STD ?? "—", p.sch.XS ?? "—", p.sch.XXS ?? "—"])
        }
      };
    }
  },

  /* === CONVERSOR DE UNIDADES (ampliado) === */
  {
    id: "conv", group: "Referencia", label: "Conversor de unidades", icon: "conv",
    desc: "Longitud, masa, volumen, presión, ángulo, temperatura, área, potencia, velocidad y par.",
    color: "sky",
    inputs: [
      { id: "val", label: "Valor", def: 1 },
      { id: "magn", label: "Magnitud", type: "select",
        options: Object.keys(UNITS), def: "Longitud" },
      { id: "de", label: "Unidad origen (de)", def: "m", hint: "Ej: m, mm, in, ft, km..." },
      { id: "a", label: "Unidad destino (a)", def: "ft", hint: "Igual que origen, misma magnitud" }
    ],
    compute(v) {
      const M = UNITS[v.magn];
      if (!M) return { results: [{ k: "Error", v: "Magnitud no válida", u: "" }] };
      const from = v.de, to = v.a;
      let outVal;
      if (v.magn === "Temperatura") {
        outVal = convertTemp(Number(v.val), from, to);
      } else {
        const uFrom = M.units.find(u => u.name === from);
        const uTo = M.units.find(u => u.name === to);
        if (!uFrom || !uTo) return { results: [{ k: "Error", v: "Unidad no encontrada en " + v.magn, u: "" }] };
        outVal = (Number(v.val) * uFrom.f) / uTo.f;
      }
      const available = M.units.map(u => u.name).join(", ");
      return {
        results: [
          { k: "Valor entrada", v: fmt(Number(v.val), 4), u: from },
          { k: "Valor convertido", v: fmt(outVal, 6), u: to },
          { k: "Unidad base (SI)", v: M.base, u: "" }
        ],
        note: "Unidades disponibles para " + v.magn + ": " + available + "."
      };
    }
  },

  /* === BRIDAS (ANSI B16.5) === */
  /* Dimensiones de bridas clase 150/300 + estimación de espárrago y peso.
     Datos de referencia en data.js (cite ASME B16.5). */
  {
    id: "bridas", group: "Accesorios", label: "Bridas (ANSI B16.5)", icon: "brida",
    desc: "Dimensiones de brida, círculo de pernos, espárragos y peso.",
    color: "sky",
    inputs: [
      { id: "size", label: "Diámetro nominal", type: "select-size" },
      { id: "clase", label: "Clase de brida", type: "select", options: ["150", "300"], def: "150" }
    ],
    compute(v) {
      const p = PIPE_SIZES.find(x => x.de === v.de) || PIPE_SIZES[12];
      const tabla = FLANGES[v.clase] || FLANGES[150];
      const f = tabla.find(x => x.dn === p.dn) || tabla[tabla.length - 1];
      const Dbolt = Number((f.bolt.match(/M(\d+)/) || [0, 16])[1]);
      const stud = studBoltLen(f.t, Dbolt);
      const rho = 7850;
      // Peso del disco = π/4 × (OD² − bore²) × t.  bore ≈ DE del tubo (WN).
      const bore = v.de;
      const areaDisco = Math.PI / 4 * (Math.pow(f.OD, 2) - Math.pow(bore, 2));
      const peso = (areaDisco * f.t) / 1e9 * rho;  // mm³ → m³ (1e9) → kg
      return {
        results: [
          { k: "NPS / DN", v: p.nps + "  (DN" + p.dn + ")", u: "" },
          { k: "Clase", v: v.clase, u: "#" },
          { k: "Diámetro exterior brida (OD)", v: fmt(f.OD, 1), u: "mm" },
          { k: "Círculo de pernos (BC)", v: fmt(f.BC, 1), u: "mm" },
          { k: "Nº de pernos", v: f.n, u: "" },
          { k: "Diámetro del taladro", v: fmt(f.hole, 1), u: "mm" },
          { k: "Espesor de brida (t)", v: fmt(f.t, 1), u: "mm" },
          { k: "Perno recomendado", v: f.bolt, u: "" },
          { k: "Long. espárrago (estimada)", v: fmt(stud, 0), u: "mm", hint: "Par WN, redondeo a 5 mm" },
          { k: "Peso aprox. (1 brida)", v: fmt(peso, 1), u: "kg" }
        ],
        note: "Dimensiones según ASME B16.5 (referencia — verifica con la tabla oficial). Longitud de espárrago estimada: 2·t + 2·(0.875·D) + holgura, redondeada a 5 mm."
      };
    }
  },

  /* === PRUEBA HIDROSTÁTICA === */
  /* Código aplicable: ASME B31.3 (factor 1.5) o EN 13480 (factor 1.43).
     P_test = f × P_diseño × (S_20 / S_T) — corrección por tensión a temp.
     Si no se conoce la relación, usar 1.0. */
  {
    id: "hidro", group: "Hidráulica", label: "Prueba hidrostáulica", icon: "hidro",
    desc: "Presión de prueba neumática/hidrostática según código (B31.3 / EN 13480).",
    color: "sky",
    inputs: [
      { id: "Pd", label: "Presión de diseño", unit: "bar", def: 10 },
      { id: "codigo", label: "Código", type: "select", options: ["ASME B31.3 (f=1.5)", "EN 13480 (f=1.43)"], def: "ASME B31.3 (f=1.5)" },
      { id: "Sr", label: "Relación tensiones S20/ST", def: 1, hint: "1.0 si no se conoce" },
      { id: "tipo", label: "Tipo de prueba", type: "select", options: ["Hidrostática", "Neumática"], def: "Hidrostática" }
    ],
    compute(v) {
      const f = v.codigo.startsWith("ASME") ? 1.5 : 1.43;
      const Pf = v.tipo === "Neumática" ? 1.20 : f;  // neumática: 1.20×Pd (B31.3 §345)
      const Sr = Math.max(1, v.Sr);
      const Pt = Pf * v.Pd * (v.tipo === "Neumática" ? 1 : Sr);
      return {
        results: [
          { k: "Código", v: v.codigo, u: "" },
          { k: "Factor de prueba", v: fmt(Pf, 2), u: "" },
          { k: "Presión de diseño", v: fmt(v.Pd, 2), u: "bar" },
          { k: "Relación S20/ST", v: fmt(Sr, 3), u: "" },
          { k: "Presión de prueba (Pt)", v: fmt(Pt, 2), u: "bar" },
          { k: "Pt en MPa", v: fmt(Pt / 10, 3), u: "MPa" },
          { k: "Pt en psi", v: fmt(Pt * 14.5038, 1), u: "psi" }
        ],
        note: (v.tipo === "Neumática"
          ? "⚠ Prueba neumática: factor 1.20×Pd (B31.3 §345.5). Riesgo de energía almacenada — seguir precauciones del código."
          : "P_test = " + fmt(Pf, 2) + " × " + fmt(v.Pd, 2) + " × (S20/ST = " + fmt(Sr, 3) + ") = " + fmt(Pt, 2) + " bar.  Si Sr=1, Pt = " + fmt(Pf, 2) + " × Pd.")
      };
    }
  },

  /* === PESO DE CHAPA / PLACA === */
  {
    id: "chapa", group: "Cálculos", label: "Peso de chapa/placa", icon: "chapa",
    desc: "Peso de una placa rectangular a partir de dimensiones y material.",
    color: "sky",
    inputs: [
      { id: "a", label: "Lado a", unit: "mm", def: 1000 },
      { id: "b", label: "Lado b", unit: "mm", def: 500 },
      { id: "e", label: "Espesor (e)", unit: "mm", def: 6 },
      { id: "mat", label: "Material", type: "select", options: Object.keys(DENS_DATA), def: "acero_carbono" },
      { id: "n", label: "Nº de piezas", def: 1 }
    ],
    compute(v) {
      const rho = DENS_DATA[v.mat];
      const vol = (v.a / 1000) * (v.b / 1000) * (v.e / 1000);
      const peso = vol * rho * v.n;
      const area = (v.a / 1000) * (v.b / 1000);
      return {
        results: [
          { k: "Área", v: fmt(area, 3), u: "m²" },
          { k: "Volumen (por pieza)", v: fmt(vol, 4), u: "m³" },
          { k: "Peso (por pieza)", v: fmt(peso / v.n, 2), u: "kg" },
          { k: "Nº de piezas", v: v.n, u: "" },
          { k: "Peso total", v: fmt(peso, 2), u: "kg" }
        ],
        note: "Peso = área × espesor × densidad = " + fmt(area, 3) + " m² × " + fmt(v.e, 1) + " mm × " + fmt(rho, 0) + " kg/m³."
      };
    }
  },

  /* === DEPÓSITO CILÍNDRICO === */
  /* Volumen total y volumen parcial según nivel de llenado.
     Vertical: V = π·r²·h. Horizontal (parcial): segmento circular. */
  {
    id: "deposito", group: "Cálculos", label: "Depósito cilíndrico", icon: "deposito",
    desc: "Volumen (total y parcial) de un depósito cilíndrico vertical u horizontal.",
    color: "sky",
    inputs: [
      { id: "D", label: "Diámetro (D)", unit: "mm", def: 1200 },
      { id: "L", label: "Longitud/altura (L)", unit: "mm", def: 3000 },
      { id: "orient", label: "Orientación", type: "select", options: ["Vertical", "Horizontal"], def: "Vertical" },
      { id: "nivel", label: "Nivel de llenado (h)", unit: "mm", def: 0, hint: "0 = volumen total" }
    ],
    compute(v) {
      const r = v.D / 2;
      const Dm = v.D / 1000, Lm = v.L / 1000;
      const volTotal = Math.PI * (r * r) * v.L / 1e6; // L (mm³ → L: /1e6)
      let volParc, fillRatio;
      if (v.nivel <= 0) {
        volParc = volTotal; fillRatio = 1;
      } else if (v.nivel >= v.D) {
        volParc = volTotal; fillRatio = 1;
      } else if (v.orient === "Vertical") {
        fillRatio = v.nivel / v.D;
        volParc = volTotal * fillRatio;
      } else {
        // Horizontal: segmento circular de altura h sobre D
        const h = v.nivel;
        const seg = (r * r) * Math.acos((r - h) / r) - (r - h) * Math.sqrt(Math.max(0, 2 * r * h - h * h));
        volParc = seg * v.L / 1e6; // mm³ → L
        fillRatio = volParc / volTotal;
      }
      return {
        results: [
          { k: "Diámetro", v: fmt(v.D, 0), u: "mm" },
          { k: "Longitud/altura", v: fmt(v.L, 0), u: "mm" },
          { k: "Orientación", v: v.orient, u: "" },
          { k: "Volumen total", v: fmt(volTotal, 0), u: "L" },
          { k: "Volumen total", v: fmt(volTotal / 1000, 3), u: "m³" },
          { k: "Volumen parcial", v: fmt(volParc, 0), u: "L" },
          { k: "Nivel de llenado", v: fmt(fillRatio * 100, 0), u: "%" }
        ],
        note: v.orient === "Vertical"
          ? "V = π·r²·h = π × (" + fmt(r, 1) + " mm)² × " + fmt(v.L, 0) + " mm = " + fmt(volTotal, 0) + " L."
          : "Horizontal: volumen total = π·r²·L. Parcial = segmento circular × L.",
        draw: (cv) => drawTank(cv, v, { vol: volParc, fillRatio })
      };
    }
  },

  /* === ESPESOR DE CIEGA / TAPA PLANA === */
  /* Tapa plana (blank/blind) — fórmula de placa plana simply supported:
     t = d · √(C · P / S) + CA, con C≈0.3 (B16.48/BPV VIII UG-34).
     Para brida ciega: ver B16.5/B16.48 por diámetro. */
  {
    id: "ciegas", group: "Cálculos", label: "Espesor de ciega/tapa", icon: "ciegas",
    desc: "Espesor mínimo de una tapa ciega plana sometida a presión.",
    color: "sky",
    inputs: [
      { id: "d", label: "Diámetro efectivo (d)", unit: "mm", def: 100 },
      { id: "P", label: "Presión de diseño", unit: "bar", def: 10 },
      { id: "S", label: "Tensión admisible (S)", unit: "MPa", def: 137, hint: "Acero CS a temp. ambiente" },
      { id: "C", label: "Constante (C)", def: 0.3, hint: "0.3 simplemente apoyada; 0.33+ empernada" },
      { id: "CA", label: "Sobreespesor corrosión", unit: "mm", def: 1.6 },
      { id: "mat", label: "Material", type: "select", options: Object.keys(DENS_DATA), def: "acero_carbono" }
    ],
    compute(v) {
      const PMPa = v.P / 10;
      const tcalc = v.d * Math.sqrt(v.C * PMPa / v.S);
      const t = tcalc + v.CA;
      const peso = Math.PI / 4 * Math.pow(v.d / 1000, 2) * (t / 1000) * DENS_DATA[v.mat];
      return {
        results: [
          { k: "Diámetro efectivo", v: fmt(v.d, 1), u: "mm" },
          { k: "Presión (P)", v: fmt(v.P, 2), u: "bar (=" + fmt(PMPa, 2) + " MPa)" },
          { k: "Tensión admisible", v: fmt(v.S, 0), u: "MPa" },
          { k: "Constante C", v: fmt(v.C, 2), u: "" },
          { k: "Espesor calculado (sin CA)", v: fmt(tcalc, 1), u: "mm" },
          { k: "Espesor mínimo (con CA)", v: fmt(t, 1), u: "mm" },
          { k: "Peso aprox.", v: fmt(peso, 2), u: "kg" }
        ],
        note: "t = d·√(C·P/S) + CA = " + fmt(v.d, 0) + "·√(" + fmt(v.C, 2) + "×" + fmt(PMPa, 2) + "/" + fmt(v.S, 0) + ") + " + fmt(v.CA, 1) + " = " + fmt(t, 1) + " mm.  ⚠ Fórmula de placa plana (UG-34/B16.48). Para brida ciega normalizada, usar B16.5/B16.48 por NPS."
      };
    }
  },

  /* === CONVERSOR PULGADAS FRACCIONALES === */
  /* SYSTEM.md §3.6 — redondeo a 1/16" configurable. */
  {
    id: "frac", group: "Referencia", label: "Pulgadas fraccionales", icon: "frac",
    desc: "Conversión mm ↔ pulgadas fraccionales (1/16, 1/8, 1/32).",
    color: "sky",
    inputs: [
      { id: "mm", label: "Milímetros", unit: "mm", def: 100 },
      { id: "denom", label: "Precisión de la fracción", type: "select", options: ["1/8", "1/16", "1/32", "1/64"], def: "1/16" },
      { id: "inStr", label: "Pulgadas fraccionales", def: "4 1/16", hint: "Ej: 1 3/16, 2.5, 2-1/4" }
    ],
    compute(v) {
      const denom = { "1/8": 8, "1/16": 16, "1/32": 32, "1/64": 64 }[v.denom] || 16;
      const inDec = v.mm / 25.4;
      const fracStr = mmToFracIn(v.mm, denom);
      const fromFrac = fracInToMm(v.inStr);
      return {
        results: [
          { k: "Entrada mm", v: fmt(v.mm, 3), u: "mm" },
          { k: "En pulgadas (decimal)", v: fmt(inDec, 4), u: "in" },
          { k: "En pulgadas (fracción " + v.denom + ")", v: fracStr, u: "" },
          { k: "Entrada pulg frac.", v: v.inStr, u: "in" },
          { k: "Equivalente en mm", v: fmt(fromFrac, 2), u: "mm" },
          { k: "Equivalente en m", v: fmt(fromFrac / 1000, 4), u: "m" }
        ],
        note: "Redondeo por defecto a 1/16 pulg (configurable). No se redondean valores intermedios en cálculos — sólo en la salida (SYSTEM.md §3.6)."
      };
    }
  },

  /* === SEPARACIÓN DE SOPORTES === */
  /* Anteproyecto: tablas orientativas para acero al carbono,
     tubería llena de agua vs gas/vapor. Verificar tensiones/flecha. */
  {
    id: "soportes", group: "Cálculos", label: "Separación de soportes", icon: "soportes",
    desc: "Distancia máxima entre soportes (acero CS, orientativo).",
    color: "sky",
    inputs: [
      { id: "servicio", label: "Servicio", type: "select", options: ["Agua (líquido)", "Gas / vapor"], def: "Agua (líquido)" }
    ],
    compute(v) {
      const key = v.servicio.startsWith("Gas") ? "gas" : "water";
      return {
        table: {
          headers: ["NPS", "DN", "Separación máx. (m)"],
          rows: PIPE_SPANS.map(p => [p.nps, p.dn, fmt(p[key], 2)])
        },
        note: "Valores orientativos para acero al carbono, sin aislamiento y sin cargas concentradas. ⚠ SOLO para anteproyecto — verificar tensiones y flecha (máx. 3–5 mm) según código (B31.1/B31.3/EN 13480) y condiciones reales."
      };
    }
  },

  /* === INJERTO TUBO-CODO (rama cilíndrica sobre codo = toro) === */
  /* Derivación en draw.js (drawElbowBranch). Cubre los 4 modos
     (Eje/BOP/TOP/Cota Fe) en una sola fórmula con offset (e,f).
     El caso "Unión Tubo-Codo iguales" = r_b = r_m (mismo diámetro).
     El caso "Injerto Codo-Tubo" (codo como rama sobre tubo recto)
     equivale al módulo 'rama' (cilindro-cilindro) — la curva de corte
     va en el extremo del codo, que es cilíndrico. */
  {
    id: "injertocodo", group: "Plantillas", label: "Injerto tubo-codo", icon: "injerto",
    desc: "Rama cilíndrica soldada sobre un codo. Modos Eje/BOP/TOP/Cota.",
    color: "rose",
    inputs: [
      { id: "dm", label: "DE codo (madre)", unit: "mm", def: 168.3 },
      { id: "kR", label: "Factor R/DE del codo", def: 1.5, hint: "1.5 = LR; 1.0 = SR" },
      { id: "dr", label: "DE rama (branch)", unit: "mm", def: 114.3 },
      { id: "e_r", label: "Espesor de la rama", unit: "mm", def: 6, hint: "Para curva interior (chaflán)" },
      { id: "beta", label: "Ángulo rama−tangente codo (β)", unit: "°", def: 90, hint: "90 = radial. En plano del codo" },
      { id: "theta0", label: "Posición en el codo (θ₀)", unit: "°", def: 45, hint: "0=entrada, 90=salida (codo 90°)" },
      { id: "modo", label: "Modo", type: "select",
        options: ["Injerto al eje", "Injerto al top", "Injerto al bop", "Injerto a cota"],
        def: "Injerto al eje",
        hint: "eje=rama radial; top=+(R−r); bop=−(R−r); cota=manual" },
      { id: "c", label: "Cota de offset (c)", unit: "mm", def: 20, hint: "Sólo 'a cota'" },
      { id: "fi", label: "Ángulo del offset (φ)", unit: "°", def: 90, hint: "Sólo 'a cota'. 90=fuera del plano; 0=en plano" },
      { id: "chafl", label: "Ángulo de chaflán (bisel)", unit: "°", def: 30 },
      { id: "stub", label: "Espiga (stub)", unit: "mm", def: 50 },
      { id: "N", label: "Divisiones", def: 48 }
    ],
    compute(v) {
      const R = v.kR * v.dm, r_m = v.dm / 2, r_b = v.dr / 2;
      if (r_b > r_m) return { results: [{ k: "Error", v: "La rama debe ser ≤ que el codo", u: "" }] };
      let e = 0, f = 0, modoDesc = "";
      if (v.modo === "Injerto al eje") { e = 0; f = 0; modoDesc = "Al eje (offset 0)"; }
      else if (v.modo === "Injerto al top") { f = R - r_b; e = 0; modoDesc = "Al top (f = R−r = " + fmt(f, 1) + " mm, fuera del plano)"; }
      else if (v.modo === "Injerto al bop") { f = -(R - r_b); e = 0; modoDesc = "Al bop (f = −(R−r) = " + fmt(f, 1) + " mm)"; }
      else { e = v.c * Math.cos(toRad(v.fi)); f = v.c * Math.sin(toRad(v.fi)); modoDesc = "A cota (c=" + fmt(v.c, 1) + ", φ=" + fmt(v.fi, 1) + "°)"; }
      // s(φ) = √( (R + √(r_m² − (f + r_b·sinφ)²))² − (e + r_b·cosφ)² )
      const h = (theta) => {
        const ys = f + r_b * Math.sin(theta);
        const xs = e + r_b * Math.cos(theta);
        const arg = r_m * r_m - ys * ys;
        if (arg < 0) return NaN;
        const rho = R + Math.sqrt(arg);
        const s2 = rho * rho - xs * xs;
        if (s2 < 0) return NaN;
        return Math.sqrt(s2);
      };
      const r_i = v.e_r > 0 ? Math.max(0, r_b - v.e_r) : r_b;
      const hInner = r_i < r_b ? (theta) => {
        const ys = f + r_i * Math.sin(theta);
        const xs = e + r_i * Math.cos(theta);
        const arg = r_m * r_m - ys * ys;
        if (arg < 0) return NaN;
        const rho = R + Math.sqrt(arg);
        const s2 = rho * rho - xs * xs;
        if (s2 < 0) return NaN;
        return Math.sqrt(s2);
      } : null;
      let mn = 1e9, mx = -1e9;
      for (let i = 0; i <= v.N; i++) { const hi = h((2 * Math.PI * i) / v.N); if (isFinite(hi)) { mn = Math.min(mn, hi); mx = Math.max(mx, hi); } }
      const bevelAxial = v.e_r > 0 && v.chafl > 0 ? v.e_r / Math.tan(toRad(v.chafl)) : 0;
      return {
        results: [
          { k: "R del codo", v: fmt(R, 1), u: "mm" },
          { k: "r codo (madre)", v: fmt(r_m, 1), u: "mm" },
          { k: "r rama (exterior)", v: fmt(r_b, 1), u: "mm" },
          { k: "r rama (interior)", v: fmt(r_i, 1), u: "mm" },
          { k: "Modo", v: v.modo, u: "" },
          { k: "Offset en plano (e)", v: fmt(e, 1), u: "mm" },
          { k: "Offset fuera plano (f)", v: fmt(f, 1), u: "mm" },
          { k: "Ancho plantilla (π·Dr)", v: fmt(Math.PI * v.dr, 0), u: "mm" },
          { k: "Profundidad de corte", v: fmt(mx - mn, 1), u: "mm" },
          { k: "Marca 0°", v: fmt(h(0), 1), u: "mm" },
          { k: "Marca 90°", v: fmt(h(Math.PI / 2), 1), u: "mm" },
          { k: "Marca 180°", v: fmt(h(Math.PI), 1), u: "mm" },
          { k: "Marca 270°", v: fmt(h(3 * Math.PI / 2), 1), u: "mm" },
          { k: "Chaflán (offset axial)", v: fmt(bevelAxial, 1), u: "mm" }
        ],
        note: modoDesc + ".  ·  s(φ)=√((R+√(r_m²−(f+r_b·senφ)²))²−(e+r_b·cosφ)²).  ⚠ Derivación propia sobre toro: que el experto verifique con un ejemplo de libro. 'Injerto Codo-Tubo' (codo como rama) → usar módulo 'Intersección tubo-rama'.",
        draw: (cv) => drawElbowBranch(cv, v, { h, hInner, mx, mn, R, r_m, r_b }),
        svg: svgDevTemplate({ W: Math.PI * v.dr, h, mn, mx, stub: v.stub, N: v.N, inner: hInner ? { h: hInner } : null, title: "Injerto tubo-codo Dr" + fmt(v.dr, 0) + " R" + fmt(R, 0) + " " + v.modo })
      };
    }
  },

  /* === DIMENSIONES DE ACCESORIOS BW (ASME B16.9) === */
  {
    id: "dimbw", group: "Referencia", label: "Accesorios BW (B16.9)", icon: "codo",
    desc: "Centro-extremo de codos, tes, reducciones y caps soldados a tope.",
    color: "sky",
    inputs: [
      { id: "size", label: "Diámetro nominal", type: "select-size" },
      { id: "tipo", label: "Tipo de accesorio", type: "select",
        options: ["Codo 90° LR", "Codo 90° SR", "Codo 45° LR", "Codo 45° SR", "Tee recta", "Tee reductora", "Reducción conc./ecc.", "Cap (sombrerete)"],
        def: "Codo 90° LR" }
    ],
    compute(v) {
      const p = findByDe(v.de);
      const d = bwFittingDims(p.nps, v.tipo);
      const res = [{ k: "NPS / DN", v: p.nps + "  (DN" + p.dn + ")", u: "" }, { k: "DE", v: fmt(p.de, 1), u: "mm" }];
      if (d.CE !== undefined) res.push({ k: "Centro-extremo (C-E)", v: fmt(d.CE, 1), u: "mm" });
      if (d.CE_run !== undefined) res.push({ k: "C-E paso (run)", v: fmt(d.CE_run, 1), u: "mm" });
      if (d.CE_branch !== undefined) res.push({ k: "C-E derivación (branch)", v: fmt(d.CE_branch, 1), u: "mm" });
      if (d.EE !== undefined) res.push({ k: "Extremo-extremo (E-E)", v: fmt(d.EE, 1), u: "mm" });
      res.push({ k: "NPS (pulg)", v: fmt(npsToInches(p.nps), 3), u: "in" });
      return {
        results: res,
        note: "Dimensiones según ASME B16.9 (multiplicador × NPS). 90°LR=1.5×NPS, 90°SR=1.0×NPS, 45°LR=0.625×NPS, 45°SR=0.5×NPS, Tee run=1.0×NPS / branch=1.5×NPS, Reducción=1.0×NPS, Cap≈0.5×NPS+6.  ⚠ Verificar tabla B16.9 para NPS<2 pulg y tamaños críticos."
      };
    }
  },

  /* === ACCESORIOS SW / ROSCADOS (ASME B16.11) === */
  {
    id: "dimsw", group: "Referencia", label: "Accesorios SW/Roscados (B16.11)", icon: "codo",
    desc: "Codos, tes, coplones SW y roscados. Profundidad de enchufe y rosca.",
    color: "sky",
    inputs: [
      { id: "size", label: "Diámetro nominal", type: "select-size" },
      { id: "union", label: "Tipo de unión", type: "select", options: ["Socket Weld", "Roscado"], def: "Socket Weld" },
      { id: "tipo", label: "Accesorio", type: "select",
        options: ["Codo 90°", "Codo 45°", "Tee", "Coplón (coupling)", "Medio coplón", "Cap"],
        def: "Codo 90°" }
    ],
    compute(v) {
      const p = findByDe(v.de);
      const d = swThreadedDims(p.nps, v.tipo, v.union);
      const res = [{ k: "NPS / DN", v: p.nps + "  (DN" + p.dn + ")", u: "" }];
      if (d.CE !== undefined) res.push({ k: "Centro-extremo (C-E)", v: fmt(d.CE, 1), u: "mm" });
      if (d.L !== undefined) res.push({ k: "Longitud", v: fmt(d.L, 1), u: "mm" });
      if (d.socketDepth !== undefined) res.push({ k: "Profundidad de enchufe", v: fmt(d.socketDepth, 1), u: "mm" });
      if (d.threadEngage !== undefined) res.push({ k: "Longitud de rosca", v: fmt(d.threadEngage, 1), u: "mm" });
      return {
        results: res,
        note: "⚠ Dimensiones ORIENTATIVAS (regla de campo). ASME B16.11 da valores exactos por NPS en su tabla — verificar con el catálogo/fabricante para trabajo crítico."
      };
    }
  },

  /* === DISCOS CIEGOS / TAPAS (B16.48 + UG-34) === */
  {
    id: "dimciegas", group: "Referencia", label: "Discos ciegos y juntas", icon: "ciegas",
    desc: "Disco ciego por NPS+clase, espesor por presión y junta.",
    color: "sky",
    inputs: [
      { id: "size", label: "Diámetro nominal", type: "select-size" },
      { id: "clase", label: "Clase de brida", type: "select", options: ["150", "300"], def: "150" },
      { id: "P", label: "Presión de diseño (opcional)", unit: "bar", def: 0, hint: "0 = solo dimensiones de brida ciega" },
      { id: "S", label: "Tensión admisible (S)", unit: "MPa", def: 137 }
    ],
    compute(v) {
      const p = findByDe(v.de);
      const f = (FLANGES[v.clase] || FLANGES[150]).find(x => x.dn === p.dn) || {};
      const g = gasketDims(p.nps, v.clase);
      const res = [
        { k: "NPS / DN", v: p.nps + "  (DN" + p.dn + ")", u: "" },
        { k: "Clase", v: v.clase, u: "#" },
        { k: "OD brida ciega", v: fmt(f.OD || 0, 1), u: "mm" },
        { k: "Círculo de pernos (BC)", v: fmt(f.BC || 0, 1), u: "mm" },
        { k: "Nº de pernos", v: f.n || 0, u: "" },
        { k: "Espesor brida ciega (t)", v: fmt(f.t || 0, 1), u: "mm" },
        { k: "Junta: ID", v: fmt(g.ID, 1), u: "mm" },
        { k: "Junta: OD", v: fmt(g.OD, 1), u: "mm" },
        { k: "Junta: espesor", v: fmt(g.t, 1), u: "mm" }
      ];
      if (v.P > 0) {
        const tcalc = blankThickness(f.BC || p.de, v.P / 10, v.S);
        res.push({ k: "Espesor calc. (placa, UG-34)", v: fmt(tcalc, 1), u: "mm" });
      }
      return {
        results: res,
        note: "Disco ciego: dimensiones según brida ciega B16.5/B16.48 por NPS+clase. Espesor por fórmula de placa plana t=d·√(0.3·P/S) (UG-34). Juntas según B16.20. ⚠ Verificar tabla oficial para trabajo crítico."
      };
    }
  },

  /* === TORNILLOS / ESPÁRRAGOS POR BRIDA (B16.5) === */
  {
    id: "dimtornillos", group: "Referencia", label: "Tornillos y espárragos", icon: "brida",
    desc: "Perno, nº y longitud de espárrago por brida (B16.5).",
    color: "sky",
    inputs: [
      { id: "size", label: "Diámetro nominal", type: "select-size" },
      { id: "clase", label: "Clase de brida", type: "select", options: ["150", "300"], def: "150" },
      { id: "gap", label: "Holgura extra (junta/aislante)", unit: "mm", def: 0 }
    ],
    compute(v) {
      const p = findByDe(v.de);
      const f = (FLANGES[v.clase] || FLANGES[150]).find(x => x.dn === p.dn) || {};
      const Dbolt = Number((f.bolt?.match(/M(\d+)/) || [0, 16])[1]);
      const stud = studBoltLen(f.t || 0, Dbolt, v.gap);
      return {
        results: [
          { k: "NPS / DN", v: p.nps + "  (DN" + p.dn + ")", u: "" },
          { k: "Clase", v: v.clase, u: "#" },
          { k: "Perno recomendado", v: f.bolt || "—", u: "" },
          { k: "Nº de pernos", v: f.n || 0, u: "" },
          { k: "Diámetro del perno", v: fmt(Dbolt, 0), u: "mm" },
          { k: "Diámetro del taladro", v: fmt(f.hole || 0, 1), u: "mm" },
          { k: "Long. espárrago (estimada)", v: fmt(stud, 0), u: "mm" }
        ],
        note: "Long. espárrago = 2·t + 2·(0.875·D) + 6 mm, redondeo a 5 mm (par WN). ⚠ B16.5 da longitudes normalizadas — usar catálogo para pedido."
      };
    }
  },

  /* === TUBERÍA SANITARIA (BPE) vs INDUSTRIAL (B36.19) === */
  {
    id: "dimtubosan", group: "Referencia", label: "Tubería sanitaria/industrial", icon: "tubo",
    desc: "Comparativa OD y espesores: BPE (farmacia/alim.) vs B36.19 (industrial inox).",
    color: "sky",
    inputs: [],
    compute() {
      const rows = BPE_TUBE.map(t => {
        const gauges = Object.entries(t.gauges).map(([g, e]) => "g" + g + "=" + e + "mm").join(", ");
        return [t.od_in, fmt(t.od_mm, 2), gauges];
      });
      return {
        table: { headers: ["OD (pulg)", "OD (mm)", "Gauges (espesor)"], rows },
        note: "Tubería sanitaria ASME BPE: OD reales en pulgadas, espesores por gauge (g16=1.65, g14=2.1, g12=2.8, g10=3.0 mm). Industrial inox B36.19 = mismos OD que B36.10M (NPS).  ⚠ Verificar catálogo del proveedor."
      };
    }
  },

  /* === VÁLVULAS (cara a cara, orientativo) === */
  {
    id: "dimvalvulas", group: "Referencia", label: "Válvulas (cara-cara)", icon: "perdidas",
    desc: "Longitud cara a cara orientativa por tipo y NPS (ASME 150).",
    color: "sky",
    inputs: [
      { id: "size", label: "Diámetro nominal", type: "select-size" },
      { id: "tipo", label: "Tipo de válvula", type: "select",
        options: ["Compuerta (wedge)", "Bola (floating)", "Mariposa (wafer)", "Globo", "Check (swing)"],
        def: "Compuerta (wedge)" }
    ],
    compute(v) {
      const p = findByDe(v.de);
      const f2f = valveF2F(p.nps, v.tipo);
      return {
        results: [
          { k: "NPS / DN", v: p.nps + "  (DN" + p.dn + ")", u: "" },
          { k: "Tipo", v: v.tipo, u: "" },
          { k: "Cara a cara (F-F)", v: fmt(f2f, 0), u: "mm" },
          { k: "Cara a cara", v: fmt(f2f / 25.4, 2), u: "in" }
        ],
        note: "⚠ LONGITUD MUY ORIENTATIVA (API 602 / MSS SP-70, clase 150). Varía por fabricante y diseño — usar siempre el catálogo del proveedor para pedido y diseño."
      };
    }
  },

  /* === FILTROS EN Y === */
  {
    id: "dimfilros", group: "Referencia", label: "Filtros en Y", icon: "perdidas",
    desc: "Dimensiones orientativas de filtro en Y (longitud cara-cara).",
    color: "sky",
    inputs: [
      { id: "size", label: "Diámetro nominal", type: "select-size" },
      { id: "union", label: "Unión", type: "select", options: ["Rosca", "Bridado", "Soldado"], def: "Rosca" }
    ],
    compute(v) {
      const p = findByDe(v.de);
      const nps = npsToInches(p.nps);
      // orientativo: cara-cara ≈ 4×NPS, alto del cuerpo ≈ 6×NPS
      const f2f = (4 * nps + 1) * 25.4;
      const alto = (6 * nps + 1.5) * 25.4;
      const peso = (1.2 * nps + 0.5);
      return {
        results: [
          { k: "NPS / DN", v: p.nps + "  (DN" + p.dn + ")", u: "" },
          { k: "Unión", v: v.union, u: "" },
          { k: "Cara-cara (F-F)", v: fmt(f2f, 0), u: "mm" },
          { k: "Alto del cuerpo", v: fmt(alto, 0), u: "mm" },
          { k: "Peso aprox.", v: fmt(peso, 1), u: "kg" }
        ],
        note: "⚠ Dimensiones MUY ORIENTATIVAS. Los filtros en Y varían enormemente por fabricante, luz de malla y presión. Usar catálogo del proveedor para diseño/pedido."
      };
    }
  },

  /* === DERIVACIONES (MSS SP-97) === */
  {
    id: "dimderivaciones", group: "Referencia", label: "Derivaciones (SP-97)", icon: "rama",
    desc: "Derivaciones soldadas (weld-o-let, sockolet, threadolet). C-E orientativo.",
    color: "sky",
    inputs: [
      { id: "size", label: "Diámetro madre (run)", type: "select-size" },
      { id: "db", label: "DE derivación (branch)", unit: "mm", def: 60.3 },
      { id: "tipo", label: "Tipo", type: "select", options: ["Weld-o-let (BW)", "Socko-let (SW)", "Threado-let"], def: "Weld-o-let (BW)" }
    ],
    compute(v) {
      const p = findByDe(v.de);
      const pb = findByDe(v.db);
      const npsB = npsToInches(pb.nps);
      // C-E de la derivación ≈ 0.7×NPS_branch + factor
      const ce = (0.7 * npsB + 0.5) * 25.4;
      const altura = (0.9 * npsB + 0.5) * 25.4;
      return {
        results: [
          { k: "Madre (run)", v: p.nps + "  (DN" + p.dn + ")", u: "" },
          { k: "Derivación (branch)", v: pb.nps + "  (DN" + pb.dn + ")", u: "" },
          { k: "Tipo", v: v.tipo, u: "" },
          { k: "C-E derivación", v: fmt(ce, 1), u: "mm" },
          { k: "Altura del accesorio", v: fmt(altura, 1), u: "mm" }
        ],
        note: "⚠ Dimensiones ORIENTATIVAS. Las derivaciones (weld-o-let, sockolet, threadolet) se fabrican según MSS SP-97 y varían por marca (BONNEY FORGE, WFI, etc.). Usar catálogo del fabricante para cota exacta."
      };
    }
  },

  /* === QUIEBRO CON CODOS: CON CARETE ENTRE CODOS === */
  /* Caso clásico de la tabla del tubero: dos codos iguales (ángulo θ)
     unidos por un carete, con un ángulo de giro α entre los planos
     de los dos codos. La distancia centro-centro de los codos es
     c = 2·R·sen(α/2)  →  y el carete entre caras = c − 2·(C-E del codo θ).
     Multiplicador = 2·sen(α/2).
     Para que el carete sea ≥0, se necesitan codos de ángulo θ tal que
     su C-E sea < R·sen(α/2). Con codos de 90° LR el carete es siempre
     ≤0 (se solapan) — para giro en Z se usan codos de menor ángulo. */
  {
    id: "quiebrocarete", group: "Cálculos", label: "Quiebro con codos (carete)", icon: "quiebro",
    desc: "Quiebro con dos codos iguales unidos por carete y ángulo de giro α.",
    color: "sky",
    inputs: [
      { id: "size", label: "Diámetro nominal", type: "select-size" },
      { id: "angCodo", label: "Ángulo de cada codo (θ)", unit: "°", def: 45, hint: "45° / 30° habituales para quiebro" },
      { id: "fam", label: "Familia de radio", type: "select", options: ["LR (R=1.5·NPS)", "SR (R=1.0·NPS)", "3D (R=3·NPS)", "Personalizado"], def: "LR (R=1.5·NPS)" },
      { id: "kR", label: "Factor R/NPS (personalizado)", def: 1.5 },
      { id: "alfa", label: "Ángulo de giro entre planos (α)", unit: "°", def: 90, hint: "90=perpendicular; 0=sin giro" }
    ],
    compute(v) {
      const p = findByDe(v.de);
      const nps = npsToInches(p.nps);
      let k = 1.5;
      if (v.fam.startsWith("SR")) k = 1.0;
      else if (v.fam.startsWith("3D")) k = 3;
      else if (v.fam.startsWith("Personalizado")) k = v.kR;
      const R = k * nps * 25.4;
      // C-E del codo de ángulo θ: para LR es 1.5×NPS·tan(θ/2) aprox,
      // pero en práctica se usa el take-off = k·NPS·tan(θ/2)·... → usamos
      // la regla: C-E_θ ≈ R·tan(θ/2)  (proyección del arco).
      const th = toRad(v.angCodo);
      const CE = R * Math.tan(th / 2);
      const alfa = toRad(v.alfa);
      const c = 2 * R * Math.sin(alfa / 2);   // distancia centro-centro
      const carete = c - 2 * CE;             // longitud del tubo entre caras
      const mult = 2 * Math.sin(alfa / 2);
      const solapa = carete < 0;
      return {
        results: [
          { k: "NPS", v: p.nps, u: "" },
          { k: "Radio del codo R", v: fmt(R, 1), u: "mm" },
          { k: "Ángulo del codo θ", v: fmt(v.angCodo, 1), u: "°" },
          { k: "C-E del codo θ", v: fmt(CE, 1), u: "mm" },
          { k: "Ángulo de giro α", v: fmt(v.alfa, 2), u: "°" },
          { k: "Multiplicador (2·sen α/2)", v: fmt(mult, 4), u: "" },
          { k: "Distancia centro-centro (c)", v: fmt(c, 1), u: "mm" },
          { k: "Longitud del carete", v: fmt(carete, 1), u: "mm" }
        ],
        note: "c = 2·R·sen(α/2) = " + fmt(R, 1) + "×" + fmt(mult, 4) + " = " + fmt(c, 1) + " mm.  Carete = c − 2·(C-E del codo θ) = " + fmt(carete, 1) + " mm." +
          (solapa ? "  ⚠ Carete negativo: los codos se solapan. Usar codo de menor ángulo θ, menor radio, o aceptar carete=0 (sin tubo intermedio)." : ""),
        draw: (cv) => drawTurn(cv, v, { c, takeoff: CE, R })
      };
    }
  },

  /* === QUIEBRO CON CODOS: SIN CARETE (CODOS PEGADOS) === */
  /* Dos codos pegados espalda con espalda. La desviación total depende
     de los ángulos de los codos y la orientación relativa.
     Con dos codos iguales de ángulo θ pegados, la desviación máxima
     es 2θ (cuando los planos coinciden); mínima 0 (cuando son
     opuestos); para giro perpendicular, desviación = θ·√2 (caso 90°). */
  {
    id: "quiebrosincarete", group: "Cálculos", label: "Quiebro sin carete (codos pegados)", icon: "quiebro",
    desc: "Dos codos pegados sin carete. Desviación según ángulo y orientación.",
    color: "sky",
    inputs: [
      { id: "size", label: "Diámetro nominal", type: "select-size" },
      { id: "angCodo", label: "Ángulo de cada codo", unit: "°", def: 90, hint: "90 / 45 habituales" },
      { id: "orient", label: "Orientación relativa", type: "select",
        options: ["Mismo plano (máxima)", "Perpendicular (90°)", "Opuestos (anulan)", "Personalizada"],
        def: "Perpendicular (90°)" },
      { id: "gamma", label: "Ángulo entre planos (γ)", unit: "°", def: 90, hint: "Sólo 'Personalizada'. 0=mismo plano, 90=perpendicular" }
    ],
    compute(v) {
      const p = findByDe(v.de);
      const nps = npsToInches(p.nps);
      const R = 1.5 * nps * 25.4;
      const th = toRad(v.angCodo);
      // cada codo desvía el eje en θ. La desviación lateral por codo = R·(1−cos θ)
      // y el avance axial = R·sen θ. Combinando dos codos con giro γ entre planos:
      let gamma;
      if (v.orient.startsWith("Mismo")) gamma = 0;
      else if (v.orient.startsWith("Perp")) gamma = toRad(90);
      else if (v.orient.startsWith("Opuestos")) gamma = toRad(180);
      else gamma = toRad(v.gamma);
      // desviación lateral total (proyección combinada):
      const devLateral = 2 * R * (1 - Math.cos(th)) * Math.cos(gamma / 2);
      const devPerp   = 2 * R * (1 - Math.cos(th)) * Math.sin(gamma / 2);
      const devTotal  = Math.hypot(devLateral, devPerp);
      const avanceAxial = 2 * R * Math.sin(th);
      return {
        results: [
          { k: "NPS", v: p.nps, u: "" },
          { k: "Radio del codo R (LR)", v: fmt(R, 1), u: "mm" },
          { k: "Ángulo de cada codo", v: fmt(v.angCodo, 1), u: "°" },
          { k: "Orientación", v: v.orient, u: "" },
          { k: "Ángulo entre planos (γ)", v: fmt(gamma * (180 / Math.PI), 1), u: "°" },
          { k: "Desviación lateral", v: fmt(devLateral, 1), u: "mm" },
          { k: "Desviación perpendicular", v: fmt(devPerp, 1), u: "mm" },
          { k: "Desviación total", v: fmt(devTotal, 1), u: "mm" },
          { k: "Avance axial", v: fmt(avanceAxial, 1), u: "mm" }
        ],
        note: "Dos codos pegados: cada codo desvía R·(1−cos θ). Combinados con giro γ entre planos, la resultante es la suma vectorial. ⚠ Caso simplificado (codos pegados, sin carete). Verificar geometría para combinaciones no estándar."
      };
    }
  },

  /* === QUIEBRO SIN CODOS (DE BISEL A BISEL) === */
  /* Cambio de dirección cortando los extremos del tubo a bisel y
     soldándolos girados. Equivalente al corte oblicuo: cada extremo
     se corta a un ángulo β, y al girarlos entre sí se obtiene el
     quiebro. Desviación = 2·(amp)·sen(γ/2), con amp = r·tan(90°−β). */
  {
    id: "quiebrosinodos", group: "Cálculos", label: "Quiebro sin codos (de bisel)", icon: "bisel",
    desc: "Cambio de dirección cortando los extremos a bisel y girándolos.",
    color: "amber",
    inputs: [
      { id: "de", label: "DE", unit: "mm", def: 114.3 },
      { id: "beta", label: "Ángulo de corte (β)", unit: "°", def: 80, hint: "Medido desde el eje. 90° = corte recto" },
      { id: "gamma", label: "Ángulo de giro entre cortes (γ)", unit: "°", def: 90, hint: "0=sin quiebro; 180=máximo" },
      { id: "L", label: "Longitud del tramo (eje)", unit: "mm", def: 500 }
    ],
    compute(v) {
      const r = v.de / 2;
      const a = toRad(v.beta);
      // amplitud del corte oblicuo = r·tan(90−β)
      const amp = r * Math.tan(Math.PI / 2 - a);
      const g = toRad(v.gamma);
      // desviación lateral del quiebro = 2·amp·sen(γ/2)
      const desv = 2 * amp * Math.sin(g / 2);
      // ángulo efectivo del quiebro
      const angQuiebro = 2 * Math.atan2(amp * Math.sin(g / 2), v.L / 2);
      return {
        results: [
          { k: "Radio", v: fmt(r, 1), u: "mm" },
          { k: "Amplitud del corte (amp)", v: fmt(amp, 1), u: "mm" },
          { k: "Ángulo de corte β", v: fmt(v.beta, 2), u: "°" },
          { k: "Ángulo de giro γ", v: fmt(v.gamma, 2), u: "°" },
          { k: "Desviación del quiebro", v: fmt(desv, 1), u: "mm" },
          { k: "Ángulo del quiebro", v: fmt(angQuiebro * (180 / Math.PI), 2), u: "°" },
          { k: "Longitud del tramo", v: fmt(v.L, 1), u: "mm" }
        ],
        note: "Cada extremo se corta a bisel β y se gira γ entre sí. Desviación = 2·amp·sen(γ/2). Para plantilla del corte, usar el módulo 'Corte oblicuo de tubo'. ⚠ Verificar que el ángulo β permita el giro físico sin interferencia."
      };
    }
  },

  /* === COMPROBAR QUIEBRO === */
  /* Inverso: dado el carete medido y los codos, calcula el ángulo
     de giro real producido. α = 2·arcsen(c / (2·R)). */
  {
    id: "comprobarquiebro", group: "Cálculos", label: "Comprobar quiebro", icon: "comprobar",
    desc: "A partir del carete medido y los codos, calcula el ángulo de giro real.",
    color: "sky",
    inputs: [
      { id: "size", label: "Diámetro nominal", type: "select-size" },
      { id: "angCodo", label: "Ángulo de cada codo (θ)", unit: "°", def: 45 },
      { id: "fam", label: "Familia de radio", type: "select", options: ["LR (R=1.5·NPS)", "SR (R=1.0·NPS)", "3D (R=3·NPS)", "Personalizado"], def: "LR (R=1.5·NPS)" },
      { id: "kR", label: "Factor R/NPS (personalizado)", def: 1.5 },
      { id: "carete", label: "Longitud del carete medido", unit: "mm", def: 100, hint: "Entre caras de codo" }
    ],
    compute(v) {
      const p = findByDe(v.de);
      const nps = npsToInches(p.nps);
      let k = 1.5;
      if (v.fam.startsWith("SR")) k = 1.0;
      else if (v.fam.startsWith("3D")) k = 3;
      else if (v.fam.startsWith("Personalizado")) k = v.kR;
      const R = k * nps * 25.4;
      const th = toRad(v.angCodo);
      const CE = R * Math.tan(th / 2);   // C-E del codo de ángulo θ
      const c = v.carete + 2 * CE;      // distancia centro-centro
      const ratio = c / (2 * R);
      if (ratio > 1 || ratio < -1) {
        return { results: [{ k: "Error", v: "c > 2·R: el carete es demasiado grande para estos codos", u: "" }] };
      }
      const alfa = 2 * Math.asin(ratio) * (180 / Math.PI);
      return {
        results: [
          { k: "NPS", v: p.nps, u: "" },
          { k: "Radio del codo R", v: fmt(R, 1), u: "mm" },
          { k: "Ángulo del codo θ", v: fmt(v.angCodo, 1), u: "°" },
          { k: "C-E del codo θ", v: fmt(CE, 1), u: "mm" },
          { k: "Carete medido", v: fmt(v.carete, 1), u: "mm" },
          { k: "Distancia centro-centro (c)", v: fmt(c, 1), u: "mm" },
          { k: "Ángulo de giro α", v: fmt(alfa, 2), u: "°" }
        ],
        note: "Inverso del quiebro: α = 2·arcsen(c / 2·R) = 2·arcsen(" + fmt(c, 1) + " / " + fmt(2 * R, 1) + ") = " + fmt(alfa, 2) + "°.  Válido para c ∈ [0, 2·R]."
      };
    }
  },

  /* === CORTAR CODO A N GRADOS === */
  /* Recorta un codo de fábrica a un ángulo menor. Cálculo del arco
     y longitud correspondiente al nuevo ángulo. */
  {
    id: "cortarcodo", group: "Cálculos", label: "Cortar codo a N°", icon: "cortarcodo",
    desc: "Recorta un codo de fábrica a un ángulo menor. Arco y dimensiones.",
    color: "sky",
    inputs: [
      { id: "size", label: "Diámetro nominal", type: "select-size" },
      { id: "fam", label: "Familia de radio", type: "select", options: ["LR (R=1.5·NPS)", "SR (R=1.0·NPS)", "3D (R=3·NPS)", "Personalizado"], def: "LR (R=1.5·NPS)" },
      { id: "kR", label: "Factor R/NPS (personalizado)", def: 1.5 },
      { id: "angOrig", label: "Ángulo original del codo", unit: "°", def: 90, hint: "90/45 son los habituales" },
      { id: "angCorte", label: "Ángulo final deseado (N°)", unit: "°", def: 60 }
    ],
    compute(v) {
      const p = findByDe(v.de);
      const nps = npsToInches(p.nps);
      let k = 1.5;
      if (v.fam.startsWith("SR")) k = 1.0;
      else if (v.fam.startsWith("3D")) k = 3;
      else if (v.fam.startsWith("Personalizado")) k = v.kR;
      const R = k * nps * 25.4;
      const thOrig = toRad(v.angOrig), thCorte = toRad(v.angCorte);
      if (v.angCorte > v.angOrig) return { results: [{ k: "Error", v: "N° no puede ser mayor que el ángulo original", u: "" }] };
      const arcOrig = R * thOrig, arcCorte = R * thCorte;
      // corte plano perpendicular al eje de salida, a ángulo N° desde entrada
      const sobrante = arcOrig - arcCorte;
      return {
        results: [
          { k: "NPS", v: p.nps, u: "" },
          { k: "Radio del codo R", v: fmt(R, 1), u: "mm" },
          { k: "Arco original ("+v.angOrig+"°)", v: fmt(arcOrig, 1), u: "mm" },
          { k: "Arco recortado ("+v.angCorte+"°)", v: fmt(arcCorte, 1), u: "mm" },
          { k: "Material a cortar (sobrante)", v: fmt(sobrante, 1), u: "mm" },
          { k: "Intradós recortado", v: fmt((R - v.de / 2) * thCorte, 1), u: "mm" },
          { k: "Extradós recortado", v: fmt((R + v.de / 2) * thCorte, 1), u: "mm" }
        ],
        note: "Cortar el codo por un plano a " + fmt(v.angCorte, 1) + "° desde el extremo de entrada, eliminando " + fmt(sobrante, 1) + " mm de arco (centro). Verificar que el corte deja longitud suficiente en los gajos.",
        draw: (cv) => drawElbowCut(cv, v, { R, angCorte: v.angCorte, origAng: v.angOrig })
      };
    }
  },

  /* === PEINES DE TUBERÍA === */
  /* Distribución de ramas paralelas desde un tubo madre (header).
     Paso = DE rama + separación. Nº de ramas y longitud total. */
  {
    id: "peine", group: "Cálculos", label: "Peines de tubería", icon: "peine",
    desc: "Distribución de ramas paralelas desde un header. Paso y longitud total.",
    color: "sky",
    inputs: [
      { id: "de", label: "DE rama", unit: "mm", def: 60.3 },
      { id: "dh", label: "DE madre (header)", unit: "mm", def: 168.3 },
      { id: "n", label: "Nº de ramas", def: 5 },
      { id: "sep", label: "Separación entre ramas", unit: "mm", def: 50, hint: "Entre caras externas" },
      { id: "Lrama", label: "Longitud de cada rama", unit: "mm", def: 300 }
    ],
    compute(v) {
      const spacing = v.de + v.sep;
      const totalW = (v.n - 1) * spacing + v.de;
      const totalPipe = v.n * v.Lrama;
      return {
        results: [
          { k: "DE rama", v: fmt(v.de, 1), u: "mm" },
          { k: "Paso entre centros", v: fmt(spacing, 1), u: "mm" },
          { k: "Nº de ramas", v: v.n, u: "" },
          { k: "Ancho total del peine", v: fmt(totalW, 1), u: "mm" },
          { k: "Longitud total ramas", v: fmt(totalPipe, 0), u: "mm" },
          { k: "Longitud madre (mín.)", v: fmt(totalW + 100, 0), u: "mm" }
        ],
        note: "Paso = DE rama + separación = " + fmt(v.de, 1) + " + " + fmt(v.sep, 1) + " = " + fmt(spacing, 1) + " mm.  Ancho total = (n−1)·paso + DE rama = " + fmt(totalW, 1) + " mm.",
        draw: (cv) => drawManifold(cv, v, { spacing, totalW })
      };
    }
  },

  /* === CALCULAR VOLUMEN === */
  /* Volumen de varias formas geométricas habituales en tuberías/obras. */
  {
    id: "volumen", group: "Cálculos", label: "Calcular volumen", icon: "volumen",
    desc: "Volumen de cilindro, cono, esfera, prisma, tronco y cilindro horizontal.",
    color: "sky",
    inputs: [
      { id: "forma", label: "Forma", type: "select",
        options: ["Cilindro vertical", "Cilindro horizontal", "Esfera", "Cono", "Tronco de cono", "Prisma rectangular", "Cubo"],
        def: "Cilindro vertical" },
      { id: "D", label: "Diámetro / lado D", unit: "mm", def: 1000, hint: "Diámetro (cilindro/esfera/cono) o lado (cubo)" },
      { id: "L", label: "Longitud / altura L", unit: "mm", def: 2000, hint: "Altura o longitud" },
      { id: "D2", label: "Diámetro menor D2 (tronco)", unit: "mm", def: 500, hint: "Sólo tronco de cono" },
      { id: "B", label: "Lado b (prisma)", unit: "mm", def: 500, hint: "Sólo prisma rectangular" }
    ],
    compute(v) {
      const D = v.D / 1000, L = v.L / 1000, D2 = v.D2 / 1000, B = v.B / 1000;
      let vol, formula;
      switch (v.forma) {
        case "Cilindro vertical":
          vol = Math.PI * (D / 2) ** 2 * L; formula = "π·r²·h"; break;
        case "Cilindro horizontal": {
          // lleno total = π·r²·L
          vol = Math.PI * (D / 2) ** 2 * L; formula = "π·r²·L (lleno)"; break;
        }
        case "Esfera":
          vol = (4 / 3) * Math.PI * (D / 2) ** 3; formula = "4/3·π·r³"; break;
        case "Cono":
          vol = (1 / 3) * Math.PI * (D / 2) ** 2 * L; formula = "1/3·π·r²·h"; break;
        case "Tronco de cono":
          vol = (1 / 3) * Math.PI * L * ((D/2)**2 + (D/2)*(D2/2) + (D2/2)**2); formula = "1/3·π·h·(R²+R·r+r²)"; break;
        case "Prisma rectangular":
          vol = D * L * B; formula = "a·b·h"; break;
        case "Cubo":
          vol = D ** 3; formula = "a³"; break;
        default: vol = 0;
      }
      return {
        results: [
          { k: "Forma", v: v.forma, u: "" },
          { k: "Volumen", v: fmt(vol, 4), u: "m³" },
          { k: "Volumen", v: fmt(vol * 1000, 1), u: "L" },
          { k: "Volumen", v: fmt(vol * 1e6, 0), u: "mm³" },
          { k: "Galones (US)", v: fmt(vol / 0.00378541, 0), u: "gal" }
        ],
        note: "Fórmula: " + formula + ". Volumen = " + fmt(vol, 4) + " m³ = " + fmt(vol*1000, 1) + " L."
      };
    }
  },

  /* === PESOS DE PERFILES === */
  /* Perfiles prefabricados (acero al carbono) con peso por catálogo +
     perfiles a medida (cualquier material) por dimensiones. */
  {
    id: "perfiles", group: "Cálculos", label: "Peso de perfiles", icon: "perfiles",
    desc: "Peso de perfiles normalizados (IPN/IPE/HEB/UPN/L/RHS) o a medida.",
    color: "sky",
    inputs: [
      { id: "modo", label: "Modo", type: "select", options: ["Perfil normalizado", "Perfil a medida"], def: "Perfil normalizado" },
      { id: "serie", label: "Serie", type: "select",
        options: Object.keys(PROFILES), def: "IPE", hint: "Sólo perfil normalizado" },
      { id: "perfilNom", label: "Perfil", def: "IPE 200", hint: "Ej: IPE 200, HEB 240, L 50×50×5, □ 80×80×3" },
      { id: "tipoMedida", label: "Tipo a medida", type: "select",
        options: ["Laminado plano", "Redondo", "Cuadrado", "Hexagonal", "Tubo (DE,e)", "L (ángulo)", "Chapa"],
        def: "Laminado plano" },
      { id: "a", label: "Dim. a (mm)", def: 100, hint: "Ancho / DE / lado" },
      { id: "b", label: "Dim. b (mm)", def: 10, hint: "Espesor / 0 si redondo" },
      { id: "c", label: "Dim. c (mm)", def: 0, hint: "Sólo tubo (e) o L (espesor)" },
      { id: "mat", label: "Material", type: "select", options: Object.keys(DENS_FULL), def: "acero_carbono" },
      { id: "L", label: "Longitud total", unit: "m", def: 6 }
    ],
    compute(v) {
      const rho = DENS_FULL[v.mat];
      let wLineal, found = "";
      if (v.modo === "Perfil normalizado") {
        const serie = PROFILES[v.serie] || [];
        const item = serie.find(p => p.name === v.perfilNom);
        if (!item) return { results: [{ k: "Error", v: "Perfil no encontrado en " + v.serie + ". Disponibles: " + serie.map(x=>x.name).join(", "), u: "" }] };
        wLineal = item.w; found = item.name;
      } else {
        const a = v.a / 1000, b = v.b / 1000, c = v.c / 1000;
        let area = 0;
        switch (v.tipoMedida) {
          case "Laminado plano": area = a * b; break;
          case "Redondo": area = Math.PI * (a / 2) ** 2; break;
          case "Cuadrado": area = a * a; break;
          case "Hexagonal": area = (3 * Math.sqrt(3) / 2) * (a / 2) ** 2; break;
          case "Tubo (DE,e)": { const r = a/2, e=c; area = Math.PI * (r*r - (r-e)**2); break; }
          case "L (ángulo)": area = a * c + (b - c) * c; break;
          case "Chapa": area = a * b; break;
        }
        wLineal = area * rho; // kg/m
      }
      const total = wLineal * v.L;
      return {
        results: [
          { k: "Modo", v: v.modo, u: "" },
          ...(found ? [{ k: "Perfil", v: found, u: "" }] : [{ k: "Tipo a medida", v: v.tipoMedida, u: "" }]),
          { k: "Material", v: v.mat, u: "" },
          { k: "Densidad", v: fmt(rho, 0), u: "kg/m³" },
          { k: "Peso lineal", v: fmt(wLineal, 2), u: "kg/m" },
          { k: "Longitud", v: fmt(v.L, 2), u: "m" },
          { k: "Peso total", v: fmt(total, 2), u: "kg" }
        ],
        note: v.modo === "Perfil normalizado"
          ? "Peso por catálogo (serie " + v.serie + "). ⚠ Verificar con catálogo del fabricante; las series normalizadas varían por norma (UNE-EN/AISC)."
          : "Peso = sección × densidad × longitud. Para tubo, c = espesor e. Para L, a,b = alas, c = espesor."
      };
    }
  },

  /* === PARES DE APRIETE === */
  /* VDI 2230 simplificado: T = K · F · d, con K coeficiente de
     fricción (≈0.20 acero seco, 0.14 lubricado), F fuerza de
     pretensión objetivo, d diámetro nominal del tornillo. */
  {
    id: "par", group: "Cálculos", label: "Pares de apriete", icon: "par",
    desc: "Par de apriete de tornillería según diámetro, pretensión y coeficiente.",
    color: "sky",
    inputs: [
      { id: "d", label: "Diámetro nominal del tornillo (d)", unit: "mm", def: 16, hint: "M16 = 16 mm" },
      { id: "K", label: "Coeficiente de fricción (K)", def: 0.2, hint: "0.20 seco; 0.14 lubricado; 0.10 zinc" },
      { id: "modo", label: "Modo de pretensión", type: "select",
        options: ["Fuerza objetica (F)", "% del límite elástico"], def: "Fuerza objetica (F)" },
      { id: "F", label: "Fuerza de pretensión (F)", unit: "kN", def: 80, hint: "Sólo si 'Fuerza objetica'" },
      { id: "pct", label: "% del límite elástico", def: 70, hint: "Sólo si '% del límite elástico'" },
      { id: "Rp", label: "Límite elástico (Rp0.2)", unit: "MPa", def: 640, hint: "8.8 → 640 MPa; 10.9 → 900" }
    ],
    compute(v) {
      const d = v.d / 1000; // m
      let F;
      if (v.modo.startsWith("Fuerza")) {
        F = v.F * 1000; // N
      } else {
        // Área de tensión nominal At ≈ π/4·(d−0.9382·P)²; sin paso P,
        // aproximamos At ≈ 0.78·(d·1000−1.3)² en mm² (grosor medio)
        const At = 0.78 * Math.pow(v.d - 1.3, 2); // mm² aprox para métrico estándar
        const sigma = v.pct / 100 * v.Rp; // MPa
        F = sigma * At; // N
      }
      const T = v.K * F * d; // N·m
      return {
        results: [
          { k: "Diámetro del tornillo", v: fmt(v.d, 0), u: "mm (M" + fmt(v.d,0) + ")" },
          { k: "Coef. de fricción K", v: fmt(v.K, 3), u: "" },
          { k: "Fuerza de pretensión F", v: fmt(F / 1000, 2), u: "kN" },
          { k: "Par de apriete T", v: fmt(T, 1), u: "N·m" },
          { k: "Par de apriete T", v: fmt(T / 9.80665, 1), u: "kgf·m" },
          { k: "Par de apriete T", v: fmt(T * 0.73756, 1), u: "lbf·ft" }
        ],
        note: "Fórmula: T = K · F · d = " + fmt(v.K, 3) + " × " + fmt(F/1000, 2) + " kN × " + fmt(v.d, 0) + " mm = " + fmt(T, 1) + " N·m.  (VDI 2230 simplificado). ⚠ El coeficiente K varía con el acabado y lubricación; verificar con tabla del fabricante."
      };
    }
  }
];
