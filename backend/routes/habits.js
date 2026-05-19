// routes/habits.js — RF03 Crear · RF04 Editar · RF05 Eliminar
const router = require('express').Router();
const { body, validationResult } = require('express-validator');
const auth = require('../middleware/auth');
const db   = require('../config/db');

// GET /api/habits — listar hábitos del usuario
router.get('/', auth, async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM habitos WHERE usuario_id = ? AND activo = TRUE ORDER BY created_at DESC',
      [req.user.id]
    );
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// RF03: POST /api/habits — crear hábito
router.post('/', auth, [
  body('nombre').trim().notEmpty().withMessage('Nombre requerido'),
  body('categoria').notEmpty(),
  body('frecuencia').isIn(['diaria', 'semanal']).withMessage('Frecuencia inválida'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { nombre, descripcion, categoria, frecuencia } = req.body;
  try {
    const [result] = await db.query(
      'INSERT INTO habitos (usuario_id, nombre, descripcion, categoria, frecuencia) VALUES (?,?,?,?,?)',
      [req.user.id, nombre, descripcion || null, categoria, frecuencia]
    );
    res.status(201).json({ id: result.insertId, nombre, categoria, frecuencia });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// RF04: PUT /api/habits/:id — editar hábito
router.put('/:id', auth, [
  body('nombre').trim().notEmpty(),
  body('frecuencia').isIn(['diaria', 'semanal']),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { nombre, descripcion, categoria, frecuencia } = req.body;
  try {
    const [rows] = await db.query(
      'SELECT id FROM habitos WHERE id = ? AND usuario_id = ?',
      [req.params.id, req.user.id]
    );
    if (!rows.length) return res.status(403).json({ error: 'No autorizado o no existe' });

    await db.query(
      'UPDATE habitos SET nombre=?, descripcion=?, categoria=?, frecuencia=? WHERE id=?',
      [nombre, descripcion || null, categoria, frecuencia, req.params.id]
    );
    res.json({ message: 'Hábito actualizado' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// RF05: DELETE /api/habits/:id — eliminar hábito
router.delete('/:id', auth, async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT id FROM habitos WHERE id = ? AND usuario_id = ?',
      [req.params.id, req.user.id]
    );
    if (!rows.length) return res.status(403).json({ error: 'No autorizado o no existe' });

    // Soft delete — conserva historial para estadísticas
    await db.query('UPDATE habitos SET activo = FALSE WHERE id = ?', [req.params.id]);
    res.json({ message: 'Hábito eliminado' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;
