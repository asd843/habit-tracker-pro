-- ============================================================
--  HABIT TRACKER PRO  |  DevMajimbu  |  USC 2026
--  Ejecutar en phpMyAdmin o MySQL Workbench
-- ============================================================

CREATE DATABASE IF NOT EXISTS habit_tracker_pro
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE habit_tracker_pro;

-- TABLA: usuarios (RF01, RF02, RF10)
CREATE TABLE usuarios (
    id         INT          NOT NULL AUTO_INCREMENT,
    nombre     VARCHAR(100) NOT NULL,
    email      VARCHAR(100) NOT NULL,
    password   VARCHAR(255) NOT NULL,
    created_at DATETIME     NOT NULL DEFAULT NOW(),
    PRIMARY KEY (id),
    UNIQUE KEY uq_email (email)
);

-- TABLA: habitos (RF03, RF04, RF05)
CREATE TABLE habitos (
    id          INT                      NOT NULL AUTO_INCREMENT,
    usuario_id  INT                      NOT NULL,
    nombre      VARCHAR(100)             NOT NULL,
    descripcion TEXT,
    categoria   VARCHAR(50)              NOT NULL,
    frecuencia  ENUM('diaria','semanal') NOT NULL,
    activo      BOOLEAN                  NOT NULL DEFAULT TRUE,
    created_at  DATETIME                 NOT NULL DEFAULT NOW(),
    PRIMARY KEY (id),
    CONSTRAINT fk_habitos_usuario
        FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
        ON DELETE CASCADE ON UPDATE CASCADE
);

-- TABLA: registros (RF06, RF07, RF08)
CREATE TABLE registros (
    id         INT     NOT NULL AUTO_INCREMENT,
    habito_id  INT     NOT NULL,
    fecha      DATE    NOT NULL,
    completado BOOLEAN NOT NULL DEFAULT FALSE,
    PRIMARY KEY (id),
    UNIQUE KEY uq_habito_fecha (habito_id, fecha),
    CONSTRAINT fk_registros_habito
        FOREIGN KEY (habito_id) REFERENCES habitos(id)
        ON DELETE CASCADE ON UPDATE CASCADE
);

-- TABLA: logros (RF09)
CREATE TABLE logros (
    id             INT          NOT NULL AUTO_INCREMENT,
    usuario_id     INT          NOT NULL,
    tipo           VARCHAR(50)  NOT NULL,
    descripcion    VARCHAR(200) NOT NULL,
    fecha_obtenido DATETIME     NOT NULL DEFAULT NOW(),
    PRIMARY KEY (id),
    CONSTRAINT fk_logros_usuario
        FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
        ON DELETE CASCADE ON UPDATE CASCADE
);

-- ÍNDICES de rendimiento (RNF01)
CREATE INDEX idx_habitos_usuario ON habitos  (usuario_id);
CREATE INDEX idx_habitos_activo  ON habitos  (usuario_id, activo);
CREATE INDEX idx_registros_fecha ON registros(habito_id, fecha);
CREATE INDEX idx_logros_usuario  ON logros   (usuario_id);
