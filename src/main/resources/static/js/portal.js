'use strict';

const MODE = {UPI: 'UPI', NETBANKING: 'Net banking', DEBIT_CARD: 'Debit card'};
const sum = (list, f) => list.reduce((t, x) => t + (+f(x) || 0), 0);

function gauge(score) {
  const f = Math.max(0, Math.min(1, (score - 300) / 600)), L = Math.PI * 80;
  const color = score >= 750 ? '#1D6A52' : score >= 650 ? '#B7791F' : '#BF2A30';
  const arc = 'M20 100 A80 80 0 0 1 180 100';
  return `<div class="gauge"><svg viewBox="0 0 200 110" role="img" aria-label="Sample credit score ${score}">
    <path d="${arc}" fill="none" stroke="#E6EBF0" stroke-width="16" stroke-linecap="round"/>
    <path d="${arc}" fill="none" stroke="${color}" stroke-width="16" stroke-linecap="round" stroke-dasharray="${f * L} ${L}"/></svg>
    <div class="score">${score}</div><small>out of 900</small></div>`;
}

function kycBanner(prof) {
  const s = prof.kycStatus;
  if (s === 'VERIFIED') return '';
  const link = '<a href="#/portal/profile">Go to Profile and KYC</a>';
  if (s === 'PENDING') return `<div class="alert blue"><span class="grow"><b>Your KYC is in review.</b> We will update you here once it is verified.</span></div>`;
  if (s === 'REJECTED') return `<div class="alert red"><span class="grow"><b>Your KYC was rejected.</b> ${esc(prof.kycRemarks || '')} ${link}</span></div>`;
  return `<div class="alert amber"><span class="grow"><b>Complete your KYC.</b> Approved loans are paid out only after KYC is verified. ${link}</span></div>`;
}

function dueText(a) {
  if (a.overdueDays > 0) return `<span class="pill t-red">Overdue ${a.overdueDays} day${a.overdueDays > 1 ? 's' : ''}</span>`;
  const days = Math.ceil((new Date(a.nextDueDate) - new Date(new Date().toDateString())) / 86400000);
  return days === 0 ? '<span class="pill t-amber">Due today</span>' : days <= 7 ? `<span class="pill t-amber">Due in ${days} day${days > 1 ? 's' : ''}</span>` : '';
}

/* ---------------- overview ---------------- */
async function portalHome() {
  if (!need('CUSTOMER')) return;
  const [prof, accs, apps] = await Promise.all([api('/profile'), api('/accounts'), api('/applications/mine')]);
  const active = accs.filter(a => a.status === 'ACTIVE');
  const next = [...active].sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate))[0];
  const pending = apps.filter(a => ['SUBMITTED', 'UNDER_REVIEW', 'APPROVED'].includes(a.status));
  const first = prof.fullName.split(' ')[0];
  shell('portal', '', `
    <div class="content-head"><h2>Hello, ${esc(first)}</h2><a class="btn" href="#/">Apply for a new loan</a></div>
    ${kycBanner(prof)}
    ${active.filter(a => a.overdueDays > 0).map(a => `<div class="alert red"><span class="grow"><b>${esc(a.productName)} EMI is overdue.</b> Pay ${inr2(a.emi)} now to avoid further delay.</span><a href="#/portal/loans/${a.id}">Pay now</a></div>`).join('')}
    <div class="cards">
      <div class="card accent"><small>Total outstanding</small><b>${inr(sum(active, a => a.outstanding))}</b><small>across ${active.length} active loan${active.length === 1 ? '' : 's'}</small></div>
      <div class="card"><small>Next EMI</small><b>${next ? inr2(next.emi) : '-'}</b><small>${next ? `${when(next.nextDueDate)} ${esc(next.productName)}` : 'No EMI due'}</small></div>
      <div class="card good"><small>Applications in progress</small><b>${pending.length}</b><small><a href="#/portal/applications">View applications</a></small></div>
    </div>
    <div class="grid2">
      <div class="panel"><h3>Your loans</h3>
        ${accs.length ? accs.map(a => `<div class="loan-row">
          <div><b>${esc(a.productName)}</b><small>${esc(a.accountNo)}</small></div>
          <div><small>Outstanding</small><b>${inr(a.outstanding)}</b></div>
          <div><small>${a.status === 'ACTIVE' ? 'Next due ' + when(a.nextDueDate) : 'Closed ' + when(a.closedOn)}</small>${a.status === 'ACTIVE' ? `<b>${inr2(a.emi)}</b>${dueText(a)}` : pill('CLOSED')}</div>
          <a class="btn ${a.status === 'ACTIVE' ? '' : 'ghost'} sm" href="#/portal/loans/${a.id}">${a.status === 'ACTIVE' ? 'Pay EMI' : 'View'}</a></div>`).join('')
        : '<div class="empty">You have no loan accounts yet. Once a loan is disbursed it appears here.</div>'}
      </div>
      <div class="panel"><h3>Sample credit score</h3>
        ${prof.creditScore ? gauge(prof.creditScore) + '<p class="hint" style="margin-top:.6rem">This is a sample score for the demo. It is not from a credit bureau.</p>'
          : '<p class="hint">Complete your KYC to see your sample credit score.</p>'}
      </div>
    </div>
    <div class="panel"><h3>Recent applications</h3>
      ${apps.length ? `<table><thead><tr><th>Reference</th><th>Loan</th><th class="num">Amount</th><th>Status</th></tr></thead><tbody>
        ${apps.slice(0, 4).map(a => `<tr><td>${esc(a.refNo)}</td><td>${esc(a.productName)}</td><td class="num">${inr(a.amount)}</td><td>${pill(a.status)}</td></tr>`).join('')}</tbody></table>`
        : '<div class="empty">No applications yet. <a href="#/">Pick a loan</a> to get started.</div>'}
    </div>`);
}

/* ---------------- loans list ---------------- */
async function portalLoans() {
  if (!need('CUSTOMER')) return;
  const accs = await api('/accounts');
  shell('portal', 'loans', `<div class="content-head"><h2>My loans</h2></div>
    ${accs.length ? accs.map(a => {
      const repaid = Math.round((a.principal - a.outstanding) / a.principal * 100);
      return `<div class="panel" style="margin-bottom:1rem">
        <div class="content-head" style="margin-bottom:.4rem"><div><h3 style="margin:0">${esc(a.productName)}</h3><small>${esc(a.accountNo)}</small></div>${pill(a.status)}</div>
        <div class="progress" aria-label="${repaid}% repaid"><i style="width:${repaid}%"></i></div>
        <small>${repaid}% repaid, ${a.remainingEmis} EMIs left</small>
        <dl class="kv" style="margin-top:.8rem"><div><dt>Loan amount</dt><dd>${inr(a.principal)}</dd></div><div><dt>Outstanding</dt><dd>${inr(a.outstanding)}</dd></div>
          <div><dt>EMI</dt><dd>${inr2(a.emi)}</dd></div><div><dt>${a.status === 'ACTIVE' ? 'Next due' : 'Closed on'}</dt><dd>${when(a.status === 'ACTIVE' ? a.nextDueDate : a.closedOn)} ${a.status === 'ACTIVE' ? dueText(a) : ''}</dd></div></dl>
        <a class="btn sm" href="#/portal/loans/${a.id}">Manage loan</a></div>`;
    }).join('') : '<div class="empty">You have no loan accounts yet. Apply for a loan and, once it is approved and disbursed, it will appear here.</div>'}`);
}

/* ---------------- documents ---------------- */
function docHead(title) {
  return `<div class="head"><div><h1>Santa Finance</h1><span class="muted">${esc(title)}</span></div><span class="muted">Generated ${whenTime(new Date())}</span></div>`;
}
function receiptDoc(a, p) {
  printDoc('Receipt ' + p.receiptNo, `${docHead('Payment receipt')}
    <table><tbody>
      <tr><th>Receipt number</th><td>${esc(p.receiptNo)}</td></tr><tr><th>Customer</th><td>${esc(S.user.fullName)}</td></tr>
      <tr><th>Loan account</th><td>${esc(a.accountNo)} (${esc(a.productName)})</td></tr><tr><th>Payment type</th><td>${LABEL[p.type]}</td></tr>
      <tr><th>Date</th><td>${whenTime(p.paidAt)}</td></tr><tr><th>Mode</th><td>${MODE[p.mode] || esc(p.mode)}</td></tr><tr><th>Reference</th><td>${esc(p.reference)}</td></tr>
      <tr><th>Principal</th><td>${inr2(p.principalPart)}</td></tr><tr><th>Interest</th><td>${inr2(p.interestPart)}</td></tr><tr><th>Charges</th><td>${inr2(p.charges)}</td></tr>
      <tr><th>Total paid</th><td><b>${inr2(p.amount)}</b></td></tr><tr><th>Balance after payment</th><td>${inr2(p.balanceAfter)}</td></tr></tbody></table>
    <p class="muted">Demo document. No real payment was made.</p>`);
}
function statementDoc(a, pays) {
  printDoc('Statement ' + a.accountNo, `${docHead('Loan account statement')}
    <table><tbody><tr><th>Customer</th><td>${esc(S.user.fullName)}</td><th>Account</th><td>${esc(a.accountNo)}</td></tr>
      <tr><th>Loan</th><td>${esc(a.productName)}</td><th>Loan amount</th><td>${inr2(a.principal)}</td></tr>
      <tr><th>Interest rate</th><td>${a.interestRate}% a year</td><th>Tenure</th><td>${years(a.tenureMonths)}</td></tr>
      <tr><th>Disbursed on</th><td>${when(a.disbursedOn)}</td><th>Outstanding</th><td>${inr2(a.outstanding)}</td></tr></tbody></table>
    <h2>Transactions</h2><table><thead><tr><th>Date</th><th>Type</th><th>Receipt</th><th class="r">Principal</th><th class="r">Interest</th><th class="r">Charges</th><th class="r">Paid</th><th class="r">Balance</th></tr></thead><tbody>
    ${[...pays].reverse().map(p => `<tr><td>${when(p.paidAt)}</td><td>${LABEL[p.type]}</td><td>${esc(p.receiptNo)}</td><td class="r">${inr2(p.principalPart)}</td><td class="r">${inr2(p.interestPart)}</td><td class="r">${inr2(p.charges)}</td><td class="r">${inr2(p.amount)}</td><td class="r">${inr2(p.balanceAfter)}</td></tr>`).join('') || '<tr><td colspan="8">No payments yet</td></tr>'}</tbody></table>
    <p class="muted">Demo document.</p>`);
}
function nocDoc(a) {
  printDoc('NOC ' + a.accountNo, `${docHead('No Objection Certificate')}
    <p>This is to certify that the loan account <b>${esc(a.accountNo)}</b> (${esc(a.productName)}) of <b>${esc(S.user.fullName)}</b>, for an original amount of ${inr2(a.principal)}, was fully repaid and closed on <b>${when(a.closedOn)}</b>.</p>
    <p>Santa Finance has no further claim against the borrower under this loan account.</p>
    <p class="sign">Authorised signatory, Santa Finance</p><p class="muted">Demo document. It has no legal validity.</p>`);
}

/* ---------------- payment dialogs ---------------- */
const modeRadios = () => `<div class="modes" role="radiogroup" aria-label="Payment mode">${Object.entries(MODE).map(([k, v], i) =>
  `<label><input type="radio" name="mode" value="${k}" ${i === 0 ? 'checked' : ''}>${v}</label>`).join('')}</div>`;
const chosenMode = d => $('input[name=mode]:checked', d).value;
const SANDBOX = '<p class="hint">Payments here are simulated. No money moves.</p>';

function payEmiDialog(a, reload) {
  const d = modal('Pay EMI', `<div class="sum"><div><span>${esc(a.productName)}</span><span>${esc(a.accountNo)}</span></div>
    <div><span>Due date</span><span>${when(a.nextDueDate)}</span></div><div class="tot"><span>Amount</span><span>${inr2(a.emi)}</span></div></div>
    ${modeRadios()}<p class="err" id="mErr" role="alert"></p><button class="btn block" id="mGo">Pay ${inr2(a.emi)}</button>${SANDBOX}`);
  $('#mGo', d).onclick = async e => {
    e.target.disabled = true;
    try { await api(`/accounts/${a.id}/pay`, {method: 'POST', body: {mode: chosenMode(d)}}); closeModal(); toast('EMI paid. Your receipt is under Payments.'); reload(); }
    catch (x) { $('#mErr', d).textContent = x.message; e.target.disabled = false; }
  };
}

function prepayDialog(a, reload) {
  const pct = +a.prepaymentChargePercent || 0, r = a.interestRate / 1200;
  const d = modal('Part-payment', `<label class="field"><span>Amount to pay (INR)</span><input id="pAmt" type="number" min="1000" max="${a.outstanding - 1}" step="1000" placeholder="Minimum 1,000"></label>
    <div class="sum" id="pSum"></div>${modeRadios()}<p class="err" id="mErr" role="alert"></p><button class="btn block" id="mGo">Pay now</button>${SANDBOX}`);
  const draw = () => {
    const amt = +$('#pAmt', d).value || 0, ch = amt * pct / 100;
    let note = '';
    if (amt >= 1000 && amt < a.outstanding && a.emi > (a.outstanding - amt) * r) {
      const n = Math.ceil(-Math.log(1 - (a.outstanding - amt) * r / a.emi) / Math.log(1 + r));
      note = `<div><span>Loan ends about</span><span>${Math.max(a.remainingEmis - n, 0)} months sooner</span></div>`;
    }
    $('#pSum', d).innerHTML = `<div><span>Part-payment</span><span>${inr2(amt)}</span></div><div><span>Charge (${pct}%)</span><span>${inr2(ch)}</span></div>${note}
      <div class="tot"><span>Total</span><span>${inr2(amt + ch)}</span></div>`;
  };
  $('#pAmt', d).oninput = draw; draw();
  $('#mGo', d).onclick = async e => {
    e.target.disabled = true;
    try { await api(`/accounts/${a.id}/prepay`, {method: 'POST', body: {mode: chosenMode(d), amount: +$('#pAmt', d).value}}); closeModal(); toast('Part-payment received. Your EMI stays the same and the loan ends sooner.'); reload(); }
    catch (x) { $('#mErr', d).textContent = x.message; e.target.disabled = false; }
  };
}

async function forecloseDialog(a, reload) {
  const q = await api(`/accounts/${a.id}/foreclosure-quote`);
  const d = modal('Foreclose loan', `<div class="sum"><div><span>Outstanding principal</span><span>${inr2(q.outstanding)}</span></div>
    <div><span>Accrued interest</span><span>${inr2(q.accruedInterest)}</span></div><div><span>Foreclosure charges</span><span>${inr2(q.charges)}</span></div>
    <div class="tot"><span>Total to close</span><span>${inr2(q.total)}</span></div></div>
    ${modeRadios()}<p class="err" id="mErr" role="alert"></p><button class="btn block" id="mGo">Pay ${inr2(q.total)} and close loan</button>${SANDBOX}`);
  $('#mGo', d).onclick = async e => {
    e.target.disabled = true;
    try { await api(`/accounts/${a.id}/foreclose`, {method: 'POST', body: {mode: chosenMode(d)}}); closeModal(); toast('Loan closed. You can now download your NOC.'); reload(); }
    catch (x) { $('#mErr', d).textContent = x.message; e.target.disabled = false; }
  };
}

/* ---------------- loan account ---------------- */
async function portalLoan([id], q) {
  if (!need('CUSTOMER')) return;
  const tab = q.get('t') || 'schedule';
  const [a, sched, pays] = await Promise.all([api('/accounts/' + id), api(`/accounts/${id}/schedule`), api(`/accounts/${id}/payments`)]);
  const reload = () => portalLoan([id], q);
  const repaid = Math.round((a.principal - a.outstanding) / a.principal * 100);
  const act = a.status === 'ACTIVE';
  shell('portal', 'loans', `
    <p class="crumbs"><a href="#/portal/loans">My loans</a> / ${esc(a.accountNo)}</p>
    <div class="content-head"><div><h2 style="margin:0">${esc(a.productName)}</h2><small>${esc(a.accountNo)}</small></div>${pill(a.status)}</div>
    ${a.overdueDays > 0 ? `<div class="alert red"><span class="grow"><b>Your EMI is overdue by ${a.overdueDays} day${a.overdueDays > 1 ? 's' : ''}.</b> Please pay ${inr2(a.emi)} now.</span></div>` : ''}
    <div class="cards">
      <div class="card accent"><small>Outstanding</small><b>${inr2(a.outstanding)}</b><small>of ${inr(a.principal)}</small></div>
      <div class="card"><small>Monthly EMI</small><b>${inr2(a.emi)}</b><small>${a.interestRate}% a year</small></div>
      <div class="card"><small>${act ? 'Next due date' : 'Closed on'}</small><b style="font-size:1.25rem">${when(act ? a.nextDueDate : a.closedOn)}</b>${act ? dueText(a) : ''}</div>
    </div>
    <div class="panel" style="margin-bottom:1.2rem">
      <div class="progress" aria-label="${repaid}% repaid"><i style="width:${repaid}%"></i></div>
      <small>${repaid}% repaid. ${a.emisPaid} EMIs paid, ${a.remainingEmis} to go.</small>
      <dl class="kv" style="margin-top:.8rem"><div><dt>Disbursed on</dt><dd>${when(a.disbursedOn)}</dd></div><div><dt>Original tenure</dt><dd>${years(a.tenureMonths)}</dd></div>
        <div><dt>Auto-debit</dt><dd>${a.autoDebit ? 'On' : 'Off'}</dd></div></dl>
      <div class="acts-row">
        ${act ? `<button class="btn" id="bPay">Pay EMI</button><button class="btn ghost" id="bPre">Part-payment</button><button class="btn ghost" id="bFc">Foreclose</button>
          <button class="btn ghost" id="bAd">${a.autoDebit ? 'Turn off auto-debit' : 'Turn on auto-debit'}</button>` : ''}
        <button class="btn ghost" id="bCsv">Download statement (CSV)</button><button class="btn ghost" id="bPrint">Print statement</button>
        ${!act ? '<button class="btn pine" id="bNoc">Download NOC</button>' : ''}
      </div>
    </div>
    <div class="tabs" role="tablist"><button role="tab" aria-selected="${tab === 'schedule'}" data-t="schedule">Repayment schedule</button>
      <button role="tab" aria-selected="${tab === 'payments'}" data-t="payments">Payments and receipts</button></div>
    ${tab === 'schedule' ? `<div class="scroll" style="max-height:520px;overflow:auto"><table><thead><tr><th>No.</th><th>Due date</th><th class="num">EMI</th><th class="num">Principal</th><th class="num">Interest</th><th class="num">Balance</th><th>Status</th></tr></thead><tbody>
      ${sched.map(r => `<tr class="${r.paid ? 'done' : ''}"><td>${r.no}</td><td>${when(r.dueDate)}</td><td class="num">${inr2(r.emi)}</td><td class="num">${inr2(r.principal)}</td><td class="num">${inr2(r.interest)}</td><td class="num">${inr2(r.balance)}</td><td>${r.paid ? '<span class="pill t-green">Paid</span>' : '<span class="pill t-grey">Upcoming</span>'}</td></tr>`).join('') || '<tr><td colspan="7">No instalments left</td></tr>'}</tbody></table></div>`
    : `<div class="scroll"><table><thead><tr><th>Date</th><th>Type</th><th class="num">Amount</th><th>Mode</th><th>Reference</th><th></th></tr></thead><tbody>
      ${pays.map((p, i) => `<tr><td>${when(p.paidAt)}</td><td>${LABEL[p.type]}</td><td class="num">${inr2(p.amount)}</td><td>${MODE[p.mode] || esc(p.mode)}</td><td>${esc(p.reference)}</td><td><button class="btn ghost sm" data-r="${i}">Receipt</button></td></tr>`).join('') || '<tr><td colspan="6">No payments yet</td></tr>'}</tbody></table></div>`}`);
  $$('[data-t]').forEach(b => b.onclick = () => { location.hash = `#/portal/loans/${id}?t=${b.dataset.t}`; });
  $$('[data-r]').forEach(b => b.onclick = () => receiptDoc(a, pays[+b.dataset.r]));
  const on_ = (sel, fn) => { const el = $(sel); if (el) el.onclick = fn; };
  on_('#bPay', () => payEmiDialog(a, reload)); on_('#bPre', () => prepayDialog(a, reload));
  on_('#bFc', () => forecloseDialog(a, reload).catch(x => toast(x.message)));
  on_('#bAd', async () => { try { const r = await api(`/accounts/${id}/autodebit`, {method: 'POST'}); toast(r.autoDebit ? 'Auto-debit is on' : 'Auto-debit is off'); reload(); } catch (x) { toast(x.message); } });
  on_('#bCsv', () => downloadCsv(`${a.accountNo}-statement.csv`, [['Date', 'Type', 'Receipt', 'Principal', 'Interest', 'Charges', 'Paid', 'Balance', 'Reference'],
    ...[...pays].reverse().map(p => [when(p.paidAt), LABEL[p.type], p.receiptNo, p.principalPart, p.interestPart, p.charges, p.amount, p.balanceAfter, p.reference])]));
  on_('#bPrint', () => statementDoc(a, pays)); on_('#bNoc', () => nocDoc(a));
}

/* ---------------- applications ---------------- */
function timeline(a) {
  const order = ['SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'DISBURSED'], at = order.indexOf(a.status);
  if (a.status === 'REJECTED') return `<ul class="timeline"><li class="on">Application submitted</li><li class="on"><b style="color:var(--red-d)">Rejected</b></li></ul>`;
  return `<ul class="timeline">${[['Application submitted', 0], ['Under review', 1], ['Approved', 2], ['Disbursed', 3]].map(([l, i]) => `<li class="${i <= at ? 'on' : ''}">${l}</li>`).join('')}</ul>`;
}

async function portalApplications() {
  if (!need('CUSTOMER')) return;
  const list = await api('/applications/mine');
  shell('portal', 'applications', `<div class="content-head"><h2>Applications</h2><a class="btn" href="#/">Apply for a new loan</a></div>
    ${list.length ? list.map(a => `
    <details class="app" data-id="${a.id}">
      <summary><b>${esc(a.refNo)}</b><span>${esc(a.productName)}</span><span>${inr(a.amount)}</span>${pill(a.status)}</summary>
      <div class="detail">
        <div class="grid2" style="grid-template-columns:1.6fr 1fr;margin-bottom:0">
          <div><dl class="kv"><div><dt>Loan amount</dt><dd>${inr(a.amount)}</dd></div><div><dt>Tenure</dt><dd>${years(a.tenureMonths)}</dd></div><div><dt>Interest rate</dt><dd>${a.interestRate}% a year</dd></div>
            <div><dt>Monthly EMI</dt><dd>${inr2(a.emi)}</dd></div><div><dt>Applied on</dt><dd>${when(a.createdAt)}</dd></div>${a.purpose ? `<div><dt>Purpose</dt><dd>${esc(a.purpose)}</dd></div>` : ''}</dl>
            ${a.remarks ? `<p><b>Remarks:</b> ${esc(a.remarks)}</p>` : ''}</div>
          <div>${timeline(a)}</div></div>
        <h3>Documents</h3>
        ${a.documents.length ? `<ul class="docs">${a.documents.map(d => `<li>${esc(d.name)} <button class="btn ghost sm" data-doc="${d.id}" data-name="${esc(d.name)}">Download</button></li>`).join('')}</ul>` : '<p class="hint">No documents uploaded yet. Add your ID and income proof so we can review faster.</p>'}
        ${a.status === 'REJECTED' || a.status === 'DISBURSED' ? '' : `<form class="upl" data-id="${a.id}"><input type="file" name="file" accept=".pdf,.jpg,.jpeg,.png" required aria-label="Choose a document"><button class="btn sm">Upload document</button></form>`}
        ${a.accountId ? `<div class="acts-row"><a class="btn pine sm" href="#/portal/loans/${a.accountId}">Open loan account</a></div>` : ''}
      </div></details>`).join('') : '<div class="empty">You have no applications yet. <a href="#/">Pick a loan</a> to get started.</div>'}`);
  const open = sessionStorage.getItem('sf_open'); sessionStorage.removeItem('sf_open');
  if (open) { const d = $(`details[data-id="${open}"]`); if (d) d.open = true; }
  bindDownloads(app);
  $$('form.upl').forEach(f => f.onsubmit = async e => {
    e.preventDefault();
    try { await api(`/applications/${f.dataset.id}/documents`, {method: 'POST', body: new FormData(f)}); toast('Document uploaded'); sessionStorage.setItem('sf_open', f.dataset.id); portalApplications(); }
    catch (x) { toast(x.message); }
  });
}

/* ---------------- profile and KYC ---------------- */
async function portalProfile() {
  if (!need('CUSTOMER')) return;
  const p = await api('/profile');
  shell('portal', 'profile', `<div class="content-head"><h2>Profile and KYC</h2></div>
    <div class="grid2" style="grid-template-columns:1fr 1fr;align-items:start">
      <div class="panel"><h3>Personal details</h3>
        <form id="fp" novalidate><label class="field"><span>Full name</span><input name="fullName" value="${esc(p.fullName)}" required></label>
          <label class="field"><span>Email</span><input value="${esc(p.email)}" disabled></label>
          <label class="field"><span>Mobile number</span><input name="phone" value="${esc(p.phone)}" inputmode="numeric" maxlength="10" required></label>
          <p class="err" id="e1" role="alert"></p><button class="btn">Save changes</button></form></div>
      <div class="panel"><h3>KYC ${pill(p.kycStatus)}</h3>
        ${kycBanner(p)}
        ${p.kycStatus === 'VERIFIED' ? `<dl class="kv"><div><dt>PAN</dt><dd>${esc(p.panMasked)}</dd></div><div><dt>Date of birth</dt><dd>${when(p.dob)}</dd></div><div><dt>City</dt><dd>${esc(p.city)}</dd></div></dl><p class="hint">Your KYC is verified. Contact support to change these details.</p>`
        : p.kycStatus === 'PENDING' ? '<p class="hint">We are reviewing the details you submitted.</p>'
        : `<form id="fk" novalidate>
          <label class="field"><span>PAN</span><input name="pan" maxlength="10" style="text-transform:uppercase" placeholder="ABCDE1234F" required></label>
          <label class="field"><span>Date of birth</span><input name="dob" type="date" required></label>
          <label class="field"><span>Address</span><input name="address" maxlength="300" required></label>
          <div class="row2"><label class="field"><span>City</span><input name="city" required></label><label class="field"><span>Pincode</span><input name="pincode" inputmode="numeric" maxlength="6" required></label></div>
          <p class="err" id="e2" role="alert"></p><button class="btn">Submit for verification</button></form>`}
      </div></div>
    <div class="panel" style="max-width:520px"><h3>Change password</h3>
      <form id="fw" novalidate><label class="field"><span>Current password</span><input name="current" type="password" autocomplete="current-password" required></label>
        <label class="field"><span>New password</span><input name="newPassword" type="password" autocomplete="new-password" required><small>At least 8 characters</small></label>
        <p class="err" id="e3" role="alert"></p><button class="btn">Change password</button></form></div>`);
  const submit = (id, errId, path, method, build, ok) => { const f = $('#' + id); if (!f) return;
    f.onsubmit = async e => { e.preventDefault(); const b = $('button', f); b.disabled = true; $('#' + errId).textContent = '';
      try { await api(path, {method, body: build(Object.fromEntries(new FormData(f)))}); toast(ok); f.reset(); portalProfile(); }
      catch (x) { $('#' + errId).textContent = x.message; b.disabled = false; } }; };
  submit('fp', 'e1', '/profile', 'PUT', d => d, 'Details saved');
  submit('fk', 'e2', '/profile/kyc', 'POST', d => ({...d, pan: d.pan.toUpperCase()}), 'KYC submitted for review');
  submit('fw', 'e3', '/profile/password', 'POST', d => d, 'Password changed');
}

/* ---------------- support ---------------- */
async function portalSupport() {
  if (!need('CUSTOMER')) return;
  const list = await api('/tickets/mine');
  shell('portal', 'support', `<div class="content-head"><h2>Support</h2></div>
    <div class="grid2" style="grid-template-columns:1fr 1.2fr;align-items:start">
      <div class="panel"><h3>Raise a request</h3>
        <form id="ft" novalidate><label class="field"><span>Category</span><select name="category">${['Payment', 'Statement or certificate', 'Part-payment or foreclosure', 'KYC', 'Other'].map(c => `<option>${c}</option>`).join('')}</select></label>
          <label class="field"><span>Subject</span><input name="subject" maxlength="120" required></label>
          <label class="field"><span>Describe your request</span><textarea name="description" rows="4" maxlength="1000" required></textarea></label>
          <p class="err" id="err" role="alert"></p><button class="btn">Submit request</button></form></div>
      <div><h3>Your requests</h3>
        ${list.length ? list.map(t => `<div class="ticket"><div class="top"><b>${esc(t.subject)}</b>${pill(t.status)}</div>
          <small>${esc(t.ticketNo)} | ${esc(t.category)} | ${whenTime(t.createdAt)}</small><p style="margin:.5rem 0 0">${esc(t.description)}</p>
          ${t.response ? `<div class="reply"><small>Reply from Santa Finance</small><br>${esc(t.response)}</div>` : ''}</div>`).join('')
        : '<div class="empty">No requests yet. We reply to every request here.</div>'}</div></div>`);
  $('#ft').onsubmit = async e => {
    e.preventDefault(); const b = $('button', e.target); b.disabled = true;
    try { await api('/tickets', {method: 'POST', body: Object.fromEntries(new FormData(e.target))}); toast('Request submitted'); portalSupport(); }
    catch (x) { $('#err').textContent = x.message; b.disabled = false; }
  };
}

on(/^\/portal$/, portalHome);
on(/^\/portal\/loans$/, portalLoans);
on(/^\/portal\/loans\/(\d+)$/, portalLoan);
on(/^\/portal\/applications$/, portalApplications);
on(/^\/portal\/profile$/, portalProfile);
on(/^\/portal\/support$/, portalSupport);
