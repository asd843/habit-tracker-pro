// server.js  ─  Entrada principal del servidor | DevMajimbu | USC 2026
require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const path    = require('path');

const app = express();

// ── Middlewares globales ──────────────────────────────────────
app.use(cors({ origin: '*' }));           // En producción: restringir origen
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Servir frontend estático ──────────────────────────────────
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// ── Rutas API ─────────────────────────────────────────────────
app.use('/api/auth',      require('./routes/auth'));
app.use('/api/habits',    require('./routes/habits'));
app.use('/api/records',   require('./routes/records'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/users',     require('./routes/users'));

// ── 404 para rutas API no encontradas ────────────────────────
app.use('/api/*', (req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));

// ── SPA fallback: cualquier otra ruta → index.html ───────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});

// ── Iniciar servidor ──────────────────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n🚀 Habit Tracker PRO corriendo en http://localhost:${PORT}`);
  console.log(`📡 API disponible en http://localhost:${PORT}/api`);
  console.log(`🎓 DevMajimbu · USC 2026\n`);
});
