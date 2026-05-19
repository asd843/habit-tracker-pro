// routes/dashboard.js — RF08 Dashboard de estadísticas
const router = require('express').Router();
const auth = require('../middleware/auth');
const db   = require('../config/db');

router.get('/', auth, async (req, res) => {
  const uid = req.user.id;
  try {
    // 1. Cumplimiento últimos 30 días
    const [[cum]] = await db.query(
      `SELECT COUNT(*) AS total, SUM(r.completado) AS completados
         FROM registros r
         JOIN habitos h ON h.id = r.habito_id
        WHERE h.usuario_id = ? AND r.fecha >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)`,
      [uid]
    );
    const porcentaje = cum.total > 0
      ? Math.round(cum.completados * 100 / cum.total)
      : 0;

    // 2. Racha global
    const [rachaRows] = await db.query(
      `SELECT DISTINCT r.fecha
         FROM registros r
         JOIN habitos h ON h.id = r.habito_id
        WHERE h.usuario_id = ? AND r.completado = TRUE
        ORDER BY r.fecha DESC LIMIT 60`,
      [uid]
    );
    let racha = 0;
    let prev = new Date(); prev.setHours(0,0,0,0);
    for (const row of rachaRows) {
      const d = new Date(row.fecha);
      const diff = Math.round((prev - d) / 86400000);
      if (diff <= 1) { racha++; prev = d; } else break;
    }

    // 3. Progreso diario últimos 30 días
    const [progresoRows] = await db.query(
      `SELECT r.fecha,
              COUNT(*) AS total,
              SUM(r.completado) AS comp,
              ROUND(SUM(r.completado)*100/COUNT(*),0) AS pct
         FROM registros r
         JOIN habitos h ON h.id = r.habito_id
        WHERE h.usuario_id = ? AND r.fecha >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
        GROUP BY r.fecha ORDER BY r.fecha`,
      [uid]
    );

    // 4. Top hábitos
    const [top] = await db.query(
      `SELECT h.nombre, COUNT(*) AS veces
         FROM registros r
         JOIN habitos h ON h.id = r.habito_id
        WHERE h.usuario_id = ? AND r.completado = TRUE
          AND r.fecha >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
        GROUP BY h.id, h.nombre ORDER BY veces DESC LIMIT 5`,
      [uid]
    );

    // 5. Hábitos de hoy
    const [habitsHoy] = await db.query(
      `SELECT h.id, h.nombre, h.categoria, h.frecuencia,
              COALESCE(r.completado, FALSE) AS completado_hoy
         FROM habitos h
         LEFT JOIN registros r ON r.habito_id = h.id AND r.fecha = CURDATE()
        WHERE h.usuario_id = ? AND h.activo = TRUE
        ORDER BY h.created_at`,
      [uid]
    );

    // 6. Logros
    const [logros] = await db.query(
      'SELECT tipo, descripcion, fecha_obtenido FROM logros WHERE usuario_id = ? ORDER BY fecha_obtenido DESC',
      [uid]
    );

    res.json({
      // Estructura compatible con index.html
      cumplimiento: { porcentaje },
      racha_global: racha,
      habitos_hoy: habitsHoy,
      progreso_diario: progresoRows,
      top,
      logros,
    });
  } catch (e) {
    console.error('Dashboard error:', e);
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;