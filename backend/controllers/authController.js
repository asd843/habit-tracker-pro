// controllers/authController.js
// RF01 - Registro de Usuarios | RF02 - Inicio de Sesion
// Responsable: Alejandro Valencia (Backend)
const bcrypt = require('bcrypt');
const jwt    = require('jsonwebtoken');
const db     = require('../config/db');

const SALT_ROUNDS = 10;
const JWT_SECRET  = process.env.JWT_SECRET     || 'secret_dev';
const JWT_EXPIRES = process.env.JWT_EXPIRES_IN || '24h';

// POST /api/auth/register
exports.register = async (req, res) => {
  try {
    const { nombre, email, password } = req.body;
    if (!nombre || !email || !password)
      return res.status(400).json({ error: 'Nombre, email y contrasena son obligatorios.' });

    const [exists] = await db.query('SELECT id FROM usuarios WHERE email = ?', [email]);
    if (exists.length > 0)
      return res.status(409).json({ error: 'El correo ya esta registrado.' });

    const hash = await bcrypt.hash(password, SALT_ROUNDS);
    const [result] = await db.query(
      'INSERT INTO usuarios (nombre, email, password) VALUES (?, ?, ?)',
      [nombre, email, hash]
    );
    const token = jwt.sign(
      { id: result.insertId, nombre, email },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES }
    );
    res.status(201).json({ message: 'Usuario registrado correctamente.', token, nombre });
  } catch (err) {
    console.error('Error en register:', err);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
};

// POST /api/auth/login
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ error: 'Email y contrasena son obligatorios.' });

    const [rows] = await db.query('SELECT * FROM usuarios WHERE email = ?', [email]);
    if (rows.length === 0)
      return res.status(401).json({ error: 'Credenciales incorrectas.' });

    const usuario = rows[0];
    const ok = await bcrypt.compare(password, usuario.password);
    if (!ok) return res.status(401).json({ error: 'Credenciales incorrectas.' });

    const token = jwt.sign(
      { id: usuario.id, nombre: usuario.nombre, email: usuario.email },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES }
    );
    res.json({ message: 'Inicio de sesion exitoso.', token, nombre: usuario.nombre });
  } catch (err) {
    console.error('Error en login:', err);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
};
