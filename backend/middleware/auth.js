// middleware/auth.js - Verificación JWT (RNF02)
// Responsable: Alejandro Valencia (Backend)
const jwt = require('jsonwebtoken');

module.exports = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer <token>

  if (!token)
    return res.status(401).json({ error: 'Token requerido. Inicia sesión primero.' });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret_dev');
    req.user = decoded; // { id, nombre, email }  ← siempre req.user
    next();
  } catch (err) {
    return res.status(403).json({ error: 'Token inválido o expirado.' });
  }
};
