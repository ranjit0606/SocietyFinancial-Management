async function renderPayments() {
  document.getElementById('pageContent').innerHTML = loading();
  try {
    const payments = await api.get('/payments');
    const total    = payments
      .filter(p => p.status === 'paid')
      .reduce((s, p) => s + p.amount, 0);

    const thisMonthTotal = payments
      .filter(p =>
        p.month === currentMonth &&
        p.year  === currentYear  &&
        p.status === 'paid'
      )
      .reduce((s, p) => s + p.amount, 0);

    document.getElementById('pageContent').innerHTML = `
      <div class="page-header">
        <div>
          <h2>Payments</h2>
          <p style="color:var(--text3);font-size:13px;margin-top:2px;">
            All payment records
          </p>
        </div>
        <button class="btn btn-primary" onclick="showAddPaymentModal()">
          + Add Payment
        </button>
      </div>

      <!-- SUMMARY CARDS -->
      <div class="stats-grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:20px;">
        <div class="stat-card green">
          <div class="stat-label">Total Collected</div>
          <div class="stat-value text-green">${formatCurrency(total)}</div>
          <div class="stat-sub">all-time</div>
        </div>
        <div class="stat-card gold">
          <div class="stat-label">Total Payments</div>
          <div class="stat-value text-accent">${payments.length}</div>
          <div class="stat-sub">records</div>
        </div>
        <div class="stat-card blue">
          <div class="stat-label">This Month</div>
          <div class="stat-value">${formatCurrency(thisMonthTotal)}</div>
          <div class="stat-sub">${currentMonth} ${currentYear}</div>
        </div>
      </div>

      <!-- PAYMENTS TABLE -->
      <div class="card">
        <div class="card-header">
          <h3>All Payments</h3>
          <div class="filters" style="display:flex;gap:10px;">
            <select class="form-control" id="payFilterType"
              onchange="filterPayments()" style="width:150px;">
              <option value="">All Types</option>
              <option value="monthly_due">Monthly Due</option>
              <option value="loan_repayment">Loan Repayment</option>
              <option value="fine">Fine</option>
              <option value="other">Other</option>
            </select>
            <select class="form-control" id="payFilterStatus"
              onchange="filterPayments()" style="width:130px;">
              <option value="">All Status</option>
              <option value="paid">Paid</option>
              <option value="pending">Pending</option>
            </select>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Member</th>
                <th>Amount</th>
                <th>Type</th>
                <th>Month / Year</th>
                <th>Date</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody id="paymentsBody">
              ${renderPaymentRows(payments)}
            </tbody>
          </table>
        </div>
      </div>
    `;

    window._allPayments = payments;
  } catch (err) {
    document.getElementById('pageContent').innerHTML =
      emptyState('Failed to load payments — ' + err.message);
  }
}

function renderPaymentRows(payments) {
  if (payments.length === 0) {
    return `<tr><td colspan="8"
      style="text-align:center;padding:40px;color:var(--text3);">
      No payments found
    </td></tr>`;
  }
  return payments.map((p, i) => `
    <tr>
      <td style="color:var(--text3);">${i + 1}</td>
      <td class="bold">${p.memberId?.name || '—'}</td>
      <td class="bold text-green">${formatCurrency(p.amount)}</td>
      <td style="color:var(--text2);">
        ${(p.paymentType || '').replace(/_/g, ' ')}
      </td>
      <td style="color:var(--text2);">${p.month || '—'} ${p.year || ''}</td>
      <td style="color:var(--text2);">${formatDate(p.date)}</td>
      <td>
        <span class="badge ${p.status === 'paid' ? 'badge-green' : 'badge-red'}">
          ${p.status}
        </span>
      </td>
      <td>
        <button class="btn btn-danger btn-sm"
          onclick="deletePayment('${p._id}')">Delete</button>
      </td>
    </tr>
  `).join('');
}

function filterPayments() {
  const type   = document.getElementById('payFilterType').value;
  const status = document.getElementById('payFilterStatus').value;
  const filtered = (window._allPayments || []).filter(p => {
    const matchType   = !type   || p.paymentType === type;
    const matchStatus = !status || p.status      === status;
    return matchType && matchStatus;
  });
  document.getElementById('paymentsBody').innerHTML = renderPaymentRows(filtered);
}

// ===== ADD PAYMENT MODAL =====
async function showAddPaymentModal() {
  const members = await api.get('/members?status=active');
  modal.open('Add Payment', `
    <div class="form-grid">
      <div class="form-group full">
        <label class="form-label">Member *</label>
        <select class="form-control" id="pMember">
          <option value="">Select member...</option>
          ${members.map(m =>
            `<option value="${m._id}">${m.name} — ${m.phone}</option>`
          ).join('')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Amount (₹) *</label>
        <input class="form-control" type="number" id="pAmount" placeholder="0" />
      </div>
      <div class="form-group">
        <label class="form-label">Date</label>
        <input class="form-control" type="date" id="pDate"
          value="${new Date().toISOString().split('T')[0]}" />
      </div>
      <div class="form-group">
        <label class="form-label">Payment Type</label>
        <select class="form-control" id="pType">
          <option value="monthly_due">Monthly Due</option>
          <option value="loan_repayment">Loan Repayment</option>
          <option value="fine">Fine</option>
          <option value="other">Other</option>
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Month</label>
        <select class="form-control" id="pMonth">
          ${['January','February','March','April','May','June',
             'July','August','September','October','November','December']
            .map(m =>
              `<option value="${m}" ${m === currentMonth ? 'selected' : ''}>${m}</option>`
            ).join('')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Year</label>
        <input class="form-control" type="number" id="pYear" value="${currentYear}" />
      </div>
      <div class="form-group full">
        <label class="form-label">Notes</label>
        <input class="form-control" id="pNotes" placeholder="Optional notes" />
      </div>
      <div class="form-actions full">
        <button class="btn btn-ghost" onclick="modal.close()">Cancel</button>
        <button class="btn btn-primary" onclick="savePayment()">Add Payment</button>
      </div>
    </div>
  `);
}

async function savePayment() {
  const memberId    = document.getElementById('pMember').value;
  const amount      = parseFloat(document.getElementById('pAmount').value);
  const date        = document.getElementById('pDate').value;
  const paymentType = document.getElementById('pType').value;
  const month       = document.getElementById('pMonth').value;
  const year        = parseInt(document.getElementById('pYear').value);
  const notes       = document.getElementById('pNotes').value;

  if (!memberId || !amount) {
    showToast('Member and amount are required', 'error');
    return;
  }
  try {
    await api.post('/payments', {
      memberId, amount, date, paymentType, month, year, notes, status: 'paid'
    });
    showToast('Payment recorded successfully!');
    modal.close();
    renderPayments();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ===== DELETE PAYMENT =====
async function deletePayment(id) {
  if (!confirm('Delete this payment record?')) return;
  try {
    await api.delete('/payments/' + id);
    showToast('Payment deleted!');
    renderPayments();
  } catch (err) {
    showToast(err.message, 'error');
  }
}