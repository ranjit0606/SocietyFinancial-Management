async function renderDashboard() {
  document.getElementById('pageContent').innerHTML = loading();
  try {
    const stats      = await api.get('/dashboard');
    const activities = await api.get('/activities?limit=8');

    document.getElementById('pageContent').innerHTML = `

      <!-- STAT CARDS -->
      <div class="stats-grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:24px;">

        <div class="stat-card blue">
          <div class="stat-label">Total Members</div>
          <div class="stat-value">${stats.totalMembers}</div>
          <div class="stat-sub">${stats.activeMembers} active</div>
        </div>

        <div class="stat-card green">
          <div class="stat-label">Total Funds</div>
          <div class="stat-value text-green">${formatCurrency(stats.totalFunds)}</div>
          <div class="stat-sub">Collected minus Expenses</div>
        </div>

        <div class="stat-card red">
          <div class="stat-label">Pending Dues</div>
          <div class="stat-value text-red">${stats.pendingDuesCount}</div>
          <div class="stat-sub">members with dues</div>
        </div>

        <div class="stat-card gold">
          <div class="stat-label">Active Loans</div>
          <div class="stat-value text-accent">${stats.activeLoans}</div>
          <div class="stat-sub">ongoing loans</div>
        </div>

        <div class="stat-card green">
          <div class="stat-label">Total Collected</div>
          <div class="stat-value text-green">${formatCurrency(stats.totalCollected)}</div>
          <div class="stat-sub">all-time payments</div>
        </div>

        <div class="stat-card red">
          <div class="stat-label">Total Expenses</div>
          <div class="stat-value text-red">${formatCurrency(stats.totalExpenses)}</div>
          <div class="stat-sub">all-time expenses</div>
        </div>

      </div>

      <!-- MONTHLY SUMMARY -->
      <div class="card" style="margin-bottom:24px;">
        <div class="card-header">
          <h3>Monthly Summary — Last 6 Months</h3>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Month</th>
                <th>Year</th>
                <th>Collected</th>
                <th>Expenses</th>
                <th>Balance</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${stats.monthlyReports && stats.monthlyReports.length > 0
                ? stats.monthlyReports.map(r => `
                  <tr>
                    <td class="bold">${r.month}</td>
                    <td style="color:var(--text2)">${r.year}</td>
                    <td class="bold text-green">${formatCurrency(r.collected)}</td>
                    <td class="bold text-red">${formatCurrency(r.expenses)}</td>
                    <td class="fw-bold ${r.balance >= 0 ? 'text-accent' : 'text-red'}">
                      ${formatCurrency(r.balance)}
                    </td>
                    <td>
                      <span class="badge ${r.balance >= 0 ? 'badge-green' : 'badge-red'}">
                        ${r.balance >= 0 ? 'Surplus' : 'Deficit'}
                      </span>
                    </td>
                  </tr>
                `).join('')
                : `<tr><td colspan="6" style="text-align:center;padding:40px;
                    color:var(--text3)">No monthly data yet</td></tr>`
              }
            </tbody>
          </table>
        </div>
      </div>

      <!-- RECENT ACTIVITY -->
      <div class="card">
        <div class="card-header">
          <h3>Recent Activity</h3>
          <button class="btn btn-ghost btn-sm" onclick="navigate('activities')">
            View All
          </button>
        </div>
        <div class="activity-list" style="padding:0 20px;">
          ${activities && activities.length > 0
            ? activities.map(a => {
                const colors = {
                  member_added:   'blue',
                  payment_made:   'green',
                  expense_added:  'red',
                  loan_issued:    'gold',
                  loan_payment:   'green',
                  member_updated: 'gold'
                };
                const icons = {
                  member_added:   '👤',
                  payment_made:   '💳',
                  expense_added:  '📋',
                  loan_issued:    '🏦',
                  loan_payment:   '💰',
                  member_updated: '✏️'
                };
                const cls  = colors[a.type] || 'gold';
                const icon = icons[a.type]  || '•';
                return `
                  <div class="activity-item">
                    <div class="activity-dot ${cls}">${icon}</div>
                    <div class="activity-info">
                      <div class="activity-desc">${a.description}</div>
                      <div class="activity-time">${timeAgo(a.createdAt)}</div>
                    </div>
                    ${a.amount
                      ? `<div class="activity-amount">${formatCurrency(a.amount)}</div>`
                      : ''}
                  </div>
                `;
              }).join('')
            : `<div style="padding:40px;text-align:center;color:var(--text3)">
                No recent activity
               </div>`
          }
        </div>
      </div>
    `;
  } catch (err) {
    document.getElementById('pageContent').innerHTML =
      emptyState('Failed to load dashboard — ' + err.message);
  }
}