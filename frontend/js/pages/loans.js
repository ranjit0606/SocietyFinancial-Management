async function renderLoans() {
  document.getElementById('pageContent').innerHTML = loading();
  try {
    const loans  = await api.get('/loans');
    const active = loans.filter(l => l.status === 'active');
    const closed = loans.filter(l => l.status === 'closed');
    // FIX: guard against undefined totalPaid and remainingBalance
    const totalOut = active.reduce((s, l) => s + (l.remainingBalance || 0), 0);

    document.getElementById('pageContent').innerHTML = `
      <div class="page-header">
        <h2>Loans</h2>
        <button class="btn btn-primary" onclick="showAddLoanModal()">+ Issue Loan</button>
      </div>

      <div class="stats-grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:20px;">
        <div class="stat-card gold">
          <div class="stat-label">Active Loans</div>
          <div class="stat-value text-accent">${active.length}</div>
          <div class="stat-sub">ongoing</div>
        </div>
        <div class="stat-card red">
          <div class="stat-label">Total Outstanding</div>
          <div class="stat-value text-red">${formatCurrency(totalOut)}</div>
          <div class="stat-sub">to be recovered</div>
        </div>
        <div class="stat-card green">
          <div class="stat-label">Closed Loans</div>
          <div class="stat-value text-green">${closed.length}</div>
          <div class="stat-sub">fully repaid</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3>All Loans</h3></div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th><th>Member</th><th>Loan Amount</th><th>Interest</th>
                <th>Total Due</th><th>Paid</th><th>Remaining</th>
                <th>Issue Date</th><th>Status</th><th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${loans.length === 0
                ? `<tr><td colspan="10"
                    style="text-align:center;padding:40px;color:var(--text3);">
                    No loans found
                   </td></tr>`
                : loans.map((l, i) => {
                    // FIX: guard all potentially undefined values
                    const totalDue      = l.amount + (l.amount * (l.interestRate || 0) / 100);
                    const totalPaid     = l.totalPaid        || 0;
                    const remaining     = l.remainingBalance || 0;
                    return `
                      <tr style="cursor:pointer;" onclick="viewLoanDetail('${l._id}')">
                        <td style="color:var(--text3);">${i + 1}</td>
                        <td class="bold">${l.memberId?.name || '—'}</td>
                        <td>${formatCurrency(l.amount)}</td>
                        <td style="color:var(--text2);">${l.interestRate || 0}%</td>
                        <td style="color:var(--text2);">${formatCurrency(totalDue)}</td>
                        <td class="text-green">${formatCurrency(totalPaid)}</td>
                        <td class="bold text-red">${formatCurrency(remaining)}</td>
                        <td style="color:var(--text2);">${formatDate(l.issueDate)}</td>
                        <td>
                          <span class="badge ${
                            l.status === 'active' ? 'badge-yellow' :
                            l.status === 'closed' ? 'badge-green' : 'badge-red'
                          }">
                            ${l.status}
                          </span>
                        </td>
                        <td onclick="event.stopPropagation();">
                          ${l.status === 'active'
                            ? `<button class="btn btn-green btn-sm"
                                onclick="showLoanRepayModal(
                                  '${l._id}',
                                  '${l.memberId?.name || ''}',
                                  ${remaining})">
                                Repay
                               </button>`
                            : `<span style="color:var(--text3);font-size:12px;">Closed</span>`
                          }
                        </td>
                      </tr>
                    `;
                  }).join('')
              }
            </tbody>
          </table>
        </div>
      </div>
    `;
  } catch (err) {
    document.getElementById('pageContent').innerHTML =
      emptyState('Failed to load loans — ' + err.message);
  }
}

// ===== ADD LOAN MODAL =====
async function showAddLoanModal() {
  const members = await api.get('/members?status=active');
  modal.open('Issue New Loan', `
    <div class="form-grid">
      <div class="form-group full">
        <label class="form-label">Member *</label>
        <select class="form-control" id="lMember">
          <option value="">Select member...</option>
          ${members.map(m =>
            `<option value="${m._id}">${m.name} — ${m.phone}</option>`
          ).join('')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Loan Amount (₹) *</label>
        <input class="form-control" type="number" id="lAmount" placeholder="0" />
      </div>
      <div class="form-group">
        <label class="form-label">Interest Rate (%)</label>
        <input class="form-control" type="number" id="lRate" value="5" step="0.5" />
      </div>
      <div class="form-group">
        <label class="form-label">Issue Date</label>
        <input class="form-control" type="date" id="lDate"
          value="${new Date().toISOString().split('T')[0]}" />
      </div>
      <div class="form-group">
        <label class="form-label">Due Date (optional)</label>
        <input class="form-control" type="date" id="lDueDate" />
      </div>
      <div class="form-group full">
        <label class="form-label">Purpose</label>
        <input class="form-control" id="lPurpose" placeholder="Purpose of loan" />
      </div>
      <div class="form-actions full">
        <button class="btn btn-ghost" onclick="modal.close()">Cancel</button>
        <button class="btn btn-primary" onclick="saveLoan()">Issue Loan</button>
      </div>
    </div>
  `);
}

async function saveLoan() {
  const memberId     = document.getElementById('lMember').value;
  const amount       = parseFloat(document.getElementById('lAmount').value);
  const interestRate = parseFloat(document.getElementById('lRate').value) || 0;
  const issueDate    = document.getElementById('lDate').value;
  const dueDate      = document.getElementById('lDueDate').value || null;
  const purpose      = document.getElementById('lPurpose').value.trim();

  if (!memberId || !amount) {
    showToast('Please select a member and enter an amount', 'error');
    return;
  }
  try {
    await api.post('/loans', { memberId, amount, interestRate, issueDate, dueDate, purpose });
    showToast('Loan issued successfully!');
    modal.close();
    renderLoans();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ===== REPAY MODAL =====
function showLoanRepayModal(loanId, memberName, remaining) {
  modal.open('Record Loan Repayment', `
    <p style="margin-bottom:16px;color:var(--text2);">
      Remaining balance:
      <strong style="color:var(--red);">${formatCurrency(remaining)}</strong>
      for <strong style="color:var(--text);">${memberName}</strong>
    </p>
    <div class="form-grid">
      <div class="form-group">
        <label class="form-label">Amount (₹) *</label>
        <input class="form-control" type="number" id="rpAmount"
          placeholder="0" max="${remaining}" />
      </div>
      <div class="form-group">
        <label class="form-label">Date</label>
        <input class="form-control" type="date" id="rpDate"
          value="${new Date().toISOString().split('T')[0]}" />
      </div>
      <div class="form-group full">
        <label class="form-label">Notes</label>
        <input class="form-control" id="rpNotes" placeholder="Optional notes" />
      </div>
      <div class="form-actions full">
        <button class="btn btn-ghost" onclick="modal.close()">Cancel</button>
        <button class="btn btn-primary"
          onclick="saveLoanRepayment('${loanId}')">Record Repayment</button>
      </div>
    </div>
  `);
}

async function saveLoanRepayment(loanId) {
  const amount = parseFloat(document.getElementById('rpAmount').value);
  const date   = document.getElementById('rpDate').value;
  const notes  = document.getElementById('rpNotes').value.trim();

  if (!amount || amount <= 0) {
    showToast('Please enter a valid amount', 'error');
    return;
  }
  try {
    await api.post('/loan-payments', { loanId, amount, date, notes });
    showToast('Repayment recorded successfully!');
    modal.close();
    renderLoans();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ===== VIEW LOAN DETAIL =====
async function viewLoanDetail(id) {
  modal.open('Loan Details', loading(), true);
  try {
    const data       = await api.get('/loans/' + id);
    const l          = data.loan;
    const repayments = data.repayments || [];
    const totalPaid  = l.totalPaid        || 0;
    const remaining  = l.remainingBalance || 0;
    const totalDue   = l.amount + (l.amount * (l.interestRate || 0) / 100);
    // FIX: guard against division by zero for progress
    const pct = totalDue > 0
      ? Math.min(100, Math.round((totalPaid / totalDue) * 100))
      : 0;

    modal.setBody(`
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:20px;">
        <div>
          <div class="stat-label">Member</div>
          <div style="font-size:18px;font-weight:700;margin-top:4px;">
            ${l.memberId?.name || '—'}
          </div>
        </div>
        <div>
          <div class="stat-label">Status</div>
          <div style="margin-top:4px;">
            <span class="badge ${
              l.status === 'active' ? 'badge-yellow' :
              l.status === 'closed' ? 'badge-green' : 'badge-red'
            }">
              ${l.status}
            </span>
          </div>
        </div>
        <div>
          <div class="stat-label">Loan Amount</div>
          <div style="font-size:20px;font-weight:700;color:var(--accent);margin-top:4px;">
            ${formatCurrency(l.amount)}
          </div>
        </div>
        <div>
          <div class="stat-label">Interest Rate</div>
          <div style="font-size:18px;font-weight:700;margin-top:4px;">
            ${l.interestRate || 0}%
          </div>
        </div>
        <div>
          <div class="stat-label">Total Due (with interest)</div>
          <div style="font-size:16px;font-weight:700;color:var(--red);margin-top:4px;">
            ${formatCurrency(totalDue)}
          </div>
        </div>
        <div>
          <div class="stat-label">Issue Date</div>
          <div style="margin-top:4px;">${formatDate(l.issueDate)}</div>
        </div>
        <div>
          <div class="stat-label">Total Paid</div>
          <div style="font-size:16px;font-weight:700;color:var(--green);margin-top:4px;">
            ${formatCurrency(totalPaid)}
          </div>
        </div>
        <div>
          <div class="stat-label">Remaining Balance</div>
          <div style="font-size:16px;font-weight:700;color:var(--red);margin-top:4px;">
            ${formatCurrency(remaining)}
          </div>
        </div>
      </div>

      <!-- FIX: use only existing CSS classes for progress bar -->
      <div style="margin-bottom:20px;">
        <div style="display:flex;justify-content:space-between;
          font-size:13px;color:var(--text2);margin-bottom:6px;">
          <span>Repayment Progress</span>
          <span>${pct}% paid</span>
        </div>
        <div style="background:var(--surface);border-radius:8px;
          height:10px;overflow:hidden;">
          <div style="width:${pct}%;height:100%;background:var(--green);
            border-radius:8px;transition:width 0.5s ease;"></div>
        </div>
        <div style="display:flex;justify-content:space-between;
          font-size:12px;color:var(--text3);margin-top:4px;">
          <span>Paid: ${formatCurrency(totalPaid)}</span>
          <span>Remaining: ${formatCurrency(remaining)}</span>
        </div>
      </div>

      <!-- Repayment History -->
      <div style="display:flex;justify-content:space-between;
        align-items:center;margin-bottom:10px;">
        <h4 style="font-family:var(--font-display);">
          Repayment History (${repayments.length})
        </h4>
        ${l.status === 'active'
          ? `<button class="btn btn-green btn-sm"
              onclick="modal.close();
                setTimeout(()=>showLoanRepayModal(
                  '${l._id}','${l.memberId?.name || ''}',${remaining}),200);">
              + Record Repayment
             </button>`
          : ''
        }
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>#</th><th>Date</th><th>Amount Paid</th><th>Notes</th></tr>
          </thead>
          <tbody>
            ${repayments.length === 0
              ? `<tr><td colspan="4"
                  style="text-align:center;padding:20px;color:var(--text3);">
                  No repayments recorded yet
                 </td></tr>`
              : repayments.map((r, i) => `
                <tr>
                  <td style="color:var(--text3);">${i + 1}</td>
                  <td>${formatDate(r.date)}</td>
                  <td class="bold text-green">${formatCurrency(r.amount)}</td>
                  <td style="color:var(--text3);">${r.notes || '—'}</td>
                </tr>
              `).join('')
            }
          </tbody>
        </table>
      </div>
    `);
  } catch (err) {
    modal.setBody(`<p style="color:var(--red);">${err.message}</p>`);
  }
}