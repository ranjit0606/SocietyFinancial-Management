async function renderActivities() {
  document.getElementById('pageContent').innerHTML = loading();
  try {
    const activities = await api.get('/activities');

    const typeConfig = {
      member_added:   { icon: '👤', cls: 'blue',  label: 'Member Added'    },
      payment_made:   { icon: '💳', cls: 'green', label: 'Payment'         },
      expense_added:  { icon: '📋', cls: 'red',   label: 'Expense'         },
      loan_issued:    { icon: '🏦', cls: 'gold',  label: 'Loan Issued'     },
      loan_payment:   { icon: '💰', cls: 'green', label: 'Loan Repayment'  },
      member_updated: { icon: '✏️', cls: 'gold',  label: 'Member Updated'  }
    };

    document.getElementById('pageContent').innerHTML = `
      <div class="page-header">
        <div>
          <h2>Activity Log</h2>
          <p style="color:var(--text3);font-size:13px;margin-top:2px;">
            All system actions and events
          </p>
        </div>
        <span style="font-size:13px;color:var(--text3);">
          ${activities.length} activities recorded
        </span>
      </div>

      <div class="card">
        <div class="card-header">
          <h3>Recent Actions</h3>
          <span style="font-size:13px;color:var(--text3);">
            Showing latest ${activities.length} activities
          </span>
        </div>
        <div class="activity-list" style="padding:0 20px;">
          ${activities.length === 0
            ? `<div style="padding:60px;text-align:center;color:var(--text3);">
                <div style="font-size:40px;margin-bottom:12px;">🕐</div>
                <p>No activity recorded yet</p>
               </div>`
            : activities.map(a => {
                const cfg = typeConfig[a.type] ||
                  { icon: '•', cls: 'gold', label: a.type };
                return `
                  <div class="activity-item">
                    <div class="activity-dot ${cfg.cls}"
                      style="font-size:16px;width:20px;text-align:center;">
                      ${cfg.icon}
                    </div>
                    <div class="activity-info" style="flex:1;">
                      <div class="activity-desc">${a.description}</div>
                      <div class="activity-time" style="margin-top:4px;
                        display:flex;align-items:center;gap:8px;">
                        <span class="badge badge-gray"
                          style="font-size:10px;">${cfg.label}</span>
                        <span>${timeAgo(a.createdAt)}</span>
                        <span style="color:var(--text3);">·</span>
                        <span>${formatDate(a.createdAt)}</span>
                      </div>
                    </div>
                    ${a.amount
                      ? `<div class="activity-amount"
                          style="font-weight:700;color:var(--accent);
                            white-space:nowrap;">
                          ${formatCurrency(a.amount)}
                         </div>`
                      : ''
                    }
                  </div>
                `;
              }).join('')
          }
        </div>
      </div>
    `;
  } catch (err) {
    document.getElementById('pageContent').innerHTML =
      emptyState('Failed to load activities — ' + err.message);
  }
}