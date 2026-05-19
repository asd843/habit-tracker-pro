-- ============================================================
--  HABIT TRACKER PRO  |  DevMajimbu  |  USC 2026
--  Base de Datos: MySQL 8.0+
--  Responsable BD: Juan José García
-- ============================================================

CREATE DATABASE IF NOT EXISTS habit_tracker_pro
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE habit_tracker_pro;

-- ============================================================
-- TABLA: usuarios  (RF01, RF02, RF10)
-- ============================================================
CREATE TABLE usuarios (
    id          INT           NOT NULL AUTO_INCREMENT,
    nombre      VARCHAR(100)  NOT NULL,
    email       VARCHAR(100)  NOT NULL,
    password    VARCHAR(255)  NOT NULL,
    created_at  DATETIME      NOT NULL DEFAULT NOW(),
    PRIMARY KEY (id),
    UNIQUE KEY uq_usuarios_email (email)
);

-- ============================================================
-- TABLA: habitos  (RF03, RF04, RF05)
-- ============================================================
CREATE TABLE habitos (
    id          INT           NOT NULL AUTO_INCREMENT,
    usuario_id  INT           NOT NULL,
    nombre      VARCHAR(100)  NOT NULL,
    descripcion TEXT,
    categoria   VARCHAR(50)   NOT NULL,
    frecuencia  ENUM('diaria','semanal') NOT NULL,
    activo      BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at  DATETIME      NOT NULL DEFAULT NOW(),
    PRIMARY KEY (id),
    CONSTRAINT fk_habitos_usuario
        FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
        ON DELETE CASCADE ON UPDATE CASCADE
);

-- ============================================================
-- TABLA: registros  (RF06, RF07, RF08)
-- ============================================================
CREATE TABLE registros (
    id          INT     NOT NULL AUTO_INCREMENT,
    habito_id   INT     NOT NULL,
    fecha       DATE    NOT NULL,
    completado  BOOLEAN NOT NULL DEFAULT FALSE,
    PRIMARY KEY (id),
    UNIQUE KEY uq_registros_habito_fecha (habito_id, fecha),
    CONSTRAINT fk_registros_habito
        FOREIGN KEY (habito_id) REFERENCES habitos(id)
        ON DELETE CASCADE ON UPDATE CASCADE
);

-- ============================================================
-- TABLA: logros  (RF09)
-- ============================================================
CREATE TABLE logros (
    id              INT           NOT NULL AUTO_INCREMENT,
    usuario_id      INT           NOT NULL,
    tipo            VARCHAR(50)   NOT NULL,
    descripcion     VARCHAR(200)  NOT NULL,
    fecha_obtenido  DATETIME      NOT NULL DEFAULT NOW(),
    PRIMARY KEY (id),
    CONSTRAINT fk_logros_usuario
        FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
        ON DELETE CASCADE ON UPDATE CASCADE
);

-- Índices de rendimiento (RNF01)
CREATE INDEX idx_habitos_usuario ON habitos (usuario_id);
CREATE INDEX idx_habitos_activo  ON habitos (usuario_id, activo);
CREATE INDEX idx_registros_fecha ON registros (habito_id, fecha);
CREATE INDEX idx_logros_usuario  ON logros (usuario_id);

-- ============================================================
-- DATOS DE PRUEBA
-- ============================================================
INSERT INTO usuarios (nombre, email, password) VALUES
('Juan García',            'juan.garcia52@usc.edu.com',          '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW'),
('Alejandro De La Cuesta', 'alejandro.d.02@usc.edu.com',         '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW'),
('Alejandro Valencia',     'alejandro.valencia07@usc.edu.com',   '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW'),
('Ángel Peña',             'angel.pena00@usc.edu.co',            '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW');

INSERT INTO habitos (usuario_id, nombre, descripcion, categoria, frecuencia) VALUES
(1, 'Leer 30 minutos',   'Leer antes de dormir',            'Educación',  'diaria'),
(1, 'Ejercicio',         'Al menos 30 min de actividad',    'Salud',      'diaria'),
(1, 'Meditar',           '10 minutos por la mañana',        'Bienestar',  'diaria'),
(1, 'Repasar apuntes',   'Notas de la semana',              'Estudio',    'semanal');

INSERT INTO registros (habito_id, fecha, completado) VALUES
(1, CURDATE() - INTERVAL 6 DAY, TRUE),
(1, CURDATE() - INTERVAL 5 DAY, TRUE),
(1, CURDATE() - INTERVAL 4 DAY, TRUE),
(1, CURDATE() - INTERVAL 3 DAY, TRUE),
(1, CURDATE() - INTERVAL 2 DAY, TRUE),
(1, CURDATE() - INTERVAL 1 DAY, TRUE),
(1, CURDATE(),                  TRUE),
(2, CURDATE() - INTERVAL 6 DAY, TRUE),
(2, CURDATE() - INTERVAL 5 DAY, FALSE),
(2, CURDATE() - INTERVAL 4 DAY, TRUE),
(2, CURDATE() - INTERVAL 3 DAY, TRUE),
(2, CURDATE() - INTERVAL 2 DAY, TRUE),
(2, CURDATE() - INTERVAL 1 DAY, TRUE),
(2, CURDATE(),                  TRUE);

INSERT INTO logros (usuario_id, tipo, descripcion) VALUES
(1, 'racha_7', '7 días consecutivos completados.');
