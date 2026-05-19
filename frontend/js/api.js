// frontend/js/api.js  ─  Comunicación con el backend REST
// Responsable: Alejandro De La Cuesta (Frontend) | DevMajimbu | USC 2026

const API = 'http://localhost:3000/api';

function getToken() { return localStorage.getItem('htp_token'); }
function setToken(t) { localStorage.setItem('htp_token', t); }
function clearToken() { localStorage.removeItem('htp_token'); localStorage.removeItem('htp_user'); }

async function request(method, endpoint, body = null) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const opts = { method, headers };
  if (body) opts.body = JSON.stringify(body);
  const res  = await fetch(API + endpoint, opts);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Error en la solicitud');
  return data;
}

// ── Auth (RF01, RF02) ────────────────────────────────────────
const Auth = {
  async register(nombre, email, password) {
    const data = await request('POST', '/auth/registro', { nombre, email, password });
    setToken(data.token);
    localStorage.setItem('htp_user', JSON.stringify({ id: data.id, nombre: data.nombre, email }));
    return data;
  },
  async login(email, password) {
    const data = await request('POST', '/auth/login', { email, password });
    setToken(data.token);
    localStorage.setItem('htp_user', JSON.stringify({ id: data.id, nombre: data.nombre, email }));
    return data;
  },
  logout() { clearToken(); window.location.href = '/pages/login.html'; },
  getUser() { return JSON.parse(localStorage.getItem('htp_user') || 'null'); },
  isLoggedIn() { return !!getToken(); },
};

// ── Hábitos (RF03-RF05) ──────────────────────────────────────
const Habits = {
  getAll()         { return request('GET',    '/habits'); },
  create(data)     { return request('POST',   '/habits', data); },
  update(id, data) { return request('PUT',    `/habits/${id}`, data); },
  delete(id)       { return request('DELETE', `/habits/${id}`); },
};

// ── Registros (RF06, RF07) ───────────────────────────────────
const Records = {
  marcar(habito_id) { return request('POST', '/records', { habito_id }); },
  historial(habito_id, from, to) {
    let q = `/records?habito_id=${habito_id}`;
    if (from) q += `&from=${from}`;
    if (to)   q += `&to=${to}`;
    return request('GET', q);
  },
};

// ── Dashboard (RF08) ─────────────────────────────────────────
const Dashboard = {
  get() { return request('GET', '/dashboard'); },
};

// ── Perfil y Logros (RF09, RF10) ─────────────────────────────
const Users = {
  updatePerfil(data) { return request('PUT',  '/users/me', data); },
  getLogros()        { return request('GET',  '/users/logros'); },
};

// ── Guard de autenticación ───────────────────────────────────
function requireAuth() {
  if (!Auth.isLoggedIn()) window.location.href = '/pages/login.html';
}
function redirectIfAuth() {
  if (Auth.isLoggedIn()) window.location.href = '/index.html';
}