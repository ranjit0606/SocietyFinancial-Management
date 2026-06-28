const API_BASE = 'http://localhost:5001/api';

const api = {
  async get(url) {
    const res = await fetch(API_BASE + url);
    if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'Request failed'); }
    return res.json();
  },
  async post(url, data) {
    const res = await fetch(API_BASE + url, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
    });
    if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'Request failed'); }
    return res.json();
  },
  async put(url, data) {
    const res = await fetch(API_BASE + url, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
    });
    if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'Request failed'); }
    return res.json();
  },
  async delete(url) {
    const res = await fetch(API_BASE + url, { method: 'DELETE' });
    if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'Request failed'); }
    return res.json();
  }
};