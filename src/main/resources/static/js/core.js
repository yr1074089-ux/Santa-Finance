'use strict';
const app = document.getElementById('app');
const ROUTES = [];
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const on = (re, fn) => ROUTES.push([re, fn]);

/* ---------- formatting ---------- */
const inr = n => new Intl.NumberFormat('en-IN', {style: 'currency', currency: 'INR', maximumFractionDigits: 0}).format(n || 0);
const inr2 = n => new Intl.NumberFormat('en-IN', {style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2}).format(n || 0);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const when = d => d ? new Date(d).toLocaleDateString('en-IN', {day: 'numeric', month: 'short', year: 'numeric'}) : '-';
const whenTime = d => d ? new Date(d).toLocaleString('en-IN', {day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'}) : '-';
const years = m => m % 12 === 0 ? `${m / 12} yr` : `${m} mo`;
const lines = t => String(t || '').split('\n').map(x => x.trim()).filter(Boolean);
const mid = (lo, hi, step) => Math.round((lo + hi) / 2 / step) * step;
const stepFor = max => max >= 5e6 ? 50000 : max >= 1e6 ? 10000 : 5000;

const LABEL = {SUBMITTED: 'Submitted', UNDER_REVIEW: 'Under review', APPROVED: 'Approved', REJECTED: 'Rejected', DISBURSED: 'Disbursed',
  ACTIVE: 'Active', CLOSED: 'Closed', NOT_SUBMITTED: 'Not submitted', PENDING: 'In review', VERIFIED: 'Verified',
  OPEN: 'Open', IN_PROGRESS: 'In progress', RESOLVED: 'Resolved', EMI: 'EMI', PART_PREPAYMENT: 'Part-payment', FORECLOSURE: 'Foreclosure'};
const TONE = {SUBMITTED: 'grey', UNDER_REVIEW: 'amber', APPROVED: 'blue', REJECTED: 'red', DISBURSED: 'green', ACTIVE: 'green', CLOSED: 'grey',
  NOT_SUBMITTED: 'grey', PENDING: 'amber', VERIFIED: 'green', OPEN: 'amber', IN_PROGRESS: 'blue', RESOLVED: 'green'};
const pill = s => `<span class="pill t-${TONE[s] || 'grey'}">${LABEL[s] || esc(s)}</span>`;

/* ---------- icons ---------- */
const PATHS = {
  home: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10', user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0',
  briefcase: 'M3 8h18v12H3zM9 8V5h6v3M3 13h18', building: 'M5 21V4h9v17M14 9h5v12M8 8h3M8 12h3M8 16h3M3 21h18',
  car: 'M4 16v-4l2-5h12l2 5v4M4 16h16M4 16v3h3v-3M17 16v3h3v-3M7 12h10', rupee: 'M7 5h10M7 9h10M7 5h2c4 0 5 2 5 4s-1 4-5 4H7l7 7',
  doc: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6', shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4',
  pin: 'M12 21s7-6 7-11a7 7 0 10-14 0c0 5 7 11 7 11zM12 12a2 2 0 100-4 2 2 0 000 4z',
  phone: 'M6 3h4l2 5-2.5 1.5a11 11 0 005 5L16 12l5 2v4a2 2 0 01-2 2A16 16 0 014 5a2 2 0 012-2z',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2', ticket: 'M4 6h16v4a2 2 0 000 4v4H4v-4a2 2 0 000-4zM10 6v12',
  users: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2 20a7 7 0 0114 0M17 11a3 3 0 100-6M22 20a6 6 0 00-4-5.6',
  calc: 'M5 3h14v18H5zM8 7h8M8 12h2M12 12h2M8 16h2M12 16h2', wallet: 'M3 7h16a2 2 0 012 2v10H5a2 2 0 01-2-2zM3 7l2-3h12v3M16 13h3',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01', check: 'M5 12l5 5 9-10', menu: 'M4 6h16M4 12h16M4 18h16'
};
const icon = n => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${PATHS[n] || ''}"/></svg>`;
const TYPE_ICON = {HOME: 'home', PERSONAL: 'user', BUSINESS: 'briefcase', PROPERTY: 'building', VEHICLE: 'car'};
const typeIcon = t => icon(TYPE_ICON[t] || 'rupee');

/* ---------- session and api ---------- */
const S = {
  token: localStorage.getItem('sf_token'),
  user: JSON.parse(localStorage.getItem('sf_user') || 'null'),
  products: null
};

function setSession(r) {
  S.token = r.token; S.user = {fullName: r.fullName, email: r.email, role: r.role};
  localStorage.setItem('sf_token', S.token); localStorage.setItem('sf_user', JSON.stringify(S.user));
}
function signOut() {
  S.token = null; S.user = null;
  localStorage.removeItem('sf_token'); localStorage.removeItem('sf_user');
}

async function api(path, opt = {}) {
  const headers = {};
  if (S.token) headers.Authorization = 'Bearer ' + S.token;
  let body = opt.body;
  if (body && !(body instanceof FormData)) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(body); }
  const res = await fetch('/api' + path, {method: opt.method || 'GET', headers, body});
  if (opt.blob && res.ok) return res.blob();
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && S.token) { signOut(); location.hash = '#/login'; }
    throw new Error(data.message || 'Something went wrong. Try again');
  }
  return data;
}

async function products() {
  if (!S.products) S.products = await api('/products');
  return S.products;
}

/* ---------- small ui helpers ---------- */
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('show'), 3200);
}

function modal(title, html) {
  closeModal();
  const d = document.createElement('dialog');
  d.className = 'modal';
  d.innerHTML = `<div class="m-body"><div class="m-head"><h3>${esc(title)}</h3><button class="x" aria-label="Close">&times;</button></div>${html}</div>`;
  document.body.appendChild(d);
  $('.x', d).onclick = closeModal;
  d.addEventListener('click', e => { if (e.target === d) closeModal(); });
  d.addEventListener('close', () => d.remove());
  d.showModal();
  return d;
}
function closeModal() { $$('dialog.modal').forEach(d => { try { d.close(); } catch (e) { /* already closed */ } d.remove(); }); }

function printDoc(title, body) {
  const w = window.open('', '_blank');
  if (!w) { toast('Allow pop-ups to open this document'); return; }
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>
    body{font:14px/1.5 Arial,sans-serif;color:#16212C;max-width:780px;margin:2rem auto;padding:0 1rem}
    h1{font-size:22px;margin:0}h2{font-size:16px;margin:1.2rem 0 .3rem}
    table{width:100%;border-collapse:collapse;margin:.8rem 0}th,td{border:1px solid #ccc;padding:6px 8px;text-align:left;font-size:12.5px}
    td.r,th.r{text-align:right}.head{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid #BF2A30;padding-bottom:.6rem;margin-bottom:1rem}
    .muted{color:#566574;font-size:12px}.sign{margin-top:3rem}</style></head><body>${body}
    <script>window.onload=function(){window.print()}<\/script></body></html>`);
  w.document.close();
}

function downloadCsv(name, rows) {
  const csv = rows.map(r => r.map(c => '"' + String(c ?? '').replace(/"/g, '""') + '"').join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], {type: 'text/csv'}));
  a.download = name; a.click(); URL.revokeObjectURL(a.href);
}

async function downloadDoc(id, name) {
  try {
    const blob = await api('/documents/' + id, {blob: true});
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
    URL.revokeObjectURL(a.href);
  } catch (x) { toast(x.message); }
}
function bindDownloads(root) {
  $$('[data-doc]', root).forEach(b => b.onclick = () => downloadDoc(b.dataset.doc, b.dataset.name));
}

/* ---------- EMI maths and calculator widget ---------- */
function emi(p, annual, n) {
  const r = annual / 12 / 100;
  const e = r === 0 ? p / n : p * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1);
  return {emi: e, total: e * n, interest: e * n - p};
}
function calcFields(p, amount, months, rate) {
  return `
    <label class="field"><span>Loan amount <b id="vA">${inr(amount)}</b></span>
      <input type="range" id="rA" min="${p.minAmount}" max="${p.maxAmount}" step="${stepFor(p.maxAmount)}" value="${amount}"></label>
    <label class="field"><span>Tenure <b id="vT">${years(months)}</b></span>
      <input type="range" id="rT" min="${p.minTenureMonths}" max="${p.maxTenureMonths}" step="1" value="${months}"></label>
    <div class="result">
      <small>Monthly EMI at ${rate ?? p.interestRate}% a year</small>
      <div class="emi" id="oE"></div>
      <div class="split" aria-hidden="true"><i id="bP"></i><i id="bI"></i></div>
      <div class="legend"><span>Principal <b id="oP"></b></span><span>Interest <b id="oI"></b></span></div>
    </div>`;
}
function bindCalc(p, onChange) {
  const rA = $('#rA'), rT = $('#rT');
  const paint = () => {
    const a = +rA.value, m = +rT.value, c = emi(a, +p.interestRate, m);
    $('#vA').textContent = inr(a); $('#vT').textContent = years(m);
    $('#oE').textContent = inr(c.emi); $('#oP').textContent = inr(a); $('#oI').textContent = inr(c.interest);
    $('#bP').style.width = (a / c.total * 100) + '%'; $('#bI').style.width = (c.interest / c.total * 100) + '%';
    if (onChange) onChange(a, m, c);
  };
  rA.oninput = rT.oninput = paint; paint();
}

/* ---------- chrome: header, footer, shells ---------- */
function renderHeader() {
  const ps = S.products || [];
  const dash = S.user && S.user.role === 'ADMIN' ? '#/admin' : '#/portal';
  $('#hdr').innerHTML = `
    <div class="util"><div class="wrap"><span>Customer care <b>1800-000-0000</b> (sample number)</span>
      <span><a href="#/branches">Find a branch</a><a href="#/faq">FAQs</a><a href="#/portal/support">Support</a></span></div></div>
    <div class="bar"><div class="wrap">
      <a class="brand" href="#/"><span class="mark" aria-hidden="true"></span>Santa Finance</a>
      <button class="burger" id="burger" aria-label="Open menu" aria-expanded="false" aria-controls="mainnav">${icon('menu')}</button>
      <nav id="mainnav" aria-label="Main">
        <div class="dd"><button class="navbtn" aria-haspopup="true">Loans</button>
          <div class="ddmenu">${ps.map(p => `<a href="#/loan/${p.id}">${typeIcon(p.type)}<span><b>${esc(p.name)}</b><small>from ${p.interestRate}% a year</small></span></a>`).join('')}</div></div>
        <a href="#/calculators">Calculators</a><a href="#/branches">Branches</a><a href="#/about">About us</a>
      </nav>
      <div class="acct">${S.user
        ? `<a class="btn ghost sm" href="${dash}">${S.user.role === 'ADMIN' ? 'Admin console' : 'My account'}</a><button class="btn sm" id="out">Sign out</button>`
        : `<a class="link" href="#/login" style="text-decoration:none;color:var(--ink)">Sign in</a><a class="btn sm" href="#/register">Apply now</a>`}</div>
    </div></div>`;
  const burger = $('#burger');
  burger.onclick = () => { const o = $('#mainnav').classList.toggle('open'); burger.setAttribute('aria-expanded', o); };
  $$('#mainnav a').forEach(a => a.addEventListener('click', () => $('#mainnav').classList.remove('open')));
  const out = $('#out');
  if (out) out.onclick = () => { signOut(); location.hash = '#/'; renderHeader(); toast('You are signed out'); };
}

function renderFooter() {
  const ps = S.products || [];
  $('#ftr').innerHTML = `<div class="wrap">
    <div><a class="brand" href="#/"><span class="mark" aria-hidden="true"></span>Santa Finance</a>
      <p>Loans with the EMI shown up front, and a simple online account to manage them.</p></div>
    <div><h4>Loans</h4>${ps.map(p => `<a href="#/loan/${p.id}">${esc(p.name)}</a>`).join('')}</div>
    <div><h4>Manage</h4><a href="#/portal">My account</a><a href="#/portal/loans">Pay EMI</a><a href="#/portal/profile">Complete KYC</a><a href="#/portal/support">Raise a request</a></div>
    <div><h4>Company</h4><a href="#/about">About us</a><a href="#/calculators">Calculators</a><a href="#/branches">Branches</a><a href="#/faq">FAQs</a></div>
    <p class="legal">Santa Finance is a demonstration lending platform built for learning. It is not a registered lender and no real loans, payments or credit checks are made. Rates, branches, phone numbers and the credit score are sample data.</p>
  </div>`;
}

function shell(kind, active, html, badges = {}) {
  const items = kind === 'admin'
    ? [['', 'Dashboard', 'chart'], ['applications', 'Applications', 'doc'], ['accounts', 'Loan accounts', 'wallet'],
       ['customers', 'Customers and KYC', 'users'], ['tickets', 'Support tickets', 'ticket'], ['products', 'Loan products', 'list']]
    : [['', 'Overview', 'home'], ['loans', 'My loans', 'wallet'], ['applications', 'Applications', 'doc'],
       ['profile', 'Profile and KYC', 'user'], ['support', 'Support', 'ticket']];
  const base = kind === 'admin' ? '#/admin' : '#/portal';
  app.innerHTML = `<div class="wrap shell"><nav class="side" aria-label="Account menu">
    <div class="who"><b>${esc(S.user.fullName)}</b><small>${esc(S.user.email)}</small></div>
    ${items.map(([k, l, i]) => `<a href="${base}${k ? '/' + k : ''}" ${k === active ? 'aria-current="page"' : ''}>${icon(i)}${l}${badges[k] ? `<span class="badge">${badges[k]}</span>` : ''}</a>`).join('')}
  </nav><div class="content">${html}</div></div>`;
}

const page = html => { app.innerHTML = `<div class="wrap page">${html}</div>`; };

/* ---------- routing helpers ---------- */
function need(role) {
  if (!S.user) { sessionStorage.setItem('sf_next', location.hash); location.hash = '#/login'; return false; }
  if (role && S.user.role !== role) { location.hash = S.user.role === 'ADMIN' ? '#/admin' : '#/portal'; return false; }
  return true;
}

async function route() {
  closeModal();
  const raw = (location.hash || '#/').slice(1);
  const [path, qs] = raw.split('?');
  const q = new URLSearchParams(qs || '');
  renderHeader();
  for (const [re, fn] of ROUTES) {
    const m = path.match(re);
    if (m) {
      try { await fn(m.slice(1), q); }
      catch (x) { page(`<div class="empty">${esc(x.message)}</div>`); }
      app.focus({preventScroll: true});
      window.scrollTo(0, 0);
      return;
    }
  }
  page('<div class="empty">That page does not exist. <a href="#/">Go to the home page</a>.</div>');
}
