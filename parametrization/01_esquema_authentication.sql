-- =====================================================================
-- Esquema: authentication
-- Lo usa SOLO el microservicio de autenticación (rama srv-autenticacion).
-- Ejecutar en el SQL Editor de Supabase (o con psql) antes de iniciar el servicio.
-- =====================================================================

CREATE SCHEMA IF NOT EXISTS authentication;

-- Cuentas que inician sesión con Google. El correo identifica la cuenta.
CREATE TABLE IF NOT EXISTS authentication.cuenta (
    id              SERIAL PRIMARY KEY,
    correo          VARCHAR(150) NOT NULL UNIQUE,
    nombre          VARCHAR(150) NOT NULL,
    foto_url        VARCHAR(500),
    google_id       VARCHAR(100) UNIQUE,
    creado_en       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    ultimo_ingreso  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Valores "state" de OAuth pendientes (protección CSRF).
-- Se guardan en la base y no en memoria porque el servicio puede reiniciarse
-- o correr en varias instancias.
CREATE TABLE IF NOT EXISTS authentication.oauth_estado (
    state       VARCHAR(100) PRIMARY KEY,
    creado_en   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expira_en   TIMESTAMPTZ NOT NULL
);

-- Códigos de un solo uso que el callback entrega al frontend.
-- El frontend los cambia por el JWT con POST /api/auth/oauth/token.
CREATE TABLE IF NOT EXISTS authentication.codigo_unico (
    codigo      VARCHAR(100) PRIMARY KEY,
    cuenta_id   INTEGER     NOT NULL REFERENCES authentication.cuenta(id) ON DELETE CASCADE,
    usado       BOOLEAN     NOT NULL DEFAULT FALSE,
    creado_en   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expira_en   TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_oauth_estado_expira ON authentication.oauth_estado (expira_en);
CREATE INDEX IF NOT EXISTS idx_codigo_unico_expira ON authentication.codigo_unico (expira_en);

-- En Supabase, los roles anon y authenticated pertenecen a la Data API.
-- Se les quita cualquier acceso a este esquema (el backend entra con el usuario postgres).
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
        EXECUTE 'REVOKE ALL ON SCHEMA authentication FROM anon, authenticated';
        EXECUTE 'REVOKE ALL ON ALL TABLES IN SCHEMA authentication FROM anon, authenticated';
    END IF;
END $$;

-- Datos de ejemplo (ficticios). Las cuentas reales se crean solas al iniciar sesión con Google.
INSERT INTO authentication.cuenta (correo, nombre)
VALUES ('funcionario.demo@ejemplo.com', 'Funcionario Demo')
ON CONFLICT (correo) DO NOTHING;
