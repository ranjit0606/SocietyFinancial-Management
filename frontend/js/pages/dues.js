async function renderDues() {
  document.getElementById('pageContent').innerHTML = loading();
  try {
    const dues = await api.get('/payments/dues/pending');

    // FIX: use pendingAmount (not dueAmount) for accurate total
    const totalPending   = dues.reduce((s, d) => s + (d.pendingAmount || 0), 0);
    // FIX: count members whose overdueDays is actually > 30
    const seriouslyOverdue = dues.filter(d => d.overdueDays > 30);

    document.getElementById('pageContent').innerHTML = `
      <div class="page-header">
        <div>
          <h2>Pending Dues</h2>
          <p style="color:var(--text3);font-size:13px;margin-top:2px;">
            ${currentMonth} ${currentYear} — Members with outstanding payments
          </p>
        </div>
      </div>

      <!-- SUMMARY CARDS -->
      <div class="stats-grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:20px;">

        <div class="stat-card red">
          <div class="stat-label">Members with Dues</div>
          <div class="stat-value text-red">${dues.length}</div>
          <div class="stat-sub">need to pay</div>
        </div>

        <div class="stat-card red">
          <div class="stat-label">Total Pending Amount</div>
          <div class="stat-value text-red">${formatCurrency(totalPending)}</div>
          <div class="stat-sub">total outstanding</div>
        </div>

        <div class="stat-card gold">
          <div class="stat-label">Overdue (30+ days)</div>
          <div class="stat-value text-accent">${seriouslyOverdue.length}</div>
          <div class="stat-sub">
            ${seriouslyOverdue.length > 0
              ? seriouslyOverdue.map(d => d.member.name).join(', ')
              : 'none critical'}
          </div>
        </div>

      </div>

      ${dues.length === 0
        ? `<div class="card">
             <div class="card-body">
               ${emptyState('All members are up to date! 🎉', '✅')}
             </div>
           </div>`
        : `
        <div class="card">
          <div class="card-header">
            <h3 style="color:var(--red);">
              ⚠ ${dues.length} Member(s) Have Pending Dues
            </h3>
            <span style="font-size:13px;color:var(--text3);">
              Total Outstanding:
              <span style="color:var(--red);font-weight:700;">
                ${formatCurrency(totalPending)}
              </span>
            </span>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Member Name</th>
                  <th>Phone</th>
                  <th>Total Due</th>
                  <th>Total Paid</th>
                  <th>Pending Amount</th>
                  <th>Months Behind</th>
                  <th>Overdue Days</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                ${dues.map((d, i) => `
                  <tr class="${d.overdueDays > 30 ? 'due-row' : ''}">
                    <td style="color:var(--text3);">${i + 1}</td>
                    <td class="bold">${d.member.name}</td>
                    <td style="color:var(--text2);">${d.member.phone}</td>
                    <td style="color:var(--text2);">${formatCurrency(d.totalDue)}</td>
                    <td class="text-green">${formatCurrency(d.totalPaid)}</td>
                    <td style="color:var(--red);font-weight:700;font-size:15px;">
                      ${formatCurrency(d.pendingAmount)}
                    </td>
                    <td>
                      <span class="badge ${d.monthsBehind > 2 ? 'badge-red' : 'badge-yellow'}">
                        ${d.monthsBehind} month${d.monthsBehind !== 1 ? 's' : ''}
                      </span>
                    </td>
                    <td>
                      ${d.overdueDays > 30
                        ? `<span class="overdue-badge" style="color:var(--red);font-weight:700;">
                             ${d.overdueDays} days overdue
                           </span>`
                        : d.overdueDays > 0
                          ? `<span class="overdue-badge">${d.overdueDays} days</span>`
                          : `<span class="badge badge-yellow">Due today</span>`
                      }
                    </td>
                    <td>
                      <button
                        class="btn btn-green btn-sm"
                        onclick="quickPayDue(
                          '${d.member._id}',
                          '${d.member.name}',
                          ${d.pendingAmount})">
                        Collect
                      </button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
        `
      }
    `;
  } catch (err) {
    document.getElementById('pageContent').innerHTML =
      emptyState('Failed to load dues — ' + err.message);
  }
}

// ===== QUICK PAY MODAL =====
function quickPayDue(memberId, memberName, amount) {
  modal.open('Collect Due Payment', `
    <p style="margin-bottom:16px;color:var(--text2);">
      Record monthly due payment for
      <strong style="color:var(--text);">${memberName}</strong>
    </p>
    <div class="form-grid">
      <div class="form-group">
        <label class="form-label">Amount (₹) *</label>
        <input class="form-control" type="number" id="qdAmount"
          value="${amount}" min="1" />
      </div>
      <div class="form-group">
        <label class="form-label">Payment Date</label>
        <input class="form-control" type="date" id="qdDate"
          value="${new Date().toISOString().split('T')[0]}" />
      </div>
      <div class="form-group full">
        <label class="form-label">Month</label>
        <select class="form-control" id="qdMonth">
          ${['January','February','March','April','May','June',
             'July','August','September','October','November','December']
            .map(m =>
              `<option value="${m}" ${m === currentMonth ? 'selected' : ''}>${m}</option>`
            ).join('')}
        </select>
      </div>
      <div class="form-actions full">
        <button class="btn btn-ghost" onclick="modal.close()">Cancel</button>
        <button class="btn btn-primary"
          onclick="confirmQuickPay('${memberId}')">
          Confirm Payment
        </button>
      </div>
    </div>
  `);
}

async function confirmQuickPay(memberId) {
  const amount = parseFloat(document.getElementById('qdAmount').value);
  const date   = document.getElementById('qdDate').value;
  const month  = document.getElementById('qdMonth').value;

  if (!amount || amount <= 0) {
    showToast('Please enter a valid amount', 'error');
    return;
  }
  try {
    await api.post('/payments', {
      memberId,
      amount,
      date,
      paymentType: 'monthly_due',
      month,
      year:   currentYear,
      status: 'paid'
    });
    showToast('Payment recorded successfully!');
    modal.close();
    renderDues();
  } catch (err) {
    showToast(err.message, 'error');
  }
}