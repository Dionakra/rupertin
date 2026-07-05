<script setup>
import { ref, reactive, computed, nextTick, onMounted, watch } from "vue";
import { MODULES } from "./lib/modules.js";
import { PIPE_SIZES, ICONS, GROUPS, COLOR } from "./lib/pipes.js";

const current = ref(null);
const sidebarOpen = ref(false);
const deferredPrompt = ref(null);
const canInstall = ref(false);
const sizeIdx = ref(12);
const schSel = ref("XS");
const values = reactive({});

const module = computed(() => MODULES.find((m) => m.id === current.value));
const grouped = computed(() => GROUPS.map((g) => ({ g, items: MODULES.filter((m) => m.group === g) })));

function resetValues(m) {
  Object.keys(values).forEach((k) => delete values[k]);
  m.inputs.forEach((f) => {
    if (f.type === "select-size") values.de = PIPE_SIZES[sizeIdx.value].de;
    else if (f.type === "select-sch") values.e = PIPE_SIZES[sizeIdx.value].sch[schSel.value];
    else if (f.def !== undefined) values[f.id] = f.def;
  });
}

/* --- Historial del navegador (SPA) ---
   Estado en el hash: '#m/<id>' = calculadora abierta, '#' o '' = inicio.
   - openModule/goHome hacen pushState → el botón atrás funciona.
   - popstate sincroniza el estado cuando el usuario va atrás/adelante. */
function hashToId() {
  const m = location.hash.match(/^#m\/(.+)$/);
  return m ? m[1] : null;
}
function setModuleFromHash() {
  const id = hashToId();
  current.value = id;
  sidebarOpen.value = false;
  if (id) {
    const m = MODULES.find((x) => x.id === id);
    if (m) resetValues(m);
  }
  nextTick(renderCanvas);
  window.scrollTo(0, 0);
}

function openModule(id) {
  if (current.value === id) return;
  history.pushState({ id }, "", "#m/" + id);
  current.value = id;
  sidebarOpen.value = false;
  resetValues(MODULES.find((x) => x.id === id));
  nextTick(renderCanvas);
  window.scrollTo(0, 0);
}
function goHome() {
  if (current.value === null) return;
  history.pushState({ id: null }, "", "#");
  current.value = null;
  sidebarOpen.value = false;
  window.scrollTo(0, 0);
}

function applySize() {
  const p = PIPE_SIZES[sizeIdx.value];
  values.de = p.de;
  const hasSch = module.value.inputs.some((f) => f.type === "select-sch");
  if (hasSch) values.e = p.sch[schSel.value] ?? p.sch.STD;
  nextTick(renderCanvas);
}
function applySch() {
  const p = PIPE_SIZES[sizeIdx.value];
  values.e = p.sch[schSel.value] ?? p.sch.STD;
  nextTick(renderCanvas);
}
function onInput() {
  nextTick(renderCanvas);
}

const out = computed(() => {
  if (!module.value) return null;
  try {
    return module.value.compute(values);
  } catch (e) {
    return { results: [{ k: "Error", v: e.message, u: "" }] };
  }
});

function renderCanvas() {
  const o = out.value;
  if (!o || !o.draw) return;
  const cv = document.getElementById("cv");
  if (!cv) return;
  try {
    o.draw(cv);
  } catch (e) {
    /* noop */
  }
}
watch(out, () => nextTick(renderCanvas));

/* ¿Es visible un campo? (oculta c/φ del injerto salvo en modo "a cota") */
function fieldVisible(f) {
  if (f.id === "c" || f.id === "fi") return values.modo === "Injerto a cota";
  return true;
}

/* Exportación SVG / PDF a escala 1:1 */
function downloadSVG() {
  const o = out.value;
  if (!o || !o.svg) return;
  const blob = new Blob([o.svg], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = (module.value?.label || "plantilla").replace(/\s+/g, "_") + ".svg";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function printPDF() {
  const o = out.value;
  if (!o || !o.svg) return;
  const w = window.open("", "_blank");
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Plantilla 1:1 — ${module.value.label}</title>
    <style>@page{size:auto;margin:8mm}html,body{margin:0;background:#fff}
    .page{display:flex;align-items:flex-start;justify-content:center}
    svg{max-width:100%}</style></head>
    <body><div class="page">${o.svg}</div>
    <script>setTimeout(()=>window.print(),400)<\/script></body></html>`);
  w.document.close();
}

function printCanvas() {
  const cv = document.getElementById("cv");
  if (!cv) return;
  const w = window.open("", "_blank");
  cv.toBlob((b) => {
    const u = URL.createObjectURL(b);
    w.document.write(`<title>Plantilla — ${module.value.label}</title>
      <style>body{margin:0;display:flex;align-items:center;justify-content:center;height:100vh}
      img{max-width:100%}</style>
      <img src="${u}" onload="setTimeout(()=>window.print(),300)"/>`);
    w.document.close();
  });
}

function installPWA() {
  if (!deferredPrompt.value) return;
  deferredPrompt.value.prompt();
  deferredPrompt.value.userChoice.then(() => {
    deferredPrompt.value = null;
    canInstall.value = false;
  });
}

onMounted(() => {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt.value = e;
    canInstall.value = true;
  });
  window.addEventListener("popstate", setModuleFromHash);
  setModuleFromHash();
});
</script>

<template>
  <div class="min-h-full">
    <div class="max-w-7xl mx-auto flex">
      <!-- Sidebar -->
      <aside
        class="no-print fixed lg:sticky top-0 z-20 h-screen w-72 sm:w-64 shrink-0 overflow-y-auto
               bg-white lg:bg-transparent border-r border-app p-3 -translate-x-full
               lg:translate-x-0 transition-transform"
        :class="{ 'translate-x-0': sidebarOpen }"
      >
        <nav class="space-y-4">
          <div v-for="grp in grouped" :key="grp.g">
            <div class="px-2 mb-1 text-xs uppercase tracking-wider text-muted font-semibold">{{ grp.g }}</div>
            <button
              v-for="m in grp.items"
              :key="m.id"
              @click="openModule(m.id)"
              class="nav-item"
              :class="{ 'nav-item-active': current === m.id }"
            >
              <span class="w-7 h-7 sm:w-5 sm:h-5 opacity-90 shrink-0" :class="COLOR[m.color].icon" v-html="ICONS[m.icon]"></span>
              <span class="truncate text-sm">{{ m.label }}</span>
            </button>
          </div>
        </nav>
      </aside>

      <div
        v-if="sidebarOpen"
        @click="sidebarOpen = false"
        class="fixed inset-0 z-10 bg-black/40 lg:hidden no-print"
      ></div>

      <main class="flex-1 min-w-0 px-4 py-6">
        <!-- HOME -->
        <section v-if="!module">
          <div class="mb-5">
            <h2 class="text-xl sm:text-2xl font-extrabold tracking-tight">Tuberías y accesorios</h2>
          </div>

          <div v-for="grp in grouped" :key="grp.g" class="mb-7">
            <h3 class="text-xs font-bold text-muted mb-3 flex items-center gap-2 uppercase tracking-wider">
              <span class="w-1.5 h-1.5 rounded-full bg-brand-500"></span>{{ grp.g }}
            </h3>
            <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
              <button
                v-for="m in grp.items"
                :key="m.id"
                @click="openModule(m.id)"
                class="type-card group"
              >
                <div class="flex flex-col items-center text-center gap-2.5 py-1">
                  <div class="shrink-0 w-16 h-16 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br flex items-center justify-center ring-1 ring-slate-200 group-hover:scale-105 transition" :class="COLOR[m.color].grad">
                    <span class="w-10 h-10 sm:w-8 sm:h-8" :class="COLOR[m.color].icon" v-html="ICONS[m.icon]"></span>
                  </div>
                  <div class="font-bold text-sm leading-tight">{{ m.label }}</div>
                </div>
              </button>
            </div>
          </div>
        </section>

        <!-- CALCULADORA -->
        <section v-else>
          <div class="flex items-center gap-3 mb-5 flex-wrap">
            <button @click="goHome" class="p-2.5 -ml-2 rounded-lg hover:bg-slate-200/60 min-h-[44px] min-w-[44px] flex items-center justify-center" aria-label="Volver">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <div class="w-12 h-12 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br flex items-center justify-center ring-1 ring-slate-200" :class="COLOR[module.color].grad">
              <span class="w-7 h-7 sm:w-6 sm:h-6" :class="COLOR[module.color].icon" v-html="ICONS[module.icon]"></span>
            </div>
            <div>
              <h2 class="text-lg sm:text-xl font-extrabold leading-tight">{{ module.label }}</h2>
            </div>
          </div>

          <!-- Inputs -->
          <div v-if="module.inputs.length" class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 mb-6">
            <div v-for="f in module.inputs" :key="f.id" class="field" v-show="fieldVisible(f)">
              <label class="block text-xs font-semibold text-muted mb-1">
                {{ f.label }}<span v-if="f.unit" class="opacity-70"> ({{ f.unit }})</span>
              </label>

              <select
                v-if="f.type === 'select-size'"
                v-model.number="sizeIdx"
                @change="applySize"
                class="input-app w-full"
              >
                <option v-for="(p, i) in PIPE_SIZES" :key="p.dn" :value="i">DN{{ p.dn }} — {{ p.nps }} (DE {{ p.de }} mm)</option>
              </select>

              <select
                v-else-if="f.type === 'select-sch'"
                v-model="schSel"
                @change="applySch"
                class="input-app w-full"
              >
                <option>STD</option><option>XS</option><option>XXS</option>
              </select>

              <select
                v-else-if="f.type === 'select'"
                v-model="values[f.id]"
                @change="onInput"
                class="input-app w-full"
              >
                <option v-for="o in f.options" :key="o" :value="o">{{ o }}</option>
              </select>

              <input
                v-else
                type="number"
                step="any"
                v-model.number="values[f.id]"
                @input="onInput"
                class="input-app w-full"
              />
              <p v-if="f.hint" class="mt-1 text-xs text-muted leading-tight">{{ f.hint }}</p>
            </div>
          </div>

          <!-- Salida -->
          <div v-if="out">
            <!-- Tabla -->
            <div v-if="out.table" class="overflow-x-auto">
              <table class="table-app">
                <thead>
                  <tr><th v-for="h in out.table.headers" :key="h" class="px-4 py-2.5 text-left font-semibold">{{ h }}</th></tr>
                </thead>
                <tbody>
                  <tr v-for="(row, i) in out.table.rows" :key="i">
                    <td v-for="(cell, j) in row" :key="j" class="px-4 py-2" :class="j === 0 ? 'font-medium' : ''">{{ cell }}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Resultados -->
            <div v-if="out.results && out.results.length" class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              <div v-for="(r, i) in out.results" :key="i" class="tile">
                <div class="tile-label">{{ r.k }}</div>
                <div class="mt-1 tile-value">
                  {{ r.v }} <span class="text-xs font-normal text-muted">{{ r.u }}</span>
                </div>
              </div>
            </div>

            <div
              v-if="out.note"
              class="mt-4 flex gap-2 rounded-xl border border-amber-400/40 bg-amber-50 p-3 text-sm text-amber-800"
            >
              <span class="shrink-0">💡</span><span>{{ out.note }}</span>
            </div>

            <!-- Canvas + exportación -->
            <div v-if="out.draw" class="mt-6 surface rounded-2xl p-4">
              <div class="flex items-center justify-between mb-3 no-print flex-wrap gap-2">
                <h3 class="text-sm font-bold text-muted">📐 Planta / Esquema / Plantilla</h3>
                <div class="flex gap-2 flex-wrap">
                  <button @click="renderCanvas" class="btn btn-ghost !min-h-0 !py-2 text-xs">↻ Redibujar</button>
                  <button @click="printCanvas" class="btn btn-ghost !min-h-0 !py-2 text-xs">🖨 Imprimir</button>
                  <button v-if="out.svg" @click="downloadSVG" class="btn btn-ghost !min-h-0 !py-2 text-xs">⤓ SVG 1:1</button>
                  <button v-if="out.svg" @click="printPDF" class="btn btn-primary !min-h-0 !py-2 text-xs">🖨 PDF 1:1</button>
                </div>
              </div>
              <div class="overflow-x-auto -mx-4 px-4">
                <canvas id="cv" width="900" height="380" class="rounded-lg max-w-none w-full"></canvas>
              </div>
              <p v-if="out.svg" class="mt-3 text-xs text-muted">
                Descarga el SVG o imprime a PDF a escala 1:1 (sin escalado en el diálogo de impresión) y úsalo como plantilla física.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  </div>
</template>
