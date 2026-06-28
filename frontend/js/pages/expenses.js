async function renderExpenses() {
  document.getElementById('pageContent').innerHTML = loading();
  try {
    const result = await api.get('/expenses');
    const expenses = result.expenses || result;
    const total    = result.total ||
      expenses.reduce((s, e) => s + e.amount, 0);

    const thisMonthTotal = expenses
      .filter(e => {
        const d = new Date(e.date);
        return d.getMonth()    === new Date().getMonth() &&
               d.getFullYear() === currentYear;
      })
      .reduce((s, e) => s + e.amount, 0);

    document.getElementById('pageContent').innerHTML = `
      <div class="page-header">
        <div>
          <h2>Expenses</h2>
          <p style="color:var(--text3);font-size:13px;margin-top:2px;">
            All society expenses
          </p>
        </div>
        <button class="btn btn-primary" onclick="showAddExpenseModal()">
          + Add Expense
        </button>
      </div>

      <!-- SUMMARY CARDS -->
      <div class="stats-grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:20px;">
        <div class="stat-card red">
          <div class="stat-label">Total Expenses</div>
          <div class="stat-value text-red">${formatCurrency(total)}</div>
          <div class="stat-sub">all-time</div>
        </div>
        <div class="stat-card gold">
          <div class="stat-label">Total Records</div>
          <div class="stat-value text-accent">${expenses.length}</div>
          <div class="stat-sub">expense entries</div>
        </div>
        <div class="stat-card red">
          <div class="stat-label">This Month</div>
          <div class="stat-value text-red">${formatCurrency(thisMonthTotal)}</div>
          <div class="stat-sub">${currentMonth} ${currentYear}</div>
        </div>
      </div>

      <!-- EXPENSES TABLE -->
      <div class="card">
        <div class="card-header">
          <h3>All Expenses</h3>
          <div class="filters" style="display:flex;gap:10px;">
            <select class="form-control" id="expFilterCat"
              onchange="filterExpenses()" style="width:160px;">
              <option value="">All Categories</option>
              <option value="maintenance">Maintenance</option>
              <option value="utilities">Utilities</option>
              <option value="events">Events</option>
              <option value="salary">Salary</option>
              <option value="other">Other</option>
            </select>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Title</th>
                <th>Category</th>
                <th>Amount</th>
                <th>Date</th>
                <th>Description</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody id="expensesBody">
              ${renderExpenseRows(expenses)}
            </tbody>
          </table>
        </div>
      </div>
    `;

    window._allExpenses = expenses;
  } catch (err) {
    document.getElementById('pageContent').innerHTML =
      emptyState('Failed to load expenses — ' + err.message);
  }
}

function renderExpenseRows(expenses) {
  if (expenses.length === 0) {
    return `<tr><td colspan="7"
      style="text-align:center;padding:40px;color:var(--text3);">
      No expenses found
    </td></tr>`;
  }
  return expenses.map((e, i) => `
    <tr>
      <td style="color:var(--text3);">${i + 1}</td>
      <td class="bold">${e.title}</td>
      <td>
        <span class="badge badge-purple">${e.category || 'other'}</span>
      </td>
      <td class="bold text-red">${formatCurrency(e.amount)}</td>
      <td style="color:var(--text2);">${formatDate(e.date)}</td>
      <td style="color:var(--text3);max-width:200px;overflow:hidden;
        text-overflow:ellipsis;white-space:nowrap;">
        ${e.description || '—'}
      </td>
      <td>
        <button class="btn btn-danger btn-sm"
          onclick="deleteExpense('${e._id}')">Delete</button>
      </td>
    </tr>
  `).join('');
}

function filterExpenses() {
  const cat      = document.getElementById('expFilterCat').value;
  const filtered = (window._allExpenses || []).filter(e =>
    !cat || e.category === cat
  );
  document.getElementById('expensesBody').innerHTML = renderExpenseRows(filtered);
}

// ===== ADD EXPENSE MODAL =====
function showAddExpenseModal() {
  modal.open('Add Expense', `
    <div class="form-grid">
      <div class="form-group">
        <label class="form-label">Title *</label>
        <input class="form-control" id="eTitle" placeholder="Expense title" />
      </div>
      <div class="form-group">
        <label class="form-label">Amount (₹) *</label>
        <input class="form-control" type="number" id="eAmount" placeholder="0" />
      </div>
      <div class="form-group">
        <label class="form-label">Date</label>
        <input class="form-control" type="date" id="eDate"
          value="${new Date().toISOString().split('T')[0]}" />
      </div>
      <div class="form-group">
        <label class="form-label">Category</label>
        <select class="form-control" id="eCategory">
          <option value="maintenance">Maintenance</option>
          <option value="utilities">Utilities</option>
          <option value="events">Events</option>
          <option value="salary">Salary</option>
          <option value="other">Other</option>
        </select>
      </div>
      <div class="form-group full">
        <label class="form-label">Description</label>
        <textarea class="form-control" id="eDescription" rows="3"
          placeholder="Optional description..."></textarea>
      </div>
      <div class="form-group">
        <label class="form-label">Approved By</label>
        <input class="form-control" id="eApprovedBy"
          placeholder="Approver name (optional)" />
      </div>
      <div class="form-actions full">
        <button class="btn btn-ghost" onclick="modal.close()">Cancel</button>
        <button class="btn btn-primary" onclick="saveExpense()">Add Expense</button>
      </div>
    </div>
  `);
}

async function saveExpense() {
  const title       = document.getElementById('eTitle').value.trim();
  const amount      = parseFloat(document.getElementById('eAmount').value);
  const date        = document.getElementById('eDate').value;
  const category    = document.getElementById('eCategory').value;
  const description = document.getElementById('eDescription').value.trim();
  const approvedBy  = document.getElementById('eApprovedBy').value.trim();

  if (!title || !amount) {
    showToast('Title and amount are required', 'error');
    return;
  }
  try {
    await api.post('/expenses', { title, amount, date, category, description, approvedBy });
    showToast('Expense recorded successfully!');
    modal.close();
    renderExpenses();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ===== DELETE EXPENSE =====
async function deleteExpense(id) {
  if (!confirm('Delete this expense record?')) return;
  try {
    await api.delete('/expenses/' + id);
    showToast('Expense deleted!');
    renderExpenses();
  } catch (err) {
    showToast(err.message, 'error');
  }
}