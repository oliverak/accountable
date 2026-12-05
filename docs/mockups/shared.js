// Shared sample data, formatting and small SVG chart helpers for the mockups.
// Data mirrors the shape of the seed described in docs/spec.md (today = 2026-12-05).

const TODAY = '2026-12-05';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const STAGES = [
  { key: 'new', name: 'New', prob: 10, color: '#06D6A0', ink: '#073B4C' },
  { key: 'qualified', name: 'Qualified', prob: 25, color: '#FFC145', ink: '#073B4C' },
  { key: 'proposal', name: 'Proposal', prob: 50, color: '#F78C6B', ink: '#073B4C' },
  { key: 'negotiation', name: 'Negotiation', prob: 75, color: '#118AB2', ink: '#FFFFFF' },
  { key: 'won', name: 'Won', prob: 100, color: '#9BE9D0', ink: '#073B4C', closed: true },
  { key: 'lost', name: 'Lost', prob: 0, color: '#F7B3C3', ink: '#073B4C', closed: true },
];

const d = (stage, name, org, contact, value, close, prob, reason) =>
  ({ stage, name, org, contact, value, close, prob: prob ?? STAGES.find(s => s.key === stage).prob, reason });

const DEALS = [
  d('new', 'Team plan expansion', 'Kestrel Software', 'Maya Chen', 18000, '2027-02-20'),
  d('new', 'Data platform pilot', 'Lumen Analytics', 'Tom Becker', 24000, '2027-03-05'),
  d('new', 'Campus rollout', 'Orchard Learning', 'Ines Duarte', 36000, '2027-02-28'),
  d('new', 'Distributor portal', 'Copperleaf Foods', 'Sam Whitlow', 12500, '2027-01-30'),
  d('new', 'Fleet tracking add-on', 'Atlas Freight', 'Jonas Berg', 9000, '2027-02-10'),
  d('new', 'District licence', 'Clearwater Schools', 'Rosa Alvarez', 42000, '2027-03-15'),
  d('new', 'Dealer CRM', 'Granite Peak Tools', 'Owen Hart', 15000, '2027-01-25'),
  d('qualified', 'Warehouse module', 'Northwind Logistics', 'Priya Raman', 48000, '2027-01-20'),
  d('qualified', 'Patient intake', 'Fernbrook Clinics', 'Dr. Lena Moss', 27500, '2027-01-12'),
  d('qualified', 'Broker portal', 'Bluewater Insurance', 'Marcus Lee', 64000, '2027-02-14'),
  d('qualified', 'Loyalty integration', 'Vantage Retail Group', 'Chloe Price', 22000, '2026-11-28'),
  d('qualified', 'Branch analytics', 'Summit Ridge Bank', 'Daniel Okafor', 38000, '2027-01-31'),
  d('qualified', 'POS sync', 'Harbor & Pine Retail', 'Nadia Volkov', 8500, '2026-12-18'),
  d('proposal', 'Annual renewal', 'Brightline Health', 'Grace Kim', 56000, '2026-12-20'),
  d('proposal', 'Plant 2 rollout', 'Ironvale Manufacturing', 'Victor Hale', 72000, '2026-11-21'),
  d('proposal', 'Support upgrade', 'Kestrel Software', 'Maya Chen', 14000, '2026-12-30'),
  d('proposal', 'Customs workflow', 'Atlas Freight', 'Jonas Berg', 31000, '2027-01-08'),
  d('proposal', 'Annual contract', 'Lumen Analytics', 'Tom Becker', 45000, '2026-12-15', 60),
  d('negotiation', 'Compliance suite', 'Summit Ridge Bank', 'Daniel Okafor', 118000, '2026-12-12'),
  d('negotiation', 'Enterprise renewal', 'Northwind Logistics', 'Priya Raman', 86000, '2026-11-30'),
  d('negotiation', 'Teacher seats', 'Orchard Learning', 'Ines Duarte', 19500, '2026-12-22'),
  d('negotiation', 'Multi-site deal', 'Copperleaf Foods', 'Sam Whitlow', 41000, '2026-11-26'),
  d('won', 'Clinic expansion', 'Brightline Health', 'Grace Kim', 58000, '2026-11-18', 100, 'Best fit for multi-clinic setup'),
  d('won', 'Service desk', 'Granite Peak Tools', 'Owen Hart', 21000, '2026-10-29'),
  d('won', 'Yard module', 'Northwind Logistics', 'Priya Raman', 96500, '2026-10-06', 100, 'Strong pilot results'),
  d('won', 'Starter contract', 'Lumen Analytics', 'Tom Becker', 73000, '2026-09-10'),
  d('won', 'Store analytics', 'Harbor & Pine Retail', 'Nadia Volkov', 41500, '2026-08-19'),
  d('won', 'Pilot schools', 'Orchard Learning', 'Ines Duarte', 27000, '2026-07-24'),
  d('won', 'Branch rollout', 'Summit Ridge Bank', 'Daniel Okafor', 88000, '2026-07-02'),
  d('won', 'Claims workflow', 'Bluewater Insurance', 'Marcus Lee', 52500, '2026-05-08'),
  d('won', 'Route planner', 'Atlas Freight', 'Jonas Berg', 31000, '2026-04-16'),
  d('won', 'Ordering app', 'Copperleaf Foods', 'Sam Whitlow', 18500, '2026-03-27'),
  d('won', 'Platform licence', 'Kestrel Software', 'Maya Chen', 64000, '2026-03-11'),
  d('won', 'Pilot', 'Fernbrook Clinics', 'Dr. Lena Moss', 42000, '2026-01-22'),
  d('lost', 'Partner portal', 'Kestrel Software', 'Maya Chen', 16000, '2026-11-24', 0, 'Timing'),
  d('lost', 'Franchise CRM', 'Copperleaf Foods', 'Sam Whitlow', 22500, '2026-10-14', 0, 'Price'),
  d('lost', 'EU expansion', 'Atlas Freight', 'Jonas Berg', 47000, '2026-08-05', 0, 'Project cancelled'),
  d('lost', 'Quality module', 'Ironvale Manufacturing', 'Victor Hale', 39000, '2026-06-17', 0, 'Built in-house'),
  d('lost', 'Summer program', 'Clearwater Schools', 'Rosa Alvarez', 14000, '2026-04-09', 0, 'No budget this year'),
  d('lost', 'Kiosk project', 'Vantage Retail Group', 'Chloe Price', 26000, '2026-02-12', 0, 'Chose a competitor'),
];

const isOpen = deal => !STAGES.find(s => s.key === deal.stage).closed;
const isLate = deal => isOpen(deal) && deal.close < TODAY;
const expected = deal => deal.value * deal.prob / 100;
const sum = (arr, f) => arr.reduce((a, x) => a + f(x), 0);

const OPEN = DEALS.filter(isOpen);
const WON = DEALS.filter(x => x.stage === 'won');
const LOST = DEALS.filter(x => x.stage === 'lost');

const monthIdx = date => Number(date.slice(5, 7)) - 1;
const REVENUE_BY_MONTH = MONTHS.map((_, i) => sum(WON.filter(x => monthIdx(x.close) === i), x => x.value));
const WON_BY_MONTH = MONTHS.map((_, i) => WON.filter(x => monthIdx(x.close) === i).length);
const LOST_BY_MONTH = MONTHS.map((_, i) => LOST.filter(x => monthIdx(x.close) === i).length);

const KPI = {
  revenueWon: sum(WON, x => x.value),
  revenueWonPrev: 521000,
  dealsWon: WON.length,
  dealsWonPrev: 10,
  openValue: sum(OPEN, x => x.value),
  openCount: OPEN.length,
  expectedRevenue: sum(OPEN, expected),
  winRate: Math.round(WON.length / (WON.length + LOST.length) * 100),
  lateCount: OPEN.filter(isLate).length,
};

// Funnel: value of deals currently at this stage or any later one, Lost excluded (spec concern 7).
const FUNNEL = STAGES.filter(s => s.key !== 'lost').map((s, i, arr) => {
  const later = arr.slice(i).map(x => x.key);
  const deals = DEALS.filter(x => later.includes(x.stage));
  return { ...s, value: sum(deals, x => x.value), count: deals.length };
});

const columnStats = key => {
  const deals = DEALS.filter(x => x.stage === key);
  return { deals, count: deals.length, value: sum(deals, x => x.value), expected: sum(deals, expected) };
};

const FOLLOW_UPS = [
  { date: '2026-11-28', type: 'call', text: 'Call Priya about renewal terms', subject: 'Enterprise renewal' },
  { date: '2026-12-01', type: 'email', text: 'Send revised quote', subject: 'Plant 2 rollout' },
  { date: '2026-12-02', type: 'email', text: 'Ask for the final site list', subject: 'Multi-site deal' },
  { date: '2026-12-03', type: 'call', text: 'Check budget approval', subject: 'Loyalty integration' },
  { date: '2026-12-05', type: 'call', text: 'Walk Daniel through legal redlines', subject: 'Compliance suite' },
  { date: '2026-12-05', type: 'email', text: 'Send the logistics case study', subject: 'Tom Becker' },
  { date: '2026-12-08', type: 'call', text: 'Product demo for the district team', subject: 'Rosa Alvarez' },
  { date: '2026-12-09', type: 'note', text: 'Review intake form samples', subject: 'Patient intake' },
  { date: '2026-12-11', type: 'call', text: 'Contract review with Grace', subject: 'Annual renewal' },
  { date: '2026-12-15', type: 'call', text: 'Intro call with procurement', subject: 'Teacher seats' },
];

const ACTIVITY = [
  { when: 'Today, 09:40', type: 'stage', text: 'Moved from Proposal to Negotiation', subject: 'Teacher seats' },
  { when: 'Yesterday, 16:12', type: 'call', text: 'Talked pricing with Daniel, legal review next week', subject: 'Compliance suite' },
  { when: 'Yesterday, 11:05', type: 'email', text: 'Sent proposal deck and pricing sheet', subject: 'Annual contract' },
  { when: 'Dec 3, 15:30', type: 'stage', text: 'Moved from New to Qualified', subject: 'POS sync' },
  { when: 'Dec 3, 10:02', type: 'note', text: 'Procurement wants a 3-year term', subject: 'Enterprise renewal' },
  { when: 'Dec 2, 14:45', type: 'stage', text: 'Moved from Qualified to Proposal', subject: 'Customs workflow' },
  { when: 'Dec 2, 09:15', type: 'call', text: 'First call, interested in a district licence', subject: 'Rosa Alvarez' },
  { when: 'Dec 1, 17:20', type: 'email', text: 'Shared the onboarding plan', subject: 'Annual renewal' },
  { when: 'Nov 30, 13:00', type: 'note', text: 'Budget frozen until Q2', subject: 'Kiosk refresh (deleted)', deleted: true },
  { when: 'Nov 24, 10:30', type: 'stage', text: 'Moved from Negotiation to Lost', subject: 'Partner portal' },
];

// ---------- formatting ----------
const money = v => '$' + Math.round(v).toLocaleString('en-US');
const moneyShort = v => v >= 1e6 ? '$' + (v / 1e6).toFixed(2).replace(/\.?0+$/, '') + 'M'
  : v >= 1e3 ? '$' + Math.round(v / 1e3) + 'K' : '$' + v;
const shortDate = iso => {
  const [, m, day] = iso.split('-').map(Number);
  return MONTHS[m - 1] + ' ' + day;
};
const pct = (a, b) => Math.round((a - b) / b * 100);
const followState = f => f.date < TODAY ? 'overdue' : f.date === TODAY ? 'today' : 'upcoming';
const daysLate = deal => Math.round((new Date(TODAY) - new Date(deal.close)) / 864e5);

// ---------- icons (lucide-style strokes) ----------
const ICON = {
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  org: '<path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16"/><path d="M16 9h2a2 2 0 0 1 2 2v10"/><path d="M8 7h4M8 11h4M8 15h4M3 21h18"/>',
  contacts: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5a6.5 6.5 0 0 1 3.5 5.5"/>',
  deals: '<path d="M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
  pipeline: '<rect x="3" y="3" width="5" height="18" rx="1.5"/><rect x="10" y="3" width="5" height="12" rx="1.5"/><rect x="17" y="3" width="4" height="7" rx="1.5"/>',
  call: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
  email: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
  note: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
  stage: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5v.5"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  grip: '<circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  filter: '<path d="M3 5h18M6 12h12M10 19h4"/>',
};
const icon = (name, size = 18, extra = '') =>
  `<svg class="ic ${extra}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[name]}</svg>`;

// ---------- charts ----------
const niceMax = v => {
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
};
// Path for a bar with 4px rounded data-end, square at the baseline.
const barPath = (x, y, w, h, r = 4) => {
  if (h <= 0) return '';
  r = Math.min(r, w / 2, h);
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
};

// Area/line chart of one series. opts: {w,h,color,ink,grid,muted,fillOpacity,format}
function lineChart(values, labels, opts) {
  const { w, h, color = '#06D6A0', stroke = '#04866A', ink = '#073B4C', grid = 'rgba(7,59,76,.08)', muted = 'rgba(7,59,76,.55)', fillOpacity = 0.22, id = 'lc', format = moneyShort, tipLabel = 'Revenue won' } = opts;
  const pad = { l: 52, r: 16, t: 18, b: 28 };
  const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
  const max = niceMax(Math.max(...values) * 1.1);
  const x = i => pad.l + (iw * i) / (values.length - 1);
  const y = v => pad.t + ih - (v / max) * ih;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map(t => t * max);
  let s = `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" role="img" aria-label="${tipLabel} by month">`;
  s += `<defs><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity="${fillOpacity}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>`;
  ticks.forEach(t => {
    s += `<line x1="${pad.l}" x2="${w - pad.r}" y1="${y(t)}" y2="${y(t)}" stroke="${grid}" />`;
    s += `<text x="${pad.l - 10}" y="${y(t) + 4}" text-anchor="end" class="axis" fill="${muted}">${format(t)}</text>`;
  });
  labels.forEach((l, i) => s += `<text x="${x(i)}" y="${h - 8}" text-anchor="middle" class="axis" fill="${muted}">${l}</text>`);
  const pts = values.map((v, i) => [x(i), y(v)]);
  // Smooth monotone-ish curve
  const line = pts.map((p, i) => {
    if (i === 0) return `M${p[0]},${p[1]}`;
    const [px, py] = pts[i - 1];
    const cx = (px + p[0]) / 2;
    return `C${cx},${py} ${cx},${p[1]} ${p[0]},${p[1]}`;
  }).join('');
  s += `<path d="${line}L${x(values.length - 1)},${y(0)}L${x(0)},${y(0)}Z" fill="url(#${id}g)"/>`;
  s += `<path d="${line}" fill="none" stroke="${stroke}" stroke-width="2.25" stroke-linejoin="round" stroke-linecap="round"/>`;
  const maxI = values.indexOf(Math.max(...values));
  pts.forEach(([px, py], i) => {
    s += `<g class="hit" data-tip="<b>${labels[i]} 2026</b><br>${tipLabel}: ${money(values[i])}">`;
    s += `<rect x="${px - iw / values.length / 2}" y="${pad.t}" width="${iw / values.length}" height="${ih}" fill="transparent"/>`;
    s += `<line class="xhair" x1="${px}" x2="${px}" y1="${pad.t}" y2="${pad.t + ih}" stroke="${muted}" stroke-dasharray="3 3"/>`;
    s += `<circle cx="${px}" cy="${py}" r="${i === maxI ? 5 : 3.5}" fill="${stroke}" stroke="${opts.surface || '#fff'}" stroke-width="2"/></g>`;
  });
  s += `<text x="${pts[maxI][0]}" y="${pts[maxI][1] - 12}" text-anchor="middle" class="dlabel" fill="${ink}">${moneyShort(values[maxI])}</text>`;
  return s + '</svg>';
}

// Grouped bars: series = [{name, values, color}]
function groupedBars(series, labels, opts) {
  const { w, h, ink = '#073B4C', grid = 'rgba(7,59,76,.08)', muted = 'rgba(7,59,76,.55)', surface = '#fff' } = opts;
  const pad = { l: 30, r: 8, t: 14, b: 28 };
  const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
  const max = Math.max(3, Math.ceil(Math.max(...series.flatMap(s => s.values))));
  const y = v => pad.t + ih - (v / max) * ih;
  const band = iw / labels.length;
  const bw = Math.min(12, (band - 10) / series.length - 2);
  let s = `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" role="img" aria-label="Deals won and lost by month">`;
  for (let t = 0; t <= max; t++) {
    s += `<line x1="${pad.l}" x2="${w - pad.r}" y1="${y(t)}" y2="${y(t)}" stroke="${grid}"/>`;
    s += `<text x="${pad.l - 8}" y="${y(t) + 4}" text-anchor="end" class="axis" fill="${muted}">${t}</text>`;
  }
  labels.forEach((l, i) => {
    const cx = pad.l + band * i + band / 2;
    const gw = series.length * bw + (series.length - 1) * 2;
    s += `<g class="hit" data-tip="<b>${l} 2026</b><br>${series.map(se => `${se.name}: ${se.values[i]}`).join('<br>')}">`;
    s += `<rect x="${cx - band / 2}" y="${pad.t}" width="${band}" height="${ih}" fill="transparent" class="band"/>`;
    series.forEach((se, k) => {
      const bx = cx - gw / 2 + k * (bw + 2);
      const v = se.values[i];
      s += v ? `<path d="${barPath(bx, y(v), bw, y(0) - y(v))}" fill="${se.color}"/>` : `<rect x="${bx}" y="${y(0) - 1.5}" width="${bw}" height="1.5" fill="${grid}"/>`;
    });
    s += `</g><text x="${cx}" y="${h - 8}" text-anchor="middle" class="axis" fill="${muted}">${l}</text>`;
  });
  return s + '</svg>';
}

// Monthly revenue bars (single series), used by a variant that swaps chart roles.
function revenueBars(values, labels, opts) {
  const { w, h, color = '#06D6A0', muted = 'rgba(7,59,76,.55)', grid = 'rgba(7,59,76,.08)', highlight = 11 } = opts;
  const pad = { l: 46, r: 8, t: 14, b: 28 };
  const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
  const max = niceMax(Math.max(...values) * 1.05);
  const y = v => pad.t + ih - (v / max) * ih;
  const band = iw / labels.length, bw = Math.min(28, band - 8);
  let s = `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}">`;
  [0, .5, 1].forEach(t => {
    s += `<line x1="${pad.l}" x2="${w - pad.r}" y1="${y(t * max)}" y2="${y(t * max)}" stroke="${grid}"/>`;
    s += `<text x="${pad.l - 8}" y="${y(t * max) + 4}" text-anchor="end" class="axis" fill="${muted}">${moneyShort(t * max)}</text>`;
  });
  values.forEach((v, i) => {
    const bx = pad.l + band * i + (band - bw) / 2;
    s += `<g class="hit" data-tip="<b>${labels[i]} 2026</b><br>Revenue won: ${money(v)}"><rect x="${bx - 4}" y="${pad.t}" width="${bw + 8}" height="${ih}" fill="transparent" class="band"/>`;
    s += v ? `<path d="${barPath(bx, y(v), bw, y(0) - y(v))}" fill="${color}" opacity="${i === highlight ? 1 : .85}"/>` : `<rect x="${bx}" y="${y(0) - 1.5}" width="${bw}" height="1.5" fill="${grid}"/>`;
    s += `</g><text x="${bx + bw / 2}" y="${h - 8}" text-anchor="middle" class="axis" fill="${muted}">${labels[i]}</text>`;
  });
  return s + '</svg>';
}

// ---------- tooltip + view switching ----------
function initTooltips() {
  const tip = document.createElement('div');
  tip.className = 'tip';
  document.body.appendChild(tip);
  document.addEventListener('mousemove', e => {
    const t = e.target.closest('[data-tip]');
    if (!t) { tip.style.opacity = 0; return; }
    tip.innerHTML = t.dataset.tip;
    tip.style.opacity = 1;
    tip.style.left = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8) + 'px';
    tip.style.top = (e.clientY + 14) + 'px';
  });
}
function initViews() {
  const show = () => {
    const v = (location.hash || '#dashboard').slice(1);
    document.querySelectorAll('[data-view]').forEach(el => el.hidden = el.dataset.view !== v);
    document.querySelectorAll('[data-nav]').forEach(el => el.classList.toggle('active', el.dataset.nav === v));
  };
  addEventListener('hashchange', show);
  show();
}
