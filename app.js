/* ═══════════════════════════════════════════════════════════
   NEUROMARKET — Mercado Secundario de Tokens Mineros
   Compra/venta P2P entre wallets neuroID · Neuron Platform
   Comisión: 0.9% mercado + 0.5% escrow = 1.4% total
   ═══════════════════════════════════════════════════════════ */

/* ── COMMISSION CONSTANTS ────────────────────────────────── */
const MARKET_FEE_PCT  = 0.009;   // 0.9% → dueño NEUROMARKET
const ESCROW_FEE_PCT  = 0.005;   // 0.5% → banco escrow
const TOTAL_FEE_PCT   = 0.014;   // 1.4% total
const SELLER_NET_PCT  = 0.986;   // 98.6% al vendedor

const MARKET_OWNER_WALLET = 'did:neuron:market:0xNMKT4f7e2a9b1c8d3e5f6a';
const ESCROW_WALLET       = 'did:neuron:escrow:0xBESCR9d1c4a7b2e5f8a3c6';

/* ── NEUTOKEN PROJECT REFERENCE DATA ─────────────────────── */
const PROJECTS = {
  'andacollo-aurora':   { name:'Andacollo Aurora',   symbol:'ANDA', mineral:'Cobre/Oro', region:'Coquimbo',    icon:'🟠', basePrice:1.18, yield:13.2 },
  'panulcillo-norte':   { name:'Panulcillo Norte',   symbol:'PANU', mineral:'Cobre',     region:'Coquimbo',    icon:'🟤', basePrice:0.84, yield:10.8 },
  'cabildo-las-palmas': { name:'Cabildo Las Palmas', symbol:'CLPA', mineral:'Cobre',     region:'Valparaíso',  icon:'🟤', basePrice:1.36, yield:12.1 },
  'cordon-los-andes':   { name:'Cordón Los Andes',   symbol:'CAND', mineral:'Cobre/Oro', region:'Valparaíso',  icon:'🟠', basePrice:1.22, yield:12.9 },
  'los-vilos-ferro':    { name:'Los Vilos Ferro',    symbol:'LVFE', mineral:'Hierro',    region:'Coquimbo',    icon:'⛏',  basePrice:0.95, yield:9.8  },
  'salamanca-plata':    { name:'Salamanca Plata',    symbol:'SALP', mineral:'Plata',     region:'Coquimbo',    icon:'🔘', basePrice:0.88, yield:11.2 },
  'ovalle-manganeso':   { name:'Ovalle Manganeso',   symbol:'OVMG', mineral:'Manganeso', region:'Coquimbo',    icon:'🟣', basePrice:0.78, yield:10.1 },
  'choapa-veta-norte':  { name:'Choapa Veta Norte',  symbol:'CHVN', mineral:'Cobre',     region:'Coquimbo',    icon:'🟤', basePrice:1.03, yield:11.6 },
  'petorca-cobre-claro':{ name:'Petorca Cobre Claro',symbol:'PCCL', mineral:'Cobre/Oro', region:'Valparaíso',  icon:'🟠', basePrice:0.72, yield:14.5 },
  'atacama-litio-sur':  { name:'Atacama Litio Sur',  symbol:'ATLS', mineral:'Litio',     region:'Atacama',     icon:'⚪', basePrice:2.10, yield:18.3 },
};

const FIAT_RATES = { CLP: 900, USD: 1 };

/* ── LIVE PRICE SIMULATION ───────────────────────────────── */
const PRICE_STATE = {};

function initPrices() {
  Object.entries(PROJECTS).forEach(([id, p]) => {
    const chg  = (Math.random() - 0.38) * 10;
    const price = p.basePrice * (1 + chg / 100);
    const hist  = Array.from({ length: 24 }, (_, i) =>
      p.basePrice * (1 + ((Math.random() - 0.48) * 0.08 * (i / 24)))
    );
    hist.push(price);
    PRICE_STATE[id] = {
      price,
      change24h: chg,
      high24h:   p.basePrice * (1 + Math.random() * 0.06),
      low24h:    p.basePrice * (1 - Math.random() * 0.04),
      volume:    Math.floor(Math.random() * 800000 + 150000),
      history:   hist,
    };
  });
}

let _priceInterval = null;
function startPriceSim() {
  if (_priceInterval) clearInterval(_priceInterval);
  _priceInterval = setInterval(() => {
    Object.entries(PRICE_STATE).forEach(([id, ps]) => {
      const delta  = (Math.random() - 0.49) * 0.006;
      ps.price     = Math.max(0.01, ps.price * (1 + delta));
      ps.history.push(ps.price);
      if (ps.history.length > 30) ps.history.shift();
      const base   = PROJECTS[id].basePrice;
      ps.change24h = (ps.price - base) / base * 100;
      ps.volume   += Math.floor(Math.random() * 1200);
    });
    updateTickerDOM();
    updateHeatmapCells();
    updateTerminalBar();
    updateLiveCardPrices();
  }, 2800);
}

/* ── SPARKLINE SVG ───────────────────────────────────────── */
function sparklineSVG(history, w = 80, h = 28) {
  if (!history || history.length < 2) return '';
  const min   = Math.min(...history);
  const max   = Math.max(...history);
  const range = max - min || 1;
  const pts   = history.map((v, i) => {
    const x = (i / (history.length - 1)) * w;
    const y = h - ((v - min) / range) * (h - 4) - 2;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
  const isUp = history[history.length - 1] >= history[0];
  const c    = isUp ? '#22c55e' : '#ef4444';
  const area = `${pts} ${w},${h} 0,${h}`;
  return `<svg class="sparkline" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" style="width:100%;height:${h}px">
    <polyline class="spark-area" points="${area}" fill="${c}" />
    <polyline class="spark-line"  points="${pts}" stroke="${c}" />
  </svg>`;
}

/* ── TICKER TAPE ─────────────────────────────────────────── */
function buildTickerItems() {
  return Object.entries(PROJECTS).map(([id, p]) => {
    const ps  = PRICE_STATE[id];
    if (!ps) return '';
    const chg = ps.change24h;
    const cls = chg >= 0 ? 'up' : 'down';
    const arr = chg >= 0 ? '▲' : '▼';
    return `<span class="tick-item" data-action="select-map-project" data-id="${id}" style="cursor:pointer">
      <span class="tick-sym">${p.symbol}</span>
      <span class="tick-price" id="tick-p-${id}">${ps.price.toFixed(3)}</span>
      <span class="tick-chg ${cls}" id="tick-c-${id}">${arr}${Math.abs(chg).toFixed(2)}%</span>
    </span>`;
  }).join('');
}

function updateTickerDOM() {
  Object.entries(PRICE_STATE).forEach(([id, ps]) => {
    const pEl = document.getElementById('tick-p-' + id);
    const cEl = document.getElementById('tick-c-' + id);
    if (!pEl || !cEl) return;
    pEl.textContent = ps.price.toFixed(3);
    const chg = ps.change24h;
    cEl.textContent = (chg >= 0 ? '▲' : '▼') + Math.abs(chg).toFixed(2) + '%';
    cEl.className   = 'tick-chg ' + (chg >= 0 ? 'up' : 'down');
  });
}

function renderTickerTape() {
  const track = document.getElementById('tickerTrack');
  if (!track) return;
  const items = buildTickerItems();
  track.innerHTML = items + items;
}

/* ── TERMINAL BAR UPDATE ─────────────────────────────────── */
function updateTerminalBar() {
  const vals    = Object.values(PRICE_STATE);
  const gainers = vals.filter(ps => ps.change24h >= 0).length;
  const totalVol = vals.reduce((s, ps) => s + ps.volume, 0);
  const avgChg   = vals.reduce((s, ps) => s + ps.change24h, 0) / (vals.length || 1);
  const setEl    = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
  const setCls   = (id, c) => { const e = document.getElementById(id); if (e) e.className = 'term-stat-value ' + c; };
  setEl('tb-gainers', gainers);
  setEl('tb-losers',  vals.length - gainers);
  setEl('tb-vol',     (totalVol / 1000000).toFixed(2) + 'M NC');
  setEl('tb-avg',     (avgChg >= 0 ? '+' : '') + avgChg.toFixed(2) + '%');
  setCls('tb-avg',    avgChg >= 0 ? 'up' : 'down');
  const bw = document.getElementById('breadth-up');
  if (bw) bw.style.width = (gainers / vals.length * 100).toFixed(0) + '%';
}

/* ── HEATMAP ─────────────────────────────────────────────── */
function heatClass(chg) {
  if (chg >=  4) return 'gain-3';
  if (chg >=  2) return 'gain-2';
  if (chg >=  1) return 'gain-1';
  if (chg >=  0) return 'gain-0';
  if (chg >= -1) return 'loss-0';
  if (chg >= -2) return 'loss-1';
  if (chg >= -4) return 'loss-2';
  return 'loss-3';
}

function updateHeatmapCells() {
  Object.entries(PRICE_STATE).forEach(([id, ps]) => {
    const cell = document.getElementById('hmap-' + id);
    if (!cell) return;
    const chg  = ps.change24h;
    cell.className = 'hmap-cell ' + heatClass(chg);
    const q = sel => cell.querySelector(sel);
    const pEl = q('.hmap-price'); if (pEl) pEl.textContent = ps.price.toFixed(3) + ' NC';
    const cEl = q('.hmap-chg');   if (cEl) { cEl.textContent = (chg >= 0 ? '+' : '') + chg.toFixed(2) + '%'; cEl.className = 'hmap-chg ' + (chg >= 0 ? 'up' : 'down'); }
    const sEl = q('.hmap-sparkline'); if (sEl) sEl.innerHTML = sparklineSVG(ps.history, 100, 22);
  });
}

function renderHeatmapHTML() {
  return `<div class="heatmap-wrap">
    ${Object.entries(PROJECTS).map(([id, p]) => {
      const ps  = PRICE_STATE[id] || {};
      const chg = ps.change24h || 0;
      return `<div class="hmap-cell ${heatClass(chg)}" id="hmap-${id}"
                   data-action="select-map-project" data-id="${id}" style="cursor:pointer">
        <div>
          <div class="hmap-sym">${p.symbol}</div>
          <div class="hmap-name">${p.mineral}</div>
        </div>
        <div>
          <div class="hmap-price">${(ps.price || p.basePrice).toFixed(3)} NC</div>
          <div class="hmap-chg ${chg >= 0 ? 'up' : 'down'}">${(chg >= 0 ? '+' : '') + chg.toFixed(2)}%</div>
          <div class="hmap-vol">${((ps.volume || 0) / 1000).toFixed(0)}K NC vol.</div>
        </div>
        <div class="hmap-sparkline">${sparklineSVG(ps.history || [], 100, 22)}</div>
      </div>`;
    }).join('')}
  </div>`;
}

/* ── CHILE MAP SVG ───────────────────────────────────────── */
/*
  Coord mapping (approximate):
  y(lat°S) = (lat - 17.5) * 18.2   →  17.5°S = top
  x(lon°W) = (75 - lon) * 22.2     →  75°W = left
  Key boundaries:
    Norte Grande: 17.5–27°S
    Atacama:      27–29°S   → y ≈ 173–209
    Coquimbo:     29–32°S   → y ≈ 209–268
    Valparaíso:   32–33.3°S → y ≈ 268–295
*/
const MAP_PROJECTS = [
  { id:'atacama-litio-sur',    cx:120, cy:195, region:'atacama'  },
  { id:'andacollo-aurora',     cx: 82, cy:236, region:'coquimbo' },
  { id:'ovalle-manganeso',     cx: 76, cy:243, region:'coquimbo' },
  { id:'panulcillo-norte',     cx: 89, cy:241, region:'coquimbo' },
  { id:'salamanca-plata',      cx: 94, cy:252, region:'coquimbo' },
  { id:'choapa-veta-norte',    cx: 75, cy:259, region:'coquimbo' },
  { id:'los-vilos-ferro',      cx: 69, cy:265, region:'coquimbo' },
  { id:'cabildo-las-palmas',   cx: 77, cy:277, region:'valpo'    },
  { id:'petorca-cobre-claro',  cx: 87, cy:275, region:'valpo'    },
  { id:'cordon-los-andes',     cx:113, cy:281, region:'valpo'    },
];

function chileMapSVG(activeId = null) {
  const pins = MAP_PROJECTS.map(mp => {
    const p   = PROJECTS[mp.id];
    const ps  = PRICE_STATE[mp.id] || {};
    const chg = ps.change24h || 0;
    const dot = chg >= 0 ? '#22c55e' : '#ef4444';
    const color = mp.region === 'atacama' ? '#FF7C45' : mp.region === 'coquimbo' ? '#6B5CFF' : '#00D4AA';
    const isAct = mp.id === activeId;
    return `<g class="map-pin-group" data-map-project="${mp.id}" tabindex="0" role="button" aria-label="${p.name}">
      <circle class="map-pin-pulse" cx="${mp.cx}" cy="${mp.cy}" r="4"
        fill="none" stroke="${color}" stroke-width="1.2"
        style="animation-delay:${(Math.random()*2).toFixed(1)}s"/>
      <circle class="map-pin-dot"  cx="${mp.cx}" cy="${mp.cy}"
        r="${isAct ? 7 : 4.5}"
        fill="${dot}" stroke="${color}" stroke-width="${isAct ? 2.5 : 1.5}"
        filter="url(#pin-glow)"/>
      <text x="${mp.cx}" y="${mp.cy - 9}" text-anchor="middle"
        font-size="6.5" font-family="Inter,sans-serif" font-weight="700"
        fill="rgba(255,255,255,.85)" pointer-events="none">${p.symbol}</text>
    </g>`;
  }).join('');

  return `<svg class="chile-map-svg" viewBox="0 0 200 430" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <filter id="pin-glow" x="-120%" y="-120%" width="340%" height="340%">
      <feGaussianBlur stdDeviation="2.5" result="blur"/>
      <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <filter id="country-glow">
      <feGaussianBlur stdDeviation="8" result="blur"/>
      <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>

  <!-- Ambient glow for country -->
  <path d="M 96,5 L 124,5 C 128,30 130,60 128,100 C 126,130 124,160 122,175
           L 80,210 L 74,268 L 68,295 L 55,345 L 42,400 L 33,426
           L 26,426 L 38,400 L 54,348 L 66,296 L 72,268 L 78,210
           L 74,175 C 72,160 72,130 72,100 C 72,60 78,30 80,5 Z"
    fill="rgba(107,92,255,.06)" filter="url(#country-glow)"/>

  <!-- Norte Grande (grey) -->
  <path class="region-north"
    d="M 96,5 L 80,5 C 78,28 72,58 72,100 C 72,130 74,160 74,175
       L 122,175 C 124,160 126,130 128,100 C 130,60 128,28 124,5 Z"/>

  <!-- Atacama -->
  <path class="region-atacama" id="rgn-atacama"
    d="M 74,175 L 122,175 L 118,210 L 76,210 Z"/>
  <text class="map-region-label" x="98" y="197" text-anchor="middle">ATACAMA</text>

  <!-- Coquimbo -->
  <path class="region-coquimbo" id="rgn-coquimbo"
    d="M 76,210 L 118,210 L 112,268 L 68,268 Z"/>
  <text class="map-region-label" x="92" y="244" text-anchor="middle">COQUIMBO</text>

  <!-- Valparaíso -->
  <path class="region-valpo" id="rgn-valpo"
    d="M 68,268 L 112,268 L 114,295 L 62,295 Z"/>
  <text class="map-region-label" x="88" y="285" text-anchor="middle">VALPARAÍSO</text>

  <!-- South Chile -->
  <path class="region-south"
    d="M 62,295 L 114,295 L 116,345 L 108,385 L 88,422 L 50,428 L 32,420
       L 40,400 L 54,348 L 62,295 Z"/>

  <!-- Country outline stroke -->
  <path fill="none" stroke="rgba(107,92,255,.3)" stroke-width=".8"
    d="M 80,5 L 72,28 C 72,60 72,95 72,100 C 72,130 74,160 74,175
       L 76,210 L 68,268 L 62,295 L 54,348 L 40,400 L 32,420
       L 50,428 L 88,422 L 108,385 L 116,345 L 114,295 L 112,268
       L 118,210 L 122,175 C 126,130 128,95 128,100 C 130,60 128,28 124,5 Z"/>

  <!-- Compass rose -->
  <g transform="translate(176,16)">
    <circle r="10" fill="rgba(0,0,0,.3)" stroke="rgba(107,92,255,.4)" stroke-width=".8"/>
    <text font-size="7" font-weight="700" fill="rgba(255,255,255,.5)"
      text-anchor="middle" font-family="Inter,sans-serif" y="2.5">N</text>
    <polygon points="0,-7 1.5,-3 0,-1 -1.5,-3"
      fill="var(--accent)" opacity=".8"/>
  </g>

  <!-- Scale bar -->
  <g transform="translate(20,418)">
    <line x1="0" y1="0" x2="40" y2="0" stroke="rgba(255,255,255,.2)" stroke-width=".8"/>
    <line x1="0" y1="-3" x2="0" y2="3" stroke="rgba(255,255,255,.2)" stroke-width=".8"/>
    <line x1="40" y1="-3" x2="40" y2="3" stroke="rgba(255,255,255,.2)" stroke-width=".8"/>
    <text font-size="6" fill="rgba(255,255,255,.3)" text-anchor="middle"
      font-family="monospace" x="20" y="-5">≈ 200 km</text>
  </g>

  <!-- Project pins -->
  ${pins}
</svg>`;
}

/* ── MAP PAGE ────────────────────────────────────────────── */
let _activeMapProject = null;
let _mapRegionFilter  = 'all';
let _mapView          = 'heatmap';

function renderMapPage() {
  const vals    = Object.values(PRICE_STATE);
  const gainers = vals.filter(ps => ps.change24h >= 0).length;
  const filtered = _mapRegionFilter === 'all'
    ? MAP_PROJECTS
    : MAP_PROJECTS.filter(mp => mp.region === _mapRegionFilter);

  $('#root').innerHTML = `
  <!-- TERMINAL BAR -->
  <div class="terminal-bar">
    <div class="max-w" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px">
      <div style="display:flex;align-items:center;gap-8px">
        <span class="live-dot"></span>
        <span style="font-family:monospace;font-size:11px;color:var(--muted2)">
          NEUROMARKET TERMINAL · ${new Date().toLocaleTimeString('es-CL')}
        </span>
      </div>
      <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap">
        <div class="term-stat">
          <span class="term-stat-label">Alzas</span>
          <span class="term-stat-value up" id="tb-gainers">${gainers}</span>
        </div>
        <div class="term-divider"></div>
        <div class="term-stat">
          <span class="term-stat-label">Bajas</span>
          <span class="term-stat-value down" id="tb-losers">${vals.length - gainers}</span>
        </div>
        <div class="term-divider"></div>
        <div class="term-stat">
          <span class="term-stat-label">Vol. 24h</span>
          <span class="term-stat-value neutral" id="tb-vol">—</span>
        </div>
        <div class="term-divider"></div>
        <div class="term-stat">
          <span class="term-stat-label">Var. promedio</span>
          <span class="term-stat-value up" id="tb-avg">—</span>
        </div>
        <div style="min-width:100px">
          <div style="font-size:9px;color:var(--muted2);text-align:right;margin-bottom:2px">amplitud de mercado</div>
          <div class="breadth-bar-wrap">
            <div class="breadth-up" id="breadth-up" style="width:${gainers * 10}%"></div>
            <div class="breadth-flat"></div>
            <div class="breadth-down"></div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <div class="max-w" style="padding-block:24px">
    <!-- HEATMAP SECTION -->
    <div class="section-head mb-12">
      <div>
        <p class="eyebrow">S&amp;P500 · Heat Map · Live</p>
        <h2 class="section-title" style="font-size:20px">Mapa de calor · Tokens mineros</h2>
      </div>
      <div class="view-tabs">
        <button class="view-tab ${_mapView==='heatmap'?'active':''}" data-action="map-tab" data-tab="heatmap">🔥 Calor</button>
        <button class="view-tab ${_mapView==='table'?'active':''}" data-action="map-tab" data-tab="table">📋 Tabla</button>
      </div>
    </div>
    <div id="heatmap-section" class="mb-32">
      ${_mapView === 'heatmap' ? renderHeatmapHTML() : renderTableView()}
    </div>

    <!-- MAP + PROJECTS -->
    <div class="section-head mb-12">
      <div>
        <p class="eyebrow">Geografía · Mapa interactivo</p>
        <h2 class="section-title" style="font-size:20px">Proyectos en Chile</h2>
      </div>
    </div>
    <div class="region-filter-bar">
      ${[
        { k:'all', cls:'all', label:'Todas las regiones' },
        { k:'atacama', cls:'atacama', label:'🟠 Atacama' },
        { k:'coquimbo', cls:'coquimbo', label:'🔵 Coquimbo' },
        { k:'valpo', cls:'valpo', label:'🟢 Valparaíso' },
      ].map(r => `<button class="region-btn ${r.cls} ${_mapRegionFilter===r.k?'active':''}"
        data-action="region-filter" data-region="${r.k}">${r.label}</button>`).join('')}
    </div>

    <div class="map-page-layout">
      <!-- LEFT: Chile map -->
      <div class="chile-map-panel">
        <div class="card" style="padding:20px 16px" id="chile-map-card">
          ${chileMapSVG(_activeMapProject)}
          <div class="map-legend">
            <div class="legend-item"><div class="legend-dot" style="background:#FF7C45"></div><span style="font-size:11px">Atacama · 1 proyecto · Litio</span></div>
            <div class="legend-item"><div class="legend-dot" style="background:#6B5CFF"></div><span style="font-size:11px">Coquimbo · 6 proyectos · Cobre</span></div>
            <div class="legend-item"><div class="legend-dot" style="background:#00D4AA"></div><span style="font-size:11px">Valparaíso · 3 proyectos · Cobre/Oro</span></div>
          </div>
          <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--border)">
            <div style="font-size:9px;text-transform:uppercase;letter-spacing:.08em;color:var(--muted2);margin-bottom:8px">Seleccionado</div>
            <div id="map-selected-info" style="font-size:12px;color:var(--muted)">
              Clic en un marcador para ver detalles
            </div>
          </div>
        </div>
      </div>

      <!-- RIGHT: Project cards -->
      <div>
        <div class="project-panel-grid" id="project-panel-grid">
          ${filtered.map(mp => projectCard(mp.id, mp.id === _activeMapProject)).join('')}
        </div>
      </div>
    </div>
  </div>
  <div class="map-tooltip hidden" id="mapTooltip"></div>`;

  updateTerminalBar();
  attachMapListeners();
}

function projectCard(id, active = false) {
  const p     = PROJECTS[id];
  const ps    = PRICE_STATE[id] || {};
  const chg   = ps.change24h || 0;
  const price = ps.price || p.basePrice;
  const isUp  = chg >= 0;
  const sells = state.sells.filter(l => l.projectId === id).length;
  const aucs  = state.auctions.filter(a => a.projectId === id && a.endsAt > Date.now()).length;
  const lo    = ps.low24h  || price * 0.97;
  const hi    = ps.high24h || price * 1.03;
  const rng   = hi - lo || 1;
  const barPct = Math.min(100, Math.max(5, ((price - lo) / rng) * 100)).toFixed(0);
  return `<div class="proj-card ${active ? 'active' : ''}" id="pcard-${id}"
               data-action="select-map-project" data-id="${id}">
    <div class="proj-card-top">
      <div>
        <div class="proj-sym">${p.symbol}</div>
        <div class="proj-name">${p.name}</div>
        <div style="font-size:10px;color:var(--muted2);margin-top:2px">${p.icon} ${p.mineral} · ${p.region}</div>
      </div>
      <div style="text-align:right">
        <div style="font-family:monospace;font-size:15px;font-weight:700">${price.toFixed(3)}</div>
        <div class="${isUp ? 'text-success' : 'text-danger'}" style="font-size:11px;font-weight:700">
          ${isUp ? '▲' : '▼'} ${Math.abs(chg).toFixed(2)}%
        </div>
      </div>
    </div>
    <div style="padding:0 16px 6px">${sparklineSVG(ps.history || [], 240, 38)}</div>
    <div class="proj-card-body">
      <div class="proj-metric-row">
        <div class="proj-metric"><div class="proj-metric-label">Vol. 24h</div><div class="proj-metric-val" style="color:var(--accent)">${((ps.volume||0)/1000).toFixed(0)}K</div></div>
        <div class="proj-metric"><div class="proj-metric-label">Órdenes</div><div class="proj-metric-val">${sells}</div></div>
        <div class="proj-metric"><div class="proj-metric-label">Subastas</div><div class="proj-metric-val">${aucs}</div></div>
        <div class="proj-metric"><div class="proj-metric-label">Yield</div><div class="proj-metric-val" style="color:var(--success)">${p.yield}%</div></div>
      </div>
    </div>
    <div class="proj-bar-wrap">
      <div class="proj-bar-label">
        <span>Mín ${lo.toFixed(3)}</span><span>Máx ${hi.toFixed(3)}</span>
      </div>
      <div class="proj-bar"><div class="proj-bar-fill" style="width:${barPct}%"></div></div>
    </div>
    <div style="padding:10px 16px;border-top:1px solid var(--border);display:flex;gap:8px">
      <button class="btn btn-primary btn-sm" style="flex:1;font-size:11px"
        data-action="goto-market-symbol" data-sym="${p.symbol}">Comprar</button>
      <button class="btn btn-market btn-sm" style="flex:1;font-size:11px"
        data-action="goto-auction-symbol" data-sym="${p.symbol}">Subastar</button>
    </div>
  </div>`;
}

function renderTableView() {
  const rows = Object.entries(PROJECTS).map(([id, p]) => {
    const ps    = PRICE_STATE[id] || {};
    const chg   = ps.change24h || 0;
    const price = ps.price || p.basePrice;
    const isUp  = chg >= 0;
    return `<tr style="cursor:pointer;border-bottom:1px solid var(--border);transition:background .15s"
                data-action="select-map-project" data-id="${id}"
                onmouseover="this.style.background='var(--surface)'"
                onmouseout="this.style.background=''">
      <td style="padding:10px 14px;font-weight:900;color:var(--primary);letter-spacing:.04em">${p.symbol}</td>
      <td style="padding:10px 14px;font-size:13px">${p.name}</td>
      <td style="padding:10px 14px;color:var(--muted);font-size:12px">${p.icon} ${p.mineral}</td>
      <td style="padding:10px 14px;font-family:monospace;font-weight:700">${price.toFixed(3)} NC</td>
      <td style="padding:10px 14px">
        <span style="font-weight:700;color:${isUp ? 'var(--success)' : 'var(--danger)'}">
          ${isUp ? '▲' : '▼'} ${Math.abs(chg).toFixed(2)}%
        </span>
      </td>
      <td style="padding:10px 14px;color:var(--muted);font-size:12px">${((ps.volume||0)/1000).toFixed(0)}K NC</td>
      <td style="padding:10px 14px;color:var(--success);font-weight:700">${p.yield}%</td>
      <td style="padding:10px 14px;width:100px">${sparklineSVG(ps.history||[], 90, 26)}</td>
    </tr>`;
  }).join('');
  return `<div style="overflow-x:auto;border:1px solid var(--border);border-radius:var(--r-lg)">
    <table style="width:100%;border-collapse:collapse">
      <thead>
        <tr style="background:var(--surface)">
          ${['Símbolo','Proyecto','Mineral','Precio NC','Var. 24h','Vol. 24h','Yield','Gráfico']
            .map(h=>`<th style="padding:8px 14px;text-align:left;font-size:10px;text-transform:uppercase;letter-spacing:.08em;color:var(--muted2);font-weight:700;border-bottom:1px solid var(--border)">${h}</th>`)
            .join('')}
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  </div>`;
}

function attachMapListeners() {
  const tooltip = document.getElementById('mapTooltip');

  document.querySelectorAll('.map-pin-group').forEach(g => {
    const pid = g.dataset.mapProject;
    const p   = PROJECTS[pid];

    g.addEventListener('mouseenter', e => {
      if (!tooltip) return;
      const ps  = PRICE_STATE[pid] || {};
      const chg = ps.change24h || 0;
      tooltip.innerHTML = `
        <div class="map-tt-sym">${p.symbol}</div>
        <div class="map-tt-name">${p.name}</div>
        <div class="map-tt-row"><span>${p.mineral}</span><span style="color:var(--muted)">${p.region}</span></div>
        <div class="map-tt-row"><span>Precio</span><span class="map-tt-val">${(ps.price||p.basePrice).toFixed(3)} NC</span></div>
        <div class="map-tt-row"><span>Var. 24h</span><span class="map-tt-chg ${chg>=0?'up':'down'}">${chg>=0?'+':''}${chg.toFixed(2)}%</span></div>
        <div class="map-tt-row"><span>Yield</span><span class="map-tt-val" style="color:var(--success)">${p.yield}%</span></div>`;
      tooltip.classList.remove('hidden');
    });
    g.addEventListener('mousemove', e => {
      if (!tooltip) return;
      tooltip.style.left = (e.clientX + 14) + 'px';
      tooltip.style.top  = (e.clientY - 10) + 'px';
    });
    g.addEventListener('mouseleave', () => { if (tooltip) tooltip.classList.add('hidden'); });
    g.addEventListener('click', () => {
      if (tooltip) tooltip.classList.add('hidden');
      _activeMapProject = pid;
      document.querySelectorAll('.proj-card').forEach(c => c.classList.remove('active'));
      const card = document.getElementById('pcard-' + pid);
      if (card) { card.classList.add('active'); card.scrollIntoView({ behavior:'smooth', block:'nearest' }); }
      const info = document.getElementById('map-selected-info');
      const ps   = PRICE_STATE[pid] || {};
      const chg  = ps.change24h || 0;
      if (info) info.innerHTML = `<strong style="color:var(--ink)">${p.symbol} — ${p.name}</strong><br>
        <span style="font-family:monospace">${(ps.price||p.basePrice).toFixed(3)} NC</span>
        <span style="margin-left:8px;font-size:11px;color:${chg>=0?'var(--success)':'var(--danger)'}">${chg>=0?'+':''}${chg.toFixed(2)}%</span>`;
      document.querySelectorAll('.map-pin-dot').forEach(d => d.setAttribute('r', '4.5'));
      const dot = g.querySelector('.map-pin-dot');
      if (dot) dot.setAttribute('r', '7');
    });
  });

  ['atacama','coquimbo','valpo'].forEach(r => {
    document.getElementById('rgn-' + r)?.addEventListener('click', () => {
      _mapRegionFilter = r;
      renderMapPage();
    });
  });
}

/* ── INITIAL SELL ORDERS (precio fijo) ───────────────────── */
const INITIAL_SELL_ORDERS = [
  { id:'sell-001', type:'sell', projectId:'andacollo-aurora',   seller:'did:neuron:0x4a2f...b81c', qty:8500,  price:1.20, createdAt: Date.now() - 2*3600000 },
  { id:'sell-002', type:'sell', projectId:'cabildo-las-palmas', seller:'did:neuron:0x9d1a...c44e', qty:12000, price:1.38, createdAt: Date.now() - 5*3600000 },
  { id:'sell-003', type:'sell', projectId:'los-vilos-ferro',    seller:'did:neuron:0x1c8b...f22e', qty:9800,  price:0.96, createdAt: Date.now() - 1*3600000 },
  { id:'sell-004', type:'sell', projectId:'salamanca-plata',    seller:'did:neuron:0x6a4d...8b11', qty:3400,  price:0.89, createdAt: Date.now() - 7*3600000 },
  { id:'sell-005', type:'sell', projectId:'ovalle-manganeso',   seller:'did:neuron:0x3e9f...c71b', qty:7100,  price:0.80, createdAt: Date.now() - 3*3600000 },
  { id:'sell-006', type:'sell', projectId:'cordon-los-andes',   seller:'did:neuron:0x2b7c...a93d', qty:6200,  price:1.24, createdAt: Date.now() - 4*3600000 },
  { id:'sell-007', type:'sell', projectId:'panulcillo-norte',   seller:'did:neuron:0x7f3e...d55a', qty:5000,  price:0.85, createdAt: Date.now() - 6*3600000 },
];

/* ── INITIAL AUCTIONS ────────────────────────────────────── */
const INITIAL_AUCTIONS = [
  { id:'auc-001', type:'auction', projectId:'andacollo-aurora',   seller:'did:neuron:0x4a2f...b81c', qty:8500,  minBid:1.18, currentBid:1.21, bidCount:7,  endsAt: Date.now() + 3*24*3600000,   bids:[] },
  { id:'auc-002', type:'auction', projectId:'cabildo-las-palmas', seller:'did:neuron:0x9d1a...c44e', qty:12000, minBid:1.34, currentBid:1.37, bidCount:12, endsAt: Date.now() + 1.5*24*3600000, bids:[] },
  { id:'auc-003', type:'auction', projectId:'cordon-los-andes',   seller:'did:neuron:0x2b7c...a93d', qty:6200,  minBid:1.18, currentBid:1.22, bidCount:4,  endsAt: Date.now() + 5*24*3600000,   bids:[] },
  { id:'auc-004', type:'auction', projectId:'panulcillo-norte',   seller:'did:neuron:0x7f3e...d55a', qty:5000,  minBid:0.81, currentBid:0.83, bidCount:3,  endsAt: Date.now() + 2*24*3600000,   bids:[] },
  { id:'auc-005', type:'auction', projectId:'los-vilos-ferro',    seller:'did:neuron:0x1c8b...f22e', qty:9800,  minBid:0.93, currentBid:0.96, bidCount:9,  endsAt: Date.now() + 4*24*3600000,   bids:[] },
  { id:'auc-006', type:'auction', projectId:'salamanca-plata',    seller:'did:neuron:0x6a4d...8b11', qty:3400,  minBid:0.87, currentBid:0.89, bidCount:2,  endsAt: Date.now() + 6*24*3600000,   bids:[] },
  { id:'auc-007', type:'auction', projectId:'ovalle-manganeso',   seller:'did:neuron:0x3e9f...c71b', qty:7100,  minBid:0.77, currentBid:0.80, bidCount:5,  endsAt: Date.now() + 2.5*24*3600000, bids:[] },
];

/* ── STATE ───────────────────────────────────────────────── */
const state = {
  user:     null,
  sells:    structuredClone(INITIAL_SELL_ORDERS),
  auctions: structuredClone(INITIAL_AUCTIONS),
  filters:  { q: '', project: 'all', type: 'all' },
};

function save() {
  try { localStorage.setItem('nmkt_v1', JSON.stringify({ user: state.user, sells: state.sells, auctions: state.auctions })); }
  catch { /* quota */ }
}

function loadSaved() {
  try {
    const raw = localStorage.getItem('nmkt_v1');
    if (!raw) return;
    const d = JSON.parse(raw);
    if (d.user)     state.user     = d.user;
    if (d.sells)    state.sells    = d.sells;
    if (d.auctions) state.auctions = d.auctions;
  } catch { /* corrupt */ }
}

/* ── FORMATTING ──────────────────────────────────────────── */
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

const fmtUSD = v => new Intl.NumberFormat('en-US', { style:'currency', currency:'USD', maximumFractionDigits:0 }).format(v);
const fmtNC  = v => `${new Intl.NumberFormat('en-US', { minimumFractionDigits:2, maximumFractionDigits:2 }).format(v)} NC`;
const fmtCLP = v => `$ ${new Intl.NumberFormat('es-CL', { maximumFractionDigits:0 }).format(v)} CLP`;
const fmtPct = v => `${v.toFixed(2)}%`;
const fmtDate= d => new Date(d).toLocaleDateString('es-CL', { day:'2-digit', month:'short', year:'numeric' });

function timeLeft(ms) {
  const diff = ms - Date.now();
  if (diff <= 0) return 'Finalizada';
  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  if (d > 0) return `${d}d ${h}h restantes`;
  if (h > 0) return `${h}h ${m}m restantes`;
  return `${m}m restantes`;
}

function generateNeuroId() {
  const hex = () => Math.floor(Math.random()*65535).toString(16).padStart(4,'0');
  return `did:neuron:${hex()}${hex()}:${hex()}-${hex()}-${hex()}`;
}
function generateTxId() {
  return '0x' + [...Array(16)].map(()=>Math.floor(Math.random()*16).toString(16)).join('');
}
function debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(()=>fn(...a), ms); }; }

/* ── COMMISSION CALC ─────────────────────────────────────── */
function calcCommission(total) {
  const marketFee = total * MARKET_FEE_PCT;
  const escrowFee = total * ESCROW_FEE_PCT;
  const totalFee  = marketFee + escrowFee;
  const sellerNet = total - totalFee;
  return { marketFee, escrowFee, totalFee, sellerNet, total };
}

/* ── ROUTER ──────────────────────────────────────────────── */
const routes = {
  '/':              () => renderLanding(),
  '/map':           () => renderMapPage(),
  '/market':        () => renderMarket(),
  '/auctions':      () => renderAuctions(),
  '/wallet':        () => renderWallet(),
  '/dashboard':     () => renderDashboard(),
  '/auth/login':    () => renderLogin(),
  '/auth/register': () => renderRegister(),
};

function navigate(path) { window.location.hash = '#' + path; }

function router() {
  const hash = window.location.hash.slice(1) || '/';
  let matched = routes[hash] || routes['/'];
  for (const [pat, fn] of Object.entries(routes)) {
    if (hash === pat || hash.startsWith(pat + '/')) { matched = fn; break; }
  }
  const root = $('#root');
  root.innerHTML = '';
  root.className = 'fade-in';
  matched();
  updateNavbar();
  highlightNavLinks();
  root.scrollIntoView({ behavior: 'instant' });
}

function highlightNavLinks() {
  const hash = window.location.hash.slice(1) || '/';
  $$('.nav-link').forEach(a => {
    const href = a.getAttribute('data-link') || a.getAttribute('href')?.slice(1);
    a.classList.toggle('active', href && hash.startsWith(href) && href !== '/');
  });
}

/* ── NAVBAR ──────────────────────────────────────────────── */
function updateNavbar() {
  const actions  = $('#navActions');
  const mobileAct = $('#mobileActions');
  if (!actions) return;
  if (state.user) {
    const nc = state.user.wallet?.nc ?? 0;
    actions.innerHTML = `
      <button class="nc-badge" data-action="goto-wallet">
        <span class="nc-dot"></span>
        ${fmtNC(nc)}
      </button>
      <button class="btn btn-ghost btn-sm" data-action="goto-dashboard">👤 ${state.user.name.split(' ')[0]}</button>
      <button class="btn btn-outline btn-sm" data-action="logout">Salir</button>`;
    if (mobileAct) mobileAct.innerHTML = `
      <div style="font-size:13px;color:var(--muted);padding:8px 0">
        ${state.user.name} · <strong class="text-accent">${fmtNC(nc)}</strong>
      </div>
      <button class="btn btn-outline btn-sm btn-block" data-action="logout" style="margin-top:8px">Cerrar sesión</button>`;
  } else {
    actions.innerHTML = `
      <a href="#/auth/login" class="btn btn-ghost btn-sm" data-link="/auth/login">Ingresar</a>
      <a href="#/auth/register" class="btn btn-primary btn-sm" data-link="/auth/register">Crear Neuro ID</a>`;
    if (mobileAct) mobileAct.innerHTML = `
      <a href="#/auth/login"    class="btn btn-outline btn-sm btn-block" style="margin-top:4px">Ingresar</a>
      <a href="#/auth/register" class="btn btn-primary btn-sm btn-block" style="margin-top:8px">Crear Neuro ID</a>`;
  }
}

/* ── TOAST ───────────────────────────────────────────────── */
function toast(title, msg = '', type = 'success') {
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.innerHTML = `
    <span class="toast-icon"></span>
    <div class="toast-body">
      <div class="toast-title">${title}</div>
      ${msg ? `<div class="toast-msg">${msg}</div>` : ''}
    </div>`;
  $('#toasts').appendChild(t);
  setTimeout(() => t.remove(), 4200);
}

/* ── MODAL ───────────────────────────────────────────────── */
function showModal(html) {
  $('#modalContent').innerHTML = html;
  $('#modalOverlay').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}
function closeModal() {
  $('#modalOverlay').classList.add('hidden');
  $('#modalContent').innerHTML = '';
  document.body.style.overflow = '';
}

/* ── AUTH GUARD ──────────────────────────────────────────── */
function requireAuth(cb) {
  if (!state.user) { navigate('/auth/login'); return false; }
  cb(); return true;
}

/* ── LANDING PAGE ────────────────────────────────────────── */
function renderLanding() {
  const liveSells    = state.sells.length;
  const liveAuctions = state.auctions.filter(a => a.endsAt > Date.now()).length;
  const volTotal     = state.sells.reduce((s,l) => s + l.qty * l.price, 0)
                     + state.auctions.reduce((s,a) => s + a.qty * a.currentBid, 0);
  const allPrices    = [
    ...state.sells.map(l => l.price),
    ...state.auctions.map(a => a.currentBid),
  ];
  const avgPrice = allPrices.length ? (allPrices.reduce((a,b)=>a+b,0)/allPrices.length).toFixed(3) : '—';

  $('#root').innerHTML = `
  <!-- HERO -->
  <div class="hero-wrap">
    <div class="hero-glow"></div>
    <div class="max-w">
      <div class="page-hero hero-content">
        <div class="hero-copy slide-up">
          <p class="eyebrow">🏪 Mercado Secundario · Neuron Platform · IEEE P1451.99</p>
          <h1 class="page-title">
            Compra y vende<br>
            <span class="grad">tokens mineros</span><br>
            entre inversores.
          </h1>
          <p class="page-subtitle">
            Mercado P2P donde los titulares de neuroID transan sus tokens mineros.
            Precio fijo o subasta. Liquidez garantizada con NEUROCOIN Stablecoin.
          </p>
          <div class="hero-actions">
            <a href="#/market"    class="btn btn-primary btn-lg" data-link="/market">Explorar mercado</a>
            <a href="#/auctions"  class="btn btn-outline btn-lg" data-link="/auctions">Ver subastas</a>
          </div>
          <div style="margin-top:20px;padding:12px 16px;background:var(--panel);border:1px solid var(--border2);border-radius:var(--r-lg);font-size:12px;color:var(--muted)">
            <strong style="color:var(--ink)">Comisiones por transacción:</strong>
            <span style="color:var(--market);margin-left:8px">0.9% → NEUROMARKET</span>
            <span style="color:var(--accent);margin-left:8px">0.5% → Banco Escrow</span>
            <span style="color:var(--muted2);margin-left:8px">Total: 1.4%</span>
          </div>
        </div>
        <aside class="market-pulse">
          <div class="pulse-item">
            <div class="pulse-label">Volumen disponible</div>
            <div class="pulse-value grad">${fmtUSD(volTotal)}</div>
            <div class="pulse-change">▲ 6.8% esta semana</div>
          </div>
          <div class="pulse-item">
            <div class="pulse-label">Órdenes de venta</div>
            <div class="pulse-value">${liveSells}</div>
          </div>
          <div class="pulse-item">
            <div class="pulse-label">Subastas activas</div>
            <div class="pulse-value">${liveAuctions}</div>
          </div>
          <div class="pulse-item">
            <div class="pulse-label">Precio promedio</div>
            <div class="pulse-value grad">${avgPrice} NC</div>
          </div>
        </aside>
      </div>
    </div>
  </div>

  <!-- HOW IT WORKS -->
  <div class="section" style="background:var(--surface)">
    <div class="max-w">
      <div class="section-head mb-24">
        <div>
          <p class="eyebrow">Proceso</p>
          <h2 class="section-title">¿Cómo funciona NEUROMARKET?</h2>
          <p class="section-sub">Del registro a tu primera transacción en 4 pasos.</p>
        </div>
      </div>
      <div class="steps-row">
        ${[
          { n:'01', icon:'🪪', t:'Crea tu Neuro ID', d:'Registro con identidad digital W3C DID. Tu wallet NEUROCOIN se activa con 50 NC de bienvenida.' },
          { n:'02', icon:'💳', t:'Carga tu wallet', d:'Transfiere CLP o USD. Conversión automática a NEUROCOIN (1 NC = 1 USD ≈ 900 CLP). Procesado por NeuroPay.' },
          { n:'03', icon:'🏪', t:'Compra tokens', d:'Elige una orden de venta a precio fijo o participa en subasta. Paga con saldo NC en tu wallet.' },
          { n:'04', icon:'📤', t:'Vende tus tokens', d:'Lista tus tokens a precio fijo o crea una subasta. Comisión 1.4% distribuida entre mercado y escrow.' },
        ].map(s => `
          <div class="step-card">
            <div class="step-num">PASO ${s.n}</div>
            <div class="step-icon">${s.icon}</div>
            <div class="step-title">${s.t}</div>
            <div class="step-desc">${s.d}</div>
          </div>`).join('')}
      </div>
    </div>
  </div>

  <!-- COMMISSION INFO -->
  <div class="section">
    <div class="max-w">
      <div class="section-head mb-24">
        <div>
          <p class="eyebrow">Estructura de comisiones</p>
          <h2 class="section-title">Transparencia total por cada transacción</h2>
          <p class="section-sub">Cada compra/venta genera comisiones automáticas distribuidas on-chain.</p>
        </div>
      </div>
      <div class="features-grid">
        <div class="feature-card">
          <div class="feature-icon">🏪</div>
          <div class="feature-title" style="color:var(--market)">NEUROMARKET — 0.9%</div>
          <div class="feature-desc">Comisión del mercado secundario depositada automáticamente en la wallet del dueño de la plataforma: <code style="color:var(--accent);font-size:11px">${MARKET_OWNER_WALLET.slice(0,28)}…</code></div>
        </div>
        <div class="feature-card">
          <div class="feature-icon">🏦</div>
          <div class="feature-title" style="color:var(--accent)">Banco Escrow — 0.5%</div>
          <div class="feature-desc">Comisión de custodia depositada en la wallet del banco escrow asociado: <code style="color:var(--accent);font-size:11px">${ESCROW_WALLET.slice(0,28)}…</code></div>
        </div>
        <div class="feature-card">
          <div class="feature-icon">💹</div>
          <div class="feature-title" style="color:var(--success)">Vendedor — 98.6%</div>
          <div class="feature-desc">El vendedor recibe el 98.6% del valor transado. Para precio fijo y subasta por igual. Acreditación inmediata en wallet NEUROCOIN.</div>
        </div>
        <div class="feature-card">
          <div class="feature-icon">🔐</div>
          <div class="feature-title">Seguridad IEEE P1451.99</div>
          <div class="feature-desc">Smart contracts firmados con Ed25519. Identidades W3C DID. Ledger hash-chained inmutable. Contratos legibles por humanos.</div>
        </div>
        <div class="feature-card">
          <div class="feature-icon">⚡</div>
          <div class="feature-title">Liquidación instantánea</div>
          <div class="feature-desc">Transferencia de tokens y pago en NEUROCOIN en tiempo real. Sin intermediarios ni demoras. Órdenes de compra a precio fijo se ejecutan de inmediato.</div>
        </div>
        <div class="feature-card">
          <div class="feature-icon">📊</div>
          <div class="feature-title">Subastas inteligentes</div>
          <div class="feature-desc">El vendedor fija precio mínimo y duración. Cuando la puja más alta vence, los fondos se distribuyen automáticamente: 98.6% al vendedor, 0.9% al mercado, 0.5% al escrow.</div>
        </div>
      </div>
    </div>
  </div>

  <!-- FEATURED LISTINGS -->
  <div class="section" style="background:var(--surface)">
    <div class="max-w">
      <div class="section-head mb-24">
        <div>
          <p class="eyebrow">Listados destacados</p>
          <h2 class="section-title">Tokens disponibles ahora</h2>
          <p class="section-sub">Órdenes de venta activas con mayor volumen.</p>
        </div>
        <a href="#/market" class="btn btn-outline btn-sm">Ver todos →</a>
      </div>
      <div class="listing-grid">
        ${state.sells.slice(0,3).map(l => sellCard(l)).join('')}
      </div>
    </div>
  </div>

  <!-- CTA -->
  <div class="section">
    <div class="max-w">
      <div class="cta-block">
        <p class="eyebrow">Empieza ahora</p>
        <h2 class="page-title" style="max-width:560px;margin:0 auto 16px;font-size:clamp(26px,4vw,40px)">
          Entra al mercado<br><span class="grad">secundario de tokens</span>
        </h2>
        <p style="color:var(--muted);font-size:15px;margin-bottom:32px;max-width:480px;margin-inline:auto">
          Crea tu Neuro ID, carga tu wallet y opera en minutos. Comisión solo 1.4% por transacción.
        </p>
        <div class="hero-actions" style="justify-content:center">
          <a href="#/auth/register" class="btn btn-primary btn-lg">Crear Neuro ID gratis</a>
          <a href="#/market"        class="btn btn-outline btn-lg">Explorar mercado</a>
        </div>
        <p style="font-size:11px;color:var(--muted2);margin-top:20px">
          Monto mínimo: 50 NC · Sin comisión de registro · Comisión 1.4% solo por transacción
        </p>
      </div>
    </div>
  </div>`;
}

/* ── SELL CARD ───────────────────────────────────────────── */
function sellCard(l) {
  const p     = PROJECTS[l.projectId];
  if (!p) return '';
  const ps    = PRICE_STATE[l.projectId] || {};
  const ref   = ps.price    || p.basePrice;
  const chg   = ps.change24h || 0;
  const isUp  = chg >= 0;
  // premium: how much above/below live market price the listing is
  const prem  = (l.price - ref) / ref * 100;
  const premUp = prem >= 0;
  const total  = l.qty * l.price;

  return `
  <article class="card listing-card" id="lcard-${l.id}">
    <!-- sparkline full-width -->
    <div id="lcard-spark-${l.id}" style="padding:0;line-height:0;border-radius:var(--r-lg) var(--r-lg) 0 0;overflow:hidden;opacity:.7">
      ${sparklineSVG(ps.history || [], 400, 36)}
    </div>

    <div class="listing-card-header" style="padding-top:14px">
      <div>
        <div class="listing-name">${p.name}</div>
        <div class="listing-sub">${p.icon} ${p.mineral} · ${p.region}</div>
      </div>
      <span class="listing-symbol">🏷️ ${p.symbol}</span>
    </div>

    <!-- live price row -->
    <div style="display:flex;align-items:center;justify-content:space-between;padding:6px 20px 10px;border-bottom:1px solid var(--border)">
      <div style="display:flex;align-items:baseline;gap:6px">
        <span style="font-size:9px;text-transform:uppercase;letter-spacing:.08em;color:var(--muted2)">Precio live</span>
        <span style="font-family:monospace;font-size:15px;font-weight:800;color:var(--ink)" id="lcard-ref-${l.id}">${ref.toFixed(3)}</span>
        <span style="font-size:10px" class="live-dot" title="En vivo"></span>
      </div>
      <div style="display:flex;gap:8px;align-items:center">
        <span style="font-size:11px;font-weight:700;padding:2px 7px;border-radius:4px;background:${isUp?'rgba(34,197,94,.12)':'rgba(239,68,68,.12)'};color:${isUp?'var(--success)':'var(--danger)'}" id="lcard-chg-${l.id}">
          ${isUp ? '▲' : '▼'} ${Math.abs(chg).toFixed(2)}%
        </span>
        <span style="font-size:10px;padding:2px 7px;border-radius:4px;background:${premUp?'rgba(239,68,68,.1)':'rgba(34,197,94,.1)'};color:${premUp?'var(--danger)':'var(--success)'}" id="lcard-prem-${l.id}" title="${premUp?'Premium sobre precio live':'Descuento vs precio live'}">
          ${premUp ? '+' : ''}${prem.toFixed(2)}% ${premUp ? 'premium' : 'descuento'}
        </span>
      </div>
    </div>

    <div class="listing-tags" style="padding:10px 20px 0">
      <span class="tag tag-sell">Venta directa</span>
      <span class="tag tag-project">${p.symbol}</span>
      <span class="tag tag-mineral">${p.mineral}</span>
    </div>

    <div class="listing-metrics">
      <div class="metric-cell">
        <div class="metric-label">Precio oferta</div>
        <div class="metric-value grad">${l.price.toFixed(3)}</div>
        <div style="font-size:9px;color:var(--muted2);margin-top:2px">NC / token</div>
      </div>
      <div class="metric-cell">
        <div class="metric-label">Cantidad</div>
        <div class="metric-value">${l.qty.toLocaleString('es-CL')}</div>
        <div style="font-size:9px;color:var(--muted2);margin-top:2px">tokens</div>
      </div>
      <div class="metric-cell">
        <div class="metric-label">Total</div>
        <div class="metric-value">${fmtNC(total)}</div>
        <div style="font-size:9px;color:var(--muted2);margin-top:2px">${fmtUSD(total)}</div>
      </div>
    </div>

    <div class="card-actions">
      <button class="btn btn-primary btn-sm" style="flex:1" data-action="buy-sell" data-id="${l.id}">Comprar</button>
      <button class="btn btn-ghost btn-sm" style="font-size:11px;color:var(--muted2)" data-action="view-commission" data-id="${l.id}">
        Comisión 1.4%
      </button>
    </div>
    <div style="padding:8px 20px;border-top:1px solid var(--border);font-size:10px;color:var(--muted2)">
      Vendedor: ${l.seller.slice(0,26)}…
    </div>
  </article>`;
}

/* actualiza los precios live en tarjetas ya renderizadas */
function updateLiveCardPrices() {
  state.sells.forEach(l => {
    const ps  = PRICE_STATE[l.projectId];
    if (!ps) return;
    const chg  = ps.change24h;
    const isUp = chg >= 0;
    const prem = (l.price - ps.price) / ps.price * 100;
    const premUp = prem >= 0;

    const refEl  = document.getElementById('lcard-ref-'  + l.id);
    const chgEl  = document.getElementById('lcard-chg-'  + l.id);
    const premEl = document.getElementById('lcard-prem-' + l.id);
    const spkEl  = document.getElementById('lcard-spark-' + l.id);

    if (refEl) {
      const prev = parseFloat(refEl.textContent);
      refEl.textContent = ps.price.toFixed(3);
      if (prev !== ps.price) {
        const fc = ps.price > prev ? 'flash-up' : 'flash-down';
        refEl.classList.remove('flash-up','flash-down');
        void refEl.offsetWidth;
        refEl.classList.add(fc);
        refEl.addEventListener('animationend', () => refEl.classList.remove(fc), { once: true });
      }
    }
    if (chgEl) {
      chgEl.textContent = (isUp ? '▲ ' : '▼ ') + Math.abs(chg).toFixed(2) + '%';
      chgEl.style.color      = isUp ? 'var(--success)' : 'var(--danger)';
      chgEl.style.background = isUp ? 'rgba(34,197,94,.12)' : 'rgba(239,68,68,.12)';
    }
    if (premEl) {
      premEl.textContent      = (premUp ? '+' : '') + prem.toFixed(2) + '% ' + (premUp ? 'premium' : 'descuento');
      premEl.style.color      = premUp ? 'var(--danger)' : 'var(--success)';
      premEl.style.background = premUp ? 'rgba(239,68,68,.1)' : 'rgba(34,197,94,.1)';
    }
    if (spkEl)  spkEl.innerHTML = sparklineSVG(ps.history || [], 400, 36);
  });

  // update auction cards too
  state.auctions.forEach(a => {
    const ps  = PRICE_STATE[a.projectId];
    if (!ps) return;
    const chg  = ps.change24h;
    const isUp = chg >= 0;
    const refEl = document.getElementById('acard-ref-'  + a.id);
    const chgEl = document.getElementById('acard-chg-'  + a.id);
    const spkEl = document.getElementById('acard-spark-' + a.id);
    if (refEl)  refEl.textContent = ps.price.toFixed(3);
    if (chgEl) {
      chgEl.textContent = (isUp ? '▲ ' : '▼ ') + Math.abs(chg).toFixed(2) + '%';
      chgEl.style.color = isUp ? 'var(--success)' : 'var(--danger)';
    }
    if (spkEl)  spkEl.innerHTML = sparklineSVG(ps.history || [], 400, 36);
  });
}

/* ── AUCTION CARD ────────────────────────────────────────── */
function auctionCard(a, compact = false) {
  const p      = PROJECTS[a.projectId];
  if (!p) return '';
  const ps     = PRICE_STATE[a.projectId] || {};
  const ref    = ps.price    || p.basePrice;
  const chg    = ps.change24h || 0;
  const isUp   = chg >= 0;
  const totalNC = a.qty * a.currentBid;
  // discount vs market: positive = bid below market (good for buyer)
  const disc   = (ref - a.currentBid) / ref * 100;

  return `
  <div class="auction-card" id="acard-${a.id}">
    <!-- sparkline header -->
    <div id="acard-spark-${a.id}" style="line-height:0;border-radius:var(--r-lg) var(--r-lg) 0 0;overflow:hidden;opacity:.65">
      ${sparklineSVG(ps.history || [], 400, 34)}
    </div>

    <div class="auction-header" style="padding-top:14px">
      <div class="d-flex align-center gap-8">
        <span class="listing-symbol auction">⏱ ${p.symbol}</span>
        <div>
          <div style="font-size:14px;font-weight:700">${p.name}</div>
          <div style="font-size:11px;color:var(--muted)">${p.icon} ${p.mineral} · ${p.region}</div>
        </div>
      </div>
      <span class="chip ${a.bidCount > 5 ? 'green' : 'yellow'}">${a.bidCount} oferta${a.bidCount!==1?'s':''}</span>
    </div>

    <!-- live price row -->
    <div style="display:flex;align-items:center;justify-content:space-between;padding:6px 20px 10px;border-bottom:1px solid var(--border)">
      <div style="display:flex;align-items:baseline;gap:6px">
        <span style="font-size:9px;text-transform:uppercase;letter-spacing:.08em;color:var(--muted2)">Precio live</span>
        <span style="font-family:monospace;font-size:15px;font-weight:800;color:var(--ink)" id="acard-ref-${a.id}">${ref.toFixed(3)}</span>
        <span class="live-dot" style="margin-left:2px" title="En vivo"></span>
      </div>
      <div style="display:flex;gap:8px;align-items:center">
        <span style="font-size:11px;font-weight:700;padding:2px 7px;border-radius:4px;background:${isUp?'rgba(34,197,94,.12)':'rgba(239,68,68,.12)'};color:${isUp?'var(--success)':'var(--danger)'}" id="acard-chg-${a.id}">
          ${isUp ? '▲' : '▼'} ${Math.abs(chg).toFixed(2)}%
        </span>
        ${disc > 0
          ? `<span style="font-size:10px;padding:2px 7px;border-radius:4px;background:rgba(34,197,94,.1);color:var(--success)">−${disc.toFixed(2)}% vs market</span>`
          : `<span style="font-size:10px;padding:2px 7px;border-radius:4px;background:rgba(239,68,68,.08);color:var(--danger)">+${Math.abs(disc).toFixed(2)}% vs market</span>`}
      </div>
    </div>

    <div class="auction-body">
      <div class="auction-meta">
        <div class="auction-meta-item">
          <div class="auction-meta-label">Tokens</div>
          <div class="auction-meta-value">${a.qty.toLocaleString('es-CL')}</div>
        </div>
        <div class="auction-meta-item">
          <div class="auction-meta-label">Puja actual</div>
          <div class="auction-meta-value" style="color:var(--accent)">${a.currentBid.toFixed(3)} NC</div>
        </div>
        <div class="auction-meta-item">
          <div class="auction-meta-label">Mín. oferta</div>
          <div class="auction-meta-value">${a.minBid.toFixed(3)} NC</div>
        </div>
        <div class="auction-meta-item">
          <div class="auction-meta-label">Total est.</div>
          <div class="auction-meta-value">${fmtNC(totalNC)}</div>
        </div>
      </div>
    </div>
    <div class="auction-footer">
      <span class="time-left">⏱ ${timeLeft(a.endsAt)}</span>
      <div class="d-flex gap-8">
        <span style="font-size:10px;color:var(--muted2);align-self:center">${a.seller.slice(0,20)}…</span>
        <button class="btn btn-market btn-sm" data-action="place-bid" data-auc="${a.id}">Ofertar</button>
      </div>
    </div>
    <div style="padding:8px 20px;border-top:1px solid var(--border);font-size:10px;color:var(--muted2);display:flex;justify-content:space-between">
      <span>Comisión total: <strong style="color:var(--market)">1.4%</strong></span>
      <span>Mercado 0.9% · Escrow 0.5%</span>
    </div>
  </div>`;
}

/* ── MARKET PAGE (órdenes de venta a precio fijo) ─────────── */
function renderMarket() {
  const f = state.filters;
  let filtered = state.sells.filter(l => {
    const p = PROJECTS[l.projectId];
    if (!p) return false;
    const q = f.q.toLowerCase();
    const qMatch = !q || p.name.toLowerCase().includes(q) || p.symbol.toLowerCase().includes(q) || p.mineral.toLowerCase().includes(q);
    const pMatch = f.project === 'all' || l.projectId === f.project;
    return qMatch && pMatch;
  });

  const volTotal  = filtered.reduce((s,l) => s + l.qty * l.price, 0);
  const projects  = Object.entries(PROJECTS);

  $('#root').innerHTML = `
  <div class="max-w" style="padding-block:32px">
    <div class="section-head mb-24">
      <div>
        <p class="eyebrow">Órdenes de Venta</p>
        <h1 class="page-title" style="font-size:clamp(26px,4vw,38px)">Mercado secundario</h1>
        <p class="section-sub">Tokens a precio fijo de wallets neuroID. Ejecución inmediata.</p>
      </div>
      <button class="btn btn-primary" data-action="create-listing">+ Vender mis tokens</button>
    </div>

    <div class="stat-row mb-24">
      <div class="stat-chip"><div class="stat-chip-label">Órdenes activas</div><div class="stat-chip-value primary">${state.sells.length}</div></div>
      <div class="stat-chip"><div class="stat-chip-label">Volumen disponible</div><div class="stat-chip-value accent">${fmtUSD(state.sells.reduce((s,l)=>s+l.qty*l.price,0))}</div></div>
      <div class="stat-chip"><div class="stat-chip-label">Comisión mercado</div><div class="stat-chip-value market">0.9%</div></div>
      <div class="stat-chip"><div class="stat-chip-label">Comisión escrow</div><div class="stat-chip-value" style="color:var(--accent)">0.5%</div></div>
    </div>

    <!-- Filtros -->
    <div class="filter-bar mb-24">
      <div style="flex:3;min-width:200px">
        <div class="filter-label">Buscar</div>
        <input class="search-input" id="searchQ" type="search" placeholder="Proyecto, mineral, símbolo…" value="${f.q}" />
      </div>
      <div class="filter-group">
        <div class="filter-label">Proyecto</div>
        <select class="form-select" id="filterProject" style="background:var(--surface)">
          <option value="all">Todos</option>
          ${projects.map(([id,p])=>`<option value="${id}"${f.project===id?' selected':''}>${p.symbol} — ${p.name}</option>`).join('')}
        </select>
      </div>
      <button class="btn btn-ghost btn-sm" id="resetFilters">Limpiar</button>
    </div>

    <!-- Listados -->
    ${filtered.length === 0
      ? `<div class="empty-state">
           <div class="empty-icon">📭</div>
           <div class="empty-title">Sin órdenes de venta</div>
           <div class="empty-desc">No hay tokens disponibles con los filtros actuales.</div>
           <button class="btn btn-outline" id="resetFilters2">Limpiar filtros</button>
         </div>`
      : `<div class="listing-grid">${filtered.map(l => sellCard(l)).join('')}</div>`
    }
  </div>`;

  $('#searchQ')?.addEventListener('input', debounce(() => {
    state.filters.q = $('#searchQ')?.value ?? '';
    renderMarket(); updateNavbar();
  }, 250));
  $('#filterProject')?.addEventListener('change', e => {
    state.filters.project = e.target.value;
    renderMarket(); updateNavbar();
  });
  const resetFn = () => { state.filters = { q:'', project:'all', type:'all' }; renderMarket(); };
  $('#resetFilters')?.addEventListener('click', resetFn);
  $('#resetFilters2')?.addEventListener('click', resetFn);
}

/* ── AUCTIONS PAGE ───────────────────────────────────────── */
function renderAuctions() {
  const live = state.auctions.filter(a => a.endsAt > Date.now());
  const bids = live.map(a => [PROJECTS[a.projectId]?.symbol || '?', a.currentBid, a.qty]);
  const asks = live.map(a => [PROJECTS[a.projectId]?.symbol || '?', +(a.currentBid * 1.03).toFixed(3), Math.round(a.qty * 0.7)]);

  $('#root').innerHTML = `
  <div class="max-w" style="padding-block:32px">
    <div class="section-head mb-24">
      <div>
        <p class="eyebrow">Subastas P2P</p>
        <h1 class="page-title" style="font-size:clamp(26px,4vw,38px)">Subastas activas</h1>
        <p class="section-sub">Pujas en tiempo real. Gana la subasta con la oferta más alta. Comisión 1.4% total.</p>
      </div>
      <button class="btn btn-market" data-action="create-auction">+ Nueva subasta</button>
    </div>

    <div class="stat-row mb-24">
      <div class="stat-chip"><div class="stat-chip-label">Subastas activas</div><div class="stat-chip-value primary">${live.length}</div></div>
      <div class="stat-chip"><div class="stat-chip-label">Vol. subastado</div><div class="stat-chip-value accent">${fmtUSD(live.reduce((s,a)=>s+a.qty*a.currentBid,0))}</div></div>
      <div class="stat-chip"><div class="stat-chip-label">Total pujas</div><div class="stat-chip-value warning">${live.reduce((s,a)=>s+a.bidCount,0)}</div></div>
    </div>

    <div class="secondary-layout">
      <div>
        ${live.length === 0
          ? `<div class="empty-state">
               <div class="empty-icon">📭</div>
               <div class="empty-title">Sin subastas activas</div>
               <div class="empty-desc">Sé el primero en listar tokens en subasta.</div>
               <button class="btn btn-market" data-action="create-auction">Crear subasta</button>
             </div>`
          : live.map(a => auctionCard(a, false)).join('')}
      </div>

      <!-- ORDER BOOK -->
      <div>
        <div class="order-book">
          <div class="order-book-header">📊 Libro de órdenes</div>
          <div class="book-section-label">VENTAS (ASK)</div>
          <div class="order-rows">
            ${asks.slice(0,6).map(([sym,price,qty]) => `
              <div class="order-row">
                <strong>${sym}</strong>
                <span class="order-price-down">${price.toFixed(3)}</span>
                <div class="order-depth depth-ask" style="width:${Math.min(100,qty/500)}px"></div>
              </div>`).join('')}
          </div>
          <div class="spread-row">
            <span>Spread promedio</span><span>3.0%</span>
          </div>
          <div class="book-section-label">COMPRAS (BID)</div>
          <div class="order-rows">
            ${bids.slice(0,6).map(([sym,price,qty]) => `
              <div class="order-row">
                <strong>${sym}</strong>
                <span class="order-price-up">${price.toFixed(3)}</span>
                <div class="order-depth depth-bid" style="width:${Math.min(100,qty/500)}px"></div>
              </div>`).join('')}
          </div>
          <div style="padding:14px 18px;border-top:1px solid var(--border)">
            <button class="btn btn-ghost btn-sm btn-block" data-action="create-auction">Crear orden de venta</button>
          </div>
        </div>

        <div class="card mt-12" style="padding:16px 20px">
          <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:var(--muted);margin-bottom:12px">Distribución de comisiones</div>
          <div class="commission-box">
            <div class="commission-row">
              <span class="commission-label">🏪 NEUROMARKET (0.9%)</span>
              <span class="commission-value market-fee">→ wallet mercado</span>
            </div>
            <div class="commission-row">
              <span class="commission-label">🏦 Banco Escrow (0.5%)</span>
              <span class="commission-value escrow-fee">→ wallet escrow</span>
            </div>
            <div class="commission-row">
              <span class="commission-label" style="font-weight:700">💹 Vendedor (98.6%)</span>
              <span class="commission-value net">→ wallet vendedor</span>
            </div>
          </div>
          <div style="margin-top:10px;font-size:11px;color:var(--muted2);line-height:1.6">
            Todas las comisiones se distribuyen automáticamente en el momento del cierre de subasta o compra directa.
          </div>
        </div>
      </div>
    </div>
  </div>`;
}

/* ── WALLET PAGE ─────────────────────────────────────────── */
function renderWallet() {
  if (!state.user) { navigate('/auth/login'); return; }
  const u   = state.user;
  const txs = u.transactions || [];

  $('#root').innerHTML = `
  <div class="max-w" style="padding-block:32px">
    <div class="section-head mb-24">
      <div>
        <p class="eyebrow">Wallet</p>
        <h1 class="page-title" style="font-size:clamp(26px,4vw,38px)">Mi billetera</h1>
        <p class="section-sub">Administra tu saldo NEUROCOIN y tokens disponibles para transar.</p>
      </div>
    </div>

    <div class="wallet-layout">
      <div>
        <!-- Fiat load -->
        <div class="card mb-24">
          <div class="card-header"><strong>Cargar saldo NEUROCOIN</strong></div>
          <div class="card-body">
            <p class="fs-13 text-muted mb-16">1 NC = 1 USD ≈ 900 CLP. Procesado por NeuroPay.</p>
            <div class="grid-2 mb-16">
              <div class="form-group">
                <label class="form-label">Moneda</label>
                <select class="form-select" id="fiatCurrency">
                  <option value="USD">USD — Dólar</option>
                  <option value="CLP">CLP — Peso chileno</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Monto</label>
                <input type="number" class="form-input" id="fiatAmount" min="10" step="10" value="100" />
              </div>
            </div>
            <div class="did-box mb-16" id="fiatPreview">Recibirás: 100.00 NC</div>
            <div class="d-flex gap-8">
              <button class="btn btn-primary" data-action="load-fiat">Cargar wallet</button>
              <button class="btn btn-ghost btn-sm" data-action="show-bank-info">Datos bancarios</button>
            </div>
          </div>
        </div>

        <!-- Withdraw -->
        <div class="card mb-24">
          <div class="card-header"><strong>Retirar NEUROCOIN → fiat</strong></div>
          <div class="card-body">
            <div class="grid-2 mb-16">
              <div class="form-group">
                <label class="form-label">NC a retirar</label>
                <input type="number" class="form-input" id="withdrawNC" min="10" step="10" value="0" max="${u.wallet.nc.toFixed(2)}" />
              </div>
              <div class="form-group">
                <label class="form-label">Moneda destino</label>
                <select class="form-select" id="withdrawCurrency">
                  <option value="USD">USD</option>
                  <option value="CLP">CLP</option>
                </select>
              </div>
            </div>
            <div class="did-box mb-16" id="withdrawPreview">Recibirás: — USD</div>
            <button class="btn btn-outline" data-action="withdraw-nc">Solicitar retiro</button>
          </div>
        </div>

        <!-- Historial -->
        <div class="card">
          <div class="card-header d-flex justify-between align-center">
            <strong>Historial de transacciones</strong>
            <span class="fs-12 text-muted">${txs.length} movimientos</span>
          </div>
          <div class="card-body" style="padding:0">
            ${txs.length === 0
              ? `<div class="empty-state" style="padding:32px"><div class="empty-icon">📋</div><div class="empty-title">Sin movimientos</div></div>`
              : `<div class="tx-list">${txs.slice().reverse().map(tx => `
                  <div class="tx-item">
                    <div class="tx-icon">${tx.icon}</div>
                    <div class="tx-info">
                      <div class="tx-title">${tx.title}</div>
                      <div class="tx-date">${fmtDate(tx.date)} · <span class="td-mono" style="font-size:10px">${tx.id}</span></div>
                    </div>
                    <div class="tx-amount ${tx.amount > 0 ? 'plus' : 'minus'}">${tx.amount > 0 ? '+' : ''}${fmtNC(Math.abs(tx.amount))}</div>
                  </div>`).join('')}
               </div>`}
          </div>
        </div>
      </div>

      <!-- WALLET CARD -->
      <aside>
        <div class="wallet-card">
          <div class="wallet-header">
            <span style="font-size:14px;font-weight:700">Neuro ID Wallet</span>
            <span class="chip teal" style="background:rgba(0,212,170,.15);color:#fff;border-color:rgba(255,255,255,.2)">Activa</span>
          </div>
          <div class="wallet-id mb-16">${u.neuroId}</div>
          <div class="balance-section mb-20">
            <div class="balance-label">Saldo NEUROCOIN</div>
            <div class="balance-amount">${u.wallet.nc.toFixed(2)}<span class="currency">NC</span></div>
            <div class="balance-usd">≈ ${fmtUSD(u.wallet.nc)} USD · ${fmtCLP(u.wallet.nc * FIAT_RATES.CLP)}</div>
          </div>
          <div class="fiat-row mb-20">
            <div class="fiat-chip">
              <div class="fiat-chip-label">USD equiv.</div>
              <div class="fiat-chip-value">$${u.wallet.nc.toFixed(2)}</div>
            </div>
            <div class="fiat-chip">
              <div class="fiat-chip-label">CLP equiv.</div>
              <div class="fiat-chip-value">${(u.wallet.nc * FIAT_RATES.CLP).toLocaleString('es-CL')}</div>
            </div>
          </div>
          <div style="border-top:1px solid rgba(255,255,255,.15);padding-top:16px;font-size:11px;line-height:1.9;opacity:.8">
            <div class="d-flex justify-between"><span>Tokens en cartera</span><strong>${(u.portfolio||[]).length} activos</strong></div>
            <div class="d-flex justify-between"><span>Valor portafolio</span><strong>${fmtNC((u.portfolio||[]).reduce((s,h)=>s+h.qty*h.buyPrice,0))}</strong></div>
            <div class="d-flex justify-between"><span>DID</span><strong style="font-size:9px;font-family:monospace">${u.neuroId.slice(0,22)}…</strong></div>
          </div>
        </div>

        <div class="card mt-12" style="padding:16px 20px">
          <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:var(--muted);margin-bottom:10px">Seguridad</div>
          <div style="font-size:12px;color:var(--muted2);line-height:1.9">
            <div>🔐 Firma Ed25519 activa</div>
            <div>🌐 W3C DID verificado</div>
            <div>🔒 2FA habilitado</div>
            <div>💼 Escrow 1:1 USD (NeuroPay)</div>
            <div>📡 IEEE P1451.99 on-chain</div>
          </div>
        </div>
      </aside>
    </div>
  </div>`;

  const fiatAmt  = $('#fiatAmount');
  const fiatCurr = $('#fiatCurrency');
  const preview  = $('#fiatPreview');
  const wdNC     = $('#withdrawNC');
  const wdCurr   = $('#withdrawCurrency');
  const wdPrev   = $('#withdrawPreview');

  function updateFiatPreview() {
    const amt  = parseFloat(fiatAmt?.value) || 0;
    const curr = fiatCurr?.value || 'USD';
    const nc   = curr === 'USD' ? amt : amt / FIAT_RATES.CLP;
    if (preview) preview.textContent = `Recibirás: ${fmtNC(nc)}`;
  }
  function updateWdPreview() {
    const nc   = parseFloat(wdNC?.value) || 0;
    const curr = wdCurr?.value || 'USD';
    const out  = curr === 'USD' ? nc : nc * FIAT_RATES.CLP;
    const fmt  = curr === 'USD' ? `${fmtUSD(out)} USD` : fmtCLP(out);
    if (wdPrev) wdPrev.textContent = `Recibirás: ${fmt}`;
  }
  fiatAmt?.addEventListener('input', updateFiatPreview);
  fiatCurr?.addEventListener('change', updateFiatPreview);
  wdNC?.addEventListener('input', updateWdPreview);
  wdCurr?.addEventListener('change', updateWdPreview);
}

/* ── DASHBOARD ───────────────────────────────────────────── */
function renderDashboard() {
  if (!state.user) { navigate('/auth/login'); return; }
  const u         = state.user;
  const portfolio = u.portfolio || [];
  const totalInv  = portfolio.reduce((s,h) => s + h.qty * h.buyPrice, 0);
  const myListings   = state.sells.filter(l => l.seller === u.neuroId);
  const myAuctions   = state.auctions.filter(a => a.seller === u.neuroId && a.endsAt > Date.now());

  '#root' && ($('#root').innerHTML = `
  <div class="max-w" style="padding-block:32px">
    <div class="section-head mb-24">
      <div>
        <p class="eyebrow">Dashboard</p>
        <h1 class="page-title" style="font-size:clamp(24px,4vw,36px)">Hola, ${u.name.split(' ')[0]} 👋</h1>
        <p class="section-sub">Resumen de tu portafolio y actividad en NEUROMARKET.</p>
      </div>
      <button class="btn btn-primary" data-action="create-listing">+ Vender tokens</button>
    </div>

    <div class="stat-row mb-24">
      <div class="stat-chip"><div class="stat-chip-label">Saldo NC</div><div class="stat-chip-value accent">${u.wallet.nc.toFixed(2)}</div></div>
      <div class="stat-chip"><div class="stat-chip-label">Invertido</div><div class="stat-chip-value primary">${fmtNC(totalInv)}</div></div>
      <div class="stat-chip"><div class="stat-chip-label">Posiciones</div><div class="stat-chip-value">${portfolio.length}</div></div>
      <div class="stat-chip"><div class="stat-chip-label">Órdenes activas</div><div class="stat-chip-value warning">${myListings.length + myAuctions.length}</div></div>
    </div>

    <!-- Neuro ID -->
    <div class="card mb-24">
      <div class="card-body d-flex align-center justify-between" style="flex-wrap:wrap;gap:16px">
        <div>
          <div style="font-size:11px;color:var(--muted);text-transform:uppercase;letter-spacing:.08em;margin-bottom:6px">Tu Neuro ID</div>
          <div class="did-box" style="font-size:12px;padding:10px 14px">${u.neuroId}</div>
        </div>
        <div class="d-flex gap-8">
          <button class="btn btn-ghost btn-sm" data-action="goto-wallet">💳 Recargar</button>
          <button class="btn btn-primary btn-sm" data-action="create-listing">📤 Vender tokens</button>
          <button class="btn btn-market btn-sm" data-action="create-auction">⏱ Subastar</button>
        </div>
      </div>
    </div>

    <!-- Portfolio -->
    <div class="section-head mb-16">
      <h2 class="section-title">Mi portafolio</h2>
    </div>
    ${portfolio.length === 0
      ? `<div class="empty-state mb-24">
           <div class="empty-icon">💼</div>
           <div class="empty-title">Tu portafolio está vacío</div>
           <div class="empty-desc">Compra tokens en el mercado secundario para comenzar a invertir.</div>
           <a href="#/market" class="btn btn-primary">Ir al mercado</a>
         </div>`
      : `<div class="portfolio-grid mb-24">
           ${portfolio.map(h => {
             const p = PROJECTS[h.projectId];
             if (!p) return '';
             const current = p.basePrice;
             const pnl = (current - h.buyPrice) / h.buyPrice * 100;
             return `
             <div class="portfolio-item">
               <div class="portfolio-item-header">
                 <div>
                   <span class="listing-symbol" style="display:inline-block;font-size:10px;margin-bottom:6px">${p.symbol}</span>
                   <div style="font-size:14px;font-weight:700">${p.name}</div>
                   <div style="font-size:11px;color:var(--muted);margin-top:2px">${h.qty.toLocaleString('es-CL')} tokens · ${p.mineral}</div>
                 </div>
                 <span class="pnl ${pnl>=0?'plus':'minus'}">${pnl>=0?'+':''}${pnl.toFixed(2)}%</span>
               </div>
               <div class="d-flex justify-between fs-13">
                 <div><div class="text-muted" style="font-size:11px">Precio compra</div><strong>${fmtNC(h.buyPrice)}</strong></div>
                 <div><div class="text-muted" style="font-size:11px">Precio ref.</div><strong>${fmtNC(current)}</strong></div>
                 <div><div class="text-muted" style="font-size:11px">Valor total</div><strong>${fmtNC(h.qty * current)}</strong></div>
               </div>
               <div class="portfolio-item-footer">
                 <button class="btn btn-ghost btn-sm" style="flex:1" data-action="sell-holding" data-id="${h.projectId}">Vender</button>
                 <button class="btn btn-market btn-sm" style="flex:1" data-action="create-auction-for" data-id="${h.projectId}">Subastar</button>
               </div>
             </div>`;
           }).join('')}
         </div>`}

    <!-- Órdenes activas -->
    ${myListings.length > 0 ? `
      <div class="section-head mb-16"><h2 class="section-title">Mis órdenes de venta</h2></div>
      <div class="listing-grid mb-24">${myListings.map(l => sellCard(l)).join('')}</div>` : ''}

    ${myAuctions.length > 0 ? `
      <div class="section-head mb-16"><h2 class="section-title">Mis subastas activas</h2></div>
      ${myAuctions.map(a => auctionCard(a, false)).join('')}` : ''}
  </div>`);
}

/* ── AUTH PAGES ──────────────────────────────────────────── */
function renderLogin() {
  $('#root').innerHTML = `
  <div class="auth-wrap">
    <div class="auth-glow"></div>
    <div class="auth-card">
      <div class="auth-logo">
        <div class="brand-icon">🏪</div>
        <div>
          <div class="brand-name">NEUROMARKET</div>
          <div class="brand-sub">Mercado Secundario</div>
        </div>
      </div>
      <h2 class="auth-title">Ingresar con Neuro ID</h2>
      <p class="auth-sub">Accede a tu wallet y opera en el mercado secundario.</p>
      <form class="auth-form" id="loginForm">
        <div class="form-group">
          <label class="form-label">Correo electrónico</label>
          <input type="email" class="form-input" id="loginEmail" placeholder="tu@correo.com" required />
        </div>
        <div class="form-group">
          <label class="form-label">Contraseña</label>
          <input type="password" class="form-input" id="loginPwd" placeholder="••••••••" required />
        </div>
        <button type="submit" class="btn btn-primary btn-block btn-lg">Ingresar</button>
      </form>
      <div class="auth-divider"><span>o</span></div>
      <div class="auth-footer">
        ¿No tienes cuenta? <a href="#/auth/register" data-link="/auth/register">Crear Neuro ID gratis</a>
      </div>
      <div class="auth-footer" style="margin-top:8px">
        <span style="font-size:11px;color:var(--muted2)">Demo: cualquier email y contraseña (mín. 6 car.)</span>
      </div>
    </div>
  </div>`;

  $('#loginForm').addEventListener('submit', e => {
    e.preventDefault();
    const email = $('#loginEmail').value.trim();
    const pwd   = $('#loginPwd').value;
    if (!email || pwd.length < 6) { toast('Error', 'Email y contraseña requeridos.', 'error'); return; }
    const existing = getStoredUsers().find(u => u.email === email);
    if (!existing) { toast('Usuario no encontrado', 'Verifica tu email o crea una cuenta.', 'error'); return; }
    if (existing.pwd !== btoa(pwd)) { toast('Contraseña incorrecta', '', 'error'); return; }
    state.user = { ...existing };
    delete state.user.pwd;
    save();
    toast('¡Bienvenido!', `Hola ${state.user.name.split(' ')[0]} 🏪`, 'success');
    navigate('/dashboard');
  });
}

function renderRegister() {
  $('#root').innerHTML = `
  <div class="auth-wrap">
    <div class="auth-glow"></div>
    <div class="auth-card">
      <div class="auth-logo">
        <div class="brand-icon">🏪</div>
        <div>
          <div class="brand-name">NEUROMARKET</div>
          <div class="brand-sub">Mercado Secundario</div>
        </div>
      </div>
      <h2 class="auth-title">Crear Neuro ID</h2>
      <p class="auth-sub">Tu identidad digital para operar en el mercado secundario de tokens mineros.</p>
      <form class="auth-form" id="registerForm">
        <div class="grid-2">
          <div class="form-group">
            <label class="form-label">Nombre</label>
            <input type="text" class="form-input" id="regName" placeholder="Tu nombre" required />
          </div>
          <div class="form-group">
            <label class="form-label">Apellido</label>
            <input type="text" class="form-input" id="regLastname" placeholder="Tu apellido" required />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Correo electrónico</label>
          <input type="email" class="form-input" id="regEmail" placeholder="tu@correo.com" required />
        </div>
        <div class="form-group">
          <label class="form-label">RUT (opcional)</label>
          <input type="text" class="form-input" id="regRut" placeholder="12.345.678-9" />
          <span class="form-hint">Requerido para montos superiores a US$ 5,000</span>
        </div>
        <div class="form-group">
          <label class="form-label">Contraseña</label>
          <input type="password" class="form-input" id="regPwd" placeholder="Mínimo 8 caracteres" required minlength="8" />
        </div>
        <div class="form-group">
          <label class="form-label">Confirmar contraseña</label>
          <input type="password" class="form-input" id="regPwd2" placeholder="Repite la contraseña" required />
        </div>
        <label style="display:flex;align-items:flex-start;gap:10px;font-size:12px;color:var(--muted);cursor:pointer">
          <input type="checkbox" id="regTerms" required style="margin-top:2px;accent-color:var(--primary)">
          <span>Acepto los términos del mercado secundario, la política de privacidad y entiendo que los tokens mineros son activos de riesgo.</span>
        </label>
        <button type="submit" class="btn btn-primary btn-block btn-lg">Crear Neuro ID</button>
      </form>
      <div class="auth-divider"><span>Tu identidad digital</span></div>
      <div class="did-box" id="didPreview" style="font-size:11px;opacity:.6">did:neuron:generando…</div>
      <div class="auth-footer">¿Ya tienes cuenta? <a href="#/auth/login" data-link="/auth/login">Ingresar</a></div>
    </div>
  </div>`;

  const preview = $('#didPreview');
  let previewDid = generateNeuroId();
  if (preview) preview.textContent = previewDid;
  ['#regName','#regLastname','#regEmail'].forEach(sel =>
    $(sel)?.addEventListener('input', () => { previewDid = generateNeuroId(); if (preview) preview.textContent = previewDid; })
  );

  $('#registerForm').addEventListener('submit', e => {
    e.preventDefault();
    const name  = `${$('#regName').value.trim()} ${$('#regLastname').value.trim()}`;
    const email = $('#regEmail').value.trim().toLowerCase();
    const rut   = $('#regRut').value.trim();
    const pwd   = $('#regPwd').value;
    const pwd2  = $('#regPwd2').value;
    if (!name.trim() || !email || pwd.length < 8) { toast('Formulario incompleto', '', 'error'); return; }
    if (pwd !== pwd2) { toast('Las contraseñas no coinciden', '', 'error'); return; }
    if (getStoredUsers().find(u => u.email === email)) { toast('Email ya registrado', 'Intenta iniciar sesión.', 'error'); return; }

    const neuroId = previewDid;
    const newUser = {
      id: generateTxId(), name, email, rut, neuroId, pwd: btoa(pwd),
      createdAt: Date.now(),
      wallet: { nc: 50 },
      portfolio: [],
      transactions: [{ id: generateTxId(), icon:'🎁', title:'Bono bienvenida Neuro ID NEUROMARKET', amount: 50, date: Date.now() }],
    };

    const users = getStoredUsers();
    users.push(newUser);
    localStorage.setItem('nmkt_users', JSON.stringify(users));
    state.user = { ...newUser }; delete state.user.pwd;
    save();

    showModal(`
      <div style="text-align:center;padding:8px 0 16px">
        <div style="font-size:48px;margin-bottom:16px">🎉</div>
        <h3 class="modal-title" style="text-align:center">¡Neuro ID creado!</h3>
        <p style="font-size:14px;color:var(--muted);margin-bottom:20px">
          Tu identidad está activa. Se han acreditado <strong style="color:var(--accent)">50 NC</strong> de bienvenida.
        </p>
        <div class="did-box mb-16" style="font-size:11px">${neuroId}</div>
        <p style="font-size:12px;color:var(--muted2)">Guarda este DID. Es tu identidad única en NEUROMARKET.</p>
        <button class="btn btn-primary btn-block mt-20" data-action="close-modal-goto-wallet">Ir a mi wallet →</button>
      </div>`);
  });
}

/* ── USER STORAGE ────────────────────────────────────────── */
function getStoredUsers() {
  try { return JSON.parse(localStorage.getItem('nmkt_users') || '[]'); } catch { return []; }
}
function syncUserToStorage() {
  if (!state.user) return;
  const users = getStoredUsers();
  const idx = users.findIndex(u => u.id === state.user.id);
  if (idx !== -1) users[idx] = { ...users[idx], ...state.user, pwd: users[idx].pwd };
  else users.push(state.user);
  localStorage.setItem('nmkt_users', JSON.stringify(users));
}

/* ── BUY SELL ORDER ──────────────────────────────────────── */
function openBuySell(listingId) {
  if (!requireAuth(() => {})) return;
  const l = state.sells.find(x => x.id === listingId);
  if (!l) return;
  if (l.seller === state.user.neuroId) { toast('No puedes comprarte a ti mismo', '', 'warning'); return; }
  const p     = PROJECTS[l.projectId];
  const total = l.qty * l.price;
  const comm  = calcCommission(total);

  showModal(`
    <h3 class="modal-title">Comprar tokens ${p.symbol}</h3>
    <p class="modal-sub">${p.name} · ${p.mineral} · ${p.region}</p>
    <div class="modal-info">
      <div class="modal-info-item"><div class="modal-info-label">Precio/token</div><div class="modal-info-value grad">${fmtNC(l.price)}</div></div>
      <div class="modal-info-item"><div class="modal-info-label">Cantidad</div><div class="modal-info-value">${l.qty.toLocaleString('es-CL')}</div></div>
      <div class="modal-info-item"><div class="modal-info-label">Total</div><div class="modal-info-value">${fmtNC(total)}</div></div>
      <div class="modal-info-item"><div class="modal-info-label">Tu saldo NC</div><div class="modal-info-value" style="color:var(--accent)">${fmtNC(state.user.wallet.nc)}</div></div>
    </div>
    <div class="commission-box mb-16">
      <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:var(--muted);margin-bottom:10px">Distribución de la transacción</div>
      <div class="commission-row">
        <span class="commission-label">🏪 NEUROMARKET (0.9%)</span>
        <span class="commission-value market-fee">${fmtNC(comm.marketFee)}</span>
      </div>
      <div class="commission-row">
        <span class="commission-label">🏦 Banco Escrow (0.5%)</span>
        <span class="commission-value escrow-fee">${fmtNC(comm.escrowFee)}</span>
      </div>
      <div class="commission-row">
        <span class="commission-label" style="font-weight:700">💹 Vendedor (98.6%)</span>
        <span class="commission-value net">${fmtNC(comm.sellerNet)}</span>
      </div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-primary" style="flex:1" data-action="execute-buy-sell" data-id="${l.id}">Confirmar compra</button>
      <button class="btn btn-ghost" data-action="close-modal">Cancelar</button>
    </div>`);
}

function executeBuySell(listingId) {
  const l = state.sells.find(x => x.id === listingId);
  if (!l || !state.user) return;
  const p     = PROJECTS[l.projectId];
  const total = l.qty * l.price;
  const comm  = calcCommission(total);

  if (state.user.wallet.nc < total) {
    toast('Saldo insuficiente', `Necesitas ${fmtNC(total)}. Recarga tu wallet.`, 'error'); return;
  }

  state.user.wallet.nc -= total;
  const holding = (state.user.portfolio ||= []).find(h => h.projectId === l.projectId);
  if (holding) holding.qty += l.qty;
  else state.user.portfolio.push({ projectId: l.projectId, symbol: p.symbol, projectName: p.name, qty: l.qty, buyPrice: l.price });

  const tx = {
    id: generateTxId(), icon:'🏷️',
    title: `Compra ${l.qty.toLocaleString('es-CL')} tokens ${p.symbol} (secundario) · Comisión: ${fmtNC(comm.totalFee)}`,
    amount: -total, date: Date.now(),
  };
  (state.user.transactions ||= []).push(tx);

  state.sells = state.sells.filter(x => x.id !== listingId);
  syncUserToStorage(); save();
  closeModal();
  toast('¡Compra exitosa!', `${l.qty.toLocaleString('es-CL')} tokens ${p.symbol} en tu portafolio.`, 'success');
  renderMarket(); updateNavbar();
}

/* ── CREATE SELL LISTING ──────────────────────────────────── */
function openCreateListing() {
  if (!requireAuth(() => {})) return;
  const portfolio = state.user.portfolio || [];
  if (portfolio.length === 0) {
    toast('Sin tokens', 'Compra tokens en el mercado para poder vender.', 'info');
    navigate('/market'); return;
  }

  showModal(`
    <h3 class="modal-title">Crear orden de venta</h3>
    <p class="modal-sub">Vende tus tokens a precio fijo. Comisión total 1.4%.</p>
    <div class="modal-form">
      <div class="form-group">
        <label class="form-label">Token a vender</label>
        <select class="form-select" id="listToken">
          ${portfolio.map(h=>`<option value="${h.projectId}" data-price="${h.buyPrice}" data-qty="${h.qty}">${h.symbol} — ${h.projectName} (${h.qty.toLocaleString('es-CL')} disponibles)</option>`).join('')}
        </select>
      </div>
      <div class="grid-2">
        <div class="form-group">
          <label class="form-label">Cantidad</label>
          <input type="number" class="form-input" id="listQty" min="10" step="10" value="100" />
        </div>
        <div class="form-group">
          <label class="form-label">Precio (NC/token)</label>
          <input type="number" class="form-input" id="listPrice" min="0.01" step="0.001" value="1.000" />
        </div>
      </div>
      <div class="commission-box" id="listPreview">
        <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:var(--muted);margin-bottom:10px">Resumen estimado</div>
        <div class="commission-row"><span class="commission-label">Total bruto</span><span class="commission-value" id="lPrevBruto">—</span></div>
        <div class="commission-row"><span class="commission-label">🏪 NEUROMARKET (0.9%)</span><span class="commission-value market-fee" id="lPrevMkt">—</span></div>
        <div class="commission-row"><span class="commission-label">🏦 Banco Escrow (0.5%)</span><span class="commission-value escrow-fee" id="lPrevEsc">—</span></div>
        <div class="commission-row"><span class="commission-label" style="font-weight:700">💹 Recibirás</span><span class="commission-value net" id="lPrevNet">—</span></div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-primary" style="flex:1" data-action="execute-listing">Publicar orden</button>
        <button class="btn btn-ghost" data-action="close-modal">Cancelar</button>
      </div>
    </div>`);

  function updateListPreview() {
    const qty   = parseInt($('#listQty')?.value) || 0;
    const price = parseFloat($('#listPrice')?.value) || 0;
    const total = qty * price;
    const comm  = calcCommission(total);
    const el = (id, v) => { const e = $(`#${id}`); if(e) e.textContent = v; };
    el('lPrevBruto', fmtNC(total));
    el('lPrevMkt', fmtNC(comm.marketFee));
    el('lPrevEsc', fmtNC(comm.escrowFee));
    el('lPrevNet', fmtNC(comm.sellerNet));
  }
  $('#listQty')?.addEventListener('input', updateListPreview);
  $('#listPrice')?.addEventListener('input', updateListPreview);
  updateListPreview();
}

function executeListing() {
  if (!state.user) return;
  const sel   = $('#listToken');
  const pid   = sel?.value;
  const qty   = parseInt($('#listQty')?.value) || 0;
  const price = parseFloat($('#listPrice')?.value) || 0;

  const holding = (state.user.portfolio||[]).find(h => h.projectId === pid);
  if (!holding) { toast('Error', 'Token no encontrado en tu portafolio.', 'error'); return; }
  if (qty < 10 || qty > holding.qty) { toast('Cantidad inválida', `Tienes ${holding.qty} tokens disponibles.`, 'error'); return; }
  if (price <= 0) { toast('Precio inválido', '', 'error'); return; }

  holding.qty -= qty;
  if (holding.qty === 0) state.user.portfolio = (state.user.portfolio||[]).filter(h => h.projectId !== pid);

  const p   = PROJECTS[pid];
  const l   = {
    id: 'sell-' + generateTxId().slice(0,8), type: 'sell',
    projectId: pid, seller: state.user.neuroId,
    qty, price, createdAt: Date.now(),
  };
  state.sells.push(l);

  const tx = { id: generateTxId(), icon:'📤', title:`Listado ${qty} ${p.symbol} a ${fmtNC(price)}/token`, amount: 0, date: Date.now() };
  (state.user.transactions ||= []).push(tx);

  syncUserToStorage(); save();
  closeModal();
  toast('¡Orden publicada!', `${qty} tokens ${p.symbol} disponibles en el mercado.`, 'success');
  navigate('/market');
}

/* ── CREATE AUCTION ──────────────────────────────────────── */
function openCreateAuction(preselect = null) {
  if (!requireAuth(() => {})) return;
  const portfolio = state.user.portfolio || [];
  if (portfolio.length === 0) {
    toast('Sin tokens', 'Compra tokens para poder subastar.', 'info'); navigate('/market'); return;
  }

  showModal(`
    <h3 class="modal-title">Crear subasta</h3>
    <p class="modal-sub">Pujas abiertas. Comisión 1.4% al cierre.</p>
    <div class="modal-form">
      <div class="form-group">
        <label class="form-label">Token a subastar</label>
        <select class="form-select" id="aucToken">
          ${portfolio.map(h=>`<option value="${h.projectId}"${preselect===h.projectId?' selected':''}>${h.symbol} — ${h.projectName} (${h.qty.toLocaleString('es-CL')} disponibles)</option>`).join('')}
        </select>
      </div>
      <div class="grid-2">
        <div class="form-group">
          <label class="form-label">Cantidad</label>
          <input type="number" class="form-input" id="aucQty" min="10" step="10" value="100" />
        </div>
        <div class="form-group">
          <label class="form-label">Precio mínimo (NC/token)</label>
          <input type="number" class="form-input" id="aucMinBid" min="0.01" step="0.001" value="1.000" />
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Duración</label>
        <select class="form-select" id="aucDuration">
          <option value="86400000">1 día</option>
          <option value="172800000" selected>2 días</option>
          <option value="432000000">5 días</option>
          <option value="604800000">7 días</option>
        </select>
      </div>
      <div class="commission-box" id="aucPreview">
        <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:var(--muted);margin-bottom:10px">Estimado al precio mínimo</div>
        <div class="commission-row"><span class="commission-label">Total bruto</span><span class="commission-value" id="aPrevBruto">—</span></div>
        <div class="commission-row"><span class="commission-label">🏪 NEUROMARKET (0.9%)</span><span class="commission-value market-fee" id="aPrevMkt">—</span></div>
        <div class="commission-row"><span class="commission-label">🏦 Banco Escrow (0.5%)</span><span class="commission-value escrow-fee" id="aPrevEsc">—</span></div>
        <div class="commission-row"><span class="commission-label" style="font-weight:700">💹 Recibirás (mín.)</span><span class="commission-value net" id="aPrevNet">—</span></div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-market" style="flex:1" data-action="execute-auction">Publicar subasta</button>
        <button class="btn btn-ghost" data-action="close-modal">Cancelar</button>
      </div>
    </div>`);

  function updateAucPreview() {
    const qty = parseInt($('#aucQty')?.value) || 0;
    const min = parseFloat($('#aucMinBid')?.value) || 0;
    const total = qty * min;
    const comm = calcCommission(total);
    const el = (id, v) => { const e = $(`#${id}`); if(e) e.textContent = v; };
    el('aPrevBruto', fmtNC(total));
    el('aPrevMkt',   fmtNC(comm.marketFee));
    el('aPrevEsc',   fmtNC(comm.escrowFee));
    el('aPrevNet',   fmtNC(comm.sellerNet));
  }
  $('#aucQty')?.addEventListener('input', updateAucPreview);
  $('#aucMinBid')?.addEventListener('input', updateAucPreview);
  updateAucPreview();
}

function executeAuction() {
  if (!state.user) return;
  const pid  = $('#aucToken')?.value;
  const qty  = parseInt($('#aucQty')?.value) || 0;
  const min  = parseFloat($('#aucMinBid')?.value) || 0;
  const dur  = parseInt($('#aucDuration')?.value) || 172800000;

  const holding = (state.user.portfolio||[]).find(h => h.projectId === pid);
  if (!holding) { toast('Error', 'Token no encontrado.', 'error'); return; }
  if (qty < 10 || qty > holding.qty) { toast('Cantidad inválida', `Tienes ${holding.qty} tokens disponibles.`, 'error'); return; }
  if (min <= 0) { toast('Precio mínimo inválido', '', 'error'); return; }

  holding.qty -= qty;
  if (holding.qty === 0) state.user.portfolio = (state.user.portfolio||[]).filter(h => h.projectId !== pid);

  const p = PROJECTS[pid];
  const auction = {
    id: 'auc-' + generateTxId().slice(0,8), type: 'auction',
    projectId: pid, seller: state.user.neuroId,
    qty, minBid: min, currentBid: min,
    bidCount: 0, endsAt: Date.now() + dur, bids: [],
  };
  state.auctions.push(auction);

  const tx = { id: generateTxId(), icon:'⏱', title:`Subasta ${qty} ${p.symbol} desde ${fmtNC(min)}/token`, amount: 0, date: Date.now() };
  (state.user.transactions ||= []).push(tx);

  syncUserToStorage(); save();
  closeModal();
  toast('¡Subasta publicada!', `${qty} tokens ${p.symbol} en subasta.`, 'success');
  navigate('/auctions');
}

/* ── PLACE BID ───────────────────────────────────────────── */
function openBidModal(auctionId) {
  if (!requireAuth(() => {})) return;
  const a = state.auctions.find(x => x.id === auctionId);
  if (!a) return;
  if (a.seller === state.user.neuroId) { toast('No puedes ofertar en tu propia subasta', '', 'warning'); return; }
  const p       = PROJECTS[a.projectId];
  const minNext = +(a.currentBid + 0.001).toFixed(3);
  const estTotal = a.qty * minNext;
  const comm    = calcCommission(estTotal);

  showModal(`
    <h3 class="modal-title">Ofertar en subasta</h3>
    <p class="modal-sub">${p.name} (${p.symbol}) · ${a.qty.toLocaleString('es-CL')} tokens</p>
    <div class="modal-info">
      <div class="modal-info-item"><div class="modal-info-label">Oferta actual</div><div class="modal-info-value" style="color:var(--accent)">${fmtNC(a.currentBid)}</div></div>
      <div class="modal-info-item"><div class="modal-info-label">Tu saldo</div><div class="modal-info-value">${fmtNC(state.user.wallet.nc)}</div></div>
      <div class="modal-info-item"><div class="modal-info-label">Cierra</div><div class="modal-info-value">${timeLeft(a.endsAt)}</div></div>
      <div class="modal-info-item"><div class="modal-info-label">Tokens</div><div class="modal-info-value">${a.qty.toLocaleString('es-CL')}</div></div>
    </div>
    <div class="modal-form">
      <div class="form-group">
        <label class="form-label">Tu oferta (NC/token)</label>
        <input type="number" class="form-input" id="bidPrice" min="${minNext}" step="0.001" value="${minNext}" />
        <span class="form-hint">Mínimo: ${fmtNC(minNext)} por token</span>
      </div>
      <div class="form-group">
        <label class="form-label">Total a pagar (comprador paga precio íntegro)</label>
        <div class="did-box" id="bidTotal" style="font-size:15px;font-weight:700;color:var(--accent)">${fmtNC(estTotal)}</div>
      </div>
      <div class="commission-box">
        <div style="font-size:11px;color:var(--muted2);margin-bottom:6px">Distribución al vendedor:</div>
        <div class="commission-row"><span class="commission-label">🏪 Mercado (0.9%)</span><span class="commission-value market-fee" id="bidMktFee">${fmtNC(comm.marketFee)}</span></div>
        <div class="commission-row"><span class="commission-label">🏦 Escrow (0.5%)</span><span class="commission-value escrow-fee" id="bidEscFee">${fmtNC(comm.escrowFee)}</span></div>
        <div class="commission-row"><span class="commission-label">💹 Vendedor</span><span class="commission-value net" id="bidSellerNet">${fmtNC(comm.sellerNet)}</span></div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-market" style="flex:1" data-action="execute-bid" data-auc="${a.id}">Confirmar oferta</button>
        <button class="btn btn-ghost" data-action="close-modal">Cancelar</button>
      </div>
    </div>`);

  $('#bidPrice')?.addEventListener('input', e => {
    const price = parseFloat(e.target.value) || 0;
    const total = a.qty * price;
    const comm  = calcCommission(total);
    const bt    = $('#bidTotal'); if(bt) bt.textContent = fmtNC(total);
    const el = (id,v) => { const e2=$(`#${id}`); if(e2) e2.textContent=v; };
    el('bidMktFee',   fmtNC(comm.marketFee));
    el('bidEscFee',   fmtNC(comm.escrowFee));
    el('bidSellerNet',fmtNC(comm.sellerNet));
  });
}

function executeBid(auctionId) {
  const a = state.auctions.find(x => x.id === auctionId);
  if (!a || !state.user) return;
  const p     = PROJECTS[a.projectId];
  const price = parseFloat($('#bidPrice')?.value) || 0;
  const total = a.qty * price;
  const comm  = calcCommission(total);

  if (price <= a.currentBid) { toast('Oferta muy baja', `Mínimo: ${fmtNC(+(a.currentBid+0.001).toFixed(3))}`, 'error'); return; }
  if (state.user.wallet.nc < total) { toast('Saldo insuficiente', `Necesitas ${fmtNC(total)}.`, 'error'); return; }

  state.user.wallet.nc -= total;
  a.currentBid = price;
  a.bidCount  += 1;
  a.bids.push({ bidder: state.user.neuroId, price, total, at: Date.now() });

  const tx = {
    id: generateTxId(), icon:'⏱',
    title: `Oferta ganada ${a.qty} ${p.symbol} a ${fmtNC(price)}/token · Comisión: ${fmtNC(comm.totalFee)}`,
    amount: -total, date: Date.now(),
  };
  (state.user.transactions ||= []).push(tx);

  const holding = (state.user.portfolio ||= []).find(h => h.projectId === a.projectId);
  if (holding) holding.qty += a.qty;
  else state.user.portfolio.push({ projectId: a.projectId, symbol: p.symbol, projectName: p.name, qty: a.qty, buyPrice: price });

  state.auctions = state.auctions.filter(x => x.id !== auctionId);

  syncUserToStorage(); save();
  closeModal();
  toast('¡Oferta ganada!', `${a.qty} tokens ${p.symbol} en tu portafolio.`, 'success');
  renderAuctions(); updateNavbar();
}

/* ── VIEW COMMISSION (info modal) ────────────────────────── */
function openCommissionInfo(listingId) {
  const l = state.sells.find(x => x.id === listingId);
  if (!l) return;
  const p     = PROJECTS[l.projectId];
  const total = l.qty * l.price;
  const comm  = calcCommission(total);

  showModal(`
    <h3 class="modal-title">Detalle de comisiones</h3>
    <p class="modal-sub">${p.name} (${p.symbol}) · ${l.qty.toLocaleString('es-CL')} tokens</p>
    <div class="commission-box">
      <div class="commission-row"><span class="commission-label">Precio total bruto</span><span class="commission-value">${fmtNC(comm.total)}</span></div>
      <div class="commission-row">
        <span class="commission-label">🏪 NEUROMARKET (0.9%)</span>
        <span class="commission-value market-fee">${fmtNC(comm.marketFee)}</span>
      </div>
      <div class="commission-row" style="font-size:11px">
        <span style="color:var(--muted2)">→ wallet mercado</span>
        <span style="color:var(--muted2);font-family:monospace;font-size:10px">${MARKET_OWNER_WALLET.slice(0,30)}…</span>
      </div>
      <div class="commission-row">
        <span class="commission-label">🏦 Banco Escrow (0.5%)</span>
        <span class="commission-value escrow-fee">${fmtNC(comm.escrowFee)}</span>
      </div>
      <div class="commission-row" style="font-size:11px">
        <span style="color:var(--muted2)">→ wallet escrow</span>
        <span style="color:var(--muted2);font-family:monospace;font-size:10px">${ESCROW_WALLET.slice(0,30)}…</span>
      </div>
      <div class="commission-row">
        <span class="commission-label" style="font-weight:700">💹 Vendedor recibe (98.6%)</span>
        <span class="commission-value net">${fmtNC(comm.sellerNet)}</span>
      </div>
    </div>
    <p style="font-size:12px;color:var(--muted2);margin-top:14px;line-height:1.6">
      Las comisiones se distribuyen en tiempo real al momento de la transacción vía smart contracts IEEE P1451.99. Sin retención manual.
    </p>
    <button class="btn btn-ghost btn-block mt-20" data-action="close-modal">Cerrar</button>`);
}

/* ── FIAT LOAD ───────────────────────────────────────────── */
function loadFiat() {
  if (!state.user) return;
  const amt  = parseFloat($('#fiatAmount')?.value) || 0;
  const curr = $('#fiatCurrency')?.value || 'USD';
  if (amt < 10) { toast('Monto mínimo: 10 ' + curr, '', 'error'); return; }
  const nc = curr === 'USD' ? amt : amt / FIAT_RATES.CLP;

  showModal(`
    <h3 class="modal-title">Confirmar recarga</h3>
    <p class="modal-sub">Datos de pago simulados por NeuroPay</p>
    <div class="modal-info">
      <div class="modal-info-item"><div class="modal-info-label">Monto</div><div class="modal-info-value">${curr==='USD' ? fmtUSD(amt) : fmtCLP(amt)}</div></div>
      <div class="modal-info-item"><div class="modal-info-label">Recibirás</div><div class="modal-info-value" style="color:var(--accent)">${fmtNC(nc)}</div></div>
    </div>
    <div class="modal-form">
      <div class="form-group">
        <label class="form-label">Número de tarjeta (demo)</label>
        <input class="form-input" placeholder="•••• •••• •••• ••••" maxlength="19" id="cardNum" />
      </div>
      <div class="grid-2">
        <div class="form-group"><label class="form-label">Vencimiento</label><input class="form-input" placeholder="MM/AA" maxlength="5" /></div>
        <div class="form-group"><label class="form-label">CVV</label><input class="form-input" placeholder="•••" maxlength="4" type="password" /></div>
      </div>
      <p class="form-hint">Procesado por NeuroPay — NEUROCOIN Escrow. Modo demo.</p>
      <div class="modal-footer">
        <button class="btn btn-primary" style="flex:1" data-action="execute-fiat-load" data-nc="${nc}">Confirmar recarga</button>
        <button class="btn btn-ghost" data-action="close-modal">Cancelar</button>
      </div>
    </div>`);

  const inp = $('#cardNum');
  inp?.addEventListener('input', e => {
    let v = e.target.value.replace(/\D/g,'').slice(0,16);
    e.target.value = v.replace(/(.{4})/g,'$1 ').trim();
  });
}

function executeFiatLoad(nc) {
  if (!state.user) return;
  state.user.wallet.nc += nc;
  const tx = { id: generateTxId(), icon:'💳', title:`Recarga fiat (NeuroPay)`, amount: nc, date: Date.now() };
  (state.user.transactions ||= []).push(tx);
  syncUserToStorage(); save();
  closeModal();
  toast('¡Recarga exitosa!', `${fmtNC(nc)} acreditados a tu wallet.`, 'success');
  updateNavbar(); renderWallet();
}

function withdrawNC() {
  if (!state.user) return;
  const nc   = parseFloat($('#withdrawNC')?.value) || 0;
  const curr = $('#withdrawCurrency')?.value || 'USD';
  if (nc < 10)                   { toast('Monto mínimo: 10 NC', '', 'error'); return; }
  if (nc > state.user.wallet.nc) { toast('Saldo insuficiente', '', 'error');  return; }
  const out = curr === 'USD' ? nc : nc * FIAT_RATES.CLP;
  const fmt = curr === 'USD' ? fmtUSD(out) : fmtCLP(out);
  state.user.wallet.nc -= nc;
  const tx = { id: generateTxId(), icon:'🏦', title:`Retiro fiat ${fmt}`, amount: -nc, date: Date.now() };
  (state.user.transactions ||= []).push(tx);
  syncUserToStorage(); save();
  toast('Retiro solicitado', `${fmt} en camino a tu cuenta (1-2 días hábiles).`, 'info');
  updateNavbar(); renderWallet();
}

function showBankInfo() {
  showModal(`
    <h3 class="modal-title">Datos de transferencia</h3>
    <p class="modal-sub">Escrow NeuroPay. Acreditación en 1-2 horas hábiles.</p>
    <div class="modal-info" style="grid-template-columns:1fr">
      <div class="modal-info-item"><div class="modal-info-label">Banco</div><div class="modal-info-value">Banco BCI — Cta. corriente USD (Escrow NeuroPay)</div></div>
      <div class="modal-info-item"><div class="modal-info-label">Número cuenta</div><div class="modal-info-value">00-234-56789-01</div></div>
      <div class="modal-info-item"><div class="modal-info-label">RUT empresa</div><div class="modal-info-value">76.543.210-K</div></div>
      <div class="modal-info-item"><div class="modal-info-label">Referencia</div><div class="modal-info-value" style="color:var(--accent)">${state.user?.neuroId?.slice(0,22) || '—'}…</div></div>
    </div>
    <p class="fs-12 text-muted" style="margin-top:4px">Incluye tu Neuro ID como referencia para acreditación automática.</p>
    <button class="btn btn-ghost btn-block mt-20" data-action="close-modal">Cerrar</button>`);
}

function sellHolding(projectId) {
  if (!requireAuth(() => {})) return;
  openCreateListing();
  setTimeout(() => {
    const sel = $('#listToken');
    if (sel) { sel.value = projectId; sel.dispatchEvent(new Event('change')); }
  }, 60);
}

/* ── EVENT DELEGATION ────────────────────────────────────── */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-action]') || e.target.closest('[data-link]');
  if (!t) return;
  const action = t.dataset.action;
  const link   = t.dataset.link;
  if (link) { e.preventDefault(); navigate(link); return; }

  switch (action) {
    case 'buy-sell':             openBuySell(t.dataset.id); break;
    case 'execute-buy-sell':     executeBuySell(t.dataset.id); break;
    case 'view-commission':      openCommissionInfo(t.dataset.id); break;
    case 'create-listing':       openCreateListing(); break;
    case 'execute-listing':      executeListing(); break;
    case 'create-auction':       openCreateAuction(); break;
    case 'create-auction-for':   openCreateAuction(t.dataset.id); break;
    case 'execute-auction':      executeAuction(); break;
    case 'place-bid':            openBidModal(t.dataset.auc); break;
    case 'execute-bid':          executeBid(t.dataset.auc); break;
    case 'load-fiat':            loadFiat(); break;
    case 'execute-fiat-load':    executeFiatLoad(parseFloat(t.dataset.nc)); break;
    case 'withdraw-nc':          withdrawNC(); break;
    case 'show-bank-info':       showBankInfo(); break;
    case 'sell-holding':         sellHolding(t.dataset.id); break;
    case 'goto-wallet':          navigate('/wallet'); break;
    case 'goto-dashboard':       navigate('/dashboard'); break;
    case 'close-modal':          closeModal(); break;
    case 'close-modal-goto-wallet': closeModal(); navigate('/wallet'); break;

    case 'select-map-project':
      _activeMapProject = t.dataset.id;
      navigate('/map');
      break;
    case 'region-filter':
      _mapRegionFilter = t.dataset.region;
      renderMapPage(); break;
    case 'map-tab':
      _mapView = t.dataset.tab;
      renderMapPage(); break;
    case 'goto-market-symbol':
      state.filters.q = t.dataset.sym || '';
      navigate('/market'); break;
    case 'goto-auction-symbol':
      navigate('/auctions'); break;

    case 'logout':
      state.user = null; save();
      toast('Sesión cerrada', '', 'info');
      navigate('/'); break;
  }
});

document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#/"]');
  if (a) { e.preventDefault(); navigate(a.getAttribute('href').slice(1)); }
});

$('#modalClose')?.addEventListener('click', closeModal);
$('#modalOverlay')?.addEventListener('click', e => { if (e.target === e.currentTarget) closeModal(); });
$('#hamburger')?.addEventListener('click', () => {
  const m    = $('#mobileMenu');
  const open = !m.classList.contains('hidden');
  m.classList.toggle('hidden', open);
  $('#hamburger').setAttribute('aria-expanded', String(!open));
});

/* ── INIT ────────────────────────────────────────────────── */
loadSaved();
initPrices();
renderTickerTape();
startPriceSim();
window.addEventListener('hashchange', () => { closeModal(); router(); });
router();
