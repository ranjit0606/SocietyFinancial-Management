const modal = {
  open(title, bodyHtml, wide = false) {
    document.getElementById('modalTitle').textContent = title;
    document.getElementById('modalBody').innerHTML = bodyHtml;
    const m = document.getElementById('modal');
    m.className = wide ? 'modal wide' : 'modal';
    document.getElementById('modalOverlay').classList.add('active');
  },
  setBody(html) {
    document.getElementById('modalBody').innerHTML = html;
  },
  close() {
    document.getElementById('modalOverlay').classList.remove('active');
    document.getElementById('modalBody').innerHTML = '';
  }
};