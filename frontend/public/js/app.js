// app.js — Lógica frontend completa conectada al API REST
const API = 'http://localhost:3000/api';
let token  = localStorage.getItem('htp_token') || null;
let user   = JSON.parse(localStorage.getItem('htp_user') || 'null');
let habits = [];

const authHeaders = () => ({
  'Content-Type': 'application/json',
  ...(token ? { 'Authorization': 'Bearer ' + token } : {}),
});

async function apiFetch(method, url, body) {
  const res  = await fetch(API + url, { method, headers: authHeaders(), body: body ? JSON.stringify(body) : undefined });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Error en la solicitud');
  return data;
}

// ── AUTH ─────────────────────────────────────────────
async function login(email, password) {
  const data = await apiFetch('POST', '/auth/login', { email, password });
  token = data.token; user = { id: data.id, nombre: data.nombre };
  localStorage.setItem('htp_token', token);
  localStorage.setItem('htp_user', JSON.stringify(user));
  showApp();
}

async function register(nombre, email, password) {
  const data = await apiFetch('POST', '/auth/registro', { nombre, email, password });
  token = data.token; user = { id: data.id, nombre: data.nombre };
  localStorage.setItem('htp_token', token);
  localStorage.setItem('htp_user', JSON.stringify(user));
  showApp();
}

function logout() {
  token = null; user = null;
  localStorage.removeItem('htp_token');
  localStorage.removeItem('htp_user');
  showAuth();
}

// ── HÁBITOS ──────────────────────────────────────────
async function loadHabits() {
  habits = await apiFetch('GET', '/habits');
  renderHabitList();
  renderTodayHabits();
}

async function createHabit(data) {
  await apiFetch('POST', '/habits', data);
  await loadHabits();
  showNotif('Hábito creado', data.nombre + ' fue agregado a tu lista');
}

async function deleteHabit(id) {
  if (!confirm('¿Eliminar este hábito? Sus registros históricos también se eliminarán.')) return;
  await apiFetch('DELETE', '/habits/' + id);
  await loadHabits();
  showNotif('Hábito eliminado', 'El hábito fue removido de tu lista');
}

async function toggleHabit(habitoId, el) {
  try {
    await apiFetch('POST', '/records', { habito_id: habitoId });
    el.classList.add('done');
    showNotif('¡Hábito completado!', '¡Sigue así, vas muy bien!');
    await loadDashboard();
  } catch (e) {
    showNotif('Ya registrado', 'Este hábito ya fue marcado hoy');
  }
}

// ── DASHBOARD ────────────────────────────────────────
async function loadDashboard() {
  const data = await apiFetch('GET', '/dashboard');
  document.getElementById('stat-pct').textContent    = data.porcentaje + '%';
  document.getElementById('stat-racha').textContent  = data.racha;
  document.getElementById('stat-habits').textContent = habits.length;

  const chartEl = document.getElementById('monthly-chart');
  if (data.semana && data.semana.length) {
    chartEl.innerHTML = data.semana.map(function(d) {
      const pct = d.total > 0 ? Math.round(d.comp * 100 / d.total) : 0;
      return '<div class="chart-bar-wrap"><div class="chart-bar" style="height:' + pct + '%" title="' + pct + '%"></div></div>';
    }).join('');
  }
}

// ── PERFIL ───────────────────────────────────────────
async function loadPerfil() {
  const data = await apiFetch('GET', '/users/me');
  document.getElementById('perfil-nombre').value = data.nombre;
  document.getElementById('perfil-email').value  = data.email;
}

async function savePerfil() {
  const nombre = document.getElementById('perfil-nombre').value;
  const email  = document.getElementById('perfil-email').value;
  await apiFetch('PUT', '/users/me', { nombre, email });
  showNotif('Perfil actualizado', 'Los cambios fueron guardados correctamente');
}

// ── HISTORIAL ────────────────────────────────────────
async function loadHistorial(habitoId) {
  const hoy  = new Date();
  const from = new Date(hoy.getFullYear(), hoy.getMonth(), 1).toISOString().slice(0, 10);
  const to   = hoy.toISOString().slice(0, 10);
  const data = await apiFetch('GET', '/records?habito_id=' + habitoId + '&from=' + from + '&to=' + to);
  renderCalendar(data);
}

// ── RENDERS ──────────────────────────────────────────
function renderHabitList() {
  const list = document.getElementById('habits-list');
  if (!habits.length) {
    list.innerHTML = '<div style="color:var(--muted);text-align:center;padding:40px">No tienes hábitos. ¡Crea el primero!</div>';
    return;
  }
  const tc = { 'Salud': 'tag-salud', 'Educación': 'tag-educacion', 'Bienestar': 'tag-bienestar', 'Estudio': 'tag-estudio' };
  list.innerHTML = habits.map(function(h) {
    return '<div class="habit-card"><div class="habit-card-header"><div><div class="habit-card-title">' + h.nombre + '</div><div class="habit-card-desc">' + (h.descripcion || '') + '</div></div><span class="tag ' + (tc[h.categoria] || 'tag-educacion') + '">' + h.categoria + '</span></div><div class="habit-card-footer"><span style="font-size:12px;color:var(--muted)">📅 ' + h.frecuencia + '</span><div class="hc-actions"><button class="icon-btn danger" onclick="deleteHabit(' + h.id + ')" title="Eliminar">🗑</button></div></div></div>';
  }).join('');
}

function renderTodayHabits() {
  const el = document.getElementById('today-habits');
  if (!habits.length) { el.innerHTML = '<div style="color:var(--muted);padding:12px">No hay hábitos aún</div>'; return; }
  el.innerHTML = habits.map(function(h) {
    return '<div class="habit-row"><div class="habit-check' + (h.completado_hoy ? ' done' : '') + '" onclick="toggleHabit(' + h.id + ', this)"></div><div class="habit-info"><div class="habit-name">' + h.nombre + '</div><div class="habit-meta">' + h.categoria + ' · ' + h.frecuencia + '</div></div></div>';
  }).join('');
}

function renderCalendar(registros) {
  const grid = document.getElementById('cal-grid');
  const mapa = {};
  registros.forEach(function(r) { mapa[r.fecha ? r.fecha.slice(0, 10) : ''] = r.completado; });
  const hoy   = new Date();
  const inicio = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
  const total  = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0).getDate();
  var html = ['D','L','M','M','J','V','S'].map(function(d) { return '<div class="cal-header">' + d + '</div>'; }).join('');
  for (var i = 0; i < inicio.getDay(); i++) html += '<div class="cal-day empty"></div>';
  for (var d = 1; d <= total; d++) {
    var key = hoy.getFullYear() + '-' + String(hoy.getMonth() + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
    var cls = d === hoy.getDate() ? 'today' : mapa[key] === true ? 'done' : mapa[key] === false ? 'fail' : '';
    html += '<div class="cal-day ' + cls + '">' + d + '</div>';
  }
  grid.innerHTML = html;
}

// ── UI ───────────────────────────────────────────────
function showNotif(text, sub) {
  document.getElementById('notif-text').textContent = text;
  document.getElementById('notif-sub').textContent  = sub;
  var n = document.getElementById('notif');
  n.classList.add('show');
  setTimeout(function() { n.classList.remove('show'); }, 3500);
}

function showApp() {
  document.getElementById('auth-screen').style.display = 'none';
  document.getElementById('app-screen').style.display  = 'flex';
  document.getElementById('sidebar-user').textContent  = user ? user.nombre : '';
  switchView('dashboard', document.querySelector('.nav-item'));
  loadHabits().then(loadDashboard);
}

function showAuth() {
  document.getElementById('auth-screen').style.display = 'flex';
  document.getElementById('app-screen').style.display  = 'none';
}

function switchView(view, el) {
  document.querySelectorAll('.view').forEach(function(v) { v.classList.remove('active'); });
  document.querySelectorAll('.nav-item').forEach(function(n) { n.classList.remove('active'); });
  document.getElementById('view-' + view).classList.add('active');
  if (el) el.classList.add('active');
  var titles = { dashboard: 'Dashboard', habitos: 'Mis Hábitos', historial: 'Historial', logros: 'Logros', perfil: 'Mi Perfil' };
  document.getElementById('view-title').textContent = titles[view] || '';
  if (view === 'historial' && habits.length) loadHistorial(habits[0].id);
  if (view === 'perfil') loadPerfil();
}

function openModal()  { document.getElementById('modal').classList.add('open'); }
function closeModal() { document.getElementById('modal').classList.remove('open'); }

async function handleCreateHabit() {
  var nombre = document.getElementById('hab-nombre').value.trim();
  if (!nombre) { alert('El nombre es obligatorio'); return; }
  try {
    await createHabit({
      nombre:      nombre,
      descripcion: document.getElementById('hab-desc').value,
      categoria:   document.getElementById('hab-cat').value,
      frecuencia:  document.getElementById('hab-frec').value,
    });
    closeModal();
    document.getElementById('hab-nombre').value = '';
    document.getElementById('hab-desc').value   = '';
  } catch (e) { alert(e.message); }
}

document.addEventListener('DOMContentLoaded', function() {
  if (token && user) showApp(); else showAuth();

  document.getElementById('login-form').addEventListener('submit', async function(e) {
    e.preventDefault();
    try {
      await login(document.getElementById('login-email').value, document.getElementById('login-pass').value);
    } catch (err) { document.getElementById('login-error').textContent = err.message; }
  });

  document.getElementById('reg-form').addEventListener('submit', async function(e) {
    e.preventDefault();
    try {
      await register(document.getElementById('reg-nombre').value, document.getElementById('reg-email').value, document.getElementById('reg-pass').value);
    } catch (err) { document.getElementById('reg-error').textContent = err.message; }
  });

  document.getElementById('modal').addEventListener('click', function(e) {
    if (e.target === e.currentTarget) closeModal();
  });
});
