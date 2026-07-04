/* Definición de todos los módulos de cálculo.
   compute(v) -> { results[], note?, table?, draw?(cv), svg?(string) }
   svg: plantilla a escala 1:1 (mm) para descargar/imprimir PDF. */
import { RAD, toRad, fmt, PIPE_SIZES, DENS } from "./pipes.js";
import {
  drawPipe, drawElbow, drawGore, drawCone, drawEccentric, drawBranch,
  drawInjerto, drawMitreCut,
  svgDevTemplate, svgCone, svgGore
} from "./draw.js";

export const MODULES = [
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

  /* === CONVERSOR === */
  {
    id: "conv", group: "Referencia", label: "Conversor de unidades", icon: "conv",
    desc: "Conversión rápida entre unidades habituales en tuberías.",
    color: "sky",
    inputs: [
      { id: "val", label: "Valor", def: 1 },
      { id: "tipo", label: "Magnitud", type: "select", options: [
        "Longitud: m↔ft", "Longitud: mm↔in", "Caudal: m³/h↔gpm", "Caudal: m³/h↔L/s",
        "Presión: bar↔psi", "Presión: bar↔m.c.a.", "Área: m²↔in²", "Masa: kg↔lb"
      ], def: "Longitud: m↔ft" }
    ],
    compute(v) {
      let a, u1, u2;
      switch (v.tipo) {
        case "Longitud: m↔ft": a = v.val * 3.28084; u1 = "ft"; u2 = "m"; break;
        case "Longitud: mm↔in": a = v.val / 25.4; u1 = "in"; u2 = "mm"; break;
        case "Caudal: m³/h↔gpm": a = v.val * 4.40287; u1 = "gpm"; u2 = "m³/h"; break;
        case "Caudal: m³/h↔L/s": a = v.val / 3.6; u1 = "L/s"; u2 = "m³/h"; break;
        case "Presión: bar↔psi": a = v.val * 14.5038; u1 = "psi"; u2 = "bar"; break;
        case "Presión: bar↔m.c.a.": a = v.val * 10.1972; u1 = "m.c.a."; u2 = "bar"; break;
        case "Área: m²↔in²": a = v.val * 1550.0; u1 = "in²"; u2 = "m²"; break;
        case "Masa: kg↔lb": a = v.val * 2.20462; u1 = "lb"; u2 = "kg"; break;
      }
      return { results: [{ k: "Equivalente", v: fmt(a, 4), u: u1 }, { k: "Valor original", v: fmt(v.val, 4), u: u2 }] };
    }
  }
];
