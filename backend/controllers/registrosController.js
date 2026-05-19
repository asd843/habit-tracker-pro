// controllers/registrosController.js
// RF06 - Marcar completado | RF07 - Ver historial
// Responsable: Alejandro Valencia (Backend)
const db = require('../config/db');

// POST /api/records  → RF06 Marcar habito completado (una vez por dia)
exports.marcar = async (req, res) => {
  try {
    const { habito_id, fecha } = req.body;
    const fechaFinal = fecha || new Date().toISOString().split('T')[0];

    // Verificar que el habito pertenece al usuario
    const [hab] = await db.query(
      'SELECT id FROM habitos WHERE id = ? AND usuario_id = ?',
      [habito_id, req.usuario.id]
    );
    if (hab.length === 0)
      return res.status(404).json({ error: 'Habito no encontrado.' });

    // INSERT OR UPDATE (UNIQUE KEY habito_id+fecha evita duplicados)
    await db.query(
      `INSERT INTO registros (habito_id, fecha, completado)
       VALUES (?, ?, TRUE)
       ON DUPLICATE KEY UPDATE completado = TRUE`,
      [habito_id, fechaFinal]
    );

    // Verificar logros despues de marcar (RF09)
    await verificarLogros(req.usuario.id, habito_id);

    res.json({ message: 'Habito marcado como completado.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al marcar habito.' });
  }
};

// GET /api/records?habito_id=&from=&to=  → RF07 Historial con filtros
exports.historial = async (req, res) => {
  try {
    const { habito_id, from, to } = req.query;

    let query = `
      SELECT r.fecha, r.completado, h.nombre
      FROM registros r
      JOIN habitos h ON h.id = r.habito_id
      WHERE h.usuario_id = ?
    `;
    const params = [req.usuario.id];

    if (habito_id) { query += ' AND r.habito_id = ?'; params.push(habito_id); }
    if (from)      { query += ' AND r.fecha >= ?';    params.push(from); }
    if (to)        { query += ' AND r.fecha <= ?';    params.push(to); }

    query += ' ORDER BY r.fecha DESC';

    const [rows] = await db.query(query, params);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al obtener historial.' });
  }
};

// Funcion interna: verificar y otorgar logros (RF09)
async function verificarLogros(usuarioId, habitoId) {
  try {
    // Calcular racha actual del habito
    const [registros] = await db.query(
      `SELECT fecha FROM registros
       WHERE habito_id = ? AND completado = TRUE
       ORDER BY fecha DESC`,
      [habitoId]
    );

    let racha = 0;
    let fechaEsperada = new Date();
    fechaEsperada.setHours(0, 0, 0, 0);

    for (const r of registros) {
      const f = new Date(r.fecha);
      f.setHours(0, 0, 0, 0);
      const diff = (fechaEsperada - f) / (1000 * 60 * 60 * 24);
      if (diff <= 1) { racha++; fechaEsperada = f; }
      else break;
    }

    // Hitos: 3, 7, 30 dias
    const hitos = [
      { dias: 3,  tipo: 'racha_3',  desc: '3 dias consecutivos completados.' },
      { dias: 7,  tipo: 'racha_7',  desc: '7 dias consecutivos completados.' },
      { dias: 30, tipo: 'racha_30', desc: '30 dias consecutivos completados.' },
    ];

    for (const hito of hitos) {
      if (racha >= hito.dias) {
        const [ya] = await db.query(
          'SELECT id FROM logros WHERE usuario_id = ? AND tipo = ?',
          [usuarioId, hito.tipo]
        );
        if (ya.length === 0) {
          await db.query(
            'INSERT INTO logros (usuario_id, tipo, descripcion) VALUES (?, ?, ?)',
            [usuarioId, hito.tipo, hito.desc]
          );
        }
      }
    }
  } catch (err) {
    console.error('Error en verificarLogros:', err);
  }
}
