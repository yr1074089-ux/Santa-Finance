'use strict';

function badgesOf(an) {
  const n = k => (an.byStatus.find(s => s.label === k) || {value: 0}).value;
  const b = {applications: n('SUBMITTED') + n('UNDER_REVIEW'), customers: an.pendingKyc, tickets: an.openTickets};
  Object.keys(b).forEach(k => { if (!b[k]) delete b[k]; });
  return b;
}
const adminShell = (active, an, html) => shell('admin', active, html, badgesOf(an));

function monthlyChart(m) {
  const max = Math.max(1, ...m.flatMap(x => [+x.disbursed, +x.collected]));
  return `<div class="chart-bars" role="img" aria-label="Disbursed and collected by month">${m.map(x => `<div class="col"><div class="pair">
    <i style="height:${+x.disbursed / max * 100}%" title="Disbursed ${inr(x.disbursed)}"></i><i style="height:${+x.collected / max * 100}%" title="Collected ${inr(x.collected)}"></i></div>
    <small>${esc(x.month)}</small></div>`).join('')}</div>
    <div class="key"><span><i></i>Disbursed</span><span><i class="r"></i>Collected</span></div>`;
}
function hbars(rows, label = l => l) {
  const max = Math.max(1, ...rows.map(r => r.value));
  return rows.map(r => `<div class="hbar"><span>${esc(label(r.label))}</span><span class="t"><i style="width:${r.value / max * 100}%"></i></span><b>${r.value}</b></div>`).join('');
}

/* ---------------- dashboard ---------------- */
async function adminHome() {
  if (!need('ADMIN')) return;
  const [an, apps] = await Promise.all([api('/admin/analytics'), api('/admin/applications')]);
  const queue = apps.filter(a => ['SUBMITTED', 'UNDER_REVIEW', 'APPROVED'].includes(a.status)).slice(0, 6);
  adminShell('', an, `<div class="content-head"><h2>Dashboard</h2></div>
    <div class="cards">
      <div class="card accent"><small>Total disbursed</small><b>${inr(an.totalDisbursed)}</b></div>
      <div class="card good"><small>Total collected</small><b>${inr(an.totalCollected)}</b></div>
      <div class="card"><small>Portfolio outstanding</small><b>${inr(an.portfolioOutstanding)}</b></div>
      <div class="card"><small>Active loan accounts</small><b>${an.activeAccounts}</b></div>
      <div class="card ${an.overdueAccounts ? 'accent' : ''}"><small>Overdue accounts</small><b>${an.overdueAccounts}</b></div>
      <div class="card"><small>KYC waiting for review</small><b>${an.pendingKyc}</b></div>
      <div class="card"><small>Open support tickets</small><b>${an.openTickets}</b></div>
    </div>
    <div class="grid2">
      <div class="panel"><h3>Disbursed and collected, last 6 months</h3>${monthlyChart(an.monthly)}</div>
      <div class="panel"><h3>Applications by status</h3>${hbars(an.byStatus, l => LABEL[l] || l)}</div>
    </div>
    <div class="grid2">
      <div class="panel"><h3>Applications by loan</h3>${an.byProduct.length ? hbars(an.byProduct) : '<p class="hint">No applications yet.</p>'}</div>
      <div class="panel"><h3>Needs your action</h3>
        ${queue.length ? queue.map(a => `<div class="loan-row" style="grid-template-columns:1fr auto">
          <div><b>${esc(a.applicantName)}</b><small>${esc(a.productName)} | ${inr(a.amount)}</small></div>${pill(a.status)}</div>`).join('') + '<p style="margin:.8rem 0 0"><a href="#/admin/applications">Open applications</a></p>'
          : '<p class="hint">Nothing waiting. New applications appear here.</p>'}</div>
    </div>`);
}

/* ---------------- applications ---------------- */
async function adminApplications(p, q) {
  if (!need('ADMIN')) return;
  const filter = q.get('s') || '';
  const [an, list] = await Promise.all([api('/admin/analytics'), api('/admin/applications' + (filter ? '?status=' + filter : ''))]);
  adminShell('applications', an, `<div class="content-head"><h2>Applications</h2>
      <label class="field" style="margin:0;min-width:210px"><select id="flt" aria-label="Filter by status"><option value="">All applications</option>
      ${Object.keys(LABEL).filter(k => ['SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'DISBURSED'].includes(k)).map(k => `<option value="${k}" ${k === filter ? 'selected' : ''}>${LABEL[k]}</option>`).join('')}</select></label></div>
    ${list.length ? list.map(a => `
      <details class="app"><summary><b>${esc(a.refNo)}</b><span>${esc(a.applicantName)}<br><small>${esc(a.productName)}</small></span><span>${inr(a.amount)}</span>${pill(a.status)}</summary>
        <div class="detail"><dl class="kv"><div><dt>Applicant</dt><dd>${esc(a.applicantName)}<br><small>${esc(a.applicantEmail)}</small></dd></div>
          <div><dt>Loan amount</dt><dd>${inr(a.amount)}</dd></div><div><dt>Tenure</dt><dd>${years(a.tenureMonths)}</dd></div><div><dt>Rate</dt><dd>${a.interestRate}% a year</dd></div>
          <div><dt>EMI</dt><dd>${inr2(a.emi)}</dd></div><div><dt>Monthly income</dt><dd>${inr(a.monthlyIncome)}</dd></div>
          <div><dt>EMI to income</dt><dd>${Math.round(a.emi / a.monthlyIncome * 100)}%</dd></div><div><dt>Applied on</dt><dd>${when(a.createdAt)}</dd></div>
          ${a.purpose ? `<div><dt>Purpose</dt><dd>${esc(a.purpose)}</dd></div>` : ''}</dl>
          <h3>Documents</h3>${a.documents.length ? `<ul class="docs">${a.documents.map(d => `<li>${esc(d.name)} <button class="btn ghost sm" data-doc="${d.id}" data-name="${esc(d.name)}">Download</button></li>`).join('')}</ul>` : '<p class="hint">No documents uploaded.</p>'}
          ${a.status === 'DISBURSED' ? `<p class="hint">This loan is disbursed. ${a.remarks ? 'Remarks: ' + esc(a.remarks) : ''}</p>` : `
          <label class="field"><span>Remarks (required to reject)</span><textarea rows="2" maxlength="500" data-rem="${a.id}">${esc(a.remarks)}</textarea></label>
          <div class="acts-row">
            ${a.status === 'APPROVED' ? `<button class="btn pine sm" data-disb="${a.id}">Disburse loan</button>` : `
            <button class="btn ghost sm" data-d="UNDER_REVIEW" data-id="${a.id}">Mark under review</button>
            <button class="btn pine sm" data-d="APPROVED" data-id="${a.id}">Approve</button>`}
            <button class="btn sm" data-d="REJECTED" data-id="${a.id}">Reject</button></div>
          ${a.status === 'APPROVED' ? '<p class="hint" style="margin-top:.6rem">Disbursal needs the customer\'s KYC to be verified. Check Customers and KYC.</p>' : ''}`}
        </div></details>`).join('') : '<div class="empty">No applications match this filter.</div>'}`);
  $('#flt').onchange = e => { location.hash = '#/admin/applications' + (e.target.value ? '?s=' + e.target.value : ''); };
  bindDownloads(app);
  $$('[data-d]').forEach(b => b.onclick = async () => {
    try { await api(`/admin/applications/${b.dataset.id}/decision`, {method: 'PUT', body: {status: b.dataset.d, remarks: $(`[data-rem="${b.dataset.id}"]`).value}}); toast('Application updated'); adminApplications(p, q); }
    catch (x) { toast(x.message); }
  });
  $$('[data-disb]').forEach(b => b.onclick = async () => {
    b.disabled = true;
    try { const r = await api(`/admin/applications/${b.dataset.disb}/disburse`, {method: 'POST'}); toast(`Loan disbursed. Account ${r.accountNo} created.`); adminApplications(p, q); }
    catch (x) { toast(x.message); b.disabled = false; }
  });
}

/* ---------------- loan accounts ---------------- */
async function adminAccounts() {
  if (!need('ADMIN')) return;
  const [an, list] = await Promise.all([api('/admin/analytics'), api('/admin/accounts')]);
  adminShell('accounts', an, `<div class="content-head"><h2>Loan accounts</h2></div>
    ${list.length ? `<div class="scroll"><table><thead><tr><th>Account</th><th>Customer</th><th class="num">Outstanding</th><th class="num">EMI</th><th>Next due</th><th>Status</th><th></th></tr></thead><tbody>
    ${list.map(a => `<tr><td><b>${esc(a.accountNo)}</b><br><small>${esc(a.productName)}</small></td><td>${esc(a.customerName)}<br><small>${esc(a.customerEmail)}</small></td>
      <td class="num">${inr(a.outstanding)}</td><td class="num">${inr2(a.emi)}</td><td>${a.status === 'ACTIVE' ? when(a.nextDueDate) : '-'}</td>
      <td>${a.overdueDays > 0 ? `<span class="pill t-red">Overdue ${a.overdueDays}d</span>` : pill(a.status)}</td>
      <td><button class="btn ghost sm" data-a="${a.id}">Payments</button></td></tr>`).join('')}</tbody></table></div>`
    : '<div class="empty">No loans have been disbursed yet. Approve an application and disburse it to create a loan account.</div>'}`);
  $$('[data-a]').forEach(b => b.onclick = async () => {
    try {
      const pays = await api(`/accounts/${b.dataset.a}/payments`), a = list.find(x => x.id == b.dataset.a);
      modal(`${a.accountNo} payments`, `<p class="hint">${esc(a.customerName)} | ${esc(a.productName)} | Outstanding ${inr2(a.outstanding)}</p>
        <div class="scroll"><table><thead><tr><th>Date</th><th>Type</th><th class="num">Amount</th></tr></thead><tbody>
        ${pays.map(p => `<tr><td>${when(p.paidAt)}</td><td>${LABEL[p.type]}</td><td class="num">${inr2(p.amount)}</td></tr>`).join('') || '<tr><td colspan="3">No payments yet</td></tr>'}</tbody></table></div>`);
    } catch (x) { toast(x.message); }
  });
}

/* ---------------- customers and KYC ---------------- */
async function adminCustomers() {
  if (!need('ADMIN')) return;
  const [an, list] = await Promise.all([api('/admin/analytics'), api('/admin/customers')]);
  adminShell('customers', an, `<div class="content-head"><h2>Customers and KYC</h2></div>
    ${list.length ? `<div class="scroll"><table><thead><tr><th>Customer</th><th>Mobile</th><th>City</th><th>KYC</th><th class="num">Loans</th><th>Joined</th><th></th></tr></thead><tbody>
    ${list.map(c => `<tr><td><b>${esc(c.fullName)}</b><br><small>${esc(c.email)}</small></td><td>${esc(c.phone)}</td><td>${esc(c.city || '-')}</td><td>${pill(c.kycStatus || 'NOT_SUBMITTED')}</td>
      <td class="num">${c.loans}</td><td>${when(c.createdAt)}</td><td>${c.kycStatus === 'PENDING' ? `<button class="btn sm" data-k="${c.id}">Review KYC</button>` : ''}</td></tr>`).join('')}</tbody></table></div>`
    : '<div class="empty">No customers have registered yet.</div>'}`);
  $$('[data-k]').forEach(b => b.onclick = () => {
    const c = list.find(x => x.id == b.dataset.k);
    const d = modal('Review KYC', `<dl class="kv"><div><dt>Name</dt><dd>${esc(c.fullName)}</dd></div><div><dt>PAN</dt><dd>${esc(c.pan)}</dd></div><div><dt>Date of birth</dt><dd>${when(c.dob)}</dd></div>
      <div><dt>City and pincode</dt><dd>${esc(c.city)} ${esc(c.pincode)}</dd></div></dl><p><b>Address:</b> ${esc(c.address)}</p>
      <p class="hint">Check these details against the customer's documents before you verify.</p>
      <label class="field"><span>Remarks (required to reject)</span><textarea id="kRem" rows="2" maxlength="300"></textarea></label>
      <p class="err" id="mErr" role="alert"></p><div class="acts-row"><button class="btn pine" data-s="VERIFIED">Verify KYC</button><button class="btn" data-s="REJECTED">Reject KYC</button></div>`);
    $$('[data-s]', d).forEach(x => x.onclick = async () => {
      try { await api(`/admin/customers/${c.id}/kyc`, {method: 'PUT', body: {status: x.dataset.s, remarks: $('#kRem', d).value}}); closeModal(); toast('KYC ' + (x.dataset.s === 'VERIFIED' ? 'verified' : 'rejected')); adminCustomers(); }
      catch (e) { $('#mErr', d).textContent = e.message; }
    });
  });
}

/* ---------------- tickets ---------------- */
async function adminTickets() {
  if (!need('ADMIN')) return;
  const [an, list] = await Promise.all([api('/admin/analytics'), api('/admin/tickets')]);
  adminShell('tickets', an, `<div class="content-head"><h2>Support tickets</h2></div>
    ${list.length ? list.map(t => `<div class="ticket"><div class="top"><b>${esc(t.subject)}</b>${pill(t.status)}</div>
      <small>${esc(t.ticketNo)} | ${esc(t.category)} | ${esc(t.customerName)} (${esc(t.customerEmail)}) | ${whenTime(t.createdAt)}</small>
      <p style="margin:.5rem 0">${esc(t.description)}</p>
      <label class="field"><span>Response</span><textarea rows="2" maxlength="1000" data-resp="${t.id}">${esc(t.response)}</textarea></label>
      <div class="acts-row"><select data-st="${t.id}" style="width:auto" aria-label="Ticket status">${['OPEN', 'IN_PROGRESS', 'RESOLVED'].map(s => `<option value="${s}" ${s === t.status ? 'selected' : ''}>${LABEL[s]}</option>`).join('')}</select>
      <button class="btn sm" data-save="${t.id}">Save</button></div></div>`).join('') : '<div class="empty">No support tickets yet.</div>'}`);
  $$('[data-save]').forEach(b => b.onclick = async () => {
    try { await api('/admin/tickets/' + b.dataset.save, {method: 'PUT', body: {status: $(`[data-st="${b.dataset.save}"]`).value, response: $(`[data-resp="${b.dataset.save}"]`).value}}); toast('Ticket updated'); adminTickets(); }
    catch (x) { toast(x.message); }
  });
}

/* ---------------- products ---------------- */
async function adminProducts() {
  if (!need('ADMIN')) return;
  const [an, list] = await Promise.all([api('/admin/analytics'), api('/admin/products')]);
  adminShell('products', an, `<div class="content-head"><h2>Loan products</h2></div>
    <div class="scroll"><table><thead><tr><th>Name</th><th>Type</th><th>Amount range</th><th>Tenure</th><th class="num">Rate</th><th>Status</th><th></th></tr></thead><tbody>
    ${list.map(p => `<tr><td>${esc(p.name)}</td><td>${p.type}</td><td>${inr(p.minAmount)} to ${inr(p.maxAmount)}</td><td>${years(p.minTenureMonths)} to ${years(p.maxTenureMonths)}</td><td class="num">${p.interestRate}%</td>
      <td>${p.active ? pill('ACTIVE') : '<span class="pill t-grey">Hidden</span>'}</td><td><button class="btn ghost sm" data-e="${p.id}">Edit</button></td></tr>`).join('')}</tbody></table></div>
    <div id="formBox" style="margin-top:1.4rem"></div>`);
  const form = p => `<form id="pf" class="panel" novalidate><h3>${p ? 'Edit ' + esc(p.name) : 'Add a loan product'}</h3>
    <div class="row2"><label class="field"><span>Name</span><input name="name" value="${esc(p?.name)}" required></label>
      <label class="field"><span>Type</span><select name="type">${['HOME', 'PERSONAL', 'BUSINESS', 'PROPERTY', 'VEHICLE'].map(t => `<option ${p?.type === t ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>
    <label class="field"><span>Short description</span><input name="description" maxlength="500" value="${esc(p?.description)}"></label>
    <div class="row2"><label class="field"><span>Minimum amount</span><input name="minAmount" type="number" value="${p?.minAmount ?? ''}" required></label>
      <label class="field"><span>Maximum amount</span><input name="maxAmount" type="number" value="${p?.maxAmount ?? ''}" required></label>
      <label class="field"><span>Minimum tenure (months)</span><input name="minTenureMonths" type="number" value="${p?.minTenureMonths ?? ''}" required></label>
      <label class="field"><span>Maximum tenure (months)</span><input name="maxTenureMonths" type="number" value="${p?.maxTenureMonths ?? ''}" required></label>
      <label class="field"><span>Interest rate (% a year)</span><input name="interestRate" type="number" step="0.01" value="${p?.interestRate ?? ''}" required></label>
      <label class="field"><span>Status</span><select name="active"><option value="true" ${p?.active !== false ? 'selected' : ''}>Active</option><option value="false" ${p?.active === false ? 'selected' : ''}>Hidden</option></select></label>
      <label class="field"><span>Processing fee (%)</span><input name="processingFeePercent" type="number" step="0.01" value="${p?.processingFeePercent ?? 0}"></label>
      <label class="field"><span>Part-payment and foreclosure charge (%)</span><input name="prepaymentChargePercent" type="number" step="0.01" value="${p?.prepaymentChargePercent ?? 0}"></label></div>
    <label class="field"><span>Features (one per line)</span><textarea name="features" rows="3" maxlength="1000">${esc(p?.features)}</textarea></label>
    <label class="field"><span>Eligibility (one per line)</span><textarea name="eligibility" rows="3" maxlength="1000">${esc(p?.eligibility)}</textarea></label>
    <label class="field"><span>Documents required (one per line)</span><textarea name="documentsRequired" rows="3" maxlength="1000">${esc(p?.documentsRequired)}</textarea></label>
    <p class="err" id="err" role="alert"></p><button class="btn">${p ? 'Save changes' : 'Add product'}</button> ${p ? '<button type="button" class="btn ghost" id="cancel">Cancel</button>' : ''}</form>`;
  const show = p => {
    $('#formBox').innerHTML = form(p);
    const c = $('#cancel'); if (c) c.onclick = () => show(null);
    $('#pf').onsubmit = async e => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.target));
      const body = {name: f.name, type: f.type, description: f.description, minAmount: +f.minAmount, maxAmount: +f.maxAmount,
        minTenureMonths: +f.minTenureMonths, maxTenureMonths: +f.maxTenureMonths, interestRate: +f.interestRate, active: f.active === 'true',
        features: f.features, eligibility: f.eligibility, documentsRequired: f.documentsRequired,
        processingFeePercent: +f.processingFeePercent, prepaymentChargePercent: +f.prepaymentChargePercent};
      try { await api(p ? '/admin/products/' + p.id : '/admin/products', {method: p ? 'PUT' : 'POST', body}); S.products = null; toast(p ? 'Product saved' : 'Product added'); adminProducts(); }
      catch (x) { $('#err').textContent = x.message; }
    };
  };
  show(null);
  $$('[data-e]').forEach(b => b.onclick = () => { show(list.find(x => x.id == b.dataset.e)); $('#formBox').scrollIntoView(); });
}

on(/^\/admin$/, adminHome);
on(/^\/admin\/applications$/, adminApplications);
on(/^\/admin\/accounts$/, adminAccounts);
on(/^\/admin\/customers$/, adminCustomers);
on(/^\/admin\/tickets$/, adminTickets);
on(/^\/admin\/products$/, adminProducts);
