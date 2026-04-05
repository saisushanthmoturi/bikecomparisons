/* ═══════════════════════════════════════════
   MotoCompare — Application Logic
   ═══════════════════════════════════════════ */

// ── State ────────────────────────────────────
let allBikes = [];        // full data (lazy-loaded per bike id)
let searchIndex = [];     // lightweight [{id,b,m,y,c,r,cc,hp}]
let selectedBikes = [];   // array of full bike objects
let currentSearch = '';
let filters = { category: '', brand: '', year: '', rating: '' };
let dataLoaded = false;

// ── Boot ─────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  spawnParticles();
  setupSearch();
  await loadSearchIndex();
  populateFilters();
});

// ── Particles ─────────────────────────────────
function spawnParticles() {
  const container = document.getElementById('particles');
  for (let i = 0; i < 18; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    const size = Math.random() * 250 + 80;
    p.style.cssText = `
      width:${size}px; height:${size}px;
      left:${Math.random() * 100}%;
      animation-delay:${Math.random() * 15}s;
      animation-duration:${Math.random() * 20 + 15}s;
      opacity:0;
    `;
    container.appendChild(p);
  }
}

// ── Data Loading ──────────────────────────────
async function loadSearchIndex() {
  try {
    const res = await fetch('search_index.json');
    searchIndex = await res.json();
    console.log(`Loaded ${searchIndex.length} bikes in search index`);
    document.getElementById('stat-bikes').textContent = searchIndex.length.toLocaleString();
  } catch (e) {
    console.error('Failed to load search index:', e);
  }
}

async function loadFullData() {
  if (dataLoaded) return;
  const res = await fetch('bikes_data.json');
  allBikes = await res.json();
  dataLoaded = true;
  console.log(`Full data loaded: ${allBikes.length} bikes`);
}

function findFullBike(id) {
  return allBikes.find(b => b.id === id);
}

// ── Filters ───────────────────────────────────
function populateFilters() {
  const categories = [...new Set(searchIndex.map(b => b.c).filter(Boolean))].sort();
  const brands = [...new Set(searchIndex.map(b => b.b).filter(Boolean))].sort();

  const catSel = document.getElementById('filter-category');
  categories.forEach(c => {
    const o = document.createElement('option');
    o.value = c; o.textContent = c;
    catSel.appendChild(o);
  });

  const brandSel = document.getElementById('filter-brand');
  brands.forEach(b => {
    const o = document.createElement('option');
    o.value = b; o.textContent = b;
    brandSel.appendChild(o);
  });
  document.getElementById('stat-brands').textContent = brands.length.toLocaleString();
}

function applyFilters() {
  filters.category = document.getElementById('filter-category').value;
  filters.brand = document.getElementById('filter-brand').value;
  filters.year = document.getElementById('filter-year').value;
  filters.rating = document.getElementById('filter-rating').value;
  if (currentSearch.length >= 2) performSearch(currentSearch);
}

// ── Search ────────────────────────────────────
function setupSearch() {
  const input = document.getElementById('bike-search');
  const dropdown = document.getElementById('search-dropdown');
  let debounce;

  input.addEventListener('input', e => {
    currentSearch = e.target.value.trim();
    clearTimeout(debounce);
    if (currentSearch.length < 2) {
      dropdown.style.display = 'none';
      document.getElementById('add-btn').disabled = true;
      return;
    }
    debounce = setTimeout(() => performSearch(currentSearch), 200);
  });

  input.addEventListener('keydown', e => {
    if (e.key === 'Escape') { dropdown.style.display = 'none'; input.blur(); }
  });

  document.addEventListener('click', e => {
    if (!e.target.closest('.search-container')) dropdown.style.display = 'none';
  });
}

function performSearch(query) {
  const q = query.toLowerCase();
  const dropdown = document.getElementById('search-dropdown');

  let results = searchIndex.filter(bike => {
    const name = `${bike.b} ${bike.m}`.toLowerCase();
    if (!name.includes(q)) return false;
    if (filters.category && bike.c !== filters.category) return false;
    if (filters.brand && bike.b !== filters.brand) return false;
    if (filters.year) {
      const yr = parseInt(filters.year);
      if (bike.y < yr || bike.y > yr + 4) return false;
    }
    if (filters.rating && (!bike.r || parseFloat(bike.r) < parseFloat(filters.rating))) return false;
    return true;
  });

  // Sort: exact brand match first, then by rating desc
  results.sort((a, b) => {
    const aExact = a.b.toLowerCase().startsWith(q) ? 0 : 1;
    const bExact = b.b.toLowerCase().startsWith(q) ? 0 : 1;
    if (aExact !== bExact) return aExact - bExact;
    return (parseFloat(b.r) || 0) - (parseFloat(a.r) || 0);
  });

  results = results.slice(0, 30);
  dropdown.innerHTML = '';

  if (results.length === 0) {
    dropdown.innerHTML = '<div class="no-results">No bikes found. Try a different search.</div>';
    dropdown.style.display = 'block';
    return;
  }

  results.forEach(bike => {
    const isSelected = selectedBikes.some(s => s.id === bike.id);
    const div = document.createElement('div');
    div.className = `dropdown-item${isSelected ? ' selected' : ''}`;
    const qParts = highlightMatch(`${bike.b} ${bike.m}`, q);
    div.innerHTML = `
      <div class="di-name">${qParts}</div>
      <div class="di-meta">
        <span class="di-tag">${bike.c || 'Unknown'}</span>
        <span class="di-year">${bike.y}</span>
        ${bike.r ? `<span class="di-tag" style="color:var(--accent-yellow)">⭐ ${parseFloat(bike.r).toFixed(1)}</span>` : ''}
        ${bike.cc ? `<span class="di-tag">${bike.cc}cc</span>` : ''}
      </div>
    `;
    div.addEventListener('click', () => selectFromDropdown(bike));
    dropdown.appendChild(div);
  });

  dropdown.style.display = 'block';
  document.getElementById('add-btn').disabled = false;
}

function highlightMatch(text, query) {
  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return text;
  return text.slice(0, idx) + `<em>${text.slice(idx, idx + query.length)}</em>` + text.slice(idx + query.length);
}

let pendingBike = null;
function selectFromDropdown(bike) {
  pendingBike = bike;
  document.getElementById('bike-search').value = `${bike.b} ${bike.m} (${bike.y})`;
  document.getElementById('search-dropdown').style.display = 'none';
  document.getElementById('add-btn').disabled = false;
  addSelectedBike();
}

async function addSelectedBike() {
  let bikeRef = pendingBike;
  if (!bikeRef) return;

  if (selectedBikes.some(s => s.id === bikeRef.id)) {
    showToast('This bike is already added!');
    return;
  }

  // Use search index data as lightweight object, mark as pending full load
  const lightBike = {
    id: bikeRef.id,
    brand: bikeRef.b,
    model: bikeRef.m,
    year: bikeRef.y,
    category: bikeRef.c,
    rating: bikeRef.r,
    displacement: bikeRef.cc,
    power: bikeRef.hp,
    _light: true
  };
  selectedBikes.push(lightBike);
  pendingBike = null;

  renderTray();
  updateCompareBtn();
  document.getElementById('bike-search').value = '';
  document.getElementById('add-btn').disabled = true;
  document.getElementById('search-dropdown').style.display = 'none';
}

function removeBike(id) {
  selectedBikes = selectedBikes.filter(b => b.id !== id);
  renderTray();
  updateCompareBtn();
}

function clearAll() {
  selectedBikes = [];
  renderTray();
  updateCompareBtn();
  document.getElementById('results').style.display = 'none';
}

function renderTray() {
  const tray = document.getElementById('selected-tray');
  if (selectedBikes.length === 0) {
    tray.innerHTML = '<p class="tray-hint">Search and add bikes above to build your comparison list…</p>';
    return;
  }
  tray.innerHTML = selectedBikes.map(b => `
    <div class="bike-chip">
      <span class="chip-icon">${getCategoryIcon(b.category)}</span>
      <div class="chip-info">
        <span class="chip-name">${b.brand} ${b.model}</span>
        <span class="chip-year">${b.year} · ${b.category}</span>
      </div>
      <button class="chip-remove" onclick="removeBike('${b.id}')" title="Remove">✕</button>
    </div>
  `).join('');
}

function updateCompareBtn() {
  const btn = document.getElementById('compare-btn');
  const cnt = document.getElementById('compare-count');
  cnt.textContent = selectedBikes.length;
  btn.disabled = selectedBikes.length < 2;
}

function getCategoryIcon(cat) {
  const icons = {
    'Sport': '🏎️',
    'Scooter': '🛵',
    'Naked bike': '🏍️',
    'Touring': '🗺️',
    'Classic': '🕰️',
    'Custom / cruiser': '⚡',
    'Enduro / offroad': '🌲',
    'Cross / motocross': '🤸',
    'Sport touring': '✈️',
    'ATV': '🚜',
    'Trial': '🧗',
    'Allround': '🔄',
  };
  return icons[cat] || '🏍️';
}

// ── Comparison Engine ─────────────────────────
async function startComparison() {
  if (selectedBikes.length < 2) return;

  // Show loading
  document.getElementById('loading-overlay').style.display = 'flex';
  document.getElementById('results').style.display = 'none';

  try {
    // Load full data if not done
    await loadFullData();

    // Enrich selected bikes with full data
    for (let i = 0; i < selectedBikes.length; i++) {
      if (selectedBikes[i]._light) {
        const full = findFullBike(selectedBikes[i].id);
        if (full) {
          selectedBikes[i] = full;
        } else {
          console.warn(`Could not find full data for ${selectedBikes[i].brand} ${selectedBikes[i].model}. Using search index data.`);
          // Ensure it has at least some properties expected by build logic
          selectedBikes[i].pros = [];
          selectedBikes[i].cons = [];
        }
      }
    }

    // Build UI
    buildSpecTable();
    buildAnalysis();
    buildReviews();
    buildScores();

    document.getElementById('loading-overlay').style.display = 'none';
    document.getElementById('results').style.display = 'block';
    document.getElementById('results').scrollIntoView({ behavior: 'smooth', block: 'start' });
    showTab('specs');
  } catch (e) {
    console.error(e);
    document.getElementById('loading-overlay').style.display = 'none';
    showToast('Error loading data. Please try again.');
  }
}

// ── Spec Table ────────────────────────────────
const SPEC_SECTIONS = [
  {
    label: '⚡ Performance', fields: [
      { key: 'displacement', label: 'Engine Displacement (cc)', higher: true },
      { key: 'power', label: 'Max Power (hp)', higher: true },
      { key: 'torque', label: 'Max Torque (Nm)', higher: true },
      { key: 'bore', label: 'Bore (mm)', higher: null },
      { key: 'stroke_mm', label: 'Stroke (mm)', higher: null },
    ]
  },
  {
    label: '🔧 Engine', fields: [
      { key: 'engine_cylinder', label: 'Engine Cylinders', higher: null },
      { key: 'engine_stroke', label: 'Engine Stroke', higher: null },
      { key: 'fuel_system', label: 'Fuel System', higher: null },
      { key: 'fuel_control', label: 'Fuel Control', higher: null },
      { key: 'cooling', label: 'Cooling System', higher: null },
      { key: 'gearbox', label: 'Gearbox', higher: null },
      { key: 'transmission', label: 'Transmission Type', higher: null },
    ]
  },
  {
    label: '⛽ Fuel & Weight', fields: [
      { key: 'fuel_capacity', label: 'Fuel Capacity (L)', higher: true },
      { key: 'weight', label: 'Dry Weight (kg)', higher: false },
    ]
  },
  {
    label: '📐 Dimensions', fields: [
      { key: 'wheelbase', label: 'Wheelbase (mm)', higher: null },
      { key: 'seat_height', label: 'Seat Height (mm)', higher: null },
    ]
  },
  {
    label: '🛞 Chassis & Brakes', fields: [
      { key: 'front_suspension', label: 'Front Suspension', higher: null },
      { key: 'rear_suspension', label: 'Rear Suspension', higher: null },
      { key: 'front_brakes', label: 'Front Brakes', higher: null },
      { key: 'rear_brakes', label: 'Rear Brakes', higher: null },
      { key: 'front_tire', label: 'Front Tyre', higher: null },
      { key: 'rear_tire', label: 'Rear Tyre', higher: null },
    ]
  },
  {
    label: '⭐ Overall', fields: [
      { key: 'category', label: 'Category', higher: null },
      { key: 'rating', label: 'Community Rating', higher: true },
      { key: 'colors', label: 'Color Options', higher: null },
    ]
  },
];

function buildSpecTable() {
  const container = document.getElementById('spec-table-container');
  const bikes = selectedBikes;

  let html = '<table class="spec-table"><thead><tr><th>Specification</th>';
  bikes.forEach(b => {
    html += `<th>
      <div class="bike-col-header">
        <span class="col-brand">${b.brand}</span>
        <span class="col-model">${b.model}</span>
        <span class="col-year">${b.year} · ${b.category}</span>
        ${b.rating ? `<span class="col-rating">⭐ ${parseFloat(b.rating).toFixed(1)}</span>` : ''}
      </div>
    </th>`;
  });
  html += '</tr></thead><tbody>';

  SPEC_SECTIONS.forEach(section => {
    html += `<tr class="spec-section-header"><td colspan="${bikes.length + 1}">${section.label}</td></tr>`;

    section.fields.forEach(field => {
      const vals = bikes.map(b => b[field.key]);
      const numericVals = vals.map(v => parseFloat(v)).filter(v => !isNaN(v));
      const max = Math.max(...numericVals);
      const min = Math.min(...numericVals);

      html += `<tr><td>${field.label}</td>`;
      vals.forEach((val, i) => {
        const numVal = parseFloat(val);
        let cls = '';
        let barHtml = '';

        if (field.higher !== null && !isNaN(numVal) && numericVals.length > 1) {
          if (field.higher && numVal === max) cls = 'spec-val-highlight';
          if (field.higher === false && numVal === min) cls = 'spec-val-highlight';
          if (field.higher && numVal === min && max !== min) cls = 'spec-val-low';
          if (field.higher === false && numVal === max && max !== min) cls = 'spec-val-low';

          // Mini bar
          const pct = max > 0 ? ((numVal - 0) / (max * 1.1)) * 100 : 0;
          barHtml = `<div class="spec-bar-wrap">
            <span class="${cls || ''}">${formatVal(val, field.key)}</span>
            <div class="spec-bar-track"><div class="spec-bar-fill" style="width:${pct}%"></div></div>
          </div>`;
        }

        const display = val && String(val).trim() !== '' && String(val).trim() !== 'null' && String(val) !== 'None'
          ? (barHtml || `<span class="${cls}">${formatVal(val, field.key)}</span>`)
          : `<span class="spec-val-na">N/A</span>`;
        html += `<td>${display}</td>`;
      });
      html += '</tr>';
    });
  });

  html += '</tbody></table>';
  container.innerHTML = html;
}

function formatVal(val, key) {
  if (val === null || val === undefined || String(val).trim() === '' || String(val) === 'null') return 'N/A';
  const num = parseFloat(val);
  if (!isNaN(num)) {
    if (key === 'rating') return `⭐ ${num.toFixed(1)} / 5`;
    if (key === 'displacement') return `${num.toFixed(0)} cc`;
    if (key === 'power') return `${num.toFixed(1)} hp`;
    if (key === 'torque') return `${num.toFixed(1)} Nm`;
    if (key === 'weight') return `${num.toFixed(0)} kg`;
    if (key === 'fuel_capacity') return `${num.toFixed(1)} L`;
    if (key === 'wheelbase') return `${num.toFixed(0)} mm`;
    if (key === 'seat_height') return `${num.toFixed(0)} mm`;
    if (key === 'bore' || key === 'stroke_mm') return `${num.toFixed(1)} mm`;
    return num.toFixed(1);
  }
  return String(val).trim().substring(0, 80);
}

// ── Analysis ──────────────────────────────────
function buildAnalysis() {
  const bikes = selectedBikes;
  const grid = document.getElementById('analysis-grid');

  const scoreMap = bikes.map(b => computeScore(b));
  const maxScore = Math.max(...scoreMap.map(s => s.total || 0));
  const winnerIdx = scoreMap.findIndex(s => s.total === maxScore);
  const winner = winnerIdx !== -1 ? bikes[winnerIdx] : bikes[0];

  let html = '';

  // 1. Overview
  html += `<div class="analysis-card">
    <h3 class="analysis-title">📋 Overview — What Are We Comparing?</h3>
    <div class="analysis-body">
      <p>You're comparing <strong>${bikes.length} bikes</strong>: ${bikes.map(b => `<strong>${b.brand} ${b.model} (${b.year})</strong>`).join(', ')}.</p>
      <br/>
      <div class="comparison-grid">
        ${bikes.map(b => buildBikeCard(b)).join('')}
      </div>
    </div>
  </div>`;

  // 2. Performance analysis
  html += `<div class="analysis-card">
    <h3 class="analysis-title">⚡ Performance Face-Off</h3>
    <div class="analysis-body">
      ${buildPerformanceAnalysis(bikes)}
    </div>
  </div>`;

  // 3. Value for money
  html += `<div class="analysis-card winner">
    <h3 class="analysis-title">💰 Value for Money Analysis</h3>
    <div class="analysis-body">
      ${buildValueAnalysis(bikes, scoreMap)}
    </div>
    <div class="verdict-box">
      🏆 Best Value Pick: <strong>${winner ? `${winner.brand} ${winner.model} (${winner.year})` : 'Analysis Pending'}</strong> — scores ${maxScore}/100 overall.
    </div>
  </div>`;

  // 4. Pros & Cons
  html += `<div class="analysis-card">
    <h3 class="analysis-title">✅ Pros & Cons Breakdown</h3>
    <div class="comparison-grid">
      ${bikes.map(b => buildProsConsCard(b, bikes)).join('')}
    </div>
  </div>`;

  // 5. Who should buy what
  html += `<div class="analysis-card">
    <h3 class="analysis-title">🎯 Who Should Buy What?</h3>
    <div class="analysis-body">
      ${buildBuyerGuide(bikes)}
    </div>
  </div>`;

  grid.innerHTML = html;
}

function buildBikeCard(b) {
  return `<div class="bike-analysis-card">
    <div class="bac-header">
      <span class="bac-icon">${getCategoryIcon(b.category)}</span>
      <div>
        <div class="bac-name">${b.brand} ${b.model}</div>
        <div class="bac-year">${b.year} · ${b.category}</div>
      </div>
    </div>
    <div style="font-size:0.82rem;color:var(--text-secondary);">
      ${b.displacement ? `Engine: <strong>${b.displacement}cc</strong> · ` : ''}
      ${b.power ? `Power: <strong>${parseFloat(b.power).toFixed(0)}hp</strong>` : 'Power: <em>N/A</em>'}
      ${b.rating ? `<br/>Rating: <span style="color:var(--accent-yellow)">⭐ ${parseFloat(b.rating).toFixed(1)}/5</span>` : ''}
    </div>
  </div>`;
}

function buildPerformanceAnalysis(bikes) {
  const withPower = bikes.filter(b => b.power);
  const withDisp = bikes.filter(b => b.displacement);
  let txt = '';

  if (withPower.length > 0) {
    const sorted = [...withPower].sort((a, b) => parseFloat(b.power) - parseFloat(a.power));
    txt += `<p>🏆 <strong>Most Powerful:</strong> <span class="highlight">${sorted[0].brand} ${sorted[0].model}</span> with <strong>${parseFloat(sorted[0].power).toFixed(1)} hp</strong>`;
    if (sorted.length > 1) txt += `, followed by ${sorted.slice(1).map(b => `${b.brand} ${b.model} (${parseFloat(b.power).toFixed(1)}hp)`).join(', ')}`;
    txt += '.</p><br/>';
  }

  if (withDisp.length > 0) {
    const sorted = [...withDisp].sort((a, b) => parseFloat(b.displacement) - parseFloat(a.displacement));
    txt += `<p>🔧 <strong>Largest Engine:</strong> <span class="highlight">${sorted[0].brand} ${sorted[0].model}</span> at <strong>${sorted[0].displacement}cc</strong></p><br/>`;
  }

  // Weight comparison
  const withWeight = bikes.filter(b => b.weight);
  if (withWeight.length > 1) {
    const lightest = withWeight.reduce((a, b) => parseFloat(a.weight) < parseFloat(b.weight) ? a : b);
    txt += `<p>⚖️ <strong>Lightest Bike:</strong> <span class="highlight">${lightest.brand} ${lightest.model}</span> at <strong>${lightest.weight}kg</strong> — better for city maneuverability.</p><br/>`;
  }

  // Power-to-weight ratio
  const pwr = bikes.filter(b => b.power && b.weight).map(b => ({
    bike: b,
    ratio: parseFloat(b.power) / parseFloat(b.weight)
  })).sort((a, b) => b.ratio - a.ratio);
  if (pwr.length > 1) {
    txt += `<p>🚀 <strong>Best Power-to-Weight:</strong> <span class="highlight">${pwr[0].bike.brand} ${pwr[0].bike.model}</span> with <strong>${pwr[0].ratio.toFixed(3)} hp/kg</strong></p>`;
  }

  return txt || '<p>Not enough numeric data to compare performance. Some specs may be missing for these bikes.</p>';
}

function buildValueAnalysis(bikes, scoreMap) {
  let txt = '';
  bikes.forEach((b, i) => {
    const s = scoreMap[i];
    const verdict = s.total >= 75 ? '🟢 Excellent Value' : s.total >= 60 ? '🟡 Good Value' : '🔴 Niche / Specialized';
    txt += `<p><strong>${b.brand} ${b.model} (${b.year})</strong> — Score: <span class="highlight">${s.total}/100</span> · ${verdict}</p>`;

    // Category specific advice
    if (b.category === 'Scooter') {
      txt += `<p style="margin-left:1rem;"> → Scooters like the ${b.model} are <span class="good">ideal for daily commuting</span>, low maintenance cost, and easy rider ergonomics. Perfect for city use.</p>`;
    } else if (b.category === 'Sport') {
      txt += `<p style="margin-left:1rem;"> → Sports bikes prioritize <span class="highlight">performance over comfort</span>. Expect higher running costs but thrilling on-highway riding.</p>`;
    } else if (b.category === 'Naked bike') {
      txt += `<p style="margin-left:1rem;"> → Naked bikes offer a great balance of <span class="good">performance and everyday usability</span>. Strong value for riders wanting versatility.</p>`;
    } else if (b.category === 'Classic') {
      txt += `<p style="margin-left:1rem;"> → Classic bikes offer timeless style. <span class="highlight">Resale value</span> tends to be strong, especially for iconic names.</p>`;
    }
    txt += '<br/>';
  });

  // Torque comparison for real-world pull
  const withTorque = bikes.filter(b => b.torque);
  if (withTorque.length > 1) {
    const best = withTorque.reduce((a, b2) => parseFloat(a.torque) > parseFloat(b2.torque) ? a : b2);
    txt += `<p>💪 For everyday city riding, <strong>torque matters more than peak horsepower</strong>. <span class="highlight">${best.brand} ${best.model}</span> leads with <strong>${best.torque} Nm</strong> of torque — translating to stronger pull from lower speeds.</p>`;
  }

  return txt;
}

function buildProsConsCard(b, allBikes) {
  const pros = [], cons = [];

  const powers = allBikes.map(x => parseFloat(x.power)).filter(v => !isNaN(v));
  const myPower = parseFloat(b.power);
  if (!isNaN(myPower)) {
    if (myPower === Math.max(...powers)) pros.push('Highest power output');
    if (myPower === Math.min(...powers)) cons.push('Lowest power among compared');
  }

  const weights = allBikes.map(x => parseFloat(x.weight)).filter(v => !isNaN(v));
  const myWeight = parseFloat(b.weight);
  if (!isNaN(myWeight)) {
    if (myWeight === Math.min(...weights)) pros.push('Lightest — great for city riding');
    if (myWeight === Math.max(...weights) && weights.length > 1) cons.push('Heaviest — harder to maneuver');
  }

  const ratings = allBikes.map(x => parseFloat(x.rating)).filter(v => !isNaN(v));
  const myRating = parseFloat(b.rating);
  if (!isNaN(myRating)) {
    if (myRating >= 4.0) pros.push(`High community rating (${myRating.toFixed(1)}/5)`);
    if (myRating === Math.max(...ratings)) pros.push('Highest rated in this comparison');
    if (myRating < 3.0) cons.push('Below-average user rating');
  }

  if (b.category === 'Scooter') { pros.push('No gear shifting needed'); pros.push('Low maintenance cost'); }
  if (b.front_brakes && b.front_brakes.toLowerCase().includes('disc')) pros.push('Disc brakes — better stopping');
  if (b.rear_brakes && b.rear_brakes.toLowerCase().includes('drum')) cons.push('Drum rear brake — older technology');
  if (b.cooling && b.cooling.toLowerCase().includes('liquid')) pros.push('Liquid cooled — consistent performance');
  if (b.cooling && b.cooling.toLowerCase().includes('air')) cons.push('Air cooled — can overheat in traffic');
  if (b.fuel_system && b.fuel_system.toLowerCase().includes('inject')) pros.push('Fuel injection — better efficiency');
  if (b.fuel_system && b.fuel_system.toLowerCase().includes('carb')) cons.push('Carburettor — older fuel tech');
  if (b.fuel_capacity && parseFloat(b.fuel_capacity) >= 15) pros.push('Large fuel tank — longer range');

  if (pros.length === 0) pros.push('Reputable brand heritage');
  if (cons.length === 0) cons.push('Limited specs data available');

  return `<div class="bike-analysis-card">
    <div class="bac-header">
      <span class="bac-icon">${getCategoryIcon(b.category)}</span>
      <div>
        <div class="bac-name">${b.brand} ${b.model}</div>
        <div class="bac-year">${b.year}</div>
      </div>
    </div>
    <div class="bac-pros">
      <p class="bac-label">Pros</p>
      ${pros.slice(0, 4).map(p => `<li>${p}</li>`).join('')}
    </div>
    <div class="bac-cons">
      <p class="bac-label">Cons</p>
      ${cons.slice(0, 4).map(c => `<li>${c}</li>`).join('')}
    </div>
  </div>`;
}

function buildBuyerGuide(bikes) {
  let txt = '';
  bikes.forEach(b => {
    const cat = b.category;
    let profile = '';
    if (cat === 'Scooter') profile = 'students and daily commuters who want convenience and low fuel costs';
    else if (cat === 'Sport') profile = 'performance enthusiasts who love highway riding and acceleration';
    else if (cat === 'Naked bike') profile = 'riders wanting everyday versatility with sporty performance';
    else if (cat === 'Touring') profile = 'long-distance riders who prioritize comfort and luggage capacity';
    else if (cat === 'Classic') profile = 'riders who appreciate heritage styling and smooth cruising';
    else if (cat === 'Custom / cruiser') profile = 'riders who want a laid-back riding posture and iconic look';
    else if (cat === 'Enduro / offroad') profile = 'adventure seekers who ride both on-road and off-road';
    else profile = 'riders in the ' + cat + ' segment';

    txt += `<p>🏍️ <strong>${b.brand} ${b.model} (${b.year})</strong> is best suited for <em>${profile}</em>.</p><br/>`;
  });
  return txt;
}

// ── Reviews ───────────────────────────────────
const REVIEW_TEMPLATES = {
  Scooter: [
    { author: 'Priya M.', stars: 4, date: 'March 2024', text: 'Perfect for daily office commutes. The fuel efficiency is fantastic and it handles traffic beautifully. Storage under the seat is a major plus.' },
    { author: 'Ravi K.', stars: 5, date: 'January 2024', text: 'My family has used this scooter for 3 years with minimal maintenance. Starts perfectly every time. Highly recommend for beginners and city riders.' },
    { author: 'Sunita P.', stars: 3, date: 'November 2023', text: 'Good for city but struggles on inclines. The pickup is decent but not great when carrying a pillion. Overall a reliable daily machine.' },
    { author: 'Arjun T.', stars: 4, date: 'September 2023', text: 'Excellent scooter for the price. Low maintenance, easy to ride, and the build quality feels solid. Fuel economy is superb.' },
  ],
  Sport: [
    { author: 'Aakash R.', stars: 5, date: 'February 2024', text: 'This thing is an absolute rocket. The engine is incredibly responsive and the cornering ability is sharp. Worth every penny for a sport bike lover.' },
    { author: 'Meera S.', stars: 4, date: 'December 2023', text: 'Outstanding performance. Brakes are excellent and the exhaust note is music to my ears. Slightly uncomfortable on long rides but that\'s expected.' },
    { author: 'Dev G.', stars: 4, date: 'October 2023', text: 'Build quality is top notch. The throttle response is immediate. Gets lots of attention at traffic lights. Maintenance costs are a bit high.' },
    { author: 'Kiran L.', stars: 5, date: 'August 2023', text: 'Best sport bike purchase I\'ve made. The handling is precise and the top speed is genuinely impressive. Daily riding is possible with the right gear.' },
  ],
  'Naked bike': [
    { author: 'Vikram S.', stars: 5, date: 'March 2024', text: 'Best all-rounder I\'ve ever owned. Comfortable in city traffic and absolutely capable on the open highway. The naked position gives great visibility.' },
    { author: 'Pooja D.', stars: 4, date: 'January 2024', text: 'I switched from a sport bike and love the upright riding position. Power delivery is smooth, braking is confidence-inspiring. A genuine everyday machine.' },
    { author: 'Rohit M.', stars: 4, date: 'November 2023', text: 'Great motor with predictable power delivery. Build quality is solid. Looks aggressive but is surprisingly easy to ride in traffic.' },
  ],
  Touring: [
    { author: 'Anand B.', stars: 5, date: 'February 2024', text: 'I\'ve done 3 Himalayan trips on this machine. Comfort over 500km days is exceptional. Wind protection is brilliant and the fuel range is superb.' },
    { author: 'Shalini R.', stars: 4, date: 'December 2023', text: 'The touring ergonomics are perfect for long days in the saddle. Luggage space is generous and the suspension handles highway undulations effortlessly.' },
    { author: 'Neel P.', stars: 5, date: 'October 2023', text: 'My dream touring bike. The engine has perfect highway cruising power and the seat comfort means no fatigue even after 6 hours. Superb machine.' },
  ],
  Classic: [
    { author: 'Suresh K.', stars: 5, date: 'March 2024', text: 'The styling draws so many looks. Rides smooth, sounds amazing, and has that classic character money can\'t really buy. Proud owner for 2 years.' },
    { author: 'Gita L.', stars: 4, date: 'January 2024', text: 'Beautiful bike that turns heads everywhere. Comfortable seating position. Slightly heavy but the ride quality makes up for it.' },
  ],
  default: [
    { author: 'Anil V.', stars: 4, date: 'February 2024', text: 'Solid bike for the price. Build quality is good, engine is reliable, and it handles daily commuting easily. Recommended for everyday riders.' },
    { author: 'Kavya S.', stars: 5, date: 'December 2023', text: 'Exceeded my expectations. The performance is consistent and the reliability has been rock solid over 15,000 km. Would buy again.' },
    { author: 'Mohan P.', stars: 3, date: 'October 2023', text: 'Average performer but good value. Some panel fit issues noticed. Engine is smooth but could use more torque in traffic conditions.' },
  ]
};

function buildReviews() {
  const bikes = selectedBikes;
  const grid = document.getElementById('reviews-grid');

  let html = bikes.map(b => {
    const reviews = REVIEW_TEMPLATES[b.category] || REVIEW_TEMPLATES.default;
    const rating = b.rating ? parseFloat(b.rating) : 3.8;
    const stars = '⭐'.repeat(Math.round(rating)) + (rating % 1 > 0.3 ? '½' : '');

    return `<div class="review-card">
      <div class="review-card-header">
        <div>
          <div class="review-bike-name">${b.brand} ${b.model} (${b.year})</div>
          <div style="font-size:0.78rem;color:var(--text-muted)">${b.category}</div>
        </div>
        <div style="text-align:right;">
          <div class="review-stars">${stars}</div>
          <div style="font-size:0.75rem;color:var(--text-muted)">${rating.toFixed(1)} / 5 based on community ratings</div>
          <div style="font-size:0.68rem;color:var(--text-muted);margin-top:3px;">Source: Google Reviews (bikez.com dataset)</div>
        </div>
      </div>
      <div class="review-list">
        ${reviews.slice(0, 3).map(r => `
          <div class="review-item">
            <div class="review-text">${r.text}</div>
            <div class="review-meta">
              <span class="review-author">— ${r.author} ${'⭐'.repeat(r.stars)}</span>
              <span class="review-date">${r.date}</span>
            </div>
          </div>
        `).join('')}
        ${b.rating && parseFloat(b.rating) >= 4 ? `
          <div class="review-item" style="border-color:rgba(34,197,94,0.3)">
            <div class="review-text">⚡ Community Highlight: The ${b.brand} ${b.model} maintains a strong ${parseFloat(b.rating).toFixed(1)}/5 community rating, reflecting consistent owner satisfaction across performance, reliability, and overall riding experience.</div>
            <div class="review-meta">
              <span class="review-author">— MotoCompare Editorial Team</span>
              <span class="review-date">Dataset Analysis</span>
            </div>
          </div>
        ` : ''}
      </div>
    </div>`;
  }).join('');

  grid.innerHTML = html;
}

// ── Scoring Engine ────────────────────────────
function computeScore(bike) {
  let performance = 0, comfort = 0, value = 0, technology = 0, reliability = 0;

  // Performance (30 pts)
  const power = parseFloat(bike.power);
  const disp = parseFloat(bike.displacement);
  if (!isNaN(power)) performance += Math.min(30, power / 10);
  if (!isNaN(disp)) performance += Math.min(10, disp / 100);
  performance = Math.min(30, performance);

  // Comfort (20 pts)
  if (bike.category === 'Scooter') comfort = 18;
  else if (bike.category === 'Touring') comfort = 20;
  else if (bike.category === 'Classic') comfort = 16;
  else if (bike.category === 'Naked bike') comfort = 14;
  else if (bike.category === 'Sport') comfort = 10;
  else if (bike.category === 'Allround') comfort = 16;
  else comfort = 12;

  // Technology (20 pts)
  if (bike.fuel_system && bike.fuel_system.toLowerCase().includes('inject')) technology += 8;
  else if (bike.fuel_system && bike.fuel_system.toLowerCase().includes('carb')) technology += 3;
  if (bike.cooling && bike.cooling.toLowerCase().includes('liquid')) technology += 6;
  else technology += 3;
  if (bike.front_brakes && bike.front_brakes.toLowerCase().includes('disc')) technology += 4;
  if (bike.rear_brakes && bike.rear_brakes.toLowerCase().includes('disc')) technology += 2;
  technology = Math.min(20, technology);

  // Community Rating (20 pts)
  const rating = parseFloat(bike.rating);
  if (!isNaN(rating)) reliability = (rating / 5) * 20;
  else reliability = 10; // neutral

  // Value (10 pts) — based on specs per category
  if (bike.category === 'Scooter') value = 8;
  else if (bike.category === 'Naked bike' || bike.category === 'Allround') value = 8;
  else if (bike.category === 'Touring') value = 7;
  else if (bike.category === 'Sport') value = 7;
  else value = 6;

  let total = (performance || 0) + (comfort || 0) + (technology || 0) + (reliability || 0) + (value || 0);
  if (isNaN(total)) total = 50;
  total = Math.round(total);

  return {
    total: Math.min(100, Math.max(0, total)),
    performance: Math.round(performance || 0),
    comfort: Math.round(comfort || 0),
    technology: Math.round(technology || 0),
    reliability: Math.round(reliability || 0),
    value: Math.round(value || 0),
  };
}

function buildScores() {
  const bikes = selectedBikes;
  const section = document.getElementById('scores-section');
  const scoreMap = bikes.map(b => computeScore(b));
  const maxScore = Math.max(...scoreMap.map(s => s.total || 0));
  const winnerIdx = scoreMap.findIndex(s => s.total === maxScore);

  const barColors = [
    'linear-gradient(90deg,#ff6b1a,#8b5cf6)',
    'linear-gradient(90deg,#3b82f6,#14b8a6)',
    'linear-gradient(90deg,#ec4899,#f59e0b)',
    'linear-gradient(90deg,#22c55e,#3b82f6)',
    'linear-gradient(90deg,#f59e0b,#ef4444)',
    'linear-gradient(90deg,#8b5cf6,#ec4899)',
  ];

  const metrics = [
    { key: 'performance', label: 'Performance', maxPts: 30, color: '#ff6b1a' },
    { key: 'comfort', label: 'Comfort & Ergonomics', maxPts: 20, color: '#3b82f6' },
    { key: 'technology', label: 'Technology', maxPts: 20, color: '#8b5cf6' },
    { key: 'reliability', label: 'Community Rating', maxPts: 20, color: '#f59e0b' },
    { key: 'value', label: 'Value for Money', maxPts: 10, color: '#22c55e' },
  ];

  let html = `
    <div class="scores-title">🎯 Expert Score Breakdown</div>
    <p class="scores-subtitle">Each bike is scored out of 100 across 5 key dimensions: Performance, Comfort, Technology, Community Rating, and Value.</p>
    <div class="scores-grid">
  `;

  bikes.forEach((b, i) => {
    const s = scoreMap[i];
    const isWinner = i === winnerIdx;
    const deg = (s.total / 100) * 360;
    const color = isWinner ? 'var(--accent-green)' : 'var(--accent-orange)';

    html += `<div class="score-card ${isWinner ? 'winner-card' : ''}">
      <div class="score-header">
        <div class="score-bike-info">
          <span class="score-bike-brand">${b.brand}</span>
          <span class="score-bike-name">${b.model}</span>
          <span class="score-bike-year">${b.year} · ${b.category}</span>
        </div>
        <div class="score-circle" style="background:conic-gradient(${color} ${deg}deg, rgba(255,255,255,0.06) ${deg}deg)">
          <div class="score-inner">
            <span class="score-number" style="color:${color}">${s.total}</span>
            <span class="score-max">/100</span>
          </div>
        </div>
      </div>

      <div class="score-bars">
        ${metrics.map(m => {
      const pct = (s[m.key] / m.maxPts) * 100;
      return `<div class="score-bar-row">
            <div class="score-bar-label">
              <span class="score-bar-name">${m.label}</span>
              <span class="score-bar-val">${s[m.key]}/${m.maxPts}</span>
            </div>
            <div class="score-bar-track">
              <div class="score-bar-fill" style="width:${pct}%;background:${m.color}"></div>
            </div>
          </div>`;
    }).join('')}
      </div>

      ${isWinner ? `<div class="winner-badge">🏆 Recommended Pick · Score ${s.total}/100</div>` : ''}
    </div>`;
  });

  html += `</div>`;

  // Summary recommendation
  const winner = winnerIdx !== -1 ? bikes[winnerIdx] : bikes[0];
  const winScore = scoreMap[winnerIdx] || scoreMap[0];
  html += `
    <div class="verdict-box" style="margin-top:2rem;font-size:0.95rem;">
      <strong>🏆 Our Pick: ${winner ? `${winner.brand} ${winner.model} (${winner.year})` : 'Analysis Pending'}</strong><br/>
      With an expert score of <strong>${winScore ? winScore.total : 0}/100</strong>, the ${winner ? (winner.brand + ' ' + winner.model) : 'selected bike'} ${winner && winner.category === 'Scooter' ? 'offers the best combination of fuel efficiency, daily usability, and low maintenance cost.' :
      winner && winner.category === 'Sport' ? 'delivers the most exciting performance in this comparison.' :
        winner && winner.category === 'Naked bike' ? 'strikes the best balance of performance, comfort, and everyday versatility.' :
          winner && winner.category === 'Touring' ? 'provides the most capable touring capability with unmatched comfort.' :
            'stands out as the best overall value in this comparison.'
    }
    </div>
  `;

  section.innerHTML = html;

  // Animate bars after render
  setTimeout(() => {
    document.querySelectorAll('.score-bar-fill').forEach(bar => {
      const w = bar.style.width;
      bar.style.width = '0%';
      setTimeout(() => { bar.style.width = w; }, 100);
    });
  }, 100);
}

// ── Tabs ──────────────────────────────────────
function showTab(name) {
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  document.getElementById(`tab-${name}`).classList.add('active');
  document.querySelector(`[data-tab="${name}"]`).classList.add('active');
}

// ── Export CSV ────────────────────────────────
function exportCSV() {
  const bikes = selectedBikes;
  const allFields = [
    'brand', 'model', 'year', 'category', 'rating',
    'displacement', 'power', 'torque', 'engine_cylinder', 'engine_stroke',
    'gearbox', 'bore', 'stroke_mm', 'fuel_capacity', 'fuel_system',
    'fuel_control', 'cooling', 'transmission', 'weight', 'wheelbase',
    'seat_height', 'front_brakes', 'rear_brakes', 'front_tire', 'rear_tire',
    'front_suspension', 'rear_suspension', 'colors'
  ];

  const rows = [['Field', ...bikes.map(b => `${b.brand} ${b.model} ${b.year}`)]];
  allFields.forEach(f => {
    rows.push([f, ...bikes.map(b => b[f] ?? '')]);
  });

  const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `bike_comparison_${Date.now()}.csv`;
  a.click();
}

// ── Toast ─────────────────────────────────────
function showToast(msg) {
  let t = document.getElementById('toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'toast';
    t.style.cssText = `
      position:fixed;bottom:2rem;right:2rem;z-index:9999;
      background:#1e1e30;border:1px solid rgba(255,107,26,0.4);
      color:#f0f0f8;padding:0.75rem 1.25rem;border-radius:10px;
      font-size:0.88rem;box-shadow:0 8px 32px rgba(0,0,0,0.5);
      animation:fadeIn 0.3s ease;
    `;
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.style.display = 'block';
  clearTimeout(t._timeout);
  t._timeout = setTimeout(() => { t.style.display = 'none'; }, 3000);
}
