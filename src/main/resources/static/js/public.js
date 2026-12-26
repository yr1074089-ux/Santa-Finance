'use strict';

const FAQS = [
  ['How do I apply for a loan?', 'Create an account, pick a loan, choose the amount and tenure, and submit the application. You can upload your documents from My account and follow the status there.'],
  ['Why do I need to complete KYC?', 'We verify your PAN, date of birth and address before any loan is paid out. You can submit these details from Profile and KYC at any time, and our team reviews them.'],
  ['How do I pay my EMI?', 'Open My loans, choose the loan account and select Pay EMI. You can pay with UPI, net banking or debit card. You can also pay an EMI in advance. Payments here are simulated.'],
  ['Can I pay part of my loan early?', 'Yes. Use Part-payment on the loan account. The amount reduces your outstanding balance and your EMI stays the same, so the loan ends sooner. Some loans carry a small prepayment charge, which is shown before you pay.'],
  ['How do I close my loan early?', 'Choose Foreclose on the loan account. You will see the outstanding amount, accrued interest and any charges before you confirm. Once paid, you can download a No Objection Certificate (NOC).'],
  ['Where can I find my statement and receipts?', 'Every payment has a receipt on the loan account page, and you can download or print a full loan statement at any time.'],
  ['Can I sign in with my mobile number?', 'Yes. Choose Mobile OTP on the sign-in page. In this demo the OTP is shown on screen because no SMS service is connected.'],
  ['Is this a real lender?', 'No. Santa Finance is a demonstration platform built for learning. No real loans, payments or credit checks are made, and the credit score and branches are sample data.']
];

function faqHtml(n) {
  return `<div class="faq">${FAQS.slice(0, n).map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>`;
}

/* ---------------- home ---------------- */
async function homeView() {
  const ps = await products();
  renderHeader(); renderFooter();
  if (!ps.length) { page('<div class="empty">No loan products are available yet.</div>'); return; }
  const minRate = Math.min(...ps.map(p => +p.interestRate));
  const maxAmt = Math.max(...ps.map(p => +p.maxAmount));
  const maxTen = Math.max(...ps.map(p => +p.maxTenureMonths));
  app.innerHTML = `
    <section class="hero"><div class="wrap">
      <div>
        <h1>Know your EMI before you apply.</h1>
        <p class="lede">Home, personal, business and car loans with a clear EMI, online KYC and a simple account to pay, prepay and track every rupee.</p>
        <div class="actions"><a class="btn" href="#/register">Apply now</a><a class="btn ghost" href="#/calculators">Try the calculators</a></div>
      </div>
      <div class="quick">
        <h3>Check your EMI</h3>
        <label class="field"><span>Loan type</span><select id="pSel">${ps.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></label>
        <div id="calcBody"></div>
        <a class="btn block" id="applyNow" href="#/login" style="margin-top:1rem">Apply for this loan</a>
      </div>
    </div></section>
    <div class="band"><div class="wrap">
      <div><b>${ps.length}</b><span>loan products</span></div>
      <div><b>from ${minRate}%</b><span>interest a year</span></div>
      <div><b>up to ${inr(maxAmt)}</b><span>loan amount</span></div>
      <div><b>up to ${years(maxTen)}</b><span>repayment tenure</span></div>
    </div></div>
    <section class="sec"><div class="wrap">
      <div class="sec-head"><h2>Loans for what you plan next</h2><p>Pick a product to see features, eligibility, documents and charges.</p></div>
      <div class="tiles">${ps.map(p => `
        <article class="tile">${typeIcon(p.type)}<h3>${esc(p.name)}</h3><p>${esc(p.description)}</p>
          <div class="rate">${p.interestRate}%<small> a year, from</small></div>
          <small>${inr(p.minAmount)} to ${inr(p.maxAmount)} for ${years(p.minTenureMonths)} to ${years(p.maxTenureMonths)}</small>
          <div class="acts"><a class="btn sm" href="#/apply/${p.id}">Apply</a><a class="btn ghost sm" href="#/loan/${p.id}">Know more</a></div></article>`).join('')}
      </div>
    </div></section>
    <section class="sec alt"><div class="wrap split2">
      <div>
        <h2>Manage your loan from one place</h2>
        <ul class="ticks">
          <li>${icon('check')}<span><b>Pay EMI online</b><br><small>UPI, net banking or debit card, with an instant receipt.</small></span></li>
          <li>${icon('check')}<span><b>Part-pay or foreclose</b><br><small>See the exact charges before you confirm.</small></span></li>
          <li>${icon('check')}<span><b>Statements, receipts and NOC</b><br><small>Download or print them whenever you need.</small></span></li>
          <li>${icon('check')}<span><b>Online KYC and support</b><br><small>Submit KYC, raise requests and track replies.</small></span></li>
        </ul>
        <a class="btn" href="#/register">Create your account</a>
      </div>
      <div class="mock" aria-hidden="true">
        <small style="color:#9FB0BE">Personal Loan, outstanding</small>
        <div class="m-big">${inr(412864)}</div>
        <div class="bar2"><i></i></div>
        <div class="m-row"><span>Next EMI</span><b>${inr(16722)}</b></div>
        <div class="m-row"><span>Due date</span><b>5 Nov 2026</b></div>
        <div class="m-row"><span>Auto-debit</span><b>On</b></div>
      </div>
    </div></section>
    <section class="sec"><div class="wrap">
      <div class="sec-head"><h2>How it works</h2></div>
      <ol class="steps">
        <li><h3>Apply online</h3><p>Choose a loan, set the amount and tenure, and share your monthly income.</p></li>
        <li><h3>Verify and upload</h3><p>Complete KYC and upload your ID and income proof as PDF, JPG or PNG files up to 5 MB.</p></li>
        <li><h3>Get a decision</h3><p>Our team reviews your application. Once approved and disbursed, your loan account appears online.</p></li>
      </ol>
    </div></section>
    <section class="sec alt"><div class="wrap">
      <div class="sec-head"><h2>Common questions</h2></div>
      ${faqHtml(5)}<p style="margin-top:1rem"><a href="#/faq">See all questions</a></p>
    </div></section>
    <section class="cta"><div class="wrap"><h2>Ready to see your EMI?</h2><a class="btn light" href="#/register">Apply now</a></div></section>`;
  const sel = $('#pSel');
  const draw = () => {
    const p = ps.find(x => x.id == sel.value);
    $('#calcBody').innerHTML = calcFields(p, mid(+p.minAmount, +p.maxAmount, stepFor(+p.maxAmount)), mid(p.minTenureMonths, p.maxTenureMonths, 1));
    bindCalc(p, (a, m) => { $('#applyNow').href = `#/apply/${p.id}?amount=${a}&months=${m}`; });
  };
  sel.onchange = draw; draw();
}

/* ---------------- product detail ---------------- */
async function productView([id]) {
  const ps = await products();
  renderFooter();
  const p = ps.find(x => x.id == id);
  if (!p) { page('<div class="empty">This loan product is not available. <a href="#/">Back to home</a></div>'); return; }
  const list = t => `<ul class="ticks">${lines(t).map(x => `<li>${icon('check')}<span>${esc(x)}</span></li>`).join('')}</ul>`;
  page(`
    <p class="crumbs"><a href="#/">Home</a> / ${esc(p.name)}</p>
    <div class="content-head"><h1 style="font-size:2.3rem;margin:0">${typeIcon(p.type)} ${esc(p.name)}</h1></div>
    <p class="hint" style="font-size:1.05rem">${esc(p.description)}</p>
    <div class="grid2" style="grid-template-columns:1.5fr 1fr;align-items:start;margin-top:1.2rem">
      <div>
        <div class="cards">
          <div class="card"><small>Interest rate</small><b>${p.interestRate}%</b><small>a year, from</small></div>
          <div class="card"><small>Loan amount</small><b style="font-size:1.15rem">${inr(p.minAmount)} to ${inr(p.maxAmount)}</b></div>
          <div class="card"><small>Tenure</small><b>${years(p.minTenureMonths)} to ${years(p.maxTenureMonths)}</b></div>
        </div>
        ${p.features ? `<div class="panel" style="margin-bottom:1rem"><h3>Features</h3>${list(p.features)}</div>` : ''}
        ${p.eligibility ? `<div class="panel" style="margin-bottom:1rem"><h3>Who can apply</h3>${list(p.eligibility)}</div>` : ''}
        ${p.documentsRequired ? `<div class="panel" style="margin-bottom:1rem"><h3>Documents you need</h3>${list(p.documentsRequired)}</div>` : ''}
        <div class="panel"><h3>Fees and charges</h3>
          <table><tbody>
            <tr><td>Processing fee</td><td class="num">${p.processingFeePercent ?? 0}% of the loan amount</td></tr>
            <tr><td>Part-payment and foreclosure charge</td><td class="num">${+p.prepaymentChargePercent ? p.prepaymentChargePercent + '% of the amount prepaid' : 'None'}</td></tr>
          </tbody></table>
          <p class="hint">Rates and charges are sample values for this demo and are subject to approval.</p></div>
      </div>
      <div class="panel" style="position:sticky;top:84px"><h3>Your EMI</h3><div id="calcBody"></div>
        <a class="btn block" id="applyNow" href="#/apply/${p.id}" style="margin-top:1rem">Apply for this loan</a></div>
    </div>`);
  $('#calcBody').innerHTML = calcFields(p, mid(+p.minAmount, +p.maxAmount, stepFor(+p.maxAmount)), mid(p.minTenureMonths, p.maxTenureMonths, 1));
  bindCalc(p, (a, m) => { $('#applyNow').href = `#/apply/${p.id}?amount=${a}&months=${m}`; });
}

/* ---------------- calculators ---------------- */
function numField(id, label, val, min, max, step) {
  return `<label class="field"><span>${label}</span><input type="number" id="${id}" value="${val}" min="${min}" max="${max}" step="${step}"></label>`;
}
const val = id => +$('#' + id).value;

function calcEmiTab(box) {
  box.innerHTML = `<div class="grid2" style="grid-template-columns:1fr 1.2fr;align-items:start">
    <div class="panel">${numField('cA', 'Loan amount (INR)', 1000000, 10000, 100000000, 10000)}${numField('cR', 'Interest rate (% a year)', 10, 1, 40, 0.05)}${numField('cT', 'Tenure (months)', 120, 3, 480, 1)}</div>
    <div class="panel" id="cOut"></div></div>`;
  const run = () => {
    const a = val('cA'), r = val('cR'), n = val('cT');
    if (!(a > 0 && r >= 0 && n >= 1)) { $('#cOut').innerHTML = '<p class="hint">Enter a valid amount, rate and tenure.</p>'; return; }
    const c = emi(a, r, n), rm = r / 1200;
    let bal = a, yr = [], p = 0, i = 0;
    for (let m = 1; m <= n; m++) {
      const int = bal * rm, pr = Math.min(c.emi - int, bal); bal -= pr; p += pr; i += int;
      if (m % 12 === 0 || m === n) { yr.push([Math.ceil(m / 12), p, i, Math.max(bal, 0)]); p = 0; i = 0; }
    }
    $('#cOut').innerHTML = `<small>Monthly EMI</small><div class="emi" style="font:700 2.3rem var(--head)">${inr(c.emi)}</div>
      <p class="hint">Total interest ${inr(c.interest)}. Total payment ${inr(c.total)}.</p>
      <div class="scroll"><table><thead><tr><th>Year</th><th class="num">Principal</th><th class="num">Interest</th><th class="num">Balance</th></tr></thead><tbody>
      ${yr.map(([y, pp, ii, b]) => `<tr><td>${y}</td><td class="num">${inr(pp)}</td><td class="num">${inr(ii)}</td><td class="num">${inr(b)}</td></tr>`).join('')}</tbody></table></div>`;
  };
  $$('input', box).forEach(i => i.oninput = run); run();
}

function calcEligibilityTab(box) {
  box.innerHTML = `<div class="grid2" style="grid-template-columns:1fr 1.2fr;align-items:start">
    <div class="panel">${numField('eI', 'Monthly income (INR)', 80000, 0, 10000000, 1000)}${numField('eE', 'Existing EMIs each month (INR)', 0, 0, 10000000, 500)}${numField('eR', 'Interest rate (% a year)', 10, 1, 40, 0.05)}${numField('eT', 'Tenure (years)', 10, 1, 40, 1)}</div>
    <div class="panel" id="eOut"></div></div>`;
  const run = () => {
    const inc = val('eI'), ex = val('eE'), r = val('eR') / 1200, n = val('eT') * 12;
    const maxEmi = Math.max(0, inc * 0.5 - ex);
    const loan = r === 0 ? maxEmi * n : maxEmi * (1 - Math.pow(1 + r, -n)) / r;
    $('#eOut').innerHTML = `<small>You may be eligible for up to</small><div style="font:700 2.3rem var(--head)">${inr(Math.floor(loan / 1000) * 1000)}</div>
      <p class="hint">With an EMI of up to ${inr(maxEmi)} a month. This assumes your total EMIs stay within 50% of your income. It is an estimate only and not an offer. Final eligibility depends on credit checks and document verification.</p>`;
  };
  $$('input', box).forEach(i => i.oninput = run); run();
}

function calcPrepayTab(box) {
  box.innerHTML = `<div class="grid2" style="grid-template-columns:1fr 1.2fr;align-items:start">
    <div class="panel">${numField('pO', 'Outstanding balance (INR)', 1000000, 1000, 100000000, 1000)}${numField('pR', 'Interest rate (% a year)', 10, 1, 40, 0.05)}${numField('pE', 'Current EMI (INR)', 15000, 100, 10000000, 100)}${numField('pP', 'Part-payment amount (INR)', 200000, 1000, 100000000, 1000)}</div>
    <div class="panel" id="pOut"></div></div>`;
  const months = (bal, e, r) => (e <= bal * r || bal <= 0) ? Infinity : Math.ceil(-Math.log(1 - bal * r / e) / Math.log(1 + r));
  const run = () => {
    const o = val('pO'), r = val('pR') / 1200, e = val('pE'), pp = val('pP');
    if (pp >= o) { $('#pOut').innerHTML = '<p class="hint">The part-payment must be less than the outstanding balance. Use foreclosure to close the loan.</p>'; return; }
    const n1 = months(o, e, r), n2 = months(o - pp, e, r);
    if (!isFinite(n1) || !isFinite(n2)) { $('#pOut').innerHTML = '<p class="hint">The EMI is too low to repay this balance. Increase the EMI.</p>'; return; }
    const saved = (e * n1 - o) - (e * n2 - (o - pp));
    $('#pOut').innerHTML = `<small>Interest you could save</small><div style="font:700 2.3rem var(--head);color:var(--pine)">${inr(Math.max(saved, 0))}</div>
      <p>Your loan ends in <b>${n2} months</b> instead of <b>${n1} months</b>, which is ${n1 - n2} months sooner.</p>
      <p class="hint">This keeps your EMI the same. Any prepayment charge on the amount is not included.</p>`;
  };
  $$('input', box).forEach(i => i.oninput = run); run();
}

function calculatorsView(p, q) {
  renderFooter();
  const tab = q.get('t') || 'emi';
  const T = [['emi', 'EMI calculator'], ['eligibility', 'Loan eligibility'], ['prepay', 'Part-payment impact']];
  page(`<h1 style="font-size:2.3rem">Calculators</h1>
    <div class="tabs" role="tablist">${T.map(([k, l]) => `<button role="tab" aria-selected="${k === tab}" data-t="${k}">${l}</button>`).join('')}</div><div id="cBox"></div>`);
  $$('[data-t]').forEach(b => b.onclick = () => { location.hash = '#/calculators?t=' + b.dataset.t; });
  ({emi: calcEmiTab, eligibility: calcEligibilityTab, prepay: calcPrepayTab}[tab] || calcEmiTab)($('#cBox'));
}

/* ---------------- branches, about, faq ---------------- */
async function branchesView() {
  renderFooter();
  page(`<h1 style="font-size:2.3rem">Find a branch</h1>
    <label class="field" style="max-width:420px"><span>City, state or pincode</span><input id="bq" type="search" placeholder="For example, Lucknow or 226001" autocomplete="off"></label>
    <p class="hint">These branches and numbers are sample data for the demo.</p><div id="bList"></div>`);
  const load = async () => {
    const list = await api('/branches?q=' + encodeURIComponent($('#bq').value.trim()));
    $('#bList').innerHTML = list.length ? `<div class="tiles">${list.map(b => `
      <article class="tile">${icon('pin')}<h3>${esc(b.name)}</h3><p>${esc(b.address)}<br>${esc(b.city)}, ${esc(b.state)} ${esc(b.pincode)}</p><small>${icon('phone')} ${esc(b.phone)}</small></article>`).join('')}</div>`
      : '<div class="empty">No branches match your search. Try a nearby city or another pincode.</div>';
  };
  let h; $('#bq').oninput = () => { clearTimeout(h); h = setTimeout(load, 250); };
  await load();
}

function aboutView() {
  renderFooter();
  page(`<h1 style="font-size:2.3rem">About Santa Finance</h1>
    <div class="grid2" style="grid-template-columns:1.3fr 1fr;align-items:start">
      <div class="panel"><p>Santa Finance is a demonstration lending platform. It shows how a modern lender can put the numbers in front of the customer before they apply, and keep every step after that in one account.</p>
        <p>The platform covers the full journey: product pages and calculators, online application, document upload, KYC review, approval, disbursal, EMI payments, part-payments, foreclosure, statements and support.</p>
        <p class="hint">Nothing here is a real financial service. Use it to learn, to test ideas or as a starting point for your own project.</p></div>
      <div class="panel"><h3>What we believe</h3><ul class="ticks">
        <li>${icon('check')}<span>Show the EMI and the charges before the customer commits.</span></li>
        <li>${icon('check')}<span>Keep status and next steps visible at all times.</span></li>
        <li>${icon('check')}<span>Make early repayment simple and transparent.</span></li></ul></div>
    </div>`);
}

function faqView() {
  renderFooter();
  page(`<h1 style="font-size:2.3rem">Frequently asked questions</h1>${faqHtml(FAQS.length)}
    <p style="margin-top:1rem">Need more help? <a href="#/portal/support">Raise a request</a> or <a href="#/branches">find a branch</a>.</p>`);
}

/* ---------------- sign in and register ---------------- */
function afterLogin(r) {
  setSession(r); renderHeader();
  const next = sessionStorage.getItem('sf_next'); sessionStorage.removeItem('sf_next');
  location.hash = next || (r.role === 'ADMIN' ? '#/admin' : '#/portal');
}

function loginView(p, q) {
  renderFooter();
  const mode = q.get('m') === 'otp' ? 'otp' : 'pw';
  page(`<div class="narrow"><div class="panel">
    <h2>Sign in</h2>
    <div class="tabs" role="tablist"><button role="tab" aria-selected="${mode === 'pw'}" data-m="pw">Password</button><button role="tab" aria-selected="${mode === 'otp'}" data-m="otp">Mobile OTP</button></div>
    ${mode === 'pw' ? `
    <form id="f" novalidate>
      <label class="field"><span>Email</span><input name="email" type="email" autocomplete="email" required></label>
      <label class="field"><span>Password</span><input name="password" type="password" autocomplete="current-password" required></label>
      <p class="err" id="err" role="alert"></p><button class="btn block">Sign in</button></form>`
    : `
    <form id="f" novalidate>
      <label class="field"><span>Registered mobile number</span><input name="phone" inputmode="numeric" maxlength="10" autocomplete="tel" required></label>
      <div id="otpBox" hidden><label class="field"><span>6-digit OTP</span><input name="otp" inputmode="numeric" maxlength="6" autocomplete="one-time-code"></label>
        <p class="hint" id="otpHint"></p></div>
      <p class="err" id="err" role="alert"></p><button class="btn block" id="go">Send OTP</button></form>`}
    <p class="hint" style="margin:1rem 0 0">New to Santa Finance? <a href="#/register">Create an account</a></p>
    <p class="hint" style="margin:.4rem 0 0">Demo customer: demo@santafinance.com / Demo@1234. Demo admin: admin@santafinance.com / Admin@123.</p>
  </div></div>`);
  $$('[data-m]').forEach(b => b.onclick = () => { location.hash = '#/login?m=' + b.dataset.m; });
  const f = $('#f'); let otpSent = false;
  f.onsubmit = async e => {
    e.preventDefault();
    const btn = $('button.btn', f); btn.disabled = true; $('#err').textContent = '';
    const d = Object.fromEntries(new FormData(f));
    try {
      if (mode === 'pw') afterLogin(await api('/auth/login', {method: 'POST', body: d}));
      else if (!otpSent) {
        const r = await api('/auth/otp/request', {method: 'POST', body: {phone: d.phone}});
        otpSent = true; $('#otpBox').hidden = false; btn.textContent = 'Verify and sign in';
        $('#otpHint').textContent = r.demoOtp ? `${r.message}: ${r.demoOtp}` : r.message;
        f.otp.focus(); btn.disabled = false;
      } else afterLogin(await api('/auth/otp/verify', {method: 'POST', body: {phone: d.phone, otp: d.otp}}));
    } catch (x) { $('#err').textContent = x.message; btn.disabled = false; }
  };
}

function registerView() {
  renderFooter();
  page(`<div class="narrow"><div class="panel"><h2>Create your account</h2>
    <form id="f" novalidate>
      <label class="field"><span>Full name</span><input name="fullName" autocomplete="name" required></label>
      <label class="field"><span>Email</span><input name="email" type="email" autocomplete="email" required></label>
      <label class="field"><span>Mobile number</span><input name="phone" inputmode="numeric" maxlength="10" autocomplete="tel" required></label>
      <label class="field"><span>Password</span><input name="password" type="password" autocomplete="new-password" required><small>At least 8 characters</small></label>
      <p class="err" id="err" role="alert"></p><button class="btn block">Create account</button></form>
    <p class="hint" style="margin:1rem 0 0">Already have an account? <a href="#/login">Sign in</a></p></div></div>`);
  $('#f').onsubmit = async e => {
    e.preventDefault();
    const btn = $('button.btn', e.target); btn.disabled = true;
    try { afterLogin(await api('/auth/register', {method: 'POST', body: Object.fromEntries(new FormData(e.target))})); }
    catch (x) { $('#err').textContent = x.message; btn.disabled = false; }
  };
}

/* ---------------- apply ---------------- */
async function applyView([id], q) {
  if (!need()) return;
  if (S.user.role === 'ADMIN') { toast('Sign in as a customer to apply'); location.hash = '#/admin'; return; }
  const ps = await products(); renderFooter();
  const p = ps.find(x => x.id == id);
  if (!p) { page('<div class="empty">This loan product is not available.</div>'); return; }
  const a0 = Math.min(Math.max(+q.get('amount') || mid(+p.minAmount, +p.maxAmount, stepFor(+p.maxAmount)), +p.minAmount), +p.maxAmount);
  const m0 = Math.min(Math.max(+q.get('months') || mid(p.minTenureMonths, p.maxTenureMonths, 1), p.minTenureMonths), p.maxTenureMonths);
  page(`<div class="narrow" style="max-width:640px"><div class="panel">
    <p class="crumbs"><a href="#/loan/${p.id}">${esc(p.name)}</a> / Apply</p>
    <h2>Apply for ${esc(p.name)}</h2>
    <p class="hint">${inr(p.minAmount)} to ${inr(p.maxAmount)} for ${years(p.minTenureMonths)} to ${years(p.maxTenureMonths)}. Processing fee ${p.processingFeePercent ?? 0}%.</p>
    <form id="f" novalidate>${calcFields(p, a0, m0)}
      <label class="field" style="margin-top:1.2rem"><span>Monthly income (INR)</span><input name="monthlyIncome" type="number" min="1" required></label>
      <div id="warn"></div>
      <label class="field"><span>What is the loan for?</span><input name="purpose" maxlength="200" placeholder="For example, buying a two-wheeler"></label>
      <p class="err" id="err" role="alert"></p><button class="btn">Submit application</button></form>
  </div></div>`);
  let curEmi = 0;
  const warn = () => {
    const inc = +$('[name=monthlyIncome]').value;
    $('#warn').innerHTML = inc > 0 && curEmi > inc * 0.5
      ? `<div class="alert amber"><span class="grow">This EMI is more than half of your monthly income, so the application may be declined. Consider a smaller amount or a longer tenure.</span></div>` : '';
  };
  bindCalc(p, (a, m, c) => { curEmi = c.emi; warn(); });
  $('[name=monthlyIncome]').oninput = warn;
  $('#f').onsubmit = async e => {
    e.preventDefault();
    const f = new FormData(e.target), btn = $('button.btn', e.target); btn.disabled = true;
    try {
      await api('/applications', {method: 'POST', body: {productId: p.id, amount: +$('#rA').value, tenureMonths: +$('#rT').value,
        monthlyIncome: +f.get('monthlyIncome'), purpose: f.get('purpose')}});
      toast('Application submitted. Upload your documents next.'); location.hash = '#/portal/applications';
    } catch (x) { $('#err').textContent = x.message; btn.disabled = false; }
  };
}

on(/^\/?$/, homeView);
on(/^\/loan\/(\d+)$/, productView);
on(/^\/calculators$/, calculatorsView);
on(/^\/branches$/, branchesView);
on(/^\/about$/, aboutView);
on(/^\/faq$/, faqView);
on(/^\/login$/, loginView);
on(/^\/register$/, registerView);
on(/^\/apply\/(\d+)$/, applyView);
