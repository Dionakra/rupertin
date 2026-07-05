/* Datos de tuberías y utilidades de cálculo */

export const RAD = 180 / Math.PI;
export const toRad = (d) => d / RAD;

export function fmt(x, d = 2) {
  if (!isFinite(x)) return "—";
  const a = Math.abs(x);
  const p = a >= 1000 ? 0 : a >= 1 ? d : a >= 0.01 ? d + 1 : d + 2;
  return Number(x).toLocaleString("es-ES", { minimumFractionDigits: 0, maximumFractionDigits: p });
}

/* SYSTEM.md §3.6 — formato imperial fraccional.
   Convierte mm a pulgadas con fracción de denominador dado (por defecto 1/16").
   Devuelve una cadena tipo "1 3/16\"" o "2\"". No redondea valores intermedios. */
function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a || 1; }

export function mmToFracIn(mm, denom = 16) {
  if (!isFinite(mm)) return "—";
  const totalIn = mm / 25.4;
  const whole = Math.floor(totalIn);
  const num = Math.round((totalIn - whole) * denom);
  if (num === 0) return whole + '"';
  if (num === denom) return (whole + 1) + '"';
  const g = gcd(num, denom);
  const n = num / g, d = denom / g;
  return (whole ? whole + ' ' : '') + n + '/' + d + '"';
}

/* Convierte una cadena fraccional tipo "1 3/16\"" o "1-3/16\"" o "2.5\"" a mm. */
export function fracInToMm(s) {
  if (typeof s === "number") return s;
  s = String(s).trim().replace(/"/g, '').replace(/-/g, ' ');
  let total = 0;
  for (const tok of s.split(/\s+/).filter(Boolean)) {
    if (tok.includes('/')) { const [n, d] = tok.split('/'); total += Number(n) / Number(d); }
    else total += Number(tok);
  }
  return total * 25.4;
}

/* Tuberías de acero al carbono — ASME B36.10M */
export const PIPE_SIZES = [
  { dn: 6,  nps: '1/8"',  de: 10.3,  sch: { STD: 1.73, XS: 2.41 } },
  { dn: 8,  nps: '1/4"',  de: 13.7,  sch: { STD: 2.24, XS: 3.02 } },
  { dn: 10, nps: '3/8"',  de: 17.1,  sch: { STD: 2.31, XS: 3.20 } },
  { dn: 15, nps: '1/2"',  de: 21.3,  sch: { STD: 2.77, XS: 3.73, XXS: 7.47 } },
  { dn: 20, nps: '3/4"',  de: 26.7,  sch: { STD: 2.87, XS: 3.91, XXS: 7.82 } },
  { dn: 25, nps: '1"',    de: 33.4,  sch: { STD: 3.38, XS: 4.55, XXS: 9.09 } },
  { dn: 32, nps: '1¼"',   de: 42.2,  sch: { STD: 3.56, XS: 4.85, XXS: 9.70 } },
  { dn: 40, nps: '1½"',   de: 48.3,  sch: { STD: 3.68, XS: 5.08, XXS: 10.16 } },
  { dn: 50, nps: '2"',    de: 60.3,  sch: { STD: 3.91, XS: 5.54, XXS: 11.13 } },
  { dn: 65, nps: '2½"',   de: 73.0,  sch: { STD: 5.16, XS: 7.01, XXS: 14.02 } },
  { dn: 80, nps: '3"',    de: 88.9,  sch: { STD: 5.49, XS: 7.62, XXS: 15.24 } },
  { dn: 100,nps: '4"',    de: 114.3, sch: { STD: 6.02, XS: 8.56, XXS: 17.12 } },
  { dn: 125,nps: '5"',    de: 141.3, sch: { STD: 6.55, XS: 9.53, XXS: 19.05 } },
  { dn: 150,nps: '6"',    de: 168.3, sch: { STD: 7.11, XS: 10.97, XXS: 21.95 } },
  { dn: 200,nps: '8"',    de: 219.1, sch: { STD: 8.18, XS: 12.70, XXS: 22.23 } },
  { dn: 250,nps: '10"',   de: 273.0, sch: { STD: 9.27, XS: 12.70, XXS: 25.40 } },
  { dn: 300,nps: '12"',   de: 323.8, sch: { STD: 9.53, XS: 12.70, XXS: 25.40 } },
  { dn: 350,nps: '14"',   de: 355.6, sch: { STD: 9.53, XS: 12.70, XXS: 31.75 } },
  { dn: 400,nps: '16"',   de: 406.4, sch: { STD: 9.53, XS: 12.70, XXS: 38.10 } },
  { dn: 450,nps: '18"',   de: 457.2, sch: { STD: 9.53, XS: 12.70, XXS: 38.10 } },
  { dn: 500,nps: '20"',   de: 508.0, sch: { STD: 9.53, XS: 12.70, XXS: 38.10 } },
  { dn: 600,nps: '24"',   de: 610.0, sch: { STD: 9.53, XS: 12.70, XXS: 38.10 } }
];

export const DENS = {
  acero_carbono: 7850, acero_inox: 8000, acero_aleado: 7850,
  pvc: 1400, pe: 950, cobre: 8900, hierro_ductil: 7200, aluminio: 2700
};

/* Iconos SVG de cada tipo (cards) */
export const ICONS = {
  tubo: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="8" y="22" width="40" height="20" rx="3"/><circle cx="50" cy="32" r="9"/><circle cx="50" cy="32" r="4.5" stroke-opacity=".5"/></svg>`,
  codo: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M10 22h22a12 12 0 0 1 12 12v18"/><path d="M10 42h14a4 4 0 0 1 4 4v4" stroke-opacity=".5"/></svg>`,
  gajos: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M10 20h22a12 12 0 0 1 12 12v16"/><path d="M22 20l4 12 8 4" stroke="currentColor" stroke-opacity=".6"/><path d="M30 20l3 11 7 4" stroke-opacity=".4"/></svg>`,
  redconc: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M8 22h48l-10 20H18z"/><line x1="8" y1="22" x2="18" y2="42" stroke-opacity=".5"/><line x1="56" y1="22" x2="46" y2="42" stroke-opacity=".5"/></svg>`,
  redecc: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M8 24h48L40 42H8z"/><line x1="8" y1="24" x2="8" y2="42" stroke-opacity=".5"/></svg>`,
  rama: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="6" y="26" width="52" height="14" rx="2"/><rect x="25" y="10" width="14" height="18" rx="2"/><circle cx="32" cy="33" r="3" stroke-opacity=".5"/></svg>`,
  injerto: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="6" y="30" width="52" height="14" rx="2"/><rect x="14" y="12" width="14" height="22" rx="2" transform="rotate(-25 21 23)"/><circle cx="22" cy="37" r="3" stroke-opacity=".5"/></svg>`,
  corte: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="20" y="8" width="24" height="48" rx="2"/><line x1="20" y1="14" x2="44" y2="48" stroke="#f59e0b"/><line x1="44" y1="14" x2="20" y2="48" stroke-opacity=".25"/></svg>`,
  perdidas: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="6" y="26" width="42" height="14" rx="2"/><circle cx="52" cy="33" r="8"/><path d="M48 33l8 0M52 29v8" stroke-opacity=".6"/><path d="M14 20l0-6M30 20l0-6" stroke="#f59e0b"/></svg>`,
  leq: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="10" y="14" width="44" height="36" rx="3"/><line x1="10" y1="26" x2="54" y2="26"/><line x1="10" y1="38" x2="54" y2="38"/><line x1="28" y1="14" x2="28" y2="50"/></svg>`,
  tabla: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="10" y="14" width="44" height="36" rx="3"/><line x1="10" y1="26" x2="54" y2="26"/><line x1="10" y1="38" x2="54" y2="38"/><line x1="28" y1="14" x2="28" y2="50"/><line x1="40" y1="14" x2="40" y2="50"/></svg>`,
  conv: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22h32l-8-8M52 42H20l8 8"/></svg>`,
  offset: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M8 18h40M8 46h40M16 18l24 28"/><path d="M8 18v0M8 46v0" stroke-opacity="0"/><line x1="6" y1="18" x2="6" y2="46" stroke-opacity=".5"/></svg>`,
  rolling: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M8 22h36M8 42h36M14 22l22 20"/><path d="M14 22v6M14 42v-6" stroke-opacity=".5"/><path d="M36 42l4-4" stroke-opacity=".4"/></svg>`,
  takeoff: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M10 20h18a12 12 0 0 1 12 12v12"/><path d="M10 20l8-8M10 20l8 8" stroke-opacity=".5"/><line x1="10" y1="44" x2="38" y2="44" stroke-opacity=".4"/></svg>`,
  brida: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="32" cy="32" r="22"/><circle cx="32" cy="32" r="9"/><circle cx="32" cy="8" r="2.5" fill="currentColor"/><circle cx="32" cy="56" r="2.5" fill="currentColor"/><circle cx="8" cy="32" r="2.5" fill="currentColor"/><circle cx="56" cy="32" r="2.5" fill="currentColor"/></svg>`,
  hidro: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M16 24h32v18a8 8 0 0 1-8 8H24a8 8 0 0 1-8-8z"/><path d="M16 28h-6M48 28h6"/><path d="M24 12v8M32 10v10M40 12v8" stroke="#0ea5e9"/></svg>`,
  chapa: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 22h48v24H8z"/><path d="M8 30h48M8 38h48" stroke-opacity=".5"/></svg>`,
  deposito: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><rect x="14" y="10" width="36" height="44" rx="3"/><path d="M14 38c6-4 10-4 18 0s12 4 18 0" stroke="#0ea5e9"/><line x1="32" y1="10" x2="32" y2="6" stroke-opacity=".5"/></svg>`,
  ciegas: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="32" cy="32" r="20"/><line x1="12" y1="32" x2="52" y2="32" stroke-opacity=".5"/><circle cx="32" cy="32" r="3" fill="currentColor"/></svg>`,
  frac: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 44h36M20 44l24-24"/><path d="M14 20h16M14 28h8" stroke-opacity=".6"/></svg>`,
  soportes: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M6 26h52"/><path d="M16 26v-8M48 26v-8"/><rect x="12" y="34" width="10" height="12" rx="1" stroke-opacity=".6"/><rect x="42" y="34" width="10" height="12" rx="1" stroke-opacity=".6"/></svg>`,
  quiebro: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 18h24l24 28"/><path d="M8 18l6-6M32 18l-6-6M32 18l6 6" stroke-opacity=".5"/></svg>`,
  bisel: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><rect x="18" y="8" width="28" height="48" rx="2"/><path d="M18 18l28 28M18 30l28 28M18 42l28 28" stroke="#0ea5e9" stroke-opacity=".5"/></svg>`,
  comprobar: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 32l10 10 26-26"/><circle cx="32" cy="32" r="26" stroke-opacity=".4"/></svg>`,
  cortarcodo: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M10 22h22a12 12 0 0 1 12 12v18"/><line x1="32" y1="10" x2="32" y2="42" stroke="#0ea5e9" stroke-dasharray="3 3"/><line x1="10" y1="40" x2="32" y2="42" stroke="#f59e0b"/></svg>`,
  peine: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><rect x="8" y="14" width="48" height="6" rx="1"/><path d="M12 20v36M20 20v36M28 20v36M36 20v36M44 20v36M52 20v36" stroke-opacity=".6"/></svg>`,
  volumen: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 18h36v32H14z"/><path d="M14 30c6-3 10-3 18 0s12 3 18 0" stroke="#0ea5e9" stroke-opacity=".6"/></svg>`,
  perfiles: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 16h48M8 16v12h48V16M8 28l4-4M16 28v12h48V28" stroke-opacity=".6"/><rect x="8" y="16" width="48" height="6"/></svg>`,
  par: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><circle cx="32" cy="32" r="10"/><path d="M32 22v-8M32 42v8M22 32h-8M42 32h8"/><path d="M10 10l8 4M54 10l-8 4" stroke-opacity=".5"/></svg>`
};

export const GROUPS = ["Cálculos", "Tubería", "Accesorios", "Plantillas", "Hidráulica", "Referencia"];

export const COLOR = {
  sky:     { grad: "from-sky-500/20",     text: "text-sky-700",     icon: "text-sky-700",     glow: "hover:shadow-sky-500/20" },
  emerald: { grad: "from-emerald-500/20", text: "text-emerald-700", icon: "text-emerald-700", glow: "hover:shadow-emerald-500/20" },
  amber:   { grad: "from-amber-500/20",   text: "text-amber-700",   icon: "text-amber-700",   glow: "hover:shadow-amber-500/20" },
  rose:    { grad: "from-rose-500/20",    text: "text-rose-700",    icon: "text-rose-700",    glow: "hover:shadow-rose-500/20" }
};
