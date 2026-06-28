let allMembers = [];

async function renderMembers() {
  document.getElementById('pageContent').innerHTML = loading();
  try {
    allMembers = await api.get('/members');
    renderMembersTable(allMembers);
  } catch (err) {
    document.getElementById('pageContent').innerHTML =
      emptyState('Failed to load members — ' + err.message);
  }
}

function renderMembersTable(members) {
  document.getElementById('pageContent').innerHTML = `
    <div class="page-header">
      <h2>Members</h2>
      <button class="btn btn-primary" onclick="showAddMemberModal()">+ Add Member</button>
    </div>
    <div class="card">
      <div class="card-header">
        <div class="filters">
          <input class="form-control search-input" id="memberSearch"
            placeholder="Search by name or phone..." oninput="filterMembers()" />
          <select class="form-control" id="memberStatusFilter"
            onchange="filterMembers()" style="width:140px;">
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
        <span style="font-size:13px;color:var(--text3);">${members.length} member(s)</span>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>#</th><th>Name</th><th>Phone</th><th>Address</th>
              <th>Join Date</th><th>Monthly Due</th><th>Status</th><th>Actions</th>
            </tr>
          </thead>
          <tbody id="membersBody">
            ${renderMemberRows(members)}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderMemberRows(members) {
  if (members.length === 0) {
    return `<tr><td colspan="8"
      style="text-align:center;padding:40px;color:var(--text3);">
      No members found</td></tr>`;
  }
  return members.map((m, i) => `
    <tr style="cursor:pointer;" onclick="viewMemberDetail('${m._id}')">
      <td style="color:var(--text3);">${i + 1}</td>
      <td class="bold">
        <div style="display:flex;align-items:center;gap:10px;">
          <div style="width:32px;height:32px;background:var(--accent);color:#000;
            border-radius:50%;display:flex;align-items:center;justify-content:center;
            font-size:12px;font-weight:700;flex-shrink:0;">
            ${initials(m.name)}
          </div>
          ${m.name}
        </div>
      </td>
      <td>${m.phone}</td>
      <td style="color:var(--text2);max-width:150px;overflow:hidden;
        text-overflow:ellipsis;white-space:nowrap;">${m.address || '—'}</td>
      <td>${formatDate(m.joinDate)}</td>
      <td class="text-accent fw-bold">${formatCurrency(m.monthlyDue || 500)}</td>
      <td>
        <span class="badge ${m.status === 'active' ? 'badge-green' : 'badge-gray'}">
          ${m.status}
        </span>
      </td>
      <td onclick="event.stopPropagation();">
        <button class="btn btn-ghost btn-sm"
          onclick="showEditMemberModal('${m._id}')">Edit</button>
        <button class="btn btn-danger btn-sm"
          onclick="deleteMember('${m._id}')">Delete</button>
      </td>
    </tr>
  `).join('');
}

function filterMembers() {
  const search = document.getElementById('memberSearch').value.toLowerCase();
  const status = document.getElementById('memberStatusFilter').value;
  const filtered = allMembers.filter(m => {
    const matchSearch =
      m.name.toLowerCase().includes(search) ||
      (m.phone || '').includes(search);
    const matchStatus = !status || m.status === status;
    return matchSearch && matchStatus;
  });
  const tbody = document.getElementById('membersBody');
  if (tbody) tbody.innerHTML = renderMemberRows(filtered);
}

// ===== MEMBER FORM HELPER =====
function memberForm(m = {}) {
  return `
    <div class="form-grid">
      <div class="form-group">
        <label class="form-label">Full Name *</label>
        <input class="form-control" id="mName"
          value="${m.name || ''}" placeholder="Enter full name" />
      </div>
      <div class="form-group">
        <label class="form-label">Phone *</label>
        <input class="form-control" id="mPhone"
          value="${m.phone || ''}" placeholder="10-digit phone" />
      </div>
      <div class="form-group full">
        <label class="form-label">Address *</label>
        <input class="form-control" id="mAddress"
          value="${m.address || ''}" placeholder="Enter address" />
      </div>
      <div class="form-group">
        <label class="form-label">Join Date</label>
        <input class="form-control" type="date" id="mJoinDate"
          value="${m.joinDate ? m.joinDate.split('T')[0] : new Date().toISOString().split('T')[0]}" />
      </div>
      <div class="form-group">
        <label class="form-label">Monthly Due (₹)</label>
        <input class="form-control" type="number" id="mDue"
          value="${m.monthlyDue || 500}" />
      </div>
      <div class="form-group">
        <label class="form-label">Status</label>
        <select class="form-control" id="mStatus">
          <option value="active"   ${m.status === 'active'   ? 'selected' : ''}>Active</option>
          <option value="inactive" ${m.status === 'inactive' ? 'selected' : ''}>Inactive</option>
        </select>
      </div>
      <div class="form-actions full">
        <button class="btn btn-ghost" onclick="modal.close()">Cancel</button>
        <button class="btn btn-primary"
          onclick="saveMember(${m._id ? `'${m._id}'` : 'null'})">
          Save Member
        </button>
      </div>
    </div>
  `;
}

function showAddMemberModal() {
  modal.open('Add New Member', memberForm());
}

function showEditMemberModal(id) {
  const m = allMembers.find(x => x._id === id);
  if (m) modal.open('Edit Member', memberForm(m));
}

async function saveMember(id) {
  const data = {
    name:       document.getElementById('mName').value.trim(),
    phone:      document.getElementById('mPhone').value.trim(),
    address:    document.getElementById('mAddress').value.trim(),
    joinDate:   document.getElementById('mJoinDate').value,
    monthlyDue: parseFloat(document.getElementById('mDue').value),
    status:     document.getElementById('mStatus').value
  };
  if (!data.name || !data.phone || !data.address) {
    showToast('Name, phone and address are required', 'error');
    return;
  }
  try {
    if (id) {
      await api.put('/members/' + id, data);
      showToast('Member updated successfully!');
    } else {
      await api.post('/members', data);
      showToast('Member added successfully!');
    }
    modal.close();
    renderMembers();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function deleteMember(id) {
  if (!confirm('Delete this member? This cannot be undone.')) return;
  try {
    await api.delete('/members/' + id);
    showToast('Member deleted');
    renderMembers();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ===== VIEW MEMBER DETAIL =====
async function viewMemberDetail(id) {
  modal.open('Member Details', loading(), true);
  try {
    // FIX: was using undefined `m._id` instead of `id`
    const data     = await api.get('/members/' + id);
    const m        = data.member;
    const payments = data.payments || [];
    const loans    = data.loans    || [];
    const totalPaid = payments
      .filter(p => p.status === 'paid')
      .reduce((s, p) => s + p.amount, 0);

    modal.setBody(`
      <!-- Member Header -->
      <div style="display:flex;align-items:center;gap:16px;margin-bottom:20px;
        padding-bottom:20px;border-bottom:1px solid var(--border);">
        <div style="width:56px;height:56px;background:var(--accent);color:#000;
          border-radius:50%;display:flex;align-items:center;justify-content:center;
          font-size:20px;font-weight:700;flex-shrink:0;">
          ${initials(m.name)}
        </div>
        <div>
          <div style="font-size:20px;font-weight:700;font-family:var(--font-display);">
            ${m.name}
          </div>
          <div style="color:var(--text2);margin-top:4px;">
            ${m.phone} · ${m.address}
          </div>
          <div style="display:flex;gap:8px;margin-top:6px;flex-wrap:wrap;">
            <span class="badge ${m.status === 'active' ? 'badge-green' : 'badge-gray'}">
              ${m.status}
            </span>
            <span style="font-size:12px;color:var(--text3);">
              Joined ${formatDate(m.joinDate)}
            </span>
            <span style="font-size:12px;color:var(--accent);font-weight:600;">
              ₹${m.monthlyDue || 500}/month
            </span>
          </div>
        </div>
      </div>

      <!-- Payment History -->
      <div style="margin-bottom:20px;">
        <div style="display:flex;justify-content:space-between;align-items:center;
          margin-bottom:10px;">
          <h4 style="font-family:var(--font-display);">
            Payment History (${payments.length})
          </h4>
          <span style="color:var(--green);font-weight:700;">
            Total Paid: ${formatCurrency(totalPaid)}
          </span>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th><th>Amount</th>
                <th>Type</th><th>Month</th><th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${payments.length === 0
                ? `<tr><td colspan="5"
                    style="text-align:center;padding:20px;color:var(--text3);">
                    No payments yet
                   </td></tr>`
                : payments.map(p => `
                  <tr>
                    <td>${formatDate(p.date)}</td>
                    <td class="bold text-green">${formatCurrency(p.amount)}</td>
                    <td style="color:var(--text2);">
                      ${(p.paymentType || '').replace(/_/g, ' ')}
                    </td>
                    <td style="color:var(--text2);">${p.month || '—'} ${p.year || ''}</td>
                    <td>
                      <span class="badge ${p.status === 'paid' ? 'badge-green' : 'badge-red'}">
                        ${p.status}
                      </span>
                    </td>
                  </tr>
                `).join('')
              }
            </tbody>
          </table>
        </div>
      </div>

      <!-- Loans -->
      <div>
        <h4 style="font-family:var(--font-display);margin-bottom:10px;">
          Loans (${loans.length})
        </h4>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Amount</th><th>Interest</th>
                <th>Paid</th><th>Remaining</th><th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${loans.length === 0
                ? `<tr><td colspan="5"
                    style="text-align:center;padding:20px;color:var(--text3);">
                    No loans yet
                   </td></tr>`
                : loans.map(l => `
                  <tr>
                    <td class="bold">${formatCurrency(l.amount)}</td>
                    <td style="color:var(--text2);">${l.interestRate}%</td>
                    <td class="text-green">${formatCurrency(l.totalPaid || 0)}</td>
                    <td style="color:var(--red);font-weight:700;">
                      ${formatCurrency(l.remainingBalance || 0)}
                    </td>
                    <td>
                      <span class="badge ${
                        l.status === 'active' ? 'badge-yellow' :
                        l.status === 'closed' ? 'badge-green' : 'badge-red'
                      }">
                        ${l.status}
                      </span>
                    </td>
                  </tr>
                `).join('')
              }
            </tbody>
          </table>
        </div>
      </div>
    `);
  } catch (err) {
    modal.setBody(`<p style="color:var(--red);">${err.message}</p>`);
  }
}