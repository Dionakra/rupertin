/* Funciones de dibujo sobre <canvas> y exportación SVG (escala 1:1) */
import { fmt, toRad, RAD } from "./pipes.js";

function clearCv(cv) {
  const c = cv.getContext("2d");
  c.fillStyle = "#fff";
  c.fillRect(0, 0, cv.width, cv.height);
  c.strokeStyle = "#1a2129";
  c.fillStyle = "#1a2129";
  c.lineWidth = 1.4;
  return c;
}

/* ---------- Canvas: esquemas ---------- */

export function drawPipe(cv, v, di) {
  const c = clearCv(cv);
  const m = 60;
  const Demm = v.de, dimm = di * 1000, Lmm = v.L * 1000;
  const maxW = cv.width - 2 * m, maxH = cv.height - 2 * m;
  const s = Math.min(maxW / Math.max(Lmm, 1), maxH / (Demm * 6));
  const W = Lmm * s, H = Demm * s;
  const x0 = m, y0 = (cv.height - H) / 2;
  c.strokeRect(x0, y0, W, H);
  c.setLineDash([5, 4]); c.strokeStyle = "#888";
  c.beginPath(); c.moveTo(x0, y0 + (Demm - dimm) / 2 * s); c.lineTo(x0 + W, y0 + (Demm - dimm) / 2 * s); c.stroke();
  c.beginPath(); c.moveTo(x0, y0 + (Demm + dimm) / 2 * s); c.lineTo(x0 + W, y0 + (Demm + dimm) / 2 * s); c.stroke();
  c.setLineDash([]); c.strokeStyle = "#1a2129";
  const sx = x0 + 20, cy = y0 + H / 2, Rr = (Demm / 2) * s * 2.2, Ri = (dimm / 2) * s * 2.2;
  c.beginPath(); c.arc(sx + Rr, cy, Rr, 0, 2 * Math.PI); c.stroke();
  c.beginPath(); c.arc(sx + Rr, cy, Ri, 0, 2 * Math.PI); c.stroke();
  c.font = "12px sans-serif"; c.fillStyle = "#0ea5e9";
  c.fillText("DE " + fmt(Demm, 1) + " mm", x0 + W * 0.3, y0 - 8);
  c.fillText("DI " + fmt(dimm, 1) + " mm", x0 + W * 0.3, y0 + H + (Demm - dimm) / 2 * s + 18);
  c.fillText("L " + fmt(Lmm, 0) + " mm  ·  e " + fmt(v.e, 2) + " mm", x0, y0 + H + 36);
}

export function drawElbow(cv, v, R) {
  const c = clearCv(cv);
  const m = 80;
  const maxW = cv.width - 2 * m, maxH = cv.height - 2 * m;
  const extent = R * Math.tan(toRad(v.ang / 2)) * 2, span = R + v.de / 2;
  const s = Math.min(maxW / extent, maxH / span);
  const cx = m, cy = cv.height / 2, a = toRad(v.ang);
  [R + v.de / 2, R, R - v.de / 2].forEach((rr, i) => {
    c.strokeStyle = i === 1 ? "#1a2129" : "#888";
    c.beginPath(); c.arc(cx, cy, rr * s, Math.PI / 2 - a, Math.PI / 2); c.stroke();
  });
  c.strokeStyle = "#1a2129";
  c.beginPath(); c.moveTo(cx, cy - (R + v.de / 2) * s); c.lineTo(cx - (R + v.de / 2) * Math.tan(a / 2) * s, cy - (R + v.de / 2) * s); c.stroke();
  c.font = "12px sans-serif"; c.fillStyle = "#0ea5e9";
  c.fillText("R = " + fmt(R, 1) + " mm", cx + 10, cy - 10);
  c.fillText("θ = " + v.ang + "°", cx + 10, cy + 25);
  c.fillText("Desarrollo centro = " + fmt(R * a, 1) + " mm", cx + 10, cy + 45);
}

export function drawGore(cv, v, delta, cut, R) {
  const c = clearCv(cv);
  const m = 50;
  const de = v.de, Lg = R * toRad(delta), half = cv.width / 2;
  c.save(); c.translate(m, 40);
  const s1 = Math.min((half - m * 2) / ((R + de / 2) * 1.2), (cv.height - 80) / ((R + de / 2) * 1.6));
  const cx = R * s1, cy = (R + de / 2) * s1 + 10, a = toRad(v.ang);
  [R + de / 2, R, R - de / 2].forEach((rr, i) => {
    c.strokeStyle = i === 1 ? "#1a2129" : "#aaa";
    c.beginPath(); c.arc(cx, cy, rr * s1, Math.PI / 2 - a, Math.PI / 2); c.stroke();
  });
  c.strokeStyle = "#1a2129";
  const joints = v.ng + 1;
  for (let i = 0; i <= joints; i++) {
    const ang = Math.PI / 2 - a + (i * a) / joints;
    [R - de / 2, R + de / 2].forEach(rr => {
      c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(ang) * rr * s1, cy - Math.sin(ang) * rr * s1); c.stroke();
    });
  }
  c.fillStyle = "#0ea5e9"; c.font = "12px sans-serif";
  c.fillText("Codo " + v.ang + "°, " + v.ng + " gajos", 0, 12);
  c.fillText("δ/junta=" + fmt(delta, 2) + "°, corte=" + fmt(cut, 2) + "°", 0, 30);
  c.restore();
  c.save(); c.translate(half + m / 2, 30);
  const circ = Math.PI * de, wAva = cv.width - half - m - 20, hAva = cv.height - 60;
  const s = Math.min(wAva / circ, hAva / (Lg * 2 + 40));
  const W = circ * s, Hg = Lg * s, yMid = hAva / 2;
  const amp = (de / 2) * Math.tan(toRad(cut)) * s;
  c.strokeStyle = "#1a2129";
  c.beginPath(); c.moveTo(0, yMid - Hg / 2 - amp * Math.cos(0));
  for (let i = 1; i <= 120; i++) { const x = (W * i) / 120, th = (2 * Math.PI * i) / 120; c.lineTo(x, yMid - Hg / 2 - amp * Math.cos(th)); }
  c.stroke();
  c.beginPath(); c.moveTo(0, yMid + Hg / 2 - amp * Math.cos(0));
  for (let i = 1; i <= 120; i++) { const x = (W * i) / 120, th = (2 * Math.PI * i) / 120; c.lineTo(x, yMid + Hg / 2 - amp * Math.cos(th)); }
  c.stroke();
  c.beginPath(); c.moveTo(0, yMid - Hg / 2 - amp); c.lineTo(0, yMid + Hg / 2 - amp); c.stroke();
  c.beginPath(); c.moveTo(W, yMid - Hg / 2 - amp); c.lineTo(W, yMid + Hg / 2 - amp); c.stroke();
  c.fillStyle = "#10b981";
  c.fillText("π·DE = " + fmt(circ, 1) + " mm", 0, yMid + Hg / 2 + amp + 18);
  c.fillText("Gajo " + fmt(Lg, 1) + " mm", W + 6, yMid);
  c.fillText("Bisel " + fmt(cut, 2) + "°", 6, yMid - Hg / 2 - amp - 8);
  c.restore();
}

export function drawCone(cv, Rg, Rp, phi) {
  const c = clearCv(cv);
  const m = 40;
  const wAva = cv.width - 2 * m, hAva = cv.height - 2 * m;
  const s = Math.min(wAva / (2 * Rg), hAva / Rg);
  const cx = m + Rg * s, cy = m + Rg * s, R = Rg * s, r = Rp * s, a = toRad(phi);
  c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, R, -a / 2, a / 2); c.lineTo(cx, cy); c.closePath(); c.stroke();
  c.beginPath(); c.arc(cx, cy, r, -a / 2, a / 2); c.stroke();
  c.beginPath(); c.moveTo(cx + Math.cos(-a / 2) * r, cy + Math.sin(-a / 2) * r); c.lineTo(cx + Math.cos(-a / 2) * R, cy + Math.sin(-a / 2) * R); c.stroke();
  c.beginPath(); c.moveTo(cx + Math.cos(a / 2) * r, cy + Math.sin(a / 2) * r); c.lineTo(cx + Math.cos(a / 2) * R, cy + Math.sin(a / 2) * R); c.stroke();
  c.fillStyle = "#0ea5e9"; c.font = "12px sans-serif";
  c.fillText("Rg=" + fmt(Rg, 1) + " mm", cx + 8, cy - R * 0.7);
  c.fillText("Rp=" + fmt(Rp, 1) + " mm", cx + 8, cy - R * 0.5);
  c.fillText("φ=" + fmt(phi, 2) + "°", cx + 8, cy - R * 0.3);
}

export function drawEccentric(cv, v, o, rb, rs) {
  const c = clearCv(cv);
  const m = 40;
  const circ = Math.PI * v.d1, N = v.N;
  const g = (theta) => Math.sqrt(v.L * v.L + (rb - rs) * (rb - rs) + o * o - 2 * (rb - rs) * o * Math.sin(theta));
  let mn = 1e9, mx = -1e9; const gs = [];
  for (let i = 0; i <= N; i++) { const gi = g((2 * Math.PI * i) / N); gs.push(gi); mn = Math.min(mn, gi); mx = Math.max(mx, gi); }
  const wAva = cv.width - 2 * m, hAva = cv.height - 2 * m;
  const s = Math.min(wAva / circ, hAva / (mx + 40));
  const W = circ * s, y0 = cv.height - m - 10;
  c.beginPath(); c.moveTo(m, y0); c.lineTo(m + W, y0); c.stroke();
  c.beginPath(); c.moveTo(m, y0 - gs[0] * s);
  for (let i = 1; i <= N; i++) c.lineTo(m + (W * i) / N, y0 - gs[i] * s);
  c.stroke();
  c.strokeStyle = "#bbb";
  for (let i = 0; i <= N; i += (N > 24 ? 4 : 2)) { const x = m + (W * i) / N; c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y0 - gs[i] * s); c.stroke(); }
  c.strokeStyle = "#1a2129"; c.fillStyle = "#10b981"; c.font = "12px sans-serif";
  c.fillText("Base = π·D1 = " + fmt(circ, 1) + " mm (" + N + " divisiones)", m, y0 + 18);
  c.fillText("Curva superior = desarrollo del extremo menor", m, y0 + 34);
  c.fillText("Generatriz min " + fmt(mn, 1) + " / max " + fmt(mx, 1) + " mm", m, y0 - gs[0] * s - 12);
}

/* Intersección tubo-rama (rama/injerto) — plantilla con curva exterior e interior (chaflán) */
export function drawBranch(cv, v, h, mx, mn, opts = {}) {
  const c = clearCv(cv);
  const m = 40;
  const circ = Math.PI * v.dr, N = v.N || 48;
  const wAva = cv.width - 2 * m, hAva = cv.height - 2 * m;
  const Hrange = mx - mn + v.stub;
  const s = Math.min(wAva / circ, hAva / (Hrange + 40));
  const W = circ * s, yBase = cv.height - m - 10, yStub = yBase - v.stub * s;
  c.strokeStyle = "#1a2129";
  c.beginPath(); c.moveTo(m, yBase); c.lineTo(m + W, yBase); c.stroke();
  c.beginPath(); c.moveTo(m, yStub); c.lineTo(m + W, yStub); c.stroke();
  c.beginPath(); c.moveTo(m, yBase); c.lineTo(m, yStub); c.stroke();
  c.beginPath(); c.moveTo(m + W, yBase); c.lineTo(m + W, yStub); c.stroke();
  c.strokeStyle = "#e8383b"; c.lineWidth = 2;
  c.beginPath(); c.moveTo(m, yStub - (h(0) - mn) * s);
  for (let i = 1; i <= N; i++) { const x = m + (W * i) / N; c.lineTo(x, yStub - (h((2 * Math.PI * i) / N) - mn) * s); }
  c.lineTo(m + W, yStub); c.stroke();
  if (opts.hInner) {
    c.strokeStyle = "#0ea5e9"; c.lineWidth = 1.4; c.setLineDash([4, 3]);
    c.beginPath(); c.moveTo(m, yStub - (opts.hInner(0) - mn) * s);
    for (let i = 1; i <= N; i++) { const x = m + (W * i) / N; c.lineTo(x, yStub - (opts.hInner((2 * Math.PI * i) / N) - mn) * s); }
    c.stroke();
    c.setLineDash([]);
  }
  c.lineWidth = 1.4; c.strokeStyle = "#bbb";
  for (let i = 0; i <= N; i += N / 8) { const x = m + (W * i) / N; c.beginPath(); c.moveTo(x, yBase); c.lineTo(x, yStub - (h((2 * Math.PI * i) / N) - mn) * s); c.stroke(); }
  c.strokeStyle = "#1a2129"; c.fillStyle = "#0ea5e9"; c.font = "12px sans-serif";
  c.fillText("π·Dr = " + fmt(circ, 1) + " mm  ·  θ: 0°→360°", m, yBase + 18);
  c.fillText("Profundidad de corte = " + fmt(mx - mn, 1) + " mm", m, yStub - (mx - mn) * s - 10);
  if (opts.hInner) c.fillText("Línea exterior (rojo) / interior (azul, chaflán)", m, yStub - (mx - mn) * s - 26);
  [0, 90, 180, 270].forEach(d => { const x = m + (W * d) / 360; c.fillText(d + "°", x - 8, yBase + 34); });
  if (opts.title) c.fillText(opts.title, m, 18);
}

/* Injerto 3D: sección transversal (con offset y dirección del plano) + plantilla */
export function drawInjerto(cv, v, p) {
  // p = { h, hInner, mx, mn, R, r, r_i, ey, ez, alfa, beta }
  const c = clearCv(cv);
  const m = 40, half = cv.width / 2;

  // --- Sección transversal ---
  c.save(); c.translate(m, 30);
  const side = Math.min(half - m * 2, cv.height - 60);
  const s = side / (2 * (p.R + Math.max(Math.abs(p.ey), Math.abs(p.ez)) + p.r) || 1);
  const cx = (p.R + Math.abs(p.ey) + p.r + 6) * s + 4, cy = side / 2;
  // madre
  c.strokeStyle = "#1a2129"; c.lineWidth = 1.6;
  c.beginPath(); c.arc(cx, cy, p.R * s, 0, 2 * Math.PI); c.stroke();
  // rama (círculo a escala en sección, desplazado ey horizontal, ez vertical)
  c.strokeStyle = "#0ea5e9"; c.lineWidth = 1.4; c.setLineDash([4, 3]);
  c.beginPath(); c.arc(cx + p.ey * s, cy - p.ez * s, p.r * s, 0, 2 * Math.PI); c.stroke();
  if (p.r_i) { c.beginPath(); c.arc(cx + p.ey * s, cy - p.ez * s, p.r_i * s, 0, 2 * Math.PI); c.stroke(); }
  c.setLineDash([]);
  // ejes
  c.strokeStyle = "#bbb"; c.lineWidth = 1;
  c.beginPath(); c.moveTo(cx - (p.R + 8) * s, cy); c.lineTo(cx + (p.R + 8) * s, cy); c.stroke();
  c.beginPath(); c.moveTo(cx, cy + (p.R + 8) * s); c.lineTo(cx, cy - (p.R + 8) * s); c.stroke();
  // flecha dirección del plano del injerto (azimut alfa desde horizontal)
  const ar = (p.R + 4) * s;
  const ax = Math.cos(toRad(p.alfa)) * ar, ay = -Math.sin(toRad(p.alfa)) * ar;
  c.strokeStyle = "#e11d48"; c.lineWidth = 2;
  c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + ax, cy + ay); c.stroke();
  c.beginPath(); c.moveTo(cx + ax, cy + ay); c.lineTo(cx + ax - 5 * Math.cos(toRad(p.alfa) + 0.4), cy + ay + 5 * Math.sin(toRad(p.alfa) + 0.4)); c.stroke();
  c.beginPath(); c.moveTo(cx + ax, cy + ay); c.lineTo(cx + ax - 5 * Math.cos(toRad(p.alfa) - 0.4), cy + ay + 5 * Math.sin(toRad(p.alfa) - 0.4)); c.stroke();
  // etiquetas
  c.fillStyle = "#1a2129"; c.font = "12px sans-serif";
  c.fillText("Sección transversal", 0, 14);
  c.fillStyle = "#0ea5e9";
  c.fillText("Madre R=" + fmt(p.R, 1) + " mm", 4, cy + 4);
  c.fillText("Rama r=" + fmt(p.r, 1) + " mm", cx + p.R * s + 8, cy - p.ez * s);
  c.fillStyle = "#e11d48";
  c.fillText("plano injerto α=" + fmt(p.alfa, 0) + "°", 4, side - 18);
  c.fillStyle = "#10b981";
  c.fillText("offset (cota): " + fmt(Math.hypot(p.ey, p.ez), 1) + " mm", 4, side - 4);
  c.restore();

  // --- Plantilla de la rama ---
  c.save(); c.translate(half + m / 2, 30);
  const circ = Math.PI * v.dr, N = v.N || 48;
  const wAva = cv.width - half - m - 20, hAva = cv.height - 60;
  const Hrange = p.mx - p.mn + v.stub;
  const st = Math.min(wAva / circ, hAva / (Hrange + 40));
  const W = circ * st;
  const yBase = hAva - 10, yStub = yBase - v.stub * st;
  c.strokeStyle = "#1a2129"; c.lineWidth = 1.4;
  c.beginPath(); c.moveTo(0, yBase); c.lineTo(W, yBase); c.stroke();
  c.beginPath(); c.moveTo(0, yStub); c.lineTo(W, yStub); c.stroke();
  c.beginPath(); c.moveTo(0, yBase); c.lineTo(0, yStub); c.stroke();
  c.beginPath(); c.moveTo(W, yBase); c.lineTo(W, yStub); c.stroke();
  // exterior (rojo)
  c.strokeStyle = "#e11d48"; c.lineWidth = 2;
  c.beginPath(); c.moveTo(0, yStub - (p.h(0) - p.mn) * st);
  for (let i = 1; i <= N; i++) { const x = (W * i) / N; c.lineTo(x, yStub - (p.h((2 * Math.PI * i) / N) - p.mn) * st); }
  c.lineTo(W, yStub); c.stroke();
  // interior (azul, chaflán)
  if (p.hInner) {
    c.strokeStyle = "#0ea5e9"; c.lineWidth = 1.4; c.setLineDash([4, 3]);
    c.beginPath(); c.moveTo(0, yStub - (p.hInner(0) - p.mn) * st);
    for (let i = 1; i <= N; i++) { const x = (W * i) / N; c.lineTo(x, yStub - (p.hInner((2 * Math.PI * i) / N) - p.mn) * st); }
    c.stroke();
    c.setLineDash([]);
  }
  c.lineWidth = 1.4; c.strokeStyle = "#bbb";
  for (let i = 0; i <= N; i += N / 8) { const x = (W * i) / N; c.beginPath(); c.moveTo(x, yBase); c.lineTo(x, yStub - (p.h((2 * Math.PI * i) / N) - p.mn) * st); c.stroke(); }
  c.strokeStyle = "#1a2129"; c.fillStyle = "#0ea5e9"; c.font = "12px sans-serif";
  c.fillText("Plantilla rama · π·Dr=" + fmt(circ, 1) + " mm", 0, yBase + 18);
  c.fillText("Corte prof.=" + fmt(p.mx - p.mn, 1) + " mm", 0, yStub - (p.mx - p.mn) * st - 10);
  [0, 90, 180, 270].forEach(d => { const x = (W * d) / 360; c.fillText(d + "°", x - 8, yBase + 34); });
  c.restore();
}

export function drawMitreCut(cv, v, amp) {
  const c = clearCv(cv);
  const m = 40;
  const circ = Math.PI * v.de, N = 120;
  const wAva = cv.width - 2 * m, hAva = cv.height - 2 * m;
  const H = v.stub + amp + 30, s = Math.min(wAva / circ, hAva / H);
  const W = circ * s, yBase = cv.height - m - 10, yMid = yBase - v.stub * s;
  c.beginPath(); c.moveTo(m, yBase); c.lineTo(m + W, yBase); c.stroke();
  c.beginPath(); c.moveTo(m, yBase); c.lineTo(m, yMid - amp * Math.cos(0) * s); c.stroke();
  c.beginPath(); c.moveTo(m + W, yBase); c.lineTo(m + W, yMid - amp * Math.cos(2 * Math.PI) * s); c.stroke();
  c.strokeStyle = "#e8383b"; c.lineWidth = 2;
  c.beginPath(); c.moveTo(m, yMid - amp * Math.cos(0) * s);
  for (let i = 1; i <= N; i++) { const x = m + (W * i) / N, th = (2 * Math.PI * i) / N; c.lineTo(x, yMid - amp * Math.cos(th) * s); }
  c.stroke();
  c.lineWidth = 1.4; c.strokeStyle = "#1a2129"; c.fillStyle = "#0ea5e9"; c.font = "12px sans-serif";
  c.fillText("π·DE = " + fmt(circ, 1) + " mm", m, yBase + 18);
  c.fillText("Amplitud = " + fmt(amp, 1) + " mm  ·  ángulo " + v.ang + "°", m, yMid - amp * s - 10);
  [0, 90, 180, 270].forEach(d => { const x = m + (W * d) / 360; c.fillText(d + "°", x - 8, yBase + 34); });
}

/* ============================================================
   EXPORTACIÓN SVG — plantillas a escala 1:1 (coordenadas en mm)
   ============================================================ */

/* Desarrollo cilíndrico: rectángulo con curva de corte superior (y opcional interior). */
export function svgDevTemplate({ W, h, mn, mx, stub = 0, N = 96, title = "", marks = [0, 90, 180, 270], inner = null }) {
  const pad = 8, labelH = 16;
  const depth = mx - mn;
  const yBottom = depth + stub;
  const totW = W + pad * 2;
  const totH = yBottom + pad * 2 + labelH;
  const x = (i) => pad + (W * i) / N;
  const yCut = (hv) => pad + (mx - hv);

  let top = "";
  for (let i = 0; i <= N; i++) top += (i ? "L " : "M ") + x(i).toFixed(2) + " " + yCut(h((2 * Math.PI * i) / N)).toFixed(2) + " ";
  top += "L " + x(N).toFixed(2) + " " + (pad + yBottom).toFixed(2) + " L " + x(0).toFixed(2) + " " + (pad + yBottom).toFixed(2) + " Z";

  let innerPath = "";
  if (inner) {
    for (let i = 0; i <= N; i++) innerPath += (i ? "L " : "M ") + x(i).toFixed(2) + " " + yCut(inner.h((2 * Math.PI * i) / N)).toFixed(2) + " ";
  }
  let marksXml = "";
  marks.forEach((m) => {
    const xx = pad + (W * m) / 360;
    marksXml += `<line x1="${xx.toFixed(2)}" y1="${pad}" x2="${xx.toFixed(2)}" y2="${(pad + yBottom).toFixed(2)}" stroke="#94a3b8" stroke-width="0.15" stroke-dasharray="1 1.5"/>`;
    marksXml += `<text x="${xx.toFixed(2)}" y="${(pad + yBottom + 6).toFixed(2)}" font-family="sans-serif" font-size="2.6" text-anchor="middle" fill="#475569">${m}°</text>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totW.toFixed(2)}mm" height="${totH.toFixed(2)}mm" viewBox="0 0 ${totW.toFixed(2)} ${totH.toFixed(2)}">
<rect x="${pad}" y="${pad}" width="${W.toFixed(2)}" height="${yBottom.toFixed(2)}" fill="none" stroke="#0f172a" stroke-width="0.3"/>
${inner ? `<path d="${innerPath}" fill="none" stroke="#0ea5e9" stroke-width="0.25" stroke-dasharray="1.5 1.5"/>` : ""}
<path d="${top}" fill="none" stroke="#dc2626" stroke-width="0.4"/>
${marksXml}
${title ? `<text x="${pad}" y="${(totH - 2).toFixed(2)}" font-family="sans-serif" font-size="3" fill="#0f172a">${title}</text>` : ""}
</svg>`;
}

/* Sector cónico (reducción concéntrica). */
export function svgCone({ Rg, Rp, phi, title = "" }) {
  const a = toRad(phi);
  const x0 = Rg + 10, y0 = Rg + 10;
  const totW = 2 * Rg + 20, totH = Rg + 20;
  const P = (ang, r) => [x0 + Math.cos(ang) * r, y0 + Math.sin(ang) * r];
  const e1 = P(-a / 2, Rg), e2 = P(a / 2, Rg);
  const i1 = P(-a / 2, Rp), i2 = P(a / 2, Rp);
  const large = phi > 180 ? 1 : 0;
  const path = `M ${e1[0].toFixed(2)} ${e1[1].toFixed(2)} A ${Rg.toFixed(2)} ${Rg.toFixed(2)} 0 ${large} 1 ${e2[0].toFixed(2)} ${e2[1].toFixed(2)} L ${i2[0].toFixed(2)} ${i2[1].toFixed(2)} A ${Rp.toFixed(2)} ${Rp.toFixed(2)} 0 ${large} 0 ${i1[0].toFixed(2)} ${i1[1].toFixed(2)} Z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totW.toFixed(2)}mm" height="${totH.toFixed(2)}mm" viewBox="0 0 ${totW.toFixed(2)} ${totH.toFixed(2)}">
<path d="${path}" fill="none" stroke="#0f172a" stroke-width="0.4"/>
<line x1="${i1[0].toFixed(2)}" y1="${i1[1].toFixed(2)}" x2="${e1[0].toFixed(2)}" y2="${e1[1].toFixed(2)}" stroke="#0f172a" stroke-width="0.3"/>
<line x1="${i2[0].toFixed(2)}" y1="${i2[1].toFixed(2)}" x2="${e2[0].toFixed(2)}" y2="${e2[1].toFixed(2)}" stroke="#0f172a" stroke-width="0.3"/>
<text x="${(x0).toFixed(2)}" y="${(y0 + Rg * 0.3).toFixed(2)}" font-family="sans-serif" font-size="3" text-anchor="middle" fill="#0f172a">Rg=${fmt(Rg, 1)} Rp=${fmt(Rp, 1)} φ=${fmt(phi, 2)}°</text>
${title ? `<text x="${x0.toFixed(2)}" y="${(totH - 2).toFixed(2)}" font-family="sans-serif" font-size="3" text-anchor="middle" fill="#0f172a">${title}</text>` : ""}
</svg>`;
}

/* Gajo (codo a gajos): banda con dos curvas sinusoidales en espejo. */
export function svgGore({ de, Lg, cut, title = "" }) {
  const W = Math.PI * de, N = 120;
  const amp = (de / 2) * Math.tan(toRad(cut));
  const pad = 8, labelH = 14;
  const totW = W + pad * 2;
  const totH = Lg + 2 * amp + pad * 2 + labelH;
  const x = (i) => pad + (W * i) / N;
  const yMid = pad + amp + Lg / 2;
  let topP = "", botP = "";
  for (let i = 0; i <= N; i++) {
    const xx = x(i), th = (2 * Math.PI * i) / N;
    topP += (i ? "L " : "M ") + xx.toFixed(2) + " " + (yMid - Lg / 2 - amp * Math.cos(th)).toFixed(2) + " ";
    botP += (i ? "L " : "M ") + xx.toFixed(2) + " " + (yMid + Lg / 2 - amp * Math.cos(th)).toFixed(2) + " ";
  }
  const xL = pad, xR = pad + W;
  topP += `L ${xR.toFixed(2)} ${(yMid + Lg / 2 - amp).toFixed(2)} L ${xL.toFixed(2)} ${(yMid + Lg / 2 - amp).toFixed(2)} Z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totW.toFixed(2)}mm" height="${totH.toFixed(2)}mm" viewBox="0 0 ${totW.toFixed(2)} ${totH.toFixed(2)}">
<line x1="${xL.toFixed(2)}" y1="${(yMid + Lg / 2 - amp).toFixed(2)}" x2="${xR.toFixed(2)}" y2="${(yMid + Lg / 2 - amp).toFixed(2)}" stroke="#0f172a" stroke-width="0.3"/>
<line x1="${xL.toFixed(2)}" y1="${(yMid - Lg / 2 - amp).toFixed(2)}" x2="${xL.toFixed(2)}" y2="${(yMid + Lg / 2 - amp).toFixed(2)}" stroke="#0f172a" stroke-width="0.3"/>
<line x1="${xR.toFixed(2)}" y1="${(yMid - Lg / 2 - amp).toFixed(2)}" x2="${xR.toFixed(2)}" y2="${(yMid + Lg / 2 - amp).toFixed(2)}" stroke="#0f172a" stroke-width="0.3"/>
<path d="${topP}" fill="none" stroke="#dc2626" stroke-width="0.4"/>
<path d="${botP}" fill="none" stroke="#0f172a" stroke-width="0.35"/>
<text x="${pad}" y="${(totH - 2).toFixed(2)}" font-family="sans-serif" font-size="3" fill="#0f172a">π·DE=${fmt(W, 1)}mm · gajo=${fmt(Lg, 1)}mm · bisel=${fmt(cut, 2)}°</text>
${title ? "" : ""}
</svg>`;
}
