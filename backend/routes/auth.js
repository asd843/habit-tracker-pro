// routes/auth.js — RF01 Registro · RF02 Login
const router  = require('express').Router();
const bcrypt  = require('bcrypt');
const jwt     = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const db      = require('../config/db');

const sign = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET || 'secret_dev',
            { expiresIn: process.env.JWT_EXPIRES_IN || '24h' });

// ── RF01: POST /api/auth/registro ──────────────────────────────
router.post('/registro', [
  body('nombre').trim().notEmpty().withMessage('Nombre requerido'),
  body('email').isEmail().withMessage('Email inválido').normalizeEmail(),
  body('password').isLength({ min: 6 }).withMessage('Mínimo 6 caracteres'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { nombre, email, password } = req.body;
  try {
    const [rows] = await db.query('SELECT id FROM usuarios WHERE email = ?', [email]);
    if (rows.length) return res.status(409).json({ error: 'Email ya registrado' });

    const hash = await bcrypt.hash(password, 10);
    const [result] = await db.query(
      'INSERT INTO usuarios (nombre, email, password) VALUES (?, ?, ?)',
      [nombre, email, hash]
    );
    res.status(201).json({ token: sign(result.insertId), id: result.insertId, nombre });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ── RF02: POST /api/auth/login ─────────────────────────────────
router.post('/login', [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty(),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { email, password } = req.body;
  try {
    const [rows] = await db.query(
      'SELECT id, nombre, password FROM usuarios WHERE email = ?', [email]
    );
    if (!rows.length) return res.status(401).json({ error: 'Credenciales incorrectas' });

    const user = rows[0];
    const ok   = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(401).json({ error: 'Credenciales incorrectas' });

    res.json({ token: sign(user.id), id: user.id, nombre: user.nombre });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;