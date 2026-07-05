/* ============================================================
   Dimensiones de accesorios — datos de referencia estáticos.
   Fuentes: ASME B16.9 (BW), B16.11 (SW/roscado), B16.48 (ciegas),
   B16.20 (juntas), B16.5 (bridas), ASME BPE / B36.19 (sanitaria).

   AVISO (AGENTS.md regla 4): los valores exactos de las tablas
   oficiales por NPS no se reproducen literalmente aquí salvo donde
   se indica. Se usan los MULTIPLICADORES NORMATIVOS establecidos
   (1.5×NPS, 1.0×NPS, 0.625×NPS, 0.5×NPS para BW; etc.), que son la
   regla de la tabla B16.9 para el rango común. Para tamaños pequeños
   o críticos, verificar contra la tabla oficial del estándar.
   ============================================================ */

import { PIPE_SIZES } from "./pipes.js";
import { FLANGES } from "./data.js";

/* NPS numérico en pulgadas a partir de la cadena '4"' o '1 1/4"'. */
export function npsToInches(s) {
  s = String(s).replace(/"/g, "").trim();
  let t = 0;
  for (const tok of s.split(/[\s-]+/).filter(Boolean)) {
    if (tok.includes("/")) { const [n, d] = tok.split("/"); t += Number(n) / Number(d); }
    else t += Number(tok);
  }
  return t;
}

/* Busca el PIPE_SIZE por DE. */
export function findByDe(de) {
  return PIPE_SIZES.find(x => x.de === de) || PIPE_SIZES[12];
}

/* ---------- ASME B16.9: accesorios soldados a tope (BW) ----------
   Center-to-end (C-E) en mm. Multiplicador × NPS (pulgadas → mm).
   - 90° LR elbow: 1.5 × NPS
   - 90° SR elbow: 1.0 × NPS
   - 45° LR elbow: 0.625 × NPS  (= 1.5·tan22.5° redondeado)
   - 45° SR elbow: 0.5 × NPS   (≈ 1.0·tan22.5°)
   - Tee recta: run C-E = 1.0×NPS; salida (branch) C-E = 1.5×NPS
   - Reducción (conc/ecc): end-to-end = 1.0×NPS (mayor) aprox.
   - Cap (sombrerete): altura ≈ 0.5×NPS (+ tolerancia)
   ⚠ Valores de tabla exactos (B16.9) difieren para NPS<2"; verificar.
*/
export const BW_MULTIPLIERS = {
  "90° LR": 1.5,
  "90° SR": 1.0,
  "45° LR": 0.625,
  "45° SR": 0.5,
  "3D": 3.0,
  "5D": 5.0
};

export function bwFittingDims(npsStr, type) {
  const nps = npsToInches(npsStr);
  const out = {};
  if (type === "Codo 90° LR") out.CE = 1.5 * nps * 25.4;
  else if (type === "Codo 90° SR") out.CE = 1.0 * nps * 25.4;
  else if (type === "Codo 45° LR") out.CE = 0.625 * nps * 25.4;
  else if (type === "Codo 45° SR") out.CE = 0.5 * nps * 25.4;
  else if (type === "Tee recta") { out.CE_run = 1.0 * nps * 25.4; out.CE_branch = 1.5 * nps * 25.4; }
  else if (type === "Tee reductora") { out.CE_run = 1.0 * nps * 25.4; out.CE_branch = 1.5 * nps * 25.4; }
  else if (type === "Reducción conc./ecc.") out.EE = 1.0 * nps * 25.4;
  else if (type === "Cap (sombrerete)") out.EE = 0.5 * nps * 25.4 + 6;
  return out;
}

/* ---------- ASME B16.11: accesorios SW y roscados ----------
   Elbow 90°/45°, tee, coupling, half-coupling, cap, union.
   Dimensiones aproximadas (C-E) — para roscado y SW los C-E son
   similares a B16.9 pero con diferencias. Valores orientativos.
   ⚠ Verificar contra B16.11 tabla oficial.
*/
export const SW_SOCKET_DEPTH = {
  // profundidad de enchufe (socket depth) aprox, mm
  half: 8, // muy variable
};

export function swThreadedDims(npsStr, type, joint) {
  const nps = npsToInches(npsStr);
  // C-E orientativo para accesorios roscados/SW (regla de campo):
  // codo 90° ≈ 1.0×NPS (más corto que BW-LR), 45° ≈ 0.5×NPS,
  // tee ≈ 0.8×NPS. Socket depth ≈ 0.4×NPS + 6 mm.
  const out = {};
  if (type === "Codo 90°") out.CE = (1.0 * nps + 0.4) * 25.4;
  else if (type === "Codo 45°") out.CE = (0.5 * nps + 0.3) * 25.4;
  else if (type === "Tee") out.CE = (0.8 * nps + 0.5) * 25.4;
  else if (type === "Coplón (coupling)") out.L = (2.0 * nps + 0.5) * 25.4;
  else if (type === "Medio coplón") out.L = (1.0 * nps + 0.4) * 25.4;
  else if (type === "Cap") out.L = (0.5 * nps + 0.3) * 25.4;
  if (joint === "Socket Weld") out.socketDepth = (0.4 * nps + 6);
  out.threadEngage = (0.8 * nps + 6); // longitud de rosca aprox
  return out;
}

/* ---------- ASME B16.48: discos ciegos / bridas ciegas ----------
   Dimensiones por clase + NPS. Reutiliza B16.5 (mismas caras).
   Espesor de disco ciego (blank) por fórmula de placa plana:
   t = d·√(3·P / (16·S))  (placa empotrada, UG-34 caso 2 simplificado)
*/
export function blankThickness(d, P, S) {
  // d=mm, P=MPa, S=MPa -> t mm (placa plana simply supported ~0.3, empernada ~0.33)
  return d * Math.sqrt(0.3 * P / S);
}

/* ---------- ASME B16.20: juntas (gaskets) ----------
   Para brida RF clase 150/300: junta anillo (ring gasket) ID ≈ NPS
   DN, OD ≈ círculo de pernos − 2·(margen). Espesor típico 1.5/3 mm.
   Valores aproximados por NPS.
*/
export function gasketDims(npsStr, clase) {
  const p = PIPE_SIZES.find(x => x.nps === npsStr) || PIPE_SIZES[12];
  const f = (FLANGES[clase] || FLANGES[150]).find(x => x.dn === p.dn) || {};
  const ID = p.de + 6;           // sobredimensión sobre DE
  const OD = (f.BC || p.de + 60) - 12;  // algo menor que el círculo de pernos
  return { ID, OD, t: 1.5, BC: f.BC || 0 };
}

/* ---------- Tubería sanitaria (ASME BPE) vs industrial (B36.19) ----------
   BPE: OD en pulgadas "actuales" (no NPS histórico). Para farmacia/
   alimentación, los OD son nominales en pulgadas reales.
   Industrial B36.19 (acero inox): mismos OD que B36.10M (NPS).
*/
export const BPE_TUBE = [
  { od_in: '1/2"',  od_mm: 12.7,  gauges: { "16": 1.65, "14": 2.1, "12": 2.8 } },
  { od_in: '3/4"',  od_mm: 19.05, gauges: { "16": 1.65, "14": 2.1, "12": 2.8 } },
  { od_in: '1"',    od_mm: 25.4,  gauges: { "16": 1.65, "14": 2.1, "12": 2.8 } },
  { od_in: '1 1/2"',od_mm: 38.1,  gauges: { "16": 1.65, "14": 2.1, "12": 2.8 } },
  { od_in: '2"',    od_mm: 50.8,  gauges: { "16": 1.65, "14": 2.1, "12": 2.8 } },
  { od_in: '2 1/2"',od_mm: 63.5,  gauges: { "14": 2.1, "12": 2.8 } },
  { od_in: '3"',    od_mm: 76.2,  gauges: { "14": 2.1, "12": 2.8, "10": 3.0 } },
  { od_in: '4"',    od_mm: 101.6, gauges: { "14": 2.1, "12": 2.8, "10": 3.0 } },
  { od_in: '6"',    od_mm: 152.4, gauges: { "12": 2.8, "10": 3.0 } }
];

/* ---------- Espárragos por brida (B16.5) ----------
   Longitud estimada: 2·t + 2·(0.875·D) + 6 mm, redondeo a 5 mm.
   Reutiliza studBoltLen de data.js.
*/

/* ---------- Válvulas (orientativo) ----------
   Cara a cara (face-to-face) según API 602 / MSS SP-70 orientativo.
   ⚠ MUY variable por fabricante; usar catálogo.
*/
export function valveF2F(npsStr, type) {
  const nps = npsToInches(npsStr);
  // orientativo para válvulas de compuerta/bola ASME 150
  if (type === "Compuerta (wedge)") return (3.5 * nps + 2) * 25.4;
  if (type === "Bola (floating)") return (3.0 * nps + 1) * 25.4;
  if (type === "Mariposa (wafer)") return (1.0 * nps + 1) * 25.4;
  if (type === "Globo") return (3.5 * nps + 2) * 25.4;
  if (type === "Check (swing)") return (3.0 * nps + 2) * 25.4;
  return 0;
}
