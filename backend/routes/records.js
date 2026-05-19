// routes/records.js — RF06 Marcar completado · RF07 Historial
const router = require('express').Router();
const auth = require('../middleware/auth');
const db   = require('../config/db');

// RF06: POST /api/records — marcar hábito completado hoy
router.post('/', auth, async (req, res) => {
  const { habito_id } = req.body;
  if (!habito_id) return res.status(400).json({ error: 'habito_id requerido' });

  try {
    // Verificar que el hábito pertenece al usuario
    const [rows] = await db.query(
      'SELECT id FROM habitos WHERE id = ? AND usuario_id = ? AND activo = TRUE',
      [habito_id, req.user.id]
    );
    if (!rows.length) return res.status(403).json({ error: 'No autorizado' });

    // INSERT o actualiza si ya existe (ON DUPLICATE KEY)
    await db.query(
      `INSERT INTO registros (habito_id, fecha, completado) VALUES (?, CURDATE(), TRUE)
       ON DUPLICATE KEY UPDATE completado = TRUE`,
      [habito_id]
    );

    // Verificar y otorgar logros (RF09)
    await checkLogros(req.user.id, habito_id, db);

    res.json({ message: 'Hábito marcado como completado' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// RF07: GET /api/records?habito_id=&from=&to= — historial
router.get('/', auth, async (req, res) => {
  const { habito_id, from, to } = req.query;
  if (!habito_id) return res.status(400).json({ error: 'habito_id requerido' });

  try {
    const [rows] = await db.query(
      `SELECT r.fecha, r.completado
         FROM registros r
         JOIN habitos h ON h.id = r.habito_id
        WHERE r.habito_id = ? AND h.usuario_id = ?
          AND r.fecha BETWEEN ? AND ?
        ORDER BY r.fecha ASC`,
      [habito_id, req.user.id, from || '2000-01-01', to || '2099-12-31']
    );
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ── Helper: calcular racha y asignar logros ────────────────────
async function checkLogros(usuario_id, habito_id, db) {
  // Calcular racha del hábito
  const [recs] = await db.query(
    `SELECT fecha FROM registros
      WHERE habito_id = ? AND completado = TRUE
      ORDER BY fecha DESC LIMIT 35`,
    [habito_id]
  );

  let racha = 0;
  let prev  = new Date();
  prev.setHours(0, 0, 0, 0);

  for (const r of recs) {
    const d = new Date(r.fecha);
    const diff = Math.round((prev - d) / 86400000);
    if (diff <= 1) { racha++; prev = d; }
    else break;
  }

  const hitos = [
    { dias: 3,  tipo: 'racha_3',  desc: '¡3 días consecutivos cumplidos!' },
    { dias: 7,  tipo: 'racha_7',  desc: '¡7 días seguidos — Una semana fuerte!' },
    { dias: 30, tipo: 'racha_30', desc: '¡30 días — Imparable!' },
  ];

  for (const h of hitos) {
    if (racha >= h.dias) {
      const [exists] = await db.query(
        'SELECT id FROM logros WHERE usuario_id = ? AND tipo = ?',
        [usuario_id, h.tipo]
      );
      if (!exists.length) {
        await db.query(
          'INSERT INTO logros (usuario_id, tipo, descripcion) VALUES (?,?,?)',
          [usuario_id, h.tipo, h.desc]
        );
      }
    }
  }
}

module.exports = router;
