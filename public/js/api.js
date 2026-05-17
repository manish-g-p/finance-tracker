// ── API helper ────────────────────────────────────────────────
const API_BASE = '/api';

function getToken() { return localStorage.getItem('ft_token'); }
function getUser()  { return JSON.parse(localStorage.getItem('ft_user') || 'null'); }

function setAuth(token, user) {
  localStorage.setItem('ft_token', token);
  localStorage.setItem('ft_user', JSON.stringify(user));
}

function clearAuth() {
  localStorage.removeItem('ft_token');
  localStorage.removeItem('ft_user');
}

async function apiFetch(endpoint, options = {}) {
  const token = getToken();
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
  const data = await res.json();

  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

const api = {
  // Auth
  register: (body)       => apiFetch('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login:    (body)       => apiFetch('/auth/login',    { method: 'POST', body: JSON.stringify(body) }),
  me:       ()           => apiFetch('/auth/me'),

  // Dashboard
  summary:  (params = {}) => apiFetch('/dashboard/summary?' + new URLSearchParams(params)),

  // Transactions
  getTransactions: (params = {}) => apiFetch('/transactions?' + new URLSearchParams(params)),
  getTransaction:  (id)          => apiFetch(`/transactions/${id}`),
  createTransaction: (body)      => apiFetch('/transactions', { method: 'POST', body: JSON.stringify(body) }),
  updateTransaction: (id, body)  => apiFetch(`/transactions/${id}`, { method: 'PUT',    body: JSON.stringify(body) }),
  deleteTransaction: (id)        => apiFetch(`/transactions/${id}`, { method: 'DELETE' }),

  // Categories
  getCategories:    ()           => apiFetch('/categories'),
  createCategory:   (body)       => apiFetch('/categories', { method: 'POST', body: JSON.stringify(body) }),
  deleteCategory:   (id)         => apiFetch(`/categories/${id}`, { method: 'DELETE' }),

  // Accounts
  getAccounts:      ()           => apiFetch('/accounts'),
  createAccount:    (body)       => apiFetch('/accounts', { method: 'POST', body: JSON.stringify(body) }),
  deleteAccount:    (id)         => apiFetch(`/accounts/${id}`, { method: 'DELETE' }),
};
