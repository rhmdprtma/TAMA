// TAMA — client helpers. Authentication and profile data come from the server.
const API_BASE = '';

class ApiError extends Error {
  constructor(message, status) { super(message); this.name = 'ApiError'; this.status = status; }
}

async function api(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      credentials: 'same-origin',
      headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(options.headers || {}) }
    });
  } catch {
    throw new ApiError('Tidak dapat terhubung ke server TAMA. Periksa koneksi dan server.', 0);
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(data.error || 'Permintaan gagal. Coba lagi.', response.status);
  return data;
}

function fmt(value) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(value || 0));
}

function showNotice(message, type = 'info') {
  let el = document.getElementById('notice');
  if (!el) {
    el = document.createElement('div'); el.id = 'notice'; el.className = 'notice';
    el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); document.body.appendChild(el);
  }
  el.textContent = message; el.dataset.type = type; el.classList.add('show');
  clearTimeout(showNotice.timer); showNotice.timer = setTimeout(() => el.classList.remove('show'), 3800);
}

async function currentUser() {
  try { return (await api('/api/me')).user; }
  catch (error) { if (error.status === 401) return null; throw error; }
}

async function requireLogin() {
  try {
    const user = await currentUser();
    if (!user) { location.replace('index.html'); return null; }
    return user;
  } catch (error) { showNotice(error.message, 'error'); return null; }
}

async function logout() {
  try { await api('/api/auth/logout', { method: 'POST' }); location.replace('index.html'); }
  catch (error) { showNotice(error.message, 'error'); }
}

const ewallets = [
  { name: 'DANA', color: '#1688F8', init: 'D' }, { name: 'OVO', color: '#6541A5', init: 'O' },
  { name: 'GoPay', color: '#00A650', init: 'G' }, { name: 'ShopeePay', color: '#EE6538', init: 'S' },
  { name: 'LinkAja', color: '#E42D39', init: 'L' }
];
const banks = [
  { name: 'BCA', color: '#1264B1', init: 'B' }, { name: 'BRI', color: '#1A579A', init: 'B' },
  { name: 'Mandiri', color: '#1473B8', init: 'M' }, { name: 'BNI', color: '#F07828', init: 'B' },
  { name: 'BSI', color: '#13A58B', init: 'S' }, { name: 'SeaBank', color: '#F47735', init: 'S' },
  { name: 'Jago', color: '#7A55D5', init: 'J' }, { name: 'blu', color: '#238DE2', init: 'b' }
];


function requestId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); });
}

async function loadWallet() {
  return api('/api/wallet');
}
