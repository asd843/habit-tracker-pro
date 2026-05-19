// controllers/habitosController.js
// RF03 - Crear | RF04 - Editar | RF05 - Eliminar habito
// Responsable: Alejandro Valencia (Backend)
const db = require('../config/db');

// GET /api/habits  → listar habitos del usuario autenticado
exports.listar = async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM habitos WHERE usuario_id = ? AND activo = TRUE ORDER BY created_at DESC',
      [req.usuario.id]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al obtener habitos.' });
  }
};

// POST /api/habits  → RF03 Crear habito
exports.crear = async (req, res) => {
  try {
    const { nombre, descripcion, categoria, frecuencia } = req.body;
    if (!nombre || !categoria || !frecuencia)
      return res.status(400).json({ error: 'Nombre, categoria y frecuencia son obligatorios.' });
    if (!['diaria', 'semanal'].includes(frecuencia))
      return res.status(400).json({ error: 'Frecuencia debe ser "diaria" o "semanal".' });

    const [result] = await db.query(
      'INSERT INTO habitos (usuario_id, nombre, descripcion, categoria, frecuencia) VALUES (?, ?, ?, ?, ?)',
      [req.usuario.id, nombre, descripcion || null, categoria, frecuencia]
    );
    res.status(201).json({ message: 'Habito creado.', id: result.insertId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al crear habito.' });
  }
};

// PUT /api/habits/:id  → RF04 Editar habito
exports.editar = async (req, res) => {
  try {
    const { nombre, descripcion, categoria, frecuencia } = req.body;
    const { id } = req.params;

    // Verificar que el habito pertenece al usuario autenticado
    const [rows] = await db.query(
      'SELECT id FROM habitos WHERE id = ? AND usuario_id = ?',
      [id, req.usuario.id]
    );
    if (rows.length === 0)
      return res.status(404).json({ error: 'Habito no encontrado o no autorizado.' });

    await db.query(
      'UPDATE habitos SET nombre=?, descripcion=?, categoria=?, frecuencia=? WHERE id=?',
      [nombre, descripcion || null, categoria, frecuencia, id]
    );
    res.json({ message: 'Habito actualizado.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al editar habito.' });
  }
};

// DELETE /api/habits/:id  → RF05 Eliminar habito
exports.eliminar = async (req, res) => {
  try {
    const { id } = req.params;

    const [rows] = await db.query(
      'SELECT id FROM habitos WHERE id = ? AND usuario_id = ?',
      [id, req.usuario.id]
    );
    if (rows.length === 0)
      return res.status(404).json({ error: 'Habito no encontrado o no autorizado.' });

    // Eliminacion en cascada: los registros se borran por FK ON DELETE CASCADE
    await db.query('DELETE FROM habitos WHERE id = ?', [id]);
    res.json({ message: 'Habito eliminado correctamente.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al eliminar habito.' });
  }
};
