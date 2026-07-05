/* ============================================================
   Datos de perfiles y factores de conversión.
   Fuentes: catálogos públicos (AISC, EN 10056, EN 10210, etc.).
   ⚠ Los pesos lineales de perfiles NORMALIZADOS son los de la tabla
   oficial del fabricante/norma; los aquí listados son valores típicos
   de la serie más común. Verificar con catálogo para pedido exacto.
   ============================================================ */

/* Perfiles prefabricados en acero al carbono — peso lineal (kg/m).
   Series comunes en España/Europa (UNE-EN / AISC equivalentes). */
export const PROFILES = {
  // IPN (viga europea en I de patines inclinados)
  IPN: [
    { name: "IPN 80",  w: 6.01 },  { name: "IPN 100", w: 8.32 },
    { name: "IPN 120", w: 11.10 }, { name: "IPN 140", w: 14.40 },
    { name: "IPN 160", w: 17.90 }, { name: "IPN 180", w: 21.90 },
    { name: "IPN 200", w: 26.30 }, { name: "IPN 220", w: 31.10 },
    { name: "IPN 240", w: 36.20 }, { name: "IPN 260", w: 41.50 },
    { name: "IPN 280", w: 47.00 }, { name: "IPN 300", w: 52.70 },
    { name: "IPN 320", w: 58.40 }, { name: "IPN 340", w: 64.40 },
    { name: "IPN 360", w: 70.70 }, { name: "IPN 380", w: 77.60 },
    { name: "IPN 400", w: 84.50 }
  ],
  // IPE (viga europea en I de patines paralelos)
  IPE: [
    { name: "IPE 80",  w: 6.00 },  { name: "IPE 100", w: 8.06 },
    { name: "IPE 120", w: 10.40 }, { name: "IPE 140", w: 12.90 },
    { name: "IPE 160", w: 15.80 }, { name: "IPE 180", w: 18.80 },
    { name: "IPE 200", w: 22.40 }, { name: "IPE 220", w: 26.20 },
    { name: "IPE 240", w: 30.70 }, { name: "IPE 270", w: 36.10 },
    { name: "IPE 300", w: 42.20 }, { name: "IPE 330", w: 49.10 },
    { name: "IPE 360", w: 57.10 }, { name: "IPE 400", w: 66.30 },
    { name: "IPE 450", w: 77.60 }, { name: "IPE 500", w: 90.70 },
    { name: "IPE 550", w: 106.0 }, { name: "IPE 600", w: 122.0 }
  ],
  // HEB (perfil H de ala ancha, serie B)
  HEB: [
    { name: "HEB 100", w: 20.40 }, { name: "HEB 120", w: 26.70 },
    { name: "HEB 140", w: 33.70 }, { name: "HEB 160", w: 42.60 },
    { name: "HEB 180", w: 51.20 }, { name: "HEB 200", w: 61.30 },
    { name: "HEB 220", w: 71.50 }, { name: "HEB 240", w: 83.20 },
    { name: "HEB 260", w: 93.00 }, { name: "HEB 280", w: 103.0 },
    { name: "HEB 300", w: 117.0 }, { name: "HEB 320", w: 127.0 },
    { name: "HEB 340", w: 134.0 }, { name: "HEB 360", w: 142.0 },
    { name: "HEB 400", w: 155.0 }, { name: "HEB 450", w: 174.0 },
    { name: "HEB 500", w: 190.0 }, { name: "HEB 600", w: 225.0 }
  ],
  // UPN (canal en U de patines inclinados)
  UPN: [
    { name: "UPN 50",  w: 5.59 },  { name: "UPN 65",  w: 7.09 },
    { name: "UPN 80",  w: 8.64 },  { name: "UPN 100", w: 10.60 },
    { name: "UPN 120", w: 13.40 }, { name: "UPN 140", w: 16.00 },
    { name: "UPN 160", w: 18.80 }, { name: "UPN 180", w: 22.00 },
    { name: "UPN 200", w: 25.30 }, { name: "UPN 220", w: 29.40 },
    { name: "UPN 240", w: 33.20 }, { name: "UPN 260", w: 37.90 },
    { name: "UPN 280", w: 41.80 }, { name: "UPN 300", w: 46.20 }
  ],
  // L (ángulos de ala igual, EN 10056) — muestra de los más comunes
  L: [
    { name: "L 20×20×3",  w: 0.88 }, { name: "L 25×25×3",  w: 1.12 },
    { name: "L 30×30×3",  w: 1.36 }, { name: "L 40×40×4",  w: 2.42 },
    { name: "L 50×50×5",  w: 3.77 }, { name: "L 60×60×6",  w: 5.42 },
    { name: "L 70×70×7",  w: 7.38 }, { name: "L 80×80×8",  w: 9.63 },
    { name: "L 90×90×9",  w: 12.20 }, { name: "L 100×100×10", w: 15.00 }
  ],
  // Tubo estructural cuadrado/rectangular (RHS/SHS) — muestra
  RHS: [
    { name: "□ 40×40×2",   w: 2.31 }, { name: "□ 50×50×2.5", w: 3.60 },
    { name: "□ 60×40×3",   w: 4.25 }, { name: "□ 80×80×3",   w: 7.22 },
    { name: "□ 100×100×3", w: 9.13 }, { name: "□ 120×120×4", w: 14.20 },
    { name: "▭ 100×50×3", w: 6.60 }, { name: "▭ 120×60×4", w: 10.50 },
    { name: "▭ 160×80×4", w: 14.20 }, { name: "▭ 200×100×5", w: 22.60 }
  ]
};

/* Densidades ampliadas (kg/m³). */
export const DENS_FULL = {
  acero_carbono: 7850, acero_inox: 8000, acero_aleado: 7850,
  aluminio: 2700, cobre: 8900, laton: 8400, bronce: 8800,
  zinc: 7140, plomo: 11340, titanio: 4500,
  pvc: 1400, pe: 950, pp: 900, abs: 1050, pvc_rigido: 1400,
  hierro_ductil: 7200, fundicion: 7250
};

/* ============================================================
   Factores de conversión — a la unidad SI o referencia indicada.
   Cada magnitud: { units: [{name, toSI}] } donde toSI convierte a la
   unidad base (la primera). El conversor invierte el factor.
   ============================================================ */
export const UNITS = {
  Longitud: {
    base: "m",
    units: [
      { name: "m",   f: 1 },
      { name: "km",  f: 1000 },
      { name: "cm",  f: 0.01 },
      { name: "mm",  f: 0.001 },
      { name: "in",  f: 0.0254 },
      { name: "ft",  f: 0.3048 },
      { name: "yd",  f: 0.9144 },
      { name: "mi",  f: 1609.344 }
    ]
  },
  Masa: {
    base: "kg",
    units: [
      { name: "kg",  f: 1 },
      { name: "g",   f: 0.001 },
      { name: "t",   f: 1000 },
      { name: "lb",  f: 0.45359237 },
      { name: "oz",  f: 0.0283495 },
      { name: "kgf", f: 1 } // unidad de masa técnica
    ]
  },
  Volumen: {
    base: "m³",
    units: [
      { name: "m³",  f: 1 },
      { name: "L",   f: 0.001 },
      { name: "mL",  f: 1e-6 },
      { name: "gal (US)", f: 0.00378541 },
      { name: "gal (UK)", f: 0.00454609 },
      { name: "ft³", f: 0.0283168 },
      { name: "in³", f: 1.63871e-5 },
      { name: "barril (petróleo)", f: 0.158987 }
    ]
  },
  Presión: {
    base: "Pa",
    units: [
      { name: "Pa",  f: 1 },
      { name: "kPa", f: 1000 },
      { name: "MPa", f: 1e6 },
      { name: "bar", f: 1e5 },
      { name: "mbar", f: 100 },
      { name: "psi", f: 6894.76 },
      { name: "kgf/cm²", f: 98066.5 },
      { name: "atm", f: 101325 },
      { name: "mmHg (torr)", f: 133.322 },
      { name: "m.c.a.", f: 9806.65 }
    ]
  },
  Ángulo: {
    base: "rad",
    units: [
      { name: "rad", f: 1 },
      { name: "°",   f: Math.PI / 180 },
      { name: "grad", f: Math.PI / 200 },
      { name: "revolución", f: 2 * Math.PI }
    ]
  },
  Temperatura: {
    base: "K",
    units: [
      { name: "K",  f: null },  // conversiones especiales
      { name: "°C", f: null },
      { name: "°F", f: null },
      { name: "°R", f: null }
    ]
  },
  Área: {
    base: "m²",
    units: [
      { name: "m²", f: 1 },
      { name: "cm²", f: 0.0001 },
      { name: "mm²", f: 1e-6 },
      { name: "in²", f: 0.00064516 },
      { name: "ft²", f: 0.092903 },
      { name: "ha", f: 10000 },
      { name: "acre", f: 4046.86 }
    ]
  },
  Potencia: {
    base: "W",
    units: [
      { name: "W",  f: 1 },
      { name: "kW", f: 1000 },
      { name: "MW", f: 1e6 },
      { name: "CV", f: 735.499 },
      { name: "HP", f: 745.700 },
      { name: "kcal/h", f: 1.1628 },
      { name: "BTU/h", f: 0.293071 },
      { name: "frigoría/h", f: 1.1628 }
    ]
  },
  Velocidad: {
    base: "m/s",
    units: [
      { name: "m/s",  f: 1 },
      { name: "km/h", f: 1 / 3.6 },
      { name: "mph",  f: 0.44704 },
      { name: "ft/s", f: 0.3048 },
      { name: "nudo", f: 0.514444 }
    ]
  },
  "Momento de fuerza": {
    base: "N·m",
    units: [
      { name: "N·m",  f: 1 },
      { name: "N·cm", f: 0.01 },
      { name: "daN·m", f: 10 },
      { name: "kgf·m", f: 9.80665 },
      { name: "kgf·cm", f: 0.0980665 },
      { name: "lbf·ft", f: 1.35582 },
      { name: "lbf·in", f: 0.112985 }
    ]
  }
};

/* Conversión de temperatura (manejo especial, no lineal). */
export function convertTemp(val, from, to) {
  // pasar a Kelvin
  let K;
  if (from === "K")  K = val;
  else if (from === "°C") K = val + 273.15;
  else if (from === "°F") K = (val - 32) * 5 / 9 + 273.15;
  else if (from === "°R") K = val * 5 / 9;
  // desde Kelvin
  if (to === "K")  return K;
  if (to === "°C") return K - 273.15;
  if (to === "°F") return (K - 273.15) * 9 / 5 + 32;
  if (to === "°R") return K * 9 / 5;
  return K;
}
