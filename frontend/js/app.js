// ===== PAGE TITLES =====
const pageTitles = {
  dashboard:  'Dashboard',
  members:    'Members',
  payments:   'Payments',
  dues:       'Pending Dues',
  expenses:   'Expenses',
  loans:      'Loans',
  reports:    'Reports',
  activities: 'Activity Log'
};

// ===== PAGE RENDERERS =====
const pageRenderers = {
  dashboard:  renderDashboard,
  members:    renderMembers,
  payments:   renderPayments,
  dues:       renderDues,
  expenses:   renderExpenses,
  loans:      renderLoans,
  reports:    renderReports,
  activities: renderActivities
};

// ===== NAVIGATE =====
function navigate(page) {
  // Update active nav item
  document.querySelectorAll('.nav-item').forEach(el => {
    el.classList.toggle('active', el.dataset.page === page);
  });

  // Update page title in topbar
  document.getElementById('pageTitle').textContent = pageTitles[page] || page;

  // Close sidebar on mobile
  document.getElementById('sidebar').classList.remove('open');

  // Call the correct page renderer
  const renderer = pageRenderers[page];
  if (renderer) {
    renderer();
  } else {
    document.getElementById('pageContent').innerHTML =
      emptyState('Page not found');
  }
}

// ===== INIT =====
document.addEventListener('DOMContentLoaded', () => {

  // Set today's date
  document.getElementById('dateDisplay').textContent =
    new Date().toLocaleDateString('en-IN', {
      weekday: 'short', day: 'numeric', month: 'short', year: 'numeric'
    });

  // Nav click listeners
  document.querySelectorAll('.nav-item').forEach(el => {
    el.addEventListener('click', e => {
      e.preventDefault();
      navigate(el.dataset.page);
    });
  });

  // Modal close button
  document.getElementById('modalClose').addEventListener('click', () => modal.close());

  // Click outside modal to close
  document.getElementById('modalOverlay').addEventListener('click', e => {
    if (e.target === document.getElementById('modalOverlay')) modal.close();
  });

  // Mobile sidebar toggle
  document.getElementById('menuToggle').addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('open');
  });

  // Load dashboard by default
  navigate('dashboard');
});