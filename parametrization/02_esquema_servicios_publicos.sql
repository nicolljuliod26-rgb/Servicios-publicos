-- =====================================================================
-- Esquema: servicios_publicos
-- Lo usa SOLO el microservicio de gestión de servicios públicos (rama srv-servicios).
-- Ejecutar en el SQL Editor de Supabase (o con psql) antes de iniciar el servicio.
-- =====================================================================

CREATE SCHEMA IF NOT EXISTS servicios_publicos;

-- ---------------------------------------------------------------------
-- CLIENTE
-- cuenta_id guarda el id de la cuenta (esquema authentication) que lo registró.
-- No es llave foránea a propósito: ningún microservicio toca las tablas de otro.
-- Relación decidida: una cuenta puede gestionar uno o varios clientes (1 a N).
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS servicios_publicos.cliente (
    id              SERIAL PRIMARY KEY,
    cuenta_id       INTEGER      NOT NULL,
    documento       VARCHAR(20)  NOT NULL UNIQUE,
    nombre          VARCHAR(120) NOT NULL,
    direccion       VARCHAR(200) NOT NULL,
    ciudad          VARCHAR(80)  NOT NULL,
    telefono        VARCHAR(20),
    estado          SMALLINT     NOT NULL DEFAULT 1 CHECK (estado IN (0, 1)),
    creado_en       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    actualizado_en  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- SERVICIO_CONTRATADO (Acueducto, Energía o Gas)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS servicios_publicos.servicio_contratado (
    id              SERIAL PRIMARY KEY,
    cliente_id      INTEGER     NOT NULL REFERENCES servicios_publicos.cliente(id),
    tipo            VARCHAR(10) NOT NULL CHECK (tipo IN ('Acueducto', 'Energía', 'Gas')),
    numero_medidor  VARCHAR(30) NOT NULL,
    estado          SMALLINT    NOT NULL DEFAULT 1 CHECK (estado IN (0, 1)),
    fecha_inicio    DATE        NOT NULL DEFAULT CURRENT_DATE,
    creado_en       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Un cliente no puede tener dos servicios ACTIVOS del mismo tipo.
CREATE UNIQUE INDEX IF NOT EXISTS uq_servicio_activo_por_tipo
    ON servicios_publicos.servicio_contratado (cliente_id, tipo)
    WHERE estado = 1;

-- ---------------------------------------------------------------------
-- CONSUMO (lectura periódica). Incluye el dato de clima de Open-Meteo.
-- temperatura_promedio y precipitacion_total quedan en NULL si la API no respondió.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS servicios_publicos.consumo (
    id                    SERIAL PRIMARY KEY,
    servicio_id           INTEGER       NOT NULL REFERENCES servicios_publicos.servicio_contratado(id),
    periodo               CHAR(7)       NOT NULL,              -- AAAA-MM
    fecha_lectura         DATE          NOT NULL,
    cantidad              NUMERIC(12,2) NOT NULL CHECK (cantidad > 0),
    temperatura_promedio  NUMERIC(5,2),                         -- °C promedio de los 30 días previos
    precipitacion_total   NUMERIC(8,2),                         -- mm acumulados en los 30 días previos
    ciudad_clima          VARCHAR(80),
    creado_en             TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_consumo_servicio_periodo UNIQUE (servicio_id, periodo)
);

-- ---------------------------------------------------------------------
-- FACTURA. El valor lo calcula el servidor (patrón Strategy por tipo de servicio).
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS servicios_publicos.factura (
    id                 SERIAL PRIMARY KEY,
    consumo_id         INTEGER       NOT NULL UNIQUE REFERENCES servicios_publicos.consumo(id),
    cliente_id         INTEGER       NOT NULL REFERENCES servicios_publicos.cliente(id),
    servicio_id        INTEGER       NOT NULL REFERENCES servicios_publicos.servicio_contratado(id),
    periodo            CHAR(7)       NOT NULL,
    cantidad           NUMERIC(12,2) NOT NULL,
    unidad             VARCHAR(5)    NOT NULL,
    cargo_fijo         NUMERIC(12,2) NOT NULL DEFAULT 0,
    valor_consumo      NUMERIC(14,2) NOT NULL,
    valor_total        NUMERIC(14,2) NOT NULL,
    detalle_tarifa     VARCHAR(250)  NOT NULL,
    estado             VARCHAR(10)   NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'pagada')),
    fecha_emision      DATE          NOT NULL DEFAULT CURRENT_DATE,
    fecha_vencimiento  DATE          NOT NULL,
    fecha_pago         TIMESTAMPTZ
);

-- ---------------------------------------------------------------------
-- PQRS (Petición, Queja, Reclamo, Sugerencia)
-- Nace 'abierta' y pasa a 'respondida' solo al registrar una respuesta.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS servicios_publicos.pqrs (
    id               SERIAL PRIMARY KEY,
    cliente_id       INTEGER       NOT NULL REFERENCES servicios_publicos.cliente(id),
    tipo             VARCHAR(12)   NOT NULL CHECK (tipo IN ('Petición', 'Queja', 'Reclamo', 'Sugerencia')),
    asunto           VARCHAR(150)  NOT NULL,
    descripcion      VARCHAR(1000) NOT NULL,
    estado           VARCHAR(12)   NOT NULL DEFAULT 'abierta' CHECK (estado IN ('abierta', 'respondida')),
    respuesta        VARCHAR(2000),
    respondida_por   VARCHAR(150),
    cuenta_id        INTEGER       NOT NULL,
    fecha_creacion   TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    fecha_respuesta  TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_servicio_cliente ON servicios_publicos.servicio_contratado (cliente_id);
CREATE INDEX IF NOT EXISTS idx_consumo_servicio ON servicios_publicos.consumo (servicio_id);
CREATE INDEX IF NOT EXISTS idx_factura_cliente  ON servicios_publicos.factura (cliente_id);
CREATE INDEX IF NOT EXISTS idx_pqrs_cliente     ON servicios_publicos.pqrs (cliente_id);

-- Quitar acceso de la Data API de Supabase a este esquema.
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
        EXECUTE 'REVOKE ALL ON SCHEMA servicios_publicos FROM anon, authenticated';
        EXECUTE 'REVOKE ALL ON ALL TABLES IN SCHEMA servicios_publicos FROM anon, authenticated';
    END IF;
END $$;

-- =====================================================================
-- DATOS DE EJEMPLO (100 % ficticios)
-- =====================================================================

INSERT INTO servicios_publicos.cliente (cuenta_id, documento, nombre, direccion, ciudad, telefono) VALUES
    (1, '1000000001', 'Laura Gómez Peña',        'Calle 10 # 43-21, El Poblado',   'Medellín',     '3001112233'),
    (1, '1000000002', 'Andrés Muñoz Ríos',        'Carrera 7 # 72-15, Chapinero',   'Bogotá',       '3102223344'),
    (1, '1000000003', 'Panadería La Espiga S.A.S.', 'Avenida 6N # 25-40, Granada',  'Cali',         '3203334455'),
    (1, '1000000004', 'María José Castaño',       'Calle 84 # 51B-30, Alto Prado',  'Barranquilla', '3014445566'),
    (1, '1000000005', 'Julián Peñaloza Ortiz',    'Carrera 33 # 48-12, Cabecera',   'Bucaramanga',  '3155556677')
ON CONFLICT (documento) DO NOTHING;

INSERT INTO servicios_publicos.servicio_contratado (cliente_id, tipo, numero_medidor, fecha_inicio)
SELECT c.id, v.tipo, v.medidor, v.inicio::date
FROM (VALUES
    ('1000000001', 'Acueducto', 'ACU-MED-0001', '2024-02-01'),
    ('1000000001', 'Energía',   'ENE-MED-0001', '2024-02-01'),
    ('1000000001', 'Gas',       'GAS-MED-0001', '2024-03-15'),
    ('1000000002', 'Acueducto', 'ACU-BOG-0002', '2023-08-10'),
    ('1000000002', 'Energía',   'ENE-BOG-0002', '2023-08-10'),
    ('1000000003', 'Energía',   'ENE-CAL-0003', '2022-05-20'),
    ('1000000003', 'Gas',       'GAS-CAL-0003', '2022-05-20'),
    ('1000000004', 'Energía',   'ENE-BAQ-0004', '2025-01-05')
) AS v(documento, tipo, medidor, inicio)
JOIN servicios_publicos.cliente c ON c.documento = v.documento
WHERE NOT EXISTS (
    SELECT 1 FROM servicios_publicos.servicio_contratado s
    WHERE s.cliente_id = c.id AND s.tipo = v.tipo AND s.estado = 1
);
-- El cliente 1000000005 queda sin servicios y el gas de 1000000003 sin consumos,
-- para mostrar el texto "Sin registros" en los reportes.

INSERT INTO servicios_publicos.consumo
    (servicio_id, periodo, fecha_lectura, cantidad, temperatura_promedio, precipitacion_total, ciudad_clima)
SELECT s.id, v.periodo, v.fecha::date, v.cantidad, v.temp, v.prec, c.ciudad
FROM (VALUES
    -- Medellín: acueducto (m³), energía (kWh), gas (m³)
    ('1000000001', 'Acueducto', '2026-07', '2026-07-30', 12.00, 22.80, 145.20),
    ('1000000001', 'Acueducto', '2026-08', '2026-08-30', 14.50, 23.40,  98.60),
    ('1000000001', 'Acueducto', '2026-09', '2026-09-30', 15.20, 23.10, 160.30),
    ('1000000001', 'Acueducto', '2026-10', '2026-10-30', 11.80, 21.90, 240.10),
    ('1000000001', 'Acueducto', '2026-11', '2026-11-30', 11.20, 21.60, 210.40),
    ('1000000001', 'Energía',   '2026-09', '2026-09-30', 142.00, 23.10, 160.30),
    ('1000000001', 'Energía',   '2026-10', '2026-10-30', 128.00, 21.90, 240.10),
    ('1000000001', 'Energía',   '2026-11', '2026-11-30', 121.00, 21.60, 210.40),
    ('1000000001', 'Gas',       '2026-10', '2026-10-30', 18.00, 21.90, 240.10),
    ('1000000001', 'Gas',       '2026-11', '2026-11-30', 19.50, 21.60, 210.40),
    -- Bogotá
    ('1000000002', 'Acueducto', '2026-09', '2026-09-29', 9.50, 14.20,  62.40),
    ('1000000002', 'Acueducto', '2026-10', '2026-10-29', 9.10, 14.00, 118.70),
    ('1000000002', 'Energía',   '2026-09', '2026-09-29', 165.00, 14.20, 62.40),
    ('1000000002', 'Energía',   '2026-10', '2026-10-29', 181.00, 14.00, 118.70),
    -- Cali (negocio con alto consumo de energía)
    ('1000000003', 'Energía',   '2026-08', '2026-08-28', 610.00, 25.40,  38.90),
    ('1000000003', 'Energía',   '2026-09', '2026-09-28', 655.00, 25.90,  52.10),
    ('1000000003', 'Energía',   '2026-10', '2026-10-28', 590.00, 24.60, 131.50),
    -- Barranquilla
    ('1000000004', 'Energía',   '2026-10', '2026-10-31', 310.00, 28.30, 120.60),
    ('1000000004', 'Energía',   '2026-11', '2026-11-30', 335.00, 28.70,  64.20)
) AS v(documento, tipo, periodo, fecha, cantidad, temp, prec)
JOIN servicios_publicos.cliente c ON c.documento = v.documento
JOIN servicios_publicos.servicio_contratado s ON s.cliente_id = c.id AND s.tipo = v.tipo AND s.estado = 1
ON CONFLICT (servicio_id, periodo) DO NOTHING;

-- Facturas de ejemplo: se calculan con las mismas tarifas ficticias que usa el servidor
-- (src/services/tarifas en srv-servicios):
--   Acueducto: cargo fijo $9.800 + hasta 13 m³ a $3.150 y el excedente a $4.250
--   Energía:   sin cargo fijo, hasta 130 kWh a $720 y el excedente a $905
--   Gas:       cargo fijo $4.300 + $2.650 por m³
INSERT INTO servicios_publicos.factura
    (consumo_id, cliente_id, servicio_id, periodo, cantidad, unidad, cargo_fijo,
     valor_consumo, valor_total, detalle_tarifa, estado, fecha_emision, fecha_vencimiento, fecha_pago)
SELECT
    co.id, s.cliente_id, s.id, co.periodo, co.cantidad,
    CASE s.tipo WHEN 'Energía' THEN 'kWh' ELSE 'm³' END,
    t.cargo_fijo,
    t.valor_consumo,
    t.cargo_fijo + t.valor_consumo,
    t.detalle,
    CASE WHEN co.periodo < '2026-11' THEN 'pagada' ELSE 'pendiente' END,
    co.fecha_lectura + 1,
    co.fecha_lectura + 16,
    CASE WHEN co.periodo < '2026-11' THEN (co.fecha_lectura + 10)::timestamptz ELSE NULL END
FROM servicios_publicos.consumo co
JOIN servicios_publicos.servicio_contratado s ON s.id = co.servicio_id
CROSS JOIN LATERAL (
    SELECT
        CASE s.tipo WHEN 'Acueducto' THEN 9800 WHEN 'Gas' THEN 4300 ELSE 0 END::numeric AS cargo_fijo,
        ROUND(CASE s.tipo
            WHEN 'Acueducto' THEN LEAST(co.cantidad, 13) * 3150 + GREATEST(co.cantidad - 13, 0) * 4250
            WHEN 'Energía'   THEN LEAST(co.cantidad, 130) * 720 + GREATEST(co.cantidad - 130, 0) * 905
            ELSE co.cantidad * 2650
        END, 0) AS valor_consumo,
        CASE s.tipo
            WHEN 'Acueducto' THEN 'Cargo fijo $9.800 + básico hasta 13 m³ a $3.150/m³ + excedente a $4.250/m³'
            WHEN 'Energía'   THEN 'Subsistencia hasta 130 kWh a $720/kWh + excedente a $905/kWh'
            ELSE 'Cargo fijo $4.300 + $2.650/m³'
        END AS detalle
) t
WHERE co.periodo IN ('2026-09', '2026-10', '2026-11')
ON CONFLICT (consumo_id) DO NOTHING;

INSERT INTO servicios_publicos.pqrs
    (cliente_id, tipo, asunto, descripcion, estado, respuesta, respondida_por, cuenta_id, fecha_creacion, fecha_respuesta)
SELECT c.id, v.tipo, v.asunto, v.descripcion, v.estado, v.respuesta, v.por, 1, v.creada::timestamptz, v.respondida::timestamptz
FROM (VALUES
    ('1000000001', 'Reclamo', 'Cobro alto de acueducto en septiembre',
     'La factura de septiembre llegó más alta de lo normal. En la casa somos las mismas tres personas y no hemos tenido visitas. Solicito revisar la lectura del medidor.',
     'abierta', NULL, NULL, '2026-10-05 09:15:00-05', NULL),
    ('1000000002', 'Petición', 'Cambio de fecha de pago',
     'Quisiera saber si es posible que la fecha límite de pago quede después del día 5 de cada mes, porque recibo mi salario ese día.',
     'abierta', NULL, NULL, '2026-11-12 16:40:00-05', NULL),
    ('1000000003', 'Queja', 'Cortes de energía en horario de producción',
     'Durante la última semana hubo tres cortes de energía entre las 4 y las 6 de la mañana, que es cuando horneamos. Perdimos dos tandas de pan.',
     'abierta', NULL, NULL, '2026-11-20 07:05:00-05', NULL),
    ('1000000004', 'Sugerencia', 'Recordatorio de pago por mensaje de texto',
     'Sería útil recibir un mensaje de texto tres días antes del vencimiento de la factura.',
     'respondida', 'Gracias por su sugerencia. La trasladamos al área de canales digitales para evaluarla en el próximo trimestre.',
     'funcionario.demo@ejemplo.com', '2026-09-02 11:00:00-05', '2026-09-04 10:20:00-05')
) AS v(documento, tipo, asunto, descripcion, estado, respuesta, por, creada, respondida)
JOIN servicios_publicos.cliente c ON c.documento = v.documento
WHERE NOT EXISTS (
    SELECT 1 FROM servicios_publicos.pqrs p WHERE p.cliente_id = c.id AND p.asunto = v.asunto
);
