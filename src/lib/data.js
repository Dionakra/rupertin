/* ============================================================
   Datos de referencia estáticos (sin red, sin dependencias).
   Citan el estándar de origen. Verificar contra el documento
   oficial antes de un uso crítico — ver AGENTS.md regla 7.
   ============================================================ */

/* Bridas ANSI/ASME B16.5 (clase 150 y 300) — NPS 1/2" a 24".
   Campos (mm): OD=diámetro exterior de la brida, BC=círculo de
   pernos (bolt circle), n=nº de pernos, hole=diámetro del taladro,
   t=espesor de la brida (cuello soldado WN, referencia),
   bolt=rosca del perno (M = métrico, equivalente imperial entre paréntesis).
   Fuente: ASME B16.5. Valores aproximados — verificar con la tabla
   oficial del estándar para trabajo crítico. */
export const FLANGES = {
  150: [
    { nps: '1/2"',  dn: 15,  OD: 89,   BC: 60.5,  n: 4,  hole: 15.5, t: 11.2, bolt: 'M12 (1/2")' },
    { nps: '3/4"',  dn: 20,  OD: 98,   BC: 70.0,  n: 4,  hole: 15.5, t: 12.7, bolt: 'M12 (1/2")' },
    { nps: '1"',    dn: 25,  OD: 108,  BC: 79.5,  n: 4,  hole: 16.0, t: 14.3, bolt: 'M12 (1/2")' },
    { nps: '1¼"',   dn: 32,  OD: 117,  BC: 89.0,  n: 4,  hole: 16.5, t: 15.9, bolt: 'M12 (1/2")' },
    { nps: '1½"',   dn: 40,  OD: 127,  BC: 98.5,  n: 4,  hole: 16.5, t: 17.5, bolt: 'M12 (1/2")' },
    { nps: '2"',    dn: 50,  OD: 152,  BC: 120.5, n: 4,  hole: 19.0, t: 19.1, bolt: 'M16 (5/8")' },
    { nps: '2½"',   dn: 65,  OD: 178,  BC: 139.5, n: 4,  hole: 19.0, t: 20.7, bolt: 'M16 (5/8")' },
    { nps: '3"',    dn: 80,  OD: 190,  BC: 152.5, n: 4,  hole: 19.0, t: 23.9, bolt: 'M16 (5/8")' },
    { nps: '4"',    dn: 100, OD: 229,  BC: 190.5, n: 8,  hole: 19.0, t: 23.9, bolt: 'M16 (5/8")' },
    { nps: '6"',    dn: 150, OD: 279,  BC: 241.5, n: 8,  hole: 22.0, t: 25.4, bolt: 'M20 (3/4")' },
    { nps: '8"',    dn: 200, OD: 343,  BC: 298.5, n: 8,  hole: 22.0, t: 28.4, bolt: 'M20 (3/4")' },
    { nps: '10"',   dn: 250, OD: 406,  BC: 362.0, n: 12, hole: 25.5, t: 30.2, bolt: 'M24 (7/8")' },
    { nps: '12"',   dn: 300, OD: 483,  BC: 432.0, n: 12, hole: 25.5, t: 33.3, bolt: 'M24 (7/8")' },
    { nps: '14"',   dn: 350, OD: 533,  BC: 476.0, n: 12, hole: 28.5, t: 35.0, bolt: 'M27 (1")'   },
    { nps: '16"',   dn: 400, OD: 597,  BC: 539.5, n: 16, hole: 32.0, t: 36.6, bolt: 'M30 (1-1/8")'},
    { nps: '18"',   dn: 450, OD: 635,  BC: 577.5, n: 16, hole: 32.0, t: 38.9, bolt: 'M30 (1-1/8")'},
    { nps: '20"',   dn: 500, OD: 698,  BC: 635.0, n: 20, hole: 35.0, t: 44.5, bolt: 'M33 (1-1/4")'},
    { nps: '24"',   dn: 600, OD: 813,  BC: 749.5, n: 20, hole: 35.0, t: 50.8, bolt: 'M33 (1-1/4")'}
  ],
  300: [
    { nps: '1/2"',  dn: 15,  OD: 95,   BC: 66.5,  n: 4,  hole: 16.0, t: 14.3, bolt: 'M12 (1/2")' },
    { nps: '3/4"',  dn: 20,  OD: 117,  BC: 82.5,  n: 4,  hole: 19.0, t: 15.9, bolt: 'M16 (5/8")' },
    { nps: '1"',    dn: 25,  OD: 124,  BC: 89.0,  n: 4,  hole: 19.0, t: 17.5, bolt: 'M16 (5/8")' },
    { nps: '1¼"',   dn: 32,  OD: 133,  BC: 98.5,  n: 4,  hole: 19.0, t: 19.1, bolt: 'M16 (5/8")' },
    { nps: '1½"',   dn: 40,  OD: 156,  BC: 114.5, n: 4,  hole: 22.0, t: 20.7, bolt: 'M20 (3/4")' },
    { nps: '2"',    dn: 50,  OD: 165,  BC: 127.0, n: 8,  hole: 19.0, t: 22.4, bolt: 'M16 (5/8")' },
    { nps: '2½"',   dn: 65,  OD: 190,  BC: 149.0, n: 8,  hole: 22.0, t: 25.4, bolt: 'M20 (3/4")' },
    { nps: '3"',    dn: 80,  OD: 210,  BC: 168.5, n: 8,  hole: 22.0, t: 28.4, bolt: 'M20 (3/4")' },
    { nps: '4"',    dn: 100, OD: 254,  BC: 200.0, n: 8,  hole: 22.0, t: 31.8, bolt: 'M20 (3/4")' },
    { nps: '6"',    dn: 150, OD: 318,  BC: 270.0, n: 12, hole: 22.0, t: 36.0, bolt: 'M20 (3/4")' },
    { nps: '8"',    dn: 200, OD: 381,  BC: 330.0, n: 12, hole: 25.5, t: 38.9, bolt: 'M24 (7/8")' },
    { nps: '10"',   dn: 250, OD: 444,  BC: 387.5, n: 16, hole: 28.5, t: 44.5, bolt: 'M27 (1")'   },
    { nps: '12"',   dn: 300, OD: 521,  BC: 451.0, n: 16, hole: 32.0, t: 47.7, bolt: 'M30 (1-1/8")'},
    { nps: '14"',   dn: 350, OD: 584,  BC: 514.5, n: 20, hole: 32.0, t: 50.8, bolt: 'M30 (1-1/8")'},
    { nps: '16"',   dn: 400, OD: 648,  BC: 571.5, n: 20, hole: 35.0, t: 54.0, bolt: 'M33 (1-1/4")'},
    { nps: '18"',   dn: 450, OD: 682,  BC: 609.5, n: 20, hole: 35.0, t: 57.2, bolt: 'M33 (1-1/4")'},
    { nps: '20"',   dn: 500, OD: 749,  BC: 682.5, n: 24, hole: 35.0, t: 60.4, bolt: 'M33 (1-1/4")'},
    { nps: '24"',   dn: 600, OD: 889,  BC: 813.0, n: 24, hole: 41.0, t: 66.7, bolt: 'M36 (1-3/8")'}
  ]
};

/* Longitud de espárrago (stud bolt) para pareja de bridas WN:
   L ≈ 2·t (dos bridas) + 2·(0.875·D) (tuercas) + holgura.
   Es una estimación de campo — el estándar B16.5 da longitudes
   normalizadas; redondear al alza a múltiplo de 5 mm. */
export function studBoltLen(tFlange, boltDia, gap = 0) {
  const nut = 0.875 * boltDia;
  const L = 2 * tFlange + 2 * nut + 6 + gap;
  return Math.ceil(L / 5) * 5;
}

/* Soportes: separación máxima entre soportes para tubería de
   acero al carbono, sin aislamiento, sin cargas concentradas.
   "agua" = tubería llena de líquido; "gas" = vacío o gas/vapor.
   Valores típicos de las tablas de diseñadores (MSS SP-58 / B31.1
   orientativos) — SOLO para anteproyecto. Verificar el cálculo
   de tensiones y flecha según el código aplicable. */
export const PIPE_SPANS = [
  { nps: '1/2"',  dn: 15,  water: 2.1, gas: 2.4 },
  { nps: '3/4"',  dn: 20,  water: 2.4, gas: 3.0 },
  { nps: '1"',    dn: 25,  water: 2.7, gas: 3.4 },
  { nps: '1¼"',   dn: 32,  water: 3.0, gas: 3.8 },
  { nps: '1½"',   dn: 40,  water: 3.4, gas: 4.3 },
  { nps: '2"',    dn: 50,  water: 4.0, gas: 5.2 },
  { nps: '2½"',   dn: 65,  water: 4.6, gas: 5.8 },
  { nps: '3"',    dn: 80,  water: 4.9, gas: 6.1 },
  { nps: '4"',    dn: 100, water: 5.5, gas: 6.7 },
  { nps: '6"',    dn: 150, water: 6.7, gas: 8.5 },
  { nps: '8"',    dn: 200, water: 7.3, gas: 9.4 },
  { nps: '10"',   dn: 250, water: 8.2, gas: 10.4 },
  { nps: '12"',   dn: 300, water: 8.9, gas: 11.3 },
  { nps: '14"',   dn: 350, water: 9.4, gas: 11.9 },
  { nps: '16"',   dn: 400, water: 10.1, gas: 12.8 },
  { nps: '18"',   dn: 450, water: 10.7, gas: 13.6 },
  { nps: '20"',   dn: 500, water: 11.3, gas: 14.3 },
  { nps: '24"',   dn: 600, water: 12.5, gas: 15.9 }
];

/* Densidades (kg/m³) — ya en pipes.js, repetido aquí para autónomo. */
export const DENS_DATA = {
  acero_carbono: 7850, acero_inox: 8000, aluminio: 2700,
  cobre: 8900, hierro_ductil: 7200, pvc: 1400, pe: 950
};
