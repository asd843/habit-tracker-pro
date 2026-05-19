// routes/users.js — RF10 Perfil de usuario
const router = require('express').Router();
const { body, validationResult } = require('express-validator');
const auth = require('../middleware/auth');
const db   = require('../config/db');

// GET /api/users/me — ver perfil
router.get('/me', auth, async (req, res) => {
  try {
    const [[user]] = await db.query(
      'SELECT id, nombre, email, created_at FROM usuarios WHERE id = ?',
      [req.user.id]
    );
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });
    res.json(user);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// PUT /api/users/me — actualizar perfil
router.put('/me', auth, [
  body('nombre').trim().notEmpty(),
  body('email').isEmail().normalizeEmail(),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { nombre, email } = req.body;
  try {
    // Verificar que el email no lo use otro usuario (RF10)
    const [dup] = await db.query(
      'SELECT id FROM usuarios WHERE email = ? AND id != ?',
      [email, req.user.id]
    );
    if (dup.length) return res.status(409).json({ error: 'Email ya en uso por otro usuario' });

    await db.query(
      'UPDATE usuarios SET nombre = ?, email = ? WHERE id = ?',
      [nombre, email, req.user.id]
    );
    res.json({ message: 'Perfil actualizado' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;

// GET /api/users/logros — logros del usuario (RF09)
router.get('/logros', auth, async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT tipo, descripcion, fecha_obtenido FROM logros WHERE usuario_id = ? ORDER BY fecha_obtenido DESC',
      [req.user.id]
    );
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});
