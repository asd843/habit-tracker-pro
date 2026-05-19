// server.js — punto de entrada principal
require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const path    = require('path');

const app = express();

// ── Middleware global ──────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Archivos estáticos (frontend) ─────────────────────────────
app.use(express.static(path.join(__dirname, 'frontend', 'public')));

// ── Rutas API ─────────────────────────────────────────────────
app.use('/api/auth',      require('./backend/routes/auth'));
app.use('/api/habits',    require('./backend/routes/habits'));
app.use('/api/records',   require('./backend/routes/records'));
app.use('/api/dashboard', require('./backend/routes/dashboard'));
app.use('/api/users',     require('./backend/routes/users'));

// ── Servir frontend SPA ───────────────────────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'frontend', 'public', 'index.html'));
});

// ── Arrancar servidor ─────────────────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀  Habit Tracker PRO corriendo en http://localhost:${PORT}`);
  console.log(`📋  Rutas disponibles:`);
  console.log(`    POST   /api/auth/registro`);
  console.log(`    POST   /api/auth/login`);
  console.log(`    GET    /api/habits`);
  console.log(`    POST   /api/habits`);
  console.log(`    PUT    /api/habits/:id`);
  console.log(`    DELETE /api/habits/:id`);
  console.log(`    POST   /api/records`);
  console.log(`    GET    /api/records?habito_id=&from=&to=`);
  console.log(`    GET    /api/dashboard`);
  console.log(`    GET    /api/users/me`);
  console.log(`    PUT    /api/users/me`);
});
