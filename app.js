
'use strict';

/* ============================================================================
   AMR-GLOBE V2 — 3D GLOBE, MULTI-PATHOGEN, MULTI-COUNTRY & EXCEL ENGINE (app.js)
   ============================================================================ */

const COUNTRIES_GEOJSON_URL = 'https://cdn.jsdelivr.net/gh/nvkelso/natural-earth-vector@v5.1.2/geojson/ne_50m_admin_0_countries.geojson';
const OPENFREEMAP_DARK_STYLE = 'https://tiles.openfreemap.org/styles/dark';
const FALLBACK_DARK_STYLE = { version: 8, name: 'AMR-Globe Fallback', sources: {}, layers: [{ id: 'fallback-ocean', type: 'background', paint: { 'background-color': '#060D1E' } }] };
const INITIAL_CENTER = [17, 25];
const INITIAL_ZOOM = 1.85;

const COUNTRY_PALETTE = [
  { hex: '#38BDF8', fill: 'rgba(56, 189, 248, 0.34)', badgeBg: 'rgba(56, 189, 248, 0.16)', border: 'rgba(56, 189, 248, 0.55)' },
  { hex: '#A855F7', fill: 'rgba(168, 85, 247, 0.34)', badgeBg: 'rgba(168, 85, 247, 0.18)', border: 'rgba(168, 85, 247, 0.55)' },
  { hex: '#F43F5E', fill: 'rgba(244, 63, 94, 0.34)',  badgeBg: 'rgba(244, 63, 94, 0.18)',  border: 'rgba(244, 63, 94, 0.55)' },
  { hex: '#10B981', fill: 'rgba(16, 185, 129, 0.34)', badgeBg: 'rgba(16, 185, 129, 0.18)', border: 'rgba(16, 185, 129, 0.55)' }
];

const TIER_STYLES = {
  CRITICAL:    { label: 'CRITICAL',    color: '#F43F5E', bg: 'rgba(244,63,94,0.16)',  border: 'rgba(244,63,94,0.45)' },
  HIGH:        { label: 'HIGH',        color: '#F59E0B', bg: 'rgba(245,158,11,0.16)', border: 'rgba(245,158,11,0.45)' },
  MEDIUM:      { label: 'MEDIUM',      color: '#EAB308', bg: 'rgba(234,179,8,0.16)',  border: 'rgba(234,179,8,0.45)' },
  IPC_SPECIAL: { label: 'IPC TARGET',  color: '#2DD4BF', bg: 'rgba(45,212,191,0.16)', border: 'rgba(45,212,191,0.45)' },
  LIST:        { label: 'PRIORITY',    color: '#38BDF8', bg: 'rgba(56,189,248,0.16)', border: 'rgba(56,189,248,0.45)' }
};

/* ---------------- APPLICATION STATE ---------------- */
const state = {
  viewMode: 'PORTAL', // 'PORTAL' | 'GLOBE'
  framework: 'WHO_2024', // 'WHO_2024' | 'WHO_2017' | 'ESKAPE_2008'
  activeClass: 'BACTERIA', // 'BACTERIA' | 'FUNGI' | 'VIRUSES' | 'PARASITES'
  selectedPathogenIds: ['abaumannii-crab'],
  viewingPathogenId: 'abaumannii-crab',
  customSearchTerm: null,
  activeStIndex: 0,
  stViewMode: 'FOCUSED',
  selectedGeneRaw: null,
  selectedDrugRaw: null,
  leftDrawerOpen: true,
  countryCompareMode: false, // false = Single, true = Compare up to 4
  selectedCountries: [], // [{ name, iso, featureId, colorIdx, hitCount }]
  countryViewFilter: 'ALL', // 'ALL' or country name
  rightDrawerOpen: false,
  timeframe: '5Y',
  exactYear: null,
  studyDesign: 'ALL',
  maxPerCountry: 50,
  displayCap: 60,
  autoRotate: true,
  usingFallbackStyle: false,
  loadedResults: [], // tagged with _countryName, _countryIso, _colorIdx
  totalCombinedHits: 0,
  openTierDropdown: null
};

const researchCache = new Map();
let activeFetchController = null;
let map = null;
let globeInitialized = false;
let countriesGeoJSON = null;
const countryIndex = [];
let hoveredFeatureId = null;
let rotateRafId = null;
let lastRotateTime = 0;

/* ---------------- HELPERS ---------------- */
function escapeHtml(v) {
  if (v === null || v === undefined) return '';
  return String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function stripHtmlToText(raw) {
  if (!raw) return '';
  try {
    const doc = new DOMParser().parseFromString(String(raw), 'text/html');
    return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
  } catch (_e) {
    return String(raw).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  }
}

function getSelectedPathogens() {
  const list = PATHOGENS_DATA.filter(p => state.selectedPathogenIds.includes(p.id));
  return list.length > 0 ? list : [PATHOGENS_DATA[0]];
}

function getViewingPathogen() {
  return PATHOGENS_DATA.find(p => p.id === state.viewingPathogenId) || getSelectedPathogens()[0];
}

function getVisiblePathogensForControls() {
  if (state.activeClass !== 'BACTERIA') {
    return PATHOGENS_DATA.filter(p => p.pathogenClass === state.activeClass);
  }
  return PATHOGENS_DATA.filter(p => p.pathogenClass === 'BACTERIA' && p.frameworks && p.frameworks[state.framework]);
}

function getCountryDisplayIso(props) {
  if (!props) return '—';
  if (props.ISO_A2 && props.ISO_A2 !== '-99') return props.ISO_A2;
  if (props.ISO_A2_EH && props.ISO_A2_EH !== '-99') return props.ISO_A2_EH;
  if (props.ADM0_A3 && props.ADM0_A3 !== '-99') return props.ADM0_A3;
  return '—';
}

function getRingBboxInfo(ring) {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < ring.length; i++) {
    const pt = ring[i];
    if (!pt || pt.length < 2) continue;
    if (pt[0] < minX) minX = pt[0]; if (pt[0] > maxX) maxX = pt[0];
    if (pt[1] < minY) minY = pt[1]; if (pt[1] > maxY) maxY = pt[1];
  }
  const spanX = maxX - minX, spanY = maxY - minY;
  return { area: (spanX > 180 ? 0.001 : spanX) * spanY, center: [(minX + maxX) / 2, (minY + maxY) / 2] };
}

function getMainPolygonCenter(geometry) {
  if (!geometry || !geometry.coordinates) return [0, 20];
  if (geometry.type === 'Polygon') return geometry.coordinates[0] ? getRingBboxInfo(geometry.coordinates[0]).center : [0, 20];
  if (geometry.type === 'MultiPolygon') {
    let best = { area: -1, center: [0, 20] };
    for (let i = 0; i < geometry.coordinates.length; i++) {
      const ring = geometry.coordinates[i]?.[0];
      if (!ring) continue;
      const info = getRingBboxInfo(ring);
      if (info.area > best.area) best = info;
    }
    return best.center;
  }
  return [0, 20];
}

function buildCountryQuery(countryName) {
  if (COUNTRY_ALIASES[countryName]) return COUNTRY_ALIASES[countryName];
  return `"${countryName.replace(/"/g, '').trim()}"`;
}

function summarizeAbstractText(raw, limit = 340) {
  const txt = stripHtmlToText(raw || '');
  if (!txt) return 'No abstract indexed in Europe PMC.';
  if (txt.length <= limit) return txt;
  const cut = txt.slice(0, limit);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 200 ? cut.slice(0, lastSpace) : cut).trim()}...`;
}

/* ---------------- STARFIELD (SHARED ACROSS BOTH INTERFACES) ---------------- */
function initStarfield() {
  const canvas = document.getElementById('starfield');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  let width = window.innerWidth, height = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const palette = [{ r: 248, g: 250, b: 252 }, { r: 226, g: 232, b: 240 }, { r: 186, g: 230, b: 253 }, { r: 254, g: 243, b: 199 }];
  const stars = Array.from({ length: 220 }, () => ({
    x: Math.random(), y: Math.random(), size: 0.5 + Math.random() * 1.3,
    baseAlpha: 0.25 + Math.random() * 0.65, speed: 0.4 + Math.random() * 1.8, phase: Math.random() * Math.PI * 2,
    color: palette[Math.floor(Math.random() * palette.length)]
  }));
  function resize() {
    width = window.innerWidth; height = window.innerHeight;
    canvas.width = Math.floor(width * dpr); canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`; canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function renderStars(ts) {
    const t = ts * 0.001;
    ctx.clearRect(0, 0, width, height);
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const alpha = Math.max(0.08, Math.min(1, s.baseAlpha * (0.65 + 0.35 * Math.sin(t * s.speed + s.phase))));
      ctx.beginPath(); ctx.arc(s.x * width, s.y * height, s.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${s.color.r},${s.color.g},${s.color.b},${alpha.toFixed(3)})`;
      ctx.fill();
    }
    requestAnimationFrame(renderStars);
  }
  resize(); window.addEventListener('resize', resize); requestAnimationFrame(renderStars);
}

function updateHeaderHeightVar() {
  const header = document.getElementById('top-header');
  if (header && state.viewMode === 'GLOBE') {
    document.documentElement.style.setProperty('--header-h', `${header.offsetHeight}px`);
  }
}

/* ---------------- INTERFACE 1 <-> INTERFACE 2 NAVIGATION ---------------- */
function switchToGlobeView() {
  state.viewMode = 'GLOBE';
  const portal = document.getElementById('portal-view');
  const globeView = document.getElementById('globe-view');
  if (portal) portal.classList.add('hidden');
  if (globeView) globeView.classList.remove('hidden');

  if (!globeInitialized) {
    globeInitialized = true;
    initGlobe();
  } else if (map) {
    setTimeout(() => map.resize(), 60);
  }
  setTimeout(updateHeaderHeightVar, 40);
  renderGlobeTopControls();
  renderLeftDrawer();
}

function switchToPortalView() {
  state.viewMode = 'PORTAL';
  document.getElementById('globe-view')?.classList.add('hidden');
  document.getElementById('portal-view')?.classList.remove('hidden');
}

window.launchPathogenOnGlobe = function (pathogenId) {
  const p = PATHOGENS_DATA.find(x => x.id === pathogenId);
  if (!p) return;
  state.customSearchTerm = null;
  state.activeClass = p.pathogenClass;
  if (p.pathogenClass === 'BACTERIA' && p.frameworks && !p.frameworks[state.framework]) {
    state.framework = Object.keys(p.frameworks)[0] || 'WHO_2024';
  }
  state.selectedPathogenIds = [p.id];
  state.viewingPathogenId = p.id;
  state.activeStIndex = 0;
  state.selectedGeneRaw = null;
  state.selectedDrugRaw = null;
  switchToGlobeView();
  if (state.rightDrawerOpen && state.selectedCountries.length > 0) fetchMultiCountryLiterature(false);
};

window.launchClassOnGlobe = function (classId) {
  if (!PATHOGEN_CLASSES[classId]) return;
  state.customSearchTerm = null;
  state.activeClass = classId;
  const visible = getVisiblePathogensForControls();
  if (visible.length > 0) {
    state.selectedPathogenIds = [visible[0].id];
    state.viewingPathogenId = visible[0].id;
  }
  state.activeStIndex = 0;
  state.selectedGeneRaw = null;
  state.selectedDrugRaw = null;
  switchToGlobeView();
  if (state.rightDrawerOpen && state.selectedCountries.length > 0) fetchMultiCountryLiterature(false);
};

window.launchCustomPathogenOnGlobe = function (term) {
  const clean = term.trim();
  if (!clean) return;
  state.customSearchTerm = clean;
  switchToGlobeView();
  if (state.rightDrawerOpen && state.selectedCountries.length > 0) fetchMultiCountryLiterature(false);
};

/* ---------------- TOP BAR: FRAMEWORK SWITCHER + CLASS TABS + TIERED DROPDOWNS ---------------- */
function renderGlobeTopControls() {
  const fwSelect = document.getElementById('framework-select');
  if (fwSelect) {
    fwSelect.value = state.framework;
    fwSelect.disabled = state.activeClass !== 'BACTERIA';
    fwSelect.classList.toggle('opacity-45', state.activeClass !== 'BACTERIA');
  }

  // Class tabs
  const classTabs = document.getElementById('class-tabs');
  if (classTabs) {
    classTabs.innerHTML = Object.values(PATHOGEN_CLASSES).map(cls => {
      const active = state.activeClass === cls.id && !state.customSearchTerm;
      return `<button type="button" data-class-id="${cls.id}"
        class="cls-tab-btn px-2 py-1 rounded-lg text-[10px] font-mono font-medium border transition whitespace-nowrap ${
          active ? 'bg-sky-400/20 text-[#38BDF8] border-[#38BDF8]' : 'bg-slate-900/60 text-[#94A3B8] border-slate-700/70 hover:text-[#F8FAFC]'
        }">${escapeHtml(cls.label.split(' ')[0])}</button>`;
    }).join('');

    classTabs.querySelectorAll('.cls-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const cid = btn.getAttribute('data-class-id');
        if (!cid) return;
        state.customSearchTerm = null;
        state.activeClass = cid;
        state.openTierDropdown = null;
        const visible = getVisiblePathogensForControls();
        if (visible.length > 0 && !visible.some(p => state.selectedPathogenIds.includes(p.id))) {
          state.selectedPathogenIds = [visible[0].id];
          state.viewingPathogenId = visible[0].id;
        }
        state.activeStIndex = 0; state.selectedGeneRaw = null; state.selectedDrugRaw = null;
        renderGlobeTopControls(); renderLeftDrawer();
        if (state.rightDrawerOpen && state.selectedCountries.length > 0) fetchMultiCountryLiterature(false);
      });
    });
  }

  // Tiered Dropdowns (Replaces crowded horizontal bar; supports Multi-Pathogen checkboxes!)
  const ddContainer = document.getElementById('tier-dropdowns');
  if (!ddContainer) return;

  const visible = getVisiblePathogensForControls();
  let groups = [];
  if (state.activeClass === 'BACTERIA') {
    const order = ['CRITICAL', 'HIGH', 'MEDIUM', 'IPC_SPECIAL'];
    order.forEach(tKey => {
      const items = visible.filter(p => p.frameworks[state.framework] === tKey);
      if (items.length > 0) groups.push({ key: tKey, meta: TIER_STYLES[tKey], items });
    });
  } else {
    groups.push({ key: state.activeClass, meta: TIER_STYLES.LIST, items: visible });
  }

  const activeNamesBadge = state.customSearchTerm
    ? `<span class="font-mono text-[10px] px-2 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-400/35 truncate max-w-[230px]">Custom: "${escapeHtml(state.customSearchTerm)}"</span>`
    : `<span class="font-mono text-[10px] px-2 py-1 rounded-lg bg-slate-900/80 text-sky-300 border border-sky-400/25 truncate max-w-[260px]" title="${escapeHtml(getSelectedPathogens().map(p => p.name).join(', '))}">
         Active (${getSelectedPathogens().length}): <strong class="text-[#F8FAFC] italic">${escapeHtml(getSelectedPathogens().map(p => p.name).join(' + '))}</strong>
       </span>`;

  ddContainer.innerHTML = groups.map(g => {
    const isOpen = state.openTierDropdown === g.key;
    const selectedInGroup = g.items.filter(p => state.selectedPathogenIds.includes(p.id)).length;
    return `
      <div class="relative shrink-0">
        <button type="button" data-dd-key="${g.key}"
          style="background:${selectedInGroup > 0 ? g.meta.bg : 'rgba(15,23,42,0.6)'};border-color:${selectedInGroup > 0 ? g.meta.color : 'rgba(148,163,184,0.25)'};color:${selectedInGroup > 0 ? g.meta.color : '#CBD5E1'};"
          class="tier-dd-trigger px-2.5 py-1 rounded-lg border text-[10px] font-mono font-semibold flex items-center gap-1.5 transition hover:brightness-125 whitespace-nowrap">
          <span class="w-1.5 h-1.5 rounded-full" style="background:${g.meta.color};"></span>
          <span>${state.activeClass === 'BACTERIA' ? g.meta.label : `Select ${PATHOGEN_CLASSES[state.activeClass].label.split(' ')[0]}`} (${g.items.length})</span>
          ${selectedInGroup > 0 ? `<span class="px-1 rounded bg-slate-950/60 text-[#F8FAFC]">${selectedInGroup}✓</span>` : ''}
          <span class="text-[9px] opacity-80">▾</span>
        </button>

        <div class="${isOpen ? '' : 'hidden'} tier-dd-menu absolute left-0 top-full mt-1.5 w-80 max-w-[88vw] rounded-xl glass-panel border border-sky-400/35 p-1.5 z-50 shadow-2xl space-y-1 max-h-72 overflow-y-auto custom-scroll">
          <div class="px-2 py-1 text-[9px] font-mono uppercase tracking-wider text-[#64748B] flex items-center justify-between border-b border-slate-800">
            <span>Click name = Focus • ☑ = Multi-Select</span>
          </div>
          ${g.items.map(p => {
            const checked = state.selectedPathogenIds.includes(p.id);
            return `
              <div class="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-sky-500/15 transition ${checked ? 'bg-sky-500/10' : ''}">
                <input type="checkbox" data-check-pid="${escapeHtml(p.id)}" ${checked ? 'checked' : ''}
                  class="pathogen-multi-cb w-3.5 h-3.5 accent-[#38BDF8] rounded cursor-pointer shrink-0" title="Include in Multi-Pathogen selection" />
                <button type="button" data-focus-pid="${escapeHtml(p.id)}" class="pathogen-focus-btn flex-1 text-left min-w-0">
                  <div class="text-[11px] font-semibold text-[#F8FAFC] italic truncate">${escapeHtml(p.name)}</div>
                  <div class="text-[9px] text-[#94A3B8] truncate">${escapeHtml(p.phenotype)}</div>
                </button>
              </div>`;
          }).join('')}
        </div>
      </div>`;
  }).join('') + activeNamesBadge;

  ddContainer.querySelectorAll('.tier-dd-trigger').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const k = btn.getAttribute('data-dd-key');
      state.openTierDropdown = state.openTierDropdown === k ? null : k;
      renderGlobeTopControls();
    });
  });

  ddContainer.querySelectorAll('.pathogen-focus-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const pid = btn.getAttribute('data-focus-pid');
      if (!pid) return;
      state.customSearchTerm = null;
      state.selectedPathogenIds = [pid];
      state.viewingPathogenId = pid;
      state.activeStIndex = 0; state.selectedGeneRaw = null; state.selectedDrugRaw = null;
      state.openTierDropdown = null;
      renderGlobeTopControls(); renderLeftDrawer();
      if (state.rightDrawerOpen && state.selectedCountries.length > 0) fetchMultiCountryLiterature(false);
    });
  });

  ddContainer.querySelectorAll('.pathogen-multi-cb').forEach(cb => {
    cb.addEventListener('change', (e) => {
      e.stopPropagation();
      const pid = cb.getAttribute('data-check-pid');
      if (!pid) return;
      state.customSearchTerm = null;
      if (cb.checked) {
        if (!state.selectedPathogenIds.includes(pid)) state.selectedPathogenIds.push(pid);
        state.viewingPathogenId = pid;
      } else {
        if (state.selectedPathogenIds.length > 1) {
          state.selectedPathogenIds = state.selectedPathogenIds.filter(id => id !== pid);
          if (state.viewingPathogenId === pid) state.viewingPathogenId = state.selectedPathogenIds[0];
        } else {
          cb.checked = true; // Keep at least 1 selected
          return;
        }
      }
      state.activeStIndex = 0; state.selectedGeneRaw = null; state.selectedDrugRaw = null;
      renderGlobeTopControls(); renderLeftDrawer();
      if (state.rightDrawerOpen && state.selectedCountries.length > 0) fetchMultiCountryLiterature(false);
    });
  });

  setTimeout(updateHeaderHeightVar, 20);
}

/* ---------------- LEFT DRAWER: EPI, INTERACTIVE REFS, IPC, STs, GENES & DRUGS ---------------- */
function renderGeneKnowledgeCard(geneRaw) {
  const g = geneRaw ? lookupGeneInfo(geneRaw) : null;
  if (!g) return '';
  const cardUrl = `https://card.mcmaster.ca/search?q=${encodeURIComponent(geneRaw.split(' ')[0])}`;
  const googleUrl = `https://www.google.com/search?q=${encodeURIComponent(`${geneRaw} resistance mechanism`)}`;
  return `
    <div class="mt-2 rounded-xl bg-slate-900/95 border border-sky-400/50 p-3 space-y-1.5 shadow-xl">
      <div class="flex items-start justify-between gap-2">
        <div>
          <div class="font-mono text-xs font-bold text-[#38BDF8]">${escapeHtml(g.title)}</div>
          <div class="text-[10px] font-medium text-sky-200/80">${escapeHtml(g.geneClass)}</div>
        </div>
        <button type="button" class="close-gene-card text-[11px] text-[#94A3B8] hover:text-[#F8FAFC] px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700">✕</button>
      </div>
      <p class="text-[11px] text-slate-200 leading-relaxed"><strong class="text-[#F8FAFC]">Mechanism:</strong> ${escapeHtml(g.mechanism)}</p>
      <p class="text-[11px] text-slate-300 leading-relaxed"><strong class="text-[#F8FAFC]">Inhibitors / Impact:</strong> ${escapeHtml(g.inhibitors)}</p>
      <p class="text-[11px] text-slate-300 leading-relaxed"><strong class="text-[#F8FAFC]">Mobility:</strong> ${escapeHtml(g.mobility)}</p>
      <p class="text-[10px] text-amber-200/90 bg-amber-500/10 border border-amber-400/30 rounded-lg p-2">${escapeHtml(g.note)}</p>
      <div class="flex items-center gap-2 pt-0.5">
        <a href="${cardUrl}" target="_blank" rel="noopener noreferrer" class="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-800 hover:bg-sky-500/20 text-sky-300 border border-sky-400/30">CARD DB ↗</a>
        <a href="${googleUrl}" target="_blank" rel="noopener noreferrer" class="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-800 hover:bg-sky-500/20 text-[#94A3B8] hover:text-[#F8FAFC] border border-slate-700">Google ↗</a>
      </div>
    </div>`;
}

function renderDrugKnowledgeCard(drugRaw) {
  const d = drugRaw ? lookupDrugInfo(drugRaw) : null;
  if (!d) return '';
  const cleanName = drugRaw.split('(')[0].trim();
  const pubmedUrl = `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(`"${cleanName}" antimicrobial resistance OR treatment`)}`;
  const drugsComUrl = `https://www.drugs.com/search.php?searchterm=${encodeURIComponent(cleanName)}`;
  return `
    <div class="mt-2 rounded-xl bg-slate-900/95 border border-emerald-400/50 p-3 space-y-1.5 shadow-xl">
      <div class="flex items-start justify-between gap-2">
        <div>
          <div class="text-xs font-bold text-emerald-300">${escapeHtml(d.name)}</div>
          <div class="text-[10px] font-mono text-emerald-200/80">${escapeHtml(d.drugClass)}</div>
        </div>
        <button type="button" class="close-drug-card text-[11px] text-[#94A3B8] hover:text-[#F8FAFC] px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700">✕</button>
      </div>
      <p class="text-[11px] text-slate-200 leading-relaxed"><strong class="text-[#F8FAFC]">Mechanism:</strong> ${escapeHtml(d.mechanism)}</p>
      <p class="text-[11px] text-amber-200/90 leading-relaxed"><strong class="text-amber-300">Clinical Caveat / Monitoring:</strong> ${escapeHtml(d.caveat)}</p>
      <div class="flex items-center gap-2 pt-0.5">
        <a href="${pubmedUrl}" target="_blank" rel="noopener noreferrer" class="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-800 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-400/35">PubMed ↗</a>
        <a href="${drugsComUrl}" target="_blank" rel="noopener noreferrer" class="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-800 hover:bg-sky-500/20 text-sky-300 border border-sky-400/35">Drugs.com ↗</a>
        <a href="https://www.idsociety.org/practice-guideline/amr-guidance/" target="_blank" rel="noopener noreferrer" class="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-800 hover:bg-sky-500/20 text-[#94A3B8] border border-slate-700">IDSA ↗</a>
      </div>
    </div>`;
}

function renderSingleStCard(p, clsMeta, st) {
  const googleStUrl = `https://www.google.com/search?q=${encodeURIComponent(`"${p.name}" "${st.code}" epidemiology`)}`;
  return `
    <div class="rounded-xl bg-slate-950/65 border border-sky-400/22 p-3 space-y-2.5">
      <div class="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
        <div class="font-mono text-xs sm:text-sm font-semibold text-[#38BDF8] truncate">${escapeHtml(st.code)}</div>
        <div class="flex items-center gap-1.5 shrink-0">
          <a href="${googleStUrl}" target="_blank" rel="noopener noreferrer" class="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-800/80 hover:bg-sky-500/20 text-[#94A3B8] hover:text-[#38BDF8] border border-slate-700">Google ↗</a>
          <a href="https://pubmlst.org/organisms" target="_blank" rel="noopener noreferrer" class="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-800/80 hover:bg-sky-500/20 text-[#94A3B8] hover:text-[#38BDF8] border border-slate-700">PubMLST ↗</a>
        </div>
      </div>

      <div>
        <div class="flex items-center justify-between mb-1">
          <span class="text-[9px] font-mono uppercase tracking-wider text-[#64748B]">${escapeHtml(clsMeta.markersLabel)}</span>
          <span class="text-[9px] text-[#38BDF8]">Click marker ⓘ</span>
        </div>
        <div class="flex flex-wrap gap-1.5">
          ${st.genes.map(g => {
            const sel = state.selectedGeneRaw === g;
            return `<button type="button" data-gene="${escapeHtml(g)}" class="gene-chip font-mono text-[10px] px-2 py-0.5 rounded-md border transition inline-flex items-center gap-1 ${sel ? 'bg-[#38BDF8]/25 text-[#F8FAFC] border-[#38BDF8]' : 'bg-sky-500/12 hover:bg-sky-500/25 text-sky-300 border-sky-400/35'}"><span>${escapeHtml(g)}</span><span class="opacity-75 text-[9px]">ⓘ</span></button>`;
          }).join('')}
        </div>
        ${state.selectedGeneRaw && st.genes.includes(state.selectedGeneRaw) ? renderGeneKnowledgeCard(state.selectedGeneRaw) : ''}
      </div>

      <div>
        <div class="text-[9px] font-mono uppercase tracking-wider text-[#64748B] mb-1">${escapeHtml(clsMeta.drugsLabel)}</div>
        <div class="flex flex-wrap gap-1">
          ${st.resistantTo.map(abx => `<button type="button" data-drug="${escapeHtml(abx)}" class="drug-chip text-[10px] font-medium px-2 py-0.5 rounded-md bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/40 transition">${escapeHtml(abx)}</button>`).join('')}
        </div>
      </div>

      <div>
        <div class="flex items-center justify-between mb-1">
          <span class="text-[9px] font-mono uppercase tracking-wider text-[#64748B]">${escapeHtml(clsMeta.txLabel)}</span>
          <span class="text-[9px] text-emerald-300">Click drug ⓘ</span>
        </div>
        <div class="flex flex-wrap gap-1">
          ${st.treatments.map(tx => `<button type="button" data-drug="${escapeHtml(tx)}" class="drug-chip text-[10px] font-medium px-2 py-0.5 rounded-md bg-emerald-500/14 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/40 transition">${escapeHtml(tx)} ⓘ</button>`).join('')}
        </div>
        ${state.selectedDrugRaw && (st.treatments.includes(state.selectedDrugRaw) || st.resistantTo.includes(state.selectedDrugRaw)) ? renderDrugKnowledgeCard(state.selectedDrugRaw) : ''}
      </div>

      <div class="p-2 rounded-lg bg-amber-500/10 border border-amber-400/30 border-l-2 border-l-[#F59E0B]">
        <div class="text-[9px] font-mono uppercase tracking-wider text-[#F59E0B] mb-0.5">Epidemiological &amp; Regional Notes</div>
        <p class="text-[11px] text-amber-100/90 leading-relaxed">${escapeHtml(st.notes)}</p>
      </div>
    </div>`;
}

function renderLeftDrawer() {
  const container = document.getElementById('left-drawer-content');
  if (!container) return;

  if (state.customSearchTerm) {
    container.innerHTML = `
      <div class="rounded-xl bg-emerald-500/10 border border-emerald-400/35 p-4 space-y-2.5">
        <div class="font-mono text-[10px] uppercase tracking-wider text-emerald-300">Live Custom Pathogen Mode</div>
        <h2 class="text-lg font-bold text-[#F8FAFC]">${escapeHtml(state.customSearchTerm)}</h2>
        <p class="text-xs text-slate-300 leading-relaxed">
          Click any country on the 3D Globe (or search a country above) to retrieve live <strong>Europe PMC</strong> epidemiological studies specifically for <em>${escapeHtml(state.customSearchTerm)}</em>.
        </p>
        <div class="flex flex-wrap gap-2 pt-1">
          <a href="https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(state.customSearchTerm)}" target="_blank" rel="noopener noreferrer" class="font-mono text-[10px] px-2.5 py-1 rounded-lg bg-slate-800 text-sky-300 border border-sky-400/30">PubMed ↗</a>
          <a href="https://scholar.google.com/scholar?q=${encodeURIComponent(state.customSearchTerm + ' epidemiology IPC')}" target="_blank" rel="noopener noreferrer" class="font-mono text-[10px] px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200 border border-slate-700">Scholar ↗</a>
          <button type="button" id="exit-custom-mode" class="font-mono text-[10px] px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-300 border border-rose-400/35">Exit Custom Mode</button>
        </div>
      </div>`;
    document.getElementById('exit-custom-mode')?.addEventListener('click', () => {
      state.customSearchTerm = null;
      renderGlobeTopControls(); renderLeftDrawer();
    });
    return;
  }

  const selectedList = getSelectedPathogens();
  const p = getViewingPathogen();
  const clsMeta = PATHOGEN_CLASSES[p.pathogenClass] || PATHOGEN_CLASSES.BACTERIA;
  const tierKey = (p.pathogenClass === 'BACTERIA' && p.frameworks?.[state.framework]) ? p.frameworks[state.framework] : 'LIST';
  const tStyle = TIER_STYLES[tierKey] || TIER_STYLES.LIST;
  const safeStIdx = Math.min(state.activeStIndex, p.sts.length - 1);
  const selectedSt = p.sts[safeStIdx] || p.sts[0];
  const ipcRefUrl = IPC_REF_URLS[p.ipc.referenceKey] || IPC_REF_URLS.CDC_ISO;

  const pubmedBurdenUrl = `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(`"${p.name}" (mortality OR "case fatality" OR "risk factors" OR epidemiology)`)}`;
  const scholarBurdenUrl = `https://scholar.google.com/scholar?q=${encodeURIComponent(`"${p.name}" case fatality rate risk factors IPC`)}`;

  container.innerHTML = `
    ${selectedList.length > 1 ? `
      <div class="mb-2.5 p-2 rounded-xl bg-sky-500/10 border border-sky-400/30 space-y-1.5">
        <div class="text-[9px] font-mono uppercase tracking-wider text-[#38BDF8]">Multi-Pathogen Mode (${selectedList.length} Active for Country Search &amp; Excel)</div>
        <div class="flex flex-wrap gap-1">
          ${selectedList.map(item => `
            <button type="button" data-view-pid="${escapeHtml(item.id)}"
              class="view-pid-btn text-[10px] px-2 py-0.5 rounded-md border transition italic ${
                item.id === p.id ? 'bg-[#38BDF8]/25 text-[#F8FAFC] border-[#38BDF8] font-semibold' : 'bg-slate-900/70 text-[#94A3B8] border-slate-700'
              }">${escapeHtml(item.name)}</button>`).join('')}
        </div>
      </div>` : ''}

    <!-- Header -->
    <div class="pb-2.5 border-b border-sky-400/15">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <h2 class="text-lg font-bold text-[#F8FAFC] leading-snug italic">${escapeHtml(p.name)}</h2>
          <p class="text-xs text-[#94A3B8] mt-0.5 leading-snug">${escapeHtml(p.phenotype)}</p>
        </div>
        <span class="font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full border shrink-0 uppercase mt-0.5"
          style="color:${tStyle.color};background:${tStyle.bg};border-color:${tStyle.border};">${tStyle.label}</span>
      </div>
    </div>

    <!-- Epidemiological Burden + Actionable Verification Links -->
    <div class="mt-3 space-y-2">
      <div class="grid grid-cols-2 gap-2">
        <div class="p-2.5 rounded-xl bg-slate-900/65 border border-slate-700/60">
          <div class="text-[9px] font-mono uppercase tracking-wider text-[#64748B]">Transmission</div>
          <p class="text-[11px] text-[#F8FAFC]/90 leading-snug mt-1">${escapeHtml(p.transmission)}</p>
        </div>
        <div class="p-2.5 rounded-xl bg-slate-900/65 border border-slate-700/60">
          <div class="text-[9px] font-mono uppercase tracking-wider text-[#64748B]">Setting / Endemicity</div>
          <p class="text-[11px] text-[#F8FAFC]/90 leading-snug mt-1">${escapeHtml(p.setting)}</p>
        </div>
      </div>

      <div class="p-2.5 rounded-xl bg-rose-950/25 border border-rose-500/25 space-y-1.5">
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <span class="text-[9px] font-mono uppercase tracking-wider text-rose-300">Mortality (CFR) &amp; Risk Factors</span>
          <span class="font-mono text-[10px] text-rose-200 font-semibold">${escapeHtml(p.cfr)}</span>
        </div>
        <p class="text-[11px] text-slate-300 leading-snug"><strong class="text-[#F8FAFC]">Risk Factors:</strong> ${escapeHtml(p.riskFactors)}</p>
        <p class="text-[11px] text-slate-300 leading-snug"><strong class="text-[#38BDF8]">Typing &amp; Surveillance:</strong> ${escapeHtml(p.surveillanceMethods)}</p>
        <div class="flex flex-wrap items-center gap-1.5 pt-1">
          <a href="${pubmedBurdenUrl}" target="_blank" rel="noopener noreferrer" class="font-mono text-[9px] px-2 py-0.5 rounded bg-slate-900/80 hover:bg-sky-500/20 text-sky-300 border border-sky-400/30">Verify on PubMed ↗</a>
          <a href="${scholarBurdenUrl}" target="_blank" rel="noopener noreferrer" class="font-mono text-[9px] px-2 py-0.5 rounded bg-slate-900/80 hover:bg-sky-500/20 text-slate-200 border border-slate-700">Google Scholar ↗</a>
          <button type="button" id="copy-ai-prompt-btn" class="font-mono text-[9px] px-2 py-0.5 rounded bg-slate-900/80 hover:bg-amber-500/20 text-amber-300 border border-amber-400/35">Copy AI Query</button>
        </div>
      </div>

      <!-- Authoritative IPC Protocol with Clickable Official Guideline Link -->
      <div class="p-2.5 rounded-xl bg-teal-950/30 border border-teal-400/30 space-y-1">
        <div class="flex items-center justify-between gap-2">
          <span class="text-[9px] font-mono uppercase tracking-wider text-teal-300">IPC &amp; Isolation Protocol</span>
          <a href="${ipcRefUrl}" target="_blank" rel="noopener noreferrer" class="font-mono text-[9px] px-1.5 py-0.5 rounded bg-teal-500/15 hover:bg-teal-500/25 text-teal-200 border border-teal-400/35 transition">
            Official Guideline ↗
          </a>
        </div>
        <div class="text-[11px] font-semibold text-[#F8FAFC]">${escapeHtml(p.ipc.isolation)}</div>
        <p class="text-[11px] text-slate-200/90 leading-snug">${escapeHtml(p.ipc.measures)}</p>
        <div class="text-[9px] font-mono text-teal-300/85 pt-0.5">
          Ref: <a href="${ipcRefUrl}" target="_blank" rel="noopener noreferrer" class="underline hover:text-teal-200">${escapeHtml(p.ipc.referenceLabel)} ↗</a>
        </div>
      </div>
    </div>

    <!-- Typing / Clades / STs -->
    <div class="mt-3.5">
      <div class="flex items-center justify-between gap-2 mb-1.5">
        <h3 class="text-[10px] font-mono uppercase tracking-wider text-[#94A3B8]">${escapeHtml(clsMeta.typingLabel)} (${p.sts.length})</h3>
        <div class="inline-flex rounded-lg bg-slate-950/80 p-0.5 border border-slate-700/70 text-[9px] font-mono">
          <button type="button" data-stview="FOCUSED" class="stview-btn px-2 py-0.5 rounded transition ${state.stViewMode === 'FOCUSED' ? 'bg-sky-400/20 text-[#38BDF8]' : 'text-[#94A3B8]'}">Focused</button>
          <button type="button" data-stview="ALL" class="stview-btn px-2 py-0.5 rounded transition ${state.stViewMode === 'ALL' ? 'bg-sky-400/20 text-[#38BDF8]' : 'text-[#94A3B8]'}">All (${p.sts.length})</button>
        </div>
      </div>

      ${state.stViewMode === 'FOCUSED' ? `
        <div class="flex flex-wrap gap-1.5 mb-3">
          ${p.sts.map((st, idx) => `
            <button type="button" data-st-index="${idx}"
              class="st-pill font-mono text-[10px] px-2 py-1 rounded-lg border transition ${
                idx === safeStIdx ? 'bg-sky-400/20 text-[#38BDF8] border-[#38BDF8] font-semibold' : 'bg-slate-900/70 text-[#94A3B8] border-slate-700/70 hover:border-sky-400/45'
              }">${escapeHtml(st.code)}</button>`).join('')}
        </div>
        ${renderSingleStCard(p, clsMeta, selectedSt)}
      ` : `<div class="space-y-2.5">${p.sts.map(st => renderSingleStCard(p, clsMeta, st)).join('')}</div>`}
    </div>`;

  container.querySelectorAll('.view-pid-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.viewingPathogenId = btn.getAttribute('data-view-pid');
      state.activeStIndex = 0; state.selectedGeneRaw = null; state.selectedDrugRaw = null;
      renderLeftDrawer();
    });
  });

  document.getElementById('copy-ai-prompt-btn')?.addEventListener('click', async (e) => {
    const promptTxt = `Summarize the latest peer-reviewed epidemiological evidence on ${p.name} (${p.phenotype}): case fatality rate (${p.cfr}), key ICU/community risk factors, and recommended WHO/CDC IPC isolation precautions (${p.ipc.isolation}).`;
    try {
      await navigator.clipboard.writeText(promptTxt);
      e.target.textContent = 'Copied ✓';
      setTimeout(() => { e.target.textContent = 'Copy AI Query'; }, 1800);
    } catch (_err) {
      e.target.textContent = 'Ready';
    }
  });

  container.querySelectorAll('.stview-btn').forEach(btn => {
    btn.addEventListener('click', () => { state.stViewMode = btn.getAttribute('data-stview'); renderLeftDrawer(); });
  });
  container.querySelectorAll('.st-pill').forEach(btn => {
    btn.addEventListener('click', () => { state.activeStIndex = Number(btn.getAttribute('data-st-index')) || 0; state.selectedGeneRaw = null; state.selectedDrugRaw = null; renderLeftDrawer(); });
  });
  container.querySelectorAll('.gene-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      const g = btn.getAttribute('data-gene');
      state.selectedGeneRaw = state.selectedGeneRaw === g ? null : g;
      renderLeftDrawer();
    });
  });
  container.querySelectorAll('.drug-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      const d = btn.getAttribute('data-drug');
      state.selectedDrugRaw = state.selectedDrugRaw === d ? null : d;
      renderLeftDrawer();
    });
  });
  container.querySelectorAll('.close-gene-card').forEach(b => b.addEventListener('click', () => { state.selectedGeneRaw = null; renderLeftDrawer(); }));
  container.querySelectorAll('.close-drug-card').forEach(b => b.addEventListener('click', () => { state.selectedDrugRaw = null; renderLeftDrawer(); }));
}

function initMolecularSearch() {
  const input = document.getElementById('mol-search-input');
  const clearBtn = document.getElementById('mol-search-clear');
  const resultsBox = document.getElementById('mol-search-results');
  if (!input || !clearBtn || !resultsBox) return;

  function renderMolResults(qRaw) {
    const q = qRaw.trim().toLowerCase();
    clearBtn.classList.toggle('hidden', q.length === 0);
    if (q.length < 2) { resultsBox.classList.add('hidden'); resultsBox.innerHTML = ''; return; }

    const matches = [];
    PATHOGENS_DATA.forEach(p => {
      p.sts.forEach((st, stIdx) => {
        const stHit = st.code.toLowerCase().includes(q);
        const matchingGenes = st.genes.filter(g => g.toLowerCase().includes(q));
        if (stHit || matchingGenes.length > 0) {
          matches.push({ p, stIdx, stCode: st.code, matchedGene: matchingGenes[0] || null, allGenes: st.genes });
        }
      });
    });

    if (matches.length === 0) {
      resultsBox.classList.remove('hidden');
      resultsBox.innerHTML = `<div class="p-2 text-[11px] text-[#94A3B8] text-center">No ST/Clade or marker matching "${escapeHtml(qRaw)}"</div>`;
      return;
    }

    resultsBox.innerHTML = matches.slice(0, 10).map(m => `
      <button type="button" data-pid="${escapeHtml(m.p.id)}" data-stidx="${m.stIdx}" data-gene="${escapeHtml(m.matchedGene || '')}"
        class="mol-jump-btn w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-sky-500/15 border border-transparent hover:border-sky-400/35 transition flex flex-col gap-0.5">
        <div class="flex items-center justify-between gap-2">
          <span class="font-mono text-[11px] font-semibold text-[#38BDF8]">${escapeHtml(m.stCode)}</span>
          <span class="font-mono text-[9px] text-slate-400">${escapeHtml(m.p.pathogenClass)}</span>
        </div>
        <div class="text-[11px] text-[#F8FAFC] italic truncate">${escapeHtml(m.p.name)}</div>
        <div class="text-[9px] font-mono text-[#94A3B8] truncate">Markers: ${escapeHtml(m.allGenes.join(', '))}</div>
      </button>`).join('');
    resultsBox.classList.remove('hidden');

    resultsBox.querySelectorAll('.mol-jump-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const pid = btn.getAttribute('data-pid');
        const stIdx = Number(btn.getAttribute('data-stidx')) || 0;
        const gene = btn.getAttribute('data-gene') || null;
        const p = PATHOGENS_DATA.find(x => x.id === pid);
        if (!p) return;
        state.customSearchTerm = null;
        state.activeClass = p.pathogenClass;
        if (p.pathogenClass === 'BACTERIA' && p.frameworks && !p.frameworks[state.framework]) {
          state.framework = Object.keys(p.frameworks)[0] || 'WHO_2024';
        }
        state.selectedPathogenIds = [p.id];
        state.viewingPathogenId = p.id;
        state.activeStIndex = stIdx;
        state.selectedGeneRaw = gene;
        state.stViewMode = 'FOCUSED';
        renderGlobeTopControls(); renderLeftDrawer();
        resultsBox.classList.add('hidden');
        if (state.rightDrawerOpen && state.selectedCountries.length > 0) fetchMultiCountryLiterature(false);
      });
    });
  }

  input.addEventListener('input', () => renderMolResults(input.value));
  clearBtn.addEventListener('click', () => { input.value = ''; renderMolResults(''); input.focus(); });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#mol-search-input') && !e.target.closest('#mol-search-results')) resultsBox.classList.add('hidden');
  });
}

function initLeftDrawerToggle() {
  const btn = document.getElementById('left-drawer-toggle'), drawer = document.getElementById('left-drawer'), chevron = document.getElementById('left-toggle-chevron'), label = document.getElementById('left-toggle-label');
  if (!btn || !drawer || !chevron || !label) return;
  btn.addEventListener('click', () => {
    state.leftDrawerOpen = !state.leftDrawerOpen;
    drawer.classList.toggle('opacity-0', !state.leftDrawerOpen);
    drawer.classList.toggle('scale-95', !state.leftDrawerOpen);
    drawer.classList.toggle('-translate-x-4', !state.leftDrawerOpen);
    drawer.classList.toggle('pointer-events-none', !state.leftDrawerOpen);
    drawer.classList.toggle('pointer-events-auto', state.leftDrawerOpen);
    chevron.style.transform = state.leftDrawerOpen ? 'rotate(0deg)' : 'rotate(180deg)';
    label.textContent = state.leftDrawerOpen ? 'Hide Epi & IPC Profile' : 'Show Epi & IPC Profile';
  });
  if (window.innerWidth < 768) btn.click();
}

/* ---------------- RIGHT DRAWER: MULTI-COUNTRY COLORED SURVEILLANCE + MAX RESULTS + EXCEL ---------------- */
function syncCountriesOnMap() {
  if (!map || !map.getSource('countries')) return;
  countryIndex.forEach(c => {
    const sel = state.selectedCountries.find(s => s.featureId === c.featureId);
    try {
      map.setFeatureState(
        { source: 'countries', id: c.featureId },
        sel ? { selected: true, colorIdx: sel.colorIdx } : { selected: false, colorIdx: 0 }
      );
    } catch (_e) {}
  });
}

function handleCountrySelection(name, iso, featureId) {
  if (!name) return;
  setAutoRotate(false);
  state.exactYear = null;
  state.displayCap = 60;

  if (!state.countryCompareMode) {
    state.selectedCountries = [{ name, iso: iso || '—', featureId, colorIdx: 0, hitCount: null }];
    state.countryViewFilter = 'ALL';
  } else {
    const existingIdx = state.selectedCountries.findIndex(c => c.name === name);
    if (existingIdx !== -1) {
      if (state.selectedCountries.length > 1) {
        state.selectedCountries.splice(existingIdx, 1);
        if (state.countryViewFilter === name) state.countryViewFilter = 'ALL';
      }
    } else {
      if (state.selectedCountries.length >= 4) {
        // Replace oldest slot while keeping colors distinct
        state.selectedCountries.shift();
      }
      const usedColors = state.selectedCountries.map(c => c.colorIdx);
      const nextColor = [0, 1, 2, 3].find(i => !usedColors.includes(i)) ?? 0;
      state.selectedCountries.push({ name, iso: iso || '—', featureId, colorIdx: nextColor, hitCount: null });
    }
  }

  syncCountriesOnMap();
  state.rightDrawerOpen = true;
  const drawer = document.getElementById('right-drawer');
  if (drawer) { drawer.classList.remove('translate-x-[120%]'); drawer.classList.add('translate-x-0'); }
  renderRightDrawerHeader();
  fetchMultiCountryLiterature(false);
}

function renderRightDrawerHeader() {
  const chipsBox = document.getElementById('rd-country-chips');
  const titleEl = document.getElementById('rd-country-name');
  const pathogenEl = document.getElementById('rd-pathogen-name');

  if (titleEl) {
    titleEl.textContent = state.selectedCountries.length === 1
      ? state.selectedCountries[0].name
      : `Comparing ${state.selectedCountries.length} Countries`;
  }
  if (pathogenEl) {
    pathogenEl.textContent = state.customSearchTerm
      ? `Custom: ${state.customSearchTerm}`
      : getSelectedPathogens().map(p => p.name).join(' + ');
  }

  if (chipsBox) {
    chipsBox.innerHTML = (state.selectedCountries.length > 1 ? `
      <button type="button" data-cfilter="ALL" class="cfilter-chip px-2 py-0.5 rounded-md text-[10px] font-mono border transition ${
        state.countryViewFilter === 'ALL' ? 'bg-slate-200 text-slate-950 border-white font-semibold' : 'bg-slate-900/70 text-slate-300 border-slate-700'
      }">All (${state.selectedCountries.length})</button>` : '') +
      state.selectedCountries.map(c => {
        const pal = COUNTRY_PALETTE[c.colorIdx] || COUNTRY_PALETTE[0];
        const activeFilter = state.countryViewFilter === c.name;
        return `
          <div class="inline-flex items-center rounded-md border text-[10px] font-mono overflow-hidden"
            style="background:${pal.badgeBg};border-color:${activeFilter ? '#FFFFFF' : pal.border};">
            <button type="button" data-cfilter="${escapeHtml(c.name)}" class="cfilter-chip px-2 py-0.5 flex items-center gap-1.5 text-[#F8FAFC] hover:brightness-125">
              <span class="w-2 h-2 rounded-full shrink-0" style="background:${pal.hex};"></span>
              <span>${escapeHtml(c.name)}</span>
              ${c.hitCount !== null ? `<span class="opacity-80">(${c.hitCount.toLocaleString()})</span>` : ''}
            </button>
            ${state.selectedCountries.length > 1 ? `<button type="button" data-cremove="${escapeHtml(c.name)}" class="cremove-btn px-1.5 py-0.5 text-slate-300 hover:text-rose-300 border-l border-white/10">✕</button>` : ''}
          </div>`;
      }).join('');

    chipsBox.querySelectorAll('.cfilter-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        state.countryViewFilter = btn.getAttribute('data-cfilter') || 'ALL';
        renderRightDrawerHeader();
        renderMultiCountryResults();
      });
    });

    chipsBox.querySelectorAll('.cremove-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-cremove');
        state.selectedCountries = state.selectedCountries.filter(c => c.name !== target);
        if (state.countryViewFilter === target) state.countryViewFilter = 'ALL';
        syncCountriesOnMap();
        renderRightDrawerHeader();
        fetchMultiCountryLiterature(false);
      });
    });
  }

  document.querySelectorAll('.tf-btn').forEach(btn => {
    const active = btn.getAttribute('data-timeframe') === state.timeframe && state.exactYear === null;
    btn.className = `tf-btn px-2 py-1 rounded-md font-medium transition ${active ? 'bg-sky-400/20 text-[#38BDF8] border border-sky-400/45' : 'text-[#94A3B8] hover:text-[#F8FAFC] border border-transparent'}`;
  });

  const strip = document.getElementById('rd-study-filters');
  if (strip) {
    strip.innerHTML = STUDY_DESIGNS.map(sd => {
      const active = state.studyDesign === sd.id;
      return `<button type="button" data-study-id="${sd.id}"
        style="${active ? `border-color:${sd.color};color:${sd.color};background:rgba(15,23,42,0.92);` : ''}"
        class="sd-btn px-2 py-1 rounded-md text-[10px] font-medium border transition whitespace-nowrap shrink-0 ${active ? 'font-semibold' : 'bg-slate-900/60 text-[#94A3B8] border-slate-700/70 hover:text-[#F8FAFC]'}">${escapeHtml(sd.label)}</button>`;
    }).join('');
    strip.querySelectorAll('.sd-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const next = btn.getAttribute('data-study-id');
        if (!next || next === state.studyDesign) return;
        state.studyDesign = next; renderRightDrawerHeader(); fetchMultiCountryLiterature(false);
      });
    });
  }
}

function renderYearTimelineBar(visibleList) {
  const box = document.getElementById('rd-timeline-box');
  if (!box) return;
  const startYear = state.timeframe === '2Y' ? 2024 : (state.timeframe === '5Y' ? 2022 : 2017);
  const years = [];
  for (let y = startYear; y <= 2026; y++) years.push(y);

  const counts = {};
  years.forEach(y => { counts[y] = 0; });
  visibleList.forEach(r => { const yr = Number(r?.pubYear); if (counts[yr] !== undefined) counts[yr] += 1; });
  const maxCount = Math.max(1, ...Object.values(counts));

  box.classList.remove('hidden');
  box.innerHTML = `
    <div class="flex items-center justify-between mb-1.5">
      <span class="text-[9px] font-mono uppercase tracking-wider text-[#94A3B8]">
        Temporal Curve (${state.exactYear ? `Focused: ${state.exactYear}` : `${startYear}–2026`})
      </span>
      ${state.exactYear ? `<button type="button" id="clear-year-focus" class="text-[9px] font-mono text-[#38BDF8] hover:underline">Reset All Years</button>` : `<span class="text-[9px] text-[#64748B]">Click a year bar</span>`}
    </div>
    <div class="grid gap-1 items-end h-10" style="grid-template-columns: repeat(${years.length}, minmax(0, 1fr));">
      ${years.map(yr => {
        const c = counts[yr];
        const pct = c === 0 ? 10 : Math.max(22, Math.round((c / maxCount) * 100));
        const isSel = state.exactYear === yr;
        return `<button type="button" data-year="${yr}" title="${yr}: ${c} loaded paper(s)" class="yr-bar-btn flex flex-col items-center justify-end h-full group focus:outline-none">
          <div class="w-full rounded-t transition-all ${isSel ? 'bg-[#38BDF8]' : (c > 0 ? 'bg-sky-400/45 group-hover:bg-[#38BDF8]/80' : 'bg-slate-800 group-hover:bg-slate-700')}" style="height:${pct}%;"></div>
          <span class="font-mono text-[8px] mt-0.5 ${isSel ? 'text-[#38BDF8] font-bold' : 'text-[#64748B]'}">${String(yr).slice(2)}</span>
        </button>`;
      }).join('')}
    </div>`;

  box.querySelectorAll('.yr-bar-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const yr = Number(btn.getAttribute('data-year'));
      state.exactYear = state.exactYear === yr ? null : yr;
      renderRightDrawerHeader(); fetchMultiCountryLiterature(false);
    });
  });
  document.getElementById('clear-year-focus')?.addEventListener('click', () => {
    state.exactYear = null; renderRightDrawerHeader(); fetchMultiCountryLiterature(false);
  });
}

function renderMultiCountryResults() {
  const container = document.getElementById('rd-results');
  const badge = document.getElementById('rd-hit-badge');
  const exportBtn = document.getElementById('rd-export-xlsx');
  if (!container || !badge) return;

  const filtered = state.countryViewFilter === 'ALL'
    ? state.loadedResults
    : state.loadedResults.filter(r => r._countryName === state.countryViewFilter);

  if (exportBtn) exportBtn.disabled = state.loadedResults.length === 0;
  badge.textContent = `${state.loadedResults.length} Loaded / ${state.totalCombinedHits.toLocaleString()} Hits`;
  badge.className = state.loadedResults.length > 0
    ? 'ml-auto font-mono text-[10px] px-2 py-1 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-400/35 whitespace-nowrap'
    : 'ml-auto font-mono text-[10px] px-2 py-1 rounded-md bg-slate-800/80 text-[#94A3B8] border border-slate-700/70 whitespace-nowrap';

  renderYearTimelineBar(filtered);

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="rounded-xl bg-slate-900/55 border border-slate-700/60 p-5 text-center space-y-2.5">
        <h3 class="text-sm font-semibold text-[#F8FAFC]">No matching papers found</h3>
        <p class="text-xs text-[#94A3B8]">Europe PMC returned 0 matching studies for the selected pathogen(s) and country filters.</p>
        <div class="flex flex-wrap justify-center gap-2">
          ${state.timeframe !== '10Y' ? `<button type="button" id="empty-expand-10y" class="px-3 py-1.5 rounded-lg text-[11px] bg-sky-500/15 text-[#38BDF8] border border-sky-400/40">Expand to 10 Years</button>` : ''}
          ${state.studyDesign !== 'ALL' ? `<button type="button" id="empty-reset-design" class="px-3 py-1.5 rounded-lg text-[11px] bg-amber-500/15 text-amber-300 border border-amber-400/40">Show All Study Designs</button>` : ''}
        </div>
      </div>`;
    document.getElementById('empty-expand-10y')?.addEventListener('click', () => { state.timeframe = '10Y'; state.exactYear = null; renderRightDrawerHeader(); fetchMultiCountryLiterature(false); });
    document.getElementById('empty-reset-design')?.addEventListener('click', () => { state.studyDesign = 'ALL'; renderRightDrawerHeader(); fetchMultiCountryLiterature(false); });
    return;
  }

  const designCounts = {};
  const classifiedAll = filtered.map(p => {
    const badges = classifyPaperStudyDesigns(p);
    badges.forEach(b => { designCounts[b.label] = (designCounts[b.label] || 0) + 1; });
    return { paper: p, badges };
  });
  const summaryParts = Object.entries(designCounts).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([l, c]) => `${l.split('/')[0].trim()}: ${c}`);

  const visibleSlice = classifiedAll.slice(0, state.displayCap);
  const summaryBanner = `
    <div class="rounded-xl bg-slate-900/55 border border-sky-400/18 px-3 py-2 flex flex-wrap items-center justify-between gap-1.5 text-[10px]">
      <span class="font-mono text-[#94A3B8]">Showing <strong class="text-[#F8FAFC]">${visibleSlice.length}</strong> of <strong class="text-[#38BDF8]">${filtered.length}</strong> loaded (Excel exports all ${state.loadedResults.length})</span>
      <span class="text-slate-400 truncate">${escapeHtml(summaryParts.join(' • '))}</span>
    </div>`;

  const cardsHtml = visibleSlice.map(({ paper, badges }, idx) => {
    const pal = COUNTRY_PALETTE[paper._colorIdx] || COUNTRY_PALETTE[0];
    const title = escapeHtml(stripHtmlToText(paper?.title || 'Untitled'));
    const pubYear = escapeHtml(paper?.pubYear || '—');
    const journal = escapeHtml(paper?.journalInfo?.journal?.title || paper?.bookOrReportDetails?.publisher || 'Peer-reviewed / Preprint');
    const authorRaw = paper?.authorString ? stripHtmlToText(paper.authorString) : 'Authors not listed';
    const authorDisplay = authorRaw.length > 95 ? `${authorRaw.slice(0, 95).trim()}…` : authorRaw;
    const abstractClean = paper?.abstractText ? stripHtmlToText(paper.abstractText) : '';
    const hasAbstract = abstractClean.length > 0;
    let paperUrl = 'https://europepmc.org';
    if (paper?.doi) paperUrl = `https://doi.org/${encodeURIComponent(paper.doi).replace(/%2F/gi, '/')}`;
    else if (paper?.source && paper?.id) paperUrl = `https://europepmc.org/article/${encodeURIComponent(paper.source)}/${encodeURIComponent(paper.id)}`;

    return `
      <article class="rounded-xl bg-slate-900/65 hover:bg-slate-900/85 border border-slate-700/60 p-3.5 transition space-y-2"
        style="border-left: 3px solid ${pal.hex};">
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <div class="flex items-center gap-1.5">
            <span class="font-mono text-[10px] font-semibold px-2 py-0.5 rounded border" style="background:${pal.badgeBg};border-color:${pal.border};color:${pal.hex};">
              ${escapeHtml(paper._countryName)}
            </span>
            <span class="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-800 text-slate-200 border border-slate-700">${pubYear}</span>
          </div>
          <span class="text-[10px] text-[#94A3B8] truncate max-w-[175px]" title="${journal}">${journal}</span>
        </div>
        <div class="flex flex-wrap gap-1">
          ${badges.map(b => `<span class="text-[9px] font-mono px-1.5 py-0.5 rounded border" style="background:${b.bg};border-color:${b.border};color:${b.text};">${escapeHtml(b.label)}</span>`).join('')}
        </div>
        <h3 class="text-[13px] font-semibold text-[#F8FAFC] leading-snug">${title}</h3>
        <p class="text-[11px] text-[#64748B] leading-snug">${escapeHtml(authorDisplay)}</p>
        ${hasAbstract ? `<div id="abstract-box-${idx}" class="hidden text-[11px] text-slate-300 leading-relaxed bg-slate-950/70 border border-slate-800 rounded-lg p-2.5 max-h-44 overflow-y-auto custom-scroll">${escapeHtml(abstractClean)}</div>` : ''}
        <div class="flex items-center gap-2 pt-1">
          ${hasAbstract ? `<button type="button" data-abstract-target="abstract-box-${idx}" class="toggle-abstract-btn px-2.5 py-1 rounded-lg text-[11px] bg-slate-800/85 hover:bg-slate-700 text-[#94A3B8] hover:text-[#F8FAFC] border border-slate-700">Show Abstract</button>` : ''}
          <a href="${paperUrl}" target="_blank" rel="noopener noreferrer" class="ml-auto px-2.5 py-1 rounded-lg text-[11px] font-medium bg-sky-500/15 hover:bg-sky-500/25 text-[#38BDF8] border border-sky-400/40 inline-flex items-center gap-1"><span>Read Paper</span><span>↗</span></a>
        </div>
      </article>`;
  }).join('');

  const showMoreInDomBtn = filtered.length > visibleSlice.length
    ? `<button type="button" id="show-more-dom-btn" class="w-full py-2 rounded-xl text-xs font-medium bg-sky-500/15 hover:bg-sky-500/25 text-[#38BDF8] border border-sky-400/40">Show Next 60 Cards (${filtered.length - visibleSlice.length} remaining in memory)</button>`
    : '';

  container.innerHTML = summaryBanner + cardsHtml + showMoreInDomBtn;
  container.querySelectorAll('.toggle-abstract-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const box = document.getElementById(btn.getAttribute('data-abstract-target'));
      if (!box) return;
      const hidden = box.classList.contains('hidden');
      box.classList.toggle('hidden', !hidden);
      btn.textContent = hidden ? 'Hide Abstract' : 'Show Abstract';
    });
  });
  document.getElementById('show-more-dom-btn')?.addEventListener('click', () => {
    state.displayCap += 60;
    renderMultiCountryResults();
  });
}

async function fetchMultiCountryLiterature(bypassCache = false) {
  if (state.selectedCountries.length === 0) {
    state.loadedResults = []; state.totalCombinedHits = 0;
    renderMultiCountryResults();
    return;
  }

  if (activeFetchController) activeFetchController.abort();
  activeFetchController = new AbortController();

  const badge = document.getElementById('rd-hit-badge');
  const exportBtn = document.getElementById('rd-export-xlsx');
  if (exportBtn) exportBtn.disabled = true;
  if (badge) { badge.textContent = 'Querying…'; badge.className = 'ml-auto font-mono text-[10px] px-2 py-1 rounded-md bg-sky-500/15 text-[#38BDF8] border border-sky-400/35'; }

  const container = document.getElementById('rd-results');
  if (container) {
    container.innerHTML = `<div class="rounded-xl bg-slate-900/60 border border-slate-700/50 p-4 text-center text-xs text-sky-300 font-mono">Fetching up to ${state.maxPerCountry} live studies per country from Europe PMC…</div>`;
  }

  const pathogenQuery = state.customSearchTerm
    ? `("${state.customSearchTerm.replace(/"/g, '').trim()}")`
    : `(${getSelectedPathogens().map(p => p.searchQuery).join(' OR ')})`;

  const startYear = state.timeframe === '2Y' ? 2024 : (state.timeframe === '5Y' ? 2022 : 2017);
  const yearClause = state.exactYear ? `PUB_YEAR:${state.exactYear}` : `PUB_YEAR:[${startYear} TO 2026]`;
  const designObj = STUDY_DESIGNS.find(d => d.id === state.studyDesign) || STUDY_DESIGNS[0];
  const pageSize = Math.max(10, Math.min(1000, Number(state.maxPerCountry) || 50));

  try {
    const perCountryResponses = await Promise.all(state.selectedCountries.map(async (cObj) => {
      const cacheKey = `${pathogenQuery}|${cObj.name}|${yearClause}|${state.studyDesign}|${pageSize}`;
      if (!bypassCache && researchCache.has(cacheKey)) {
        return { cObj, data: researchCache.get(cacheKey) };
      }
      const cQuery = buildCountryQuery(cObj.name);
      const fullQuery = `${pathogenQuery} AND (TITLE:${cQuery} OR ABSTRACT:${cQuery} OR AFF:${cQuery}) AND (${yearClause})${designObj.queryClause}`;
      const url = `https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(fullQuery)}&format=json&resultType=core&pageSize=${pageSize}&sort=P_PDATE_D%20desc`;
      const res = await fetch(url, { signal: activeFetchController.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status} from Europe PMC`);
      const data = await res.json();
      researchCache.set(cacheKey, data);
      return { cObj, data };
    }));

    let combined = [];
    let totalHits = 0;

    perCountryResponses.forEach(({ cObj, data }) => {
      const rows = Array.isArray(data?.resultList?.result) ? data.resultList.result : [];
      const hits = typeof data?.hitCount === 'number' ? data.hitCount : rows.length;
      cObj.hitCount = hits;
      totalHits += hits;
      rows.forEach(r => {
        combined.push({ ...r, _countryName: cObj.name, _countryIso: cObj.iso, _colorIdx: cObj.colorIdx });
      });
    });

    combined.sort((a, b) => (Number(b?.pubYear) || 0) - (Number(a?.pubYear) || 0));
    state.loadedResults = combined;
    state.totalCombinedHits = totalHits;
    renderRightDrawerHeader();
    renderMultiCountryResults();
  } catch (err) {
    if (err && err.name === 'AbortError') return;
    if (badge) { badge.textContent = 'API Error'; badge.className = 'ml-auto font-mono text-[10px] px-2 py-1 rounded-md bg-rose-500/15 text-rose-300 border border-rose-400/35'; }
    if (container) {
      container.innerHTML = `<div class="rounded-xl bg-rose-500/10 border border-rose-400/35 p-4 text-center space-y-2"><div class="text-xs text-rose-200">${escapeHtml(err?.message || 'Network error querying Europe PMC.')}</div><button type="button" id="retry-pmc-btn" class="px-3 py-1 rounded-lg text-xs bg-rose-500/20 text-rose-200 border border-rose-400/40">Retry</button></div>`;
      document.getElementById('retry-pmc-btn')?.addEventListener('click', () => fetchMultiCountryLiterature(true));
    }
  }
}

async function exportFormattedExcelWorkbook() {
  if (!state.selectedCountries.length || !state.loadedResults.length) return;
  const btn = document.getElementById('rd-export-xlsx');
  const origTxt = btn ? btn.textContent : 'Export Excel (.xlsx) ↓';
  if (btn) { btn.disabled = true; btn.textContent = 'Generating .xlsx…'; }

  const activePathogens = state.customSearchTerm
    ? [{ name: state.customSearchTerm, phenotype: 'Custom Query', tier: 'CUSTOM', transmission: '—', setting: '—', cfr: '—', riskFactors: '—', surveillanceMethods: '—', ipc: { isolation: '—', measures: '—', referenceLabel: '—' }, sts: [] }]
    : getSelectedPathogens();

  const countriesLabel = state.selectedCountries.map(c => c.name).join(', ');
  const designObj = STUDY_DESIGNS.find(d => d.id === state.studyDesign) || STUDY_DESIGNS[0];
  const rangeStr = state.exactYear ? `${state.exactYear}` : (state.timeframe === '2Y' ? '2024-2026' : state.timeframe === '5Y' ? '2022-2026' : '2017-2026');

  try {
    if (typeof ExcelJS === 'undefined') throw new Error('ExcelJS missing');
    const wb = new ExcelJS.Workbook();
    wb.creator = 'Mohammed Adel Mohammed Rayan — AMR-Globe V2';
    wb.created = new Date();

    /* SHEET 1: LITERATURE SURVEILLANCE */
    const ws = wb.addWorksheet('Literature Surveillance', { views: [{ state: 'frozen', ySplit: 5 }] });
    ws.columns = [
      { key: 'no', width: 7 }, { key: 'country', width: 20 }, { key: 'year', width: 9 },
      { key: 'design', width: 26 }, { key: 'title', width: 46 }, { key: 'journal', width: 28 },
      { key: 'authors', width: 30 }, { key: 'summary', width: 56 }, { key: 'link', width: 20 }
    ];
    const thinBorder = { top: { style: 'thin', color: { argb: 'FFCBD5E1' } }, left: { style: 'thin', color: { argb: 'FFCBD5E1' } }, bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } }, right: { style: 'thin', color: { argb: 'FFCBD5E1' } } };

    ws.mergeCells('A1:I1');
    ws.getRow(1).height = 30;
    const bCell = ws.getCell('A1');
    bCell.value = `AMR-Globe V2 Report — ${countriesLabel} | ${activePathogens.map(p => p.name).join(' + ')}`;
    bCell.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
    bCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
    bCell.alignment = { vertical: 'middle', indent: 1 };

    ws.mergeCells('A2:I2');
    ws.getRow(2).height = 22;
    const mCell = ws.getCell('A2');
    mCell.value = `Countries: ${countriesLabel}  |  Timeframe: ${rangeStr}  |  Study Design: ${designObj.label}  |  Max/Country: ${state.maxPerCountry}  |  Exported Rows: ${state.loadedResults.length}`;
    mCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF1E3A8A' } };
    mCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFF6FF' } };
    mCell.alignment = { vertical: 'middle', indent: 1 };

    ws.mergeCells('A3:I3');
    ws.getRow(3).height = 20;
    const aCell = ws.getCell('A3');
    aCell.value = `Prepared By: Mohammed Adel Mohammed Rayan (MSc IPC, Dept. of Public Health, Faculty of Medical Technology, University of Tripoli) | Source: Europe PMC (${new Date().toISOString().slice(0, 10)})`;
    aCell.font = { name: 'Calibri', size: 9, italic: true, color: { argb: 'FF334155' } };
    aCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
    aCell.alignment = { vertical: 'middle', indent: 1 };

    ws.getRow(4).height = 8;

    const headers = ['No.', 'Country', 'Year', 'Study Design', 'Article Title', 'Journal / Source', 'Authors', 'Brief Summary (Abstract Excerpt)', 'Paper Link'];
    const hRow = ws.getRow(5);
    hRow.height = 25;
    headers.forEach((h, i) => {
      const c = hRow.getCell(i + 1);
      c.value = h;
      c.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A5F' } };
      c.alignment = { vertical: 'middle', horizontal: (i === 0 || i === 2 || i === 8) ? 'center' : 'left', wrapText: true };
      c.border = thinBorder;
    });
    ws.autoFilter = { from: 'A5', to: 'I5' };

    const excelCountryTint = ['FFE0F2FE', 'FFF3E8FF', 'FFFFE4E6', 'FFD1FAE5'];

    state.loadedResults.forEach((paper, idx) => {
      const badges = classifyPaperStudyDesigns(paper).map(b => b.label).join('; ');
      const title = stripHtmlToText(paper?.title || 'Untitled');
      const journal = stripHtmlToText(paper?.journalInfo?.journal?.title || paper?.bookOrReportDetails?.publisher || 'Peer-reviewed / Preprint');
      const authors = stripHtmlToText(paper?.authorString || 'Not listed');
      const summary = summarizeAbstractText(paper?.abstractText, 340);
      let url = 'https://europepmc.org';
      if (paper?.doi) url = `https://doi.org/${paper.doi}`;
      else if (paper?.source && paper?.id) url = `https://europepmc.org/article/${paper.source}/${paper.id}`;

      const row = ws.getRow(6 + idx);
      const vals = [idx + 1, paper._countryName, paper?.pubYear ? Number(paper.pubYear) || paper.pubYear : '—', badges, title, journal, authors, summary, ''];
      const bg = idx % 2 === 0 ? 'FFFFFFFF' : 'FFF8FAFC';

      vals.forEach((v, colIdx) => {
        const cell = row.getCell(colIdx + 1);
        cell.value = v;
        cell.font = { name: 'Calibri', size: 10, bold: colIdx === 1 || colIdx === 4, color: { argb: 'FF0F172A' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colIdx === 1 ? (excelCountryTint[paper._colorIdx] || bg) : bg } };
        cell.alignment = { vertical: 'top', horizontal: (colIdx === 0 || colIdx === 2 || colIdx === 8) ? 'center' : 'left', wrapText: true };
        cell.border = thinBorder;
      });
      const lCell = row.getCell(9);
      lCell.value = { text: 'Open Article ↗', hyperlink: url, tooltip: url };
      lCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0284C7' }, underline: true };

      const lines = Math.max(Math.ceil(title.length / 42), Math.ceil(summary.length / 52), Math.ceil(authors.length / 28), 2);
      row.height = Math.min(185, Math.max(26, lines * 14.5));
    });

    /* SHEET 2: PATHOGEN & IPC PROFILES (ALL SELECTED PATHOGENS) */
    const ws2 = wb.addWorksheet('Pathogen & IPC Profiles');
    ws2.columns = [{ width: 26 }, { width: 28 }, { width: 26 }, { width: 34 }, { width: 52 }];
    let rCursor = 1;

    activePathogens.forEach(p => {
      ws2.mergeCells(`A${rCursor}:E${rCursor}`);
      const tRow = ws2.getRow(rCursor);
      tRow.height = 26;
      const tc = tRow.getCell(1);
      tc.value = `${p.name} — ${p.phenotype} (${p.riskSummary || 'Custom'})`;
      tc.font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
      tc.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
      tc.alignment = { vertical: 'middle', indent: 1 };
      rCursor++;

      const metaRows = [
        ['Transmission & Setting', `${p.transmission} | ${p.setting}`],
        ['CFR & Risk Factors', `${p.cfr} | Risk: ${p.riskFactors}`],
        ['IPC Isolation Protocol', `${p.ipc.isolation} — ${p.ipc.measures} (Ref: ${p.ipc.referenceLabel})`]
      ];
      metaRows.forEach(([k, v], mi) => {
        ws2.mergeCells(`B${rCursor}:E${rCursor}`);
        const mr = ws2.getRow(rCursor);
        mr.getCell(1).value = k;
        mr.getCell(1).font = { name: 'Calibri', size: 10, bold: true, color: { argb: mi === 2 ? 'FF0F766E' : 'FF1E3A8A' } };
        mr.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: mi === 2 ? 'FFF0FDFA' : 'FFEFF6FF' } };
        mr.getCell(1).border = thinBorder;
        mr.getCell(2).value = v;
        mr.getCell(2).font = { name: 'Calibri', size: 10 };
        mr.getCell(2).alignment = { wrapText: true, vertical: 'top' };
        for (let c = 2; c <= 5; c++) mr.getCell(c).border = thinBorder;
        mr.height = Math.max(22, Math.ceil(v.length / 105) * 15);
        rCursor++;
      });

      if (p.sts && p.sts.length > 0) {
        const sh = ws2.getRow(rCursor);
        sh.height = 22;
        ['ST / Clade / Lineage', 'Markers / Genes', 'Resistant Profile', 'Recommended Regimens', 'Epidemiological Notes'].forEach((h, i) => {
          const c = sh.getCell(i + 1);
          c.value = h;
          c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
          c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A5F' } };
          c.border = thinBorder;
        });
        rCursor++;

        p.sts.forEach(st => {
          const sr = ws2.getRow(rCursor);
          [st.code, st.genes.join(', '), st.resistantTo.join(', '), st.treatments.join('; '), st.notes].forEach((val, ci) => {
            const c = sr.getCell(ci + 1);
            c.value = val;
            c.font = { name: 'Calibri', size: 10, bold: ci === 0 };
            c.alignment = { wrapText: true, vertical: 'top' };
            c.border = thinBorder;
          });
          sr.height = Math.max(26, Math.ceil(st.notes.length / 48) * 15);
          rCursor++;
        });
      }
      rCursor += 1;
    });

    const buffer = await wb.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AMR-Globe_${state.selectedCountries.map(c => c.iso).join('-')}_${rangeStr}.xlsx`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);
  } catch (err) {
    console.warn('XLSX export error:', err);
  } finally {
    if (btn) { btn.disabled = state.loadedResults.length === 0; btn.textContent = origTxt; }
  }
}

function initRightDrawerControls() {
  document.getElementById('rd-close-btn')?.addEventListener('click', () => {
    state.rightDrawerOpen = false;
    document.getElementById('right-drawer')?.classList.add('translate-x-[120%]');
    document.getElementById('right-drawer')?.classList.remove('translate-x-0');
    if (activeFetchController) activeFetchController.abort();
  });

  document.getElementById('rd-export-xlsx')?.addEventListener('click', exportFormattedExcelWorkbook);

  document.querySelectorAll('.tf-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.timeframe = btn.getAttribute('data-timeframe');
      state.exactYear = null;
      renderRightDrawerHeader();
      fetchMultiCountryLiterature(false);
    });
  });

  const maxInput = document.getElementById('rd-max-results');
  if (maxInput) {
    maxInput.value = String(state.maxPerCountry);
    const applyMax = () => {
      const val = Math.max(10, Math.min(1000, Number(maxInput.value) || 50));
      maxInput.value = String(val);
      if (val !== state.maxPerCountry) {
        state.maxPerCountry = val;
        if (state.selectedCountries.length > 0) fetchMultiCountryLiterature(false);
      }
    };
    maxInput.addEventListener('change', applyMax);
    maxInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); applyMax(); maxInput.blur(); } });
  }
}

/* ---------------- MAPLIBRE 3D GLOBE (NO CITY LABELS, COLOR-CODED COUNTRIES) ---------------- */
function forceCountryOnlyEnglishLabels() {
  if (!map) return;
  try {
    (map.getStyle()?.layers || []).forEach(layer => {
      if (layer.type !== 'symbol') return;
      const id = layer.id.toLowerCase();
      // Hide cities, towns, villages, roads, POIs; keep only country/continent/marine labels
      const isCountryOrSea = id.includes('country') || id.includes('continent') || id.includes('ocean') || id.includes('sea') || id.includes('water_name');
      const isCityOrRoad = id.includes('city') || id.includes('town') || id.includes('village') || id.includes('hamlet') || id.includes('suburb') || id.includes('place_') || id.includes('road') || id.includes('poi') || id.includes('airport') || id.includes('state');
      if (isCityOrRoad && !isCountryOrSea) {
        map.setLayoutProperty(layer.id, 'visibility', 'none');
      } else if (map.getLayoutProperty(layer.id, 'text-field') !== undefined) {
        map.setLayoutProperty(layer.id, 'text-field', ['coalesce', ['get', 'name_en'], ['get', 'name:en'], ['get', 'name:latin'], ['get', 'name']]);
      }
    });
  } catch (_e) {}
}

function getFirstSymbolLayerId() {
  try { return (map.getStyle()?.layers || []).find(l => l.type === 'symbol')?.id; } catch (_e) { return undefined; }
}

function updateRotateUI() {
  const label = document.getElementById('rotate-label'), ind = document.getElementById('rotate-indicator');
  if (!label || !ind) return;
  label.textContent = state.autoRotate ? 'Auto-Rotate: ON' : 'Auto-Rotate: OFF';
  ind.className = state.autoRotate ? 'w-2 h-2 rounded-full bg-emerald-400 live-dot' : 'w-2 h-2 rounded-full bg-slate-500';
}

function setAutoRotate(enabled) {
  state.autoRotate = enabled; updateRotateUI();
  if (enabled) { lastRotateTime = performance.now(); if (!rotateRafId) rotateRafId = requestAnimationFrame(autoRotateStep); }
  else if (rotateRafId) { cancelAnimationFrame(rotateRafId); rotateRafId = null; }
}

function autoRotateStep(now) {
  if (!state.autoRotate || !map) { rotateRafId = null; return; }
  const dt = Math.min((now - lastRotateTime) / 1000, 0.1);
  lastRotateTime = now;
  if (!map.isMoving() && !map.isZooming() && map.getZoom() < 4.5) {
    const c = map.getCenter();
    c.lng = ((c.lng + 2.6 * dt + 180) % 360) - 180;
    map.jumpTo({ center: c });
  }
  rotateRafId = requestAnimationFrame(autoRotateStep);
}

async function loadCountriesGeoJSON() {
  if (countriesGeoJSON) return countriesGeoJSON;
  try {
    const res = await fetch(COUNTRIES_GEOJSON_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const raw = await res.json();
    const filtered = (raw.features || [])
      .filter(f => { const p = f.properties || {}; return p.ISO_A2 !== 'AQ' && p.NAME !== 'Antarctica'; })
      .map((f, idx) => ({ ...f, id: idx }));
    countryIndex.length = 0;
    filtered.forEach((f, idx) => {
      const p = f.properties || {};
      countryIndex.push({ name: p.NAME || p.NAME_LONG || p.ADMIN || 'Unknown', iso: getCountryDisplayIso(p), center: getMainPolygonCenter(f.geometry), featureId: idx });
    });
    countryIndex.sort((a, b) => a.name.localeCompare(b.name));
    countriesGeoJSON = { type: 'FeatureCollection', features: filtered };
    return countriesGeoJSON;
  } catch (err) {
    console.warn('GeoJSON load error:', err);
    return null;
  }
}

function attachCountryLayers() {
  if (!map || !countriesGeoJSON) return;
  try {
    if (!map.getSource('countries')) map.addSource('countries', { type: 'geojson', data: countriesGeoJSON });
    const beforeId = getFirstSymbolLayerId();

    if (!map.getLayer('countries-fill')) {
      map.addLayer({
        id: 'countries-fill', type: 'fill', source: 'countries',
        paint: {
          'fill-color': [
            'case',
            ['boolean', ['feature-state', 'selected'], false],
            [
              'match', ['feature-state', 'colorIdx'],
              0, COUNTRY_PALETTE[0].fill,
              1, COUNTRY_PALETTE[1].fill,
              2, COUNTRY_PALETTE[2].fill,
              3, COUNTRY_PALETTE[3].fill,
              COUNTRY_PALETTE[0].fill
            ],
            ['boolean', ['feature-state', 'hover'], false], 'rgba(56, 189, 248, 0.22)',
            state.usingFallbackStyle ? 'rgba(56,189,248,0.08)' : 'rgba(56,189,248,0.04)'
          ]
        }
      }, beforeId);
    }

    if (!map.getLayer('countries-outline')) {
      map.addLayer({
        id: 'countries-outline', type: 'line', source: 'countries',
        paint: {
          'line-color': [
            'case',
            ['boolean', ['feature-state', 'selected'], false],
            [
              'match', ['feature-state', 'colorIdx'],
              0, COUNTRY_PALETTE[0].hex,
              1, COUNTRY_PALETTE[1].hex,
              2, COUNTRY_PALETTE[2].hex,
              3, COUNTRY_PALETTE[3].hex,
              COUNTRY_PALETTE[0].hex
            ],
            ['boolean', ['feature-state', 'hover'], false], '#38BDF8',
            state.usingFallbackStyle ? '#475569' : '#334155'
          ],
          'line-width': ['case', ['boolean', ['feature-state', 'selected'], false], 2.0, ['boolean', ['feature-state', 'hover'], false], 1.6, 0.8]
        }
      }, beforeId);
    }

    syncCountriesOnMap();
  } catch (_e) {}
}

function bindCountryInteractions() {
  const tooltip = document.getElementById('globe-tooltip'), tName = document.getElementById('tooltip-name'), tIso = document.getElementById('tooltip-iso');
  map.on('mousemove', 'countries-fill', (e) => {
    if (!e.features?.length) return;
    map.getCanvas().style.cursor = 'pointer';
    const f = e.features[0], p = f.properties || {};
    const name = p.NAME || p.NAME_LONG || p.ADMIN || 'Unknown', iso = getCountryDisplayIso(p);
    if (hoveredFeatureId !== null && hoveredFeatureId !== f.id) { try { map.setFeatureState({ source: 'countries', id: hoveredFeatureId }, { hover: false }); } catch (_e) {} }
    hoveredFeatureId = f.id;
    if (hoveredFeatureId !== null) { try { map.setFeatureState({ source: 'countries', id: hoveredFeatureId }, { hover: true }); } catch (_e) {} }
    if (tooltip && tName && tIso && e.originalEvent) {
      tName.textContent = name; tIso.textContent = iso;
      tooltip.classList.remove('hidden'); tooltip.style.opacity = '1';
      tooltip.style.left = `${Math.min(e.originalEvent.clientX + 14, window.innerWidth - 210)}px`;
      tooltip.style.top = `${Math.max(e.originalEvent.clientY - 38, 12)}px`;
    }
  });

  map.on('mouseleave', 'countries-fill', () => {
    map.getCanvas().style.cursor = '';
    if (hoveredFeatureId !== null) { try { map.setFeatureState({ source: 'countries', id: hoveredFeatureId }, { hover: false }); } catch (_e) {} hoveredFeatureId = null; }
    if (tooltip) { tooltip.style.opacity = '0'; tooltip.classList.add('hidden'); }
  });

  map.on('click', 'countries-fill', (e) => {
    if (!e.features?.length) return;
    const f = e.features[0], p = f.properties || {};
    const name = p.NAME || p.NAME_LONG || p.ADMIN || 'Unknown', iso = getCountryDisplayIso(p);
    if (e.lngLat) map.flyTo({ center: [e.lngLat.lng, e.lngLat.lat], zoom: Math.max(map.getZoom(), 3.0), duration: 1100, essential: true });
    handleCountrySelection(name, iso, f.id);
  });
}

function activateFallbackStyle() {
  if (!map || state.usingFallbackStyle) return;
  state.usingFallbackStyle = true;
  const badge = document.getElementById('basemap-badge');
  if (badge) { badge.classList.remove('hidden'); setTimeout(() => badge.classList.add('hidden'), 6500); }
  try { map.setStyle(FALLBACK_DARK_STYLE); } catch (_e) {}
}

function initGlobe() {
  if (typeof maplibregl === 'undefined') return;
  map = new maplibregl.Map({ container: 'map', style: OPENFREEMAP_DARK_STYLE, center: INITIAL_CENTER, zoom: INITIAL_ZOOM, minZoom: 1.2, maxZoom: 7.5, attributionControl: true });
  const styleTimeout = setTimeout(() => { if (!state.usingFallbackStyle && !map.isStyleLoaded()) activateFallbackStyle(); }, 6500);

  map.on('style.load', async () => {
    if (!state.usingFallbackStyle) clearTimeout(styleTimeout);
    try { map.setProjection({ type: 'globe' }); } catch (_e) {}
    try { map.setSky({ 'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 5, 1, 7, 0] }); } catch (_e) {}
    forceCountryOnlyEnglishLabels();
    await loadCountriesGeoJSON();
    attachCountryLayers();
  });

  map.on('error', (e) => {
    const msg = e?.error?.message || '';
    if (!state.usingFallbackStyle && (msg.includes('styles/dark') || msg.includes('Failed to fetch') || e?.error?.status === 403)) {
      clearTimeout(styleTimeout); activateFallbackStyle();
    }
  });

  bindCountryInteractions();
  ['mousedown', 'wheel', 'touchstart'].forEach(evt => map.on(evt, () => { if (state.autoRotate) setAutoRotate(false); }));
  document.getElementById('toggle-rotate-btn')?.addEventListener('click', () => setAutoRotate(!state.autoRotate));
  document.getElementById('reset-globe-btn')?.addEventListener('click', () => {
    map.flyTo({ center: INITIAL_CENTER, zoom: INITIAL_ZOOM, pitch: 0, bearing: 0, duration: 1200, essential: true });
    setAutoRotate(true);
  });
  setAutoRotate(true);
}

/* ---------------- COUNTRY SEARCH & COMPARE MODE TOGGLE ---------------- */
function initCountrySearch() {
  const input = document.getElementById('country-search-input');
  const clearBtn = document.getElementById('country-search-clear');
  const dropdown = document.getElementById('country-search-dropdown');
  const modeBtn = document.getElementById('country-mode-toggle');
  if (!input || !clearBtn || !dropdown) return;

  if (modeBtn) {
    modeBtn.addEventListener('click', () => {
      state.countryCompareMode = !state.countryCompareMode;
      modeBtn.textContent = state.countryCompareMode ? 'Compare (Max 4) ☑' : 'Single Country';
      modeBtn.className = state.countryCompareMode
        ? 'px-2.5 py-1.5 rounded-xl text-[10px] font-mono font-semibold bg-purple-500/20 text-purple-300 border border-purple-400/45 transition shrink-0'
        : 'px-2.5 py-1.5 rounded-xl text-[10px] font-mono font-medium bg-slate-900/75 text-[#94A3B8] hover:text-[#F8FAFC] border border-sky-400/20 transition shrink-0';
      if (!state.countryCompareMode && state.selectedCountries.length > 1) {
        state.selectedCountries = [state.selectedCountries[0]];
        state.selectedCountries[0].colorIdx = 0;
        state.countryViewFilter = 'ALL';
        syncCountriesOnMap();
        renderRightDrawerHeader();
        fetchMultiCountryLiterature(false);
      }
    });
  }

  let activeIdx = -1;
  let currentMatches = [];

  function getMatches(text) {
    const q = text.trim().toLowerCase();
    if (!q) return [];
    const starts = countryIndex.filter(c => c.name.toLowerCase().startsWith(q) || c.iso.toLowerCase() === q);
    const contains = countryIndex.filter(c => !starts.includes(c) && c.name.toLowerCase().includes(q));
    return [...starts, ...contains].slice(0, 8);
  }

  function renderDropdown() {
    currentMatches = getMatches(input.value);
    activeIdx = currentMatches.length > 0 ? 0 : -1;
    clearBtn.classList.toggle('hidden', input.value.length === 0);
    if (!input.value.trim()) { dropdown.classList.add('hidden'); dropdown.innerHTML = ''; return; }
    if (currentMatches.length === 0) {
      dropdown.classList.remove('hidden');
      dropdown.innerHTML = `<div class="px-3 py-2 text-[11px] text-[#94A3B8]">No country matching "${escapeHtml(input.value)}"</div>`;
      return;
    }
    dropdown.classList.remove('hidden');
    dropdown.innerHTML = currentMatches.map((c, idx) => `
      <button type="button" data-idx="${idx}"
        class="cs-opt w-full text-left px-3 py-1.5 text-xs flex items-center justify-between gap-2 transition ${idx === activeIdx ? 'bg-sky-500/20 text-[#38BDF8]' : 'text-[#F8FAFC] hover:bg-sky-500/15'}">
        <span class="truncate">${escapeHtml(c.name)}</span>
        <span class="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-sky-300 border border-slate-700">${escapeHtml(c.iso)}</span>
      </button>`).join('');

    dropdown.querySelectorAll('.cs-opt').forEach(btn => {
      btn.addEventListener('click', () => {
        const m = currentMatches[Number(btn.getAttribute('data-idx'))];
        if (m) {
          input.value = m.name; dropdown.classList.add('hidden');
          if (map) map.flyTo({ center: m.center, zoom: Math.max(map.getZoom(), 3.0), duration: 1200, essential: true });
          handleCountrySelection(m.name, m.iso, m.featureId);
        }
      });
    });
  }

  input.addEventListener('input', renderDropdown);
  input.addEventListener('focus', () => { if (input.value.trim()) renderDropdown(); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' && currentMatches.length > 0) {
      e.preventDefault(); activeIdx = (activeIdx + 1) % currentMatches.length;
      dropdown.querySelectorAll('.cs-opt').forEach((el, i) => el.classList.toggle('bg-sky-500/20', i === activeIdx));
    } else if (e.key === 'ArrowUp' && currentMatches.length > 0) {
      e.preventDefault(); activeIdx = (activeIdx - 1 + currentMatches.length) % currentMatches.length;
      dropdown.querySelectorAll('.cs-opt').forEach((el, i) => el.classList.toggle('bg-sky-500/20', i === activeIdx));
    } else if (e.key === 'Enter' && currentMatches.length > 0) {
      e.preventDefault(); const m = currentMatches[Math.max(0, activeIdx)];
      input.value = m.name; dropdown.classList.add('hidden');
      if (map) map.flyTo({ center: m.center, zoom: Math.max(map.getZoom(), 3.0), duration: 1200, essential: true });
      handleCountrySelection(m.name, m.iso, m.featureId);
      input.blur();
    } else if (e.key === 'Escape') { dropdown.classList.add('hidden'); }
  });
  clearBtn.addEventListener('click', () => { input.value = ''; clearBtn.classList.add('hidden'); dropdown.classList.add('hidden'); input.focus(); });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#country-search-input') && !e.target.closest('#country-search-dropdown')) dropdown.classList.add('hidden');
    if (!e.target.closest('#tier-dropdowns')) {
      if (state.openTierDropdown !== null) { state.openTierDropdown = null; renderGlobeTopControls(); }
    }
  });
}

/* ---------------- BOOTSTRAP ---------------- */
document.addEventListener('DOMContentLoaded', () => {
  initStarfield();
  initLeftDrawerToggle();
  initMolecularSearch();
  initRightDrawerControls();
  initCountrySearch();

  // Portal class cards & launch button
  document.querySelectorAll('.portal-class-card').forEach(btn => {
    btn.addEventListener('click', () => window.launchClassOnGlobe(btn.getAttribute('data-class-launch')));
  });
  document.getElementById('portal-enter-globe-btn')?.addEventListener('click', () => switchToGlobeView());
  document.getElementById('back-to-portal-btn')?.addEventListener('click', () => switchToPortalView());

  // Framework dropdown (WHO 2024 / WHO 2017 / ESKAPE 2008)
  document.getElementById('framework-select')?.addEventListener('change', (e) => {
    state.framework = e.target.value;
    state.openTierDropdown = null;
    const visible = getVisiblePathogensForControls();
    if (visible.length > 0 && !visible.some(p => state.selectedPathogenIds.includes(p.id))) {
      state.selectedPathogenIds = [visible[0].id];
      state.viewingPathogenId = visible[0].id;
    }
    renderGlobeTopControls(); renderLeftDrawer();
    if (state.rightDrawerOpen && state.selectedCountries.length > 0) fetchMultiCountryLiterature(false);
  });

  // About Modal
  const openBtn = document.getElementById('about-btn'), closeBtn = document.getElementById('about-close-btn'), modal = document.getElementById('about-modal');
  openBtn?.addEventListener('click', () => { modal?.classList.remove('hidden'); modal?.classList.add('flex'); });
  closeBtn?.addEventListener('click', () => { modal?.classList.add('hidden'); modal?.classList.remove('flex'); });
  modal?.addEventListener('click', (e) => { if (e.target === modal) { modal.classList.add('hidden'); modal.classList.remove('flex'); } });

  // Preload GeoJSON quietly while user browses Portal so Interface 2 opens instantaneously
  loadCountriesGeoJSON();
});
