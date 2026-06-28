async function renderReports() {
  document.getElementById('pageContent').innerHTML = loading();
  try {
    const months = await api.get('/reports/monthly');

    const totalCollected = months.reduce((s, m) => s + m.collected, 0);
    const totalExpenses  = months.reduce((s, m) => s + m.expenses,  0);
    const netBalance     = totalCollected - totalExpenses;

    document.getElementById('pageContent').innerHTML = `
      <div class="page-header">
        <div>
          <h2>Financial Reports</h2>
          <p style="color:var(--text3);font-size:13px;margin-top:2px;">
            Last 12 months breakdown
          </p>
        </div>
      </div>

      <!-- SUMMARY CARDS -->
      <div class="stats-grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:24px;">

        <div class="stat-card green">
          <div class="stat-label">12-Month Collections</div>
          <div class="stat-value text-green">${formatCurrency(totalCollected)}</div>
          <div class="stat-sub">Total received</div>
        </div>

        <div class="stat-card red">
          <div class="stat-label">12-Month Expenses</div>
          <div class="stat-value text-red">${formatCurrency(totalExpenses)}</div>
          <div class="stat-sub">Total spent</div>
        </div>

        <div class="stat-card ${netBalance >= 0 ? 'gold' : 'red'}">
          <div class="stat-label">Net Balance</div>
          <div class="stat-value ${netBalance >= 0 ? 'text-accent' : 'text-red'}">
            ${formatCurrency(netBalance)}
          </div>
          <div class="stat-sub">${netBalance >= 0 ? 'Surplus' : 'Deficit'}</div>
        </div>

      </div>

      <!-- MONTHLY TABLE -->
      <div class="card">
        <div class="card-header">
          <h3>Monthly Summary — Last 12 Months</h3>
          <span style="font-size:12px;color:var(--text3);">
            ${months.length} months of data
          </span>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Month</th>
                <th>Year</th>
                <th>Collected (₹)</th>
                <th>Expenses (₹)</th>
                <th>Balance (₹)</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${months.length === 0
                ? `<tr><td colspan="7"
                    style="text-align:center;padding:40px;color:var(--text3);">
                    No data available yet
                   </td></tr>`
                : months.map((m, i) => `
                  <tr>
                    <td style="color:var(--text3);">${i + 1}</td>
                    <td class="bold">${m.month}</td>
                    <td style="color:var(--text2);">${m.year}</td>
                    <td class="bold text-green">${formatCurrency(m.collected)}</td>
                    <td class="bold text-red">${formatCurrency(m.expenses)}</td>
                    <td class="fw-bold ${m.balance >= 0 ? 'text-accent' : 'text-red'}">
                      ${formatCurrency(m.balance)}
                    </td>
                    <td>
                      <span class="badge ${m.balance >= 0 ? 'badge-green' : 'badge-red'}">
                        ${m.balance >= 0 ? 'Surplus' : 'Deficit'}
                      </span>
                    </td>
                  </tr>
                `).join('')
              }

              <!-- TOTALS ROW -->
              ${months.length > 0 ? `
              <tr style="border-top:2px solid var(--accent);background:var(--bg3);">
                <td></td>
                <td class="fw-bold" colspan="2">TOTAL</td>
                <td class="fw-bold text-green">${formatCurrency(totalCollected)}</td>
                <td class="fw-bold text-red">${formatCurrency(totalExpenses)}</td>
                <td class="fw-bold ${netBalance >= 0 ? 'text-accent' : 'text-red'}">
                  ${formatCurrency(netBalance)}
                </td>
                <td>
                  <span class="badge ${netBalance >= 0 ? 'badge-green' : 'badge-red'}">
                    ${netBalance >= 0 ? 'Surplus' : 'Deficit'}
                  </span>
                </td>
              </tr>` : ''}

            </tbody>
          </table>
        </div>
      </div>
    `;
  } catch (err) {
    document.getElementById('pageContent').innerHTML =
      emptyState('Failed to load reports — ' + err.message);
  }
}