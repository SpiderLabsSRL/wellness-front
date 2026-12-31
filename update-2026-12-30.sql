-- ============================================================
-- Wellness Gym - 2026-12-30
-- Todo el texto se guarda en MAYÚSCULAS
-- ============================================================
-- 1. Respalda el texto original de lo que va a cambiar.
-- 2. Convierte a mayúsculas lo que ya está guardado.
-- 3. Deja una regla (trigger) en cada tabla para que lo nuevo también se
--    guarde en mayúsculas, venga de la web, del escritorio o de otro lado.
--
-- Se puede correr más de una vez. Va todo o nada: si algo falla, no cambia nada.
--
-- NO se tocan, porque el sistema los compara tal cual:
--   usuarios y contraseñas, imágenes y enlaces, estados y tipos internos
--   ('activo', 'admin', 'efectivo', 'meses'...) y los textos que arma el propio
--   sistema en registros_acceso.detalle ('Entrada', 'Salida', 'tarde'...) y en
--   detalle_pago ('Efectivo: 50, QR: 20').
-- ============================================================

BEGIN;

-- translate(): las letras con tilde y la ñ, aunque la base no las convierta sola
CREATE OR REPLACE FUNCTION a_mayusculas(texto TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
AS $$
    SELECT UPPER(TRANSLATE(texto, 'áéíóúàèìòùäëïöüâêîôûãõñç', 'ÁÉÍÓÚÀÈÌÒÙÄËÏÖÜÂÊÎÔÛÃÕÑÇ'));
$$;

-- Texto original, por si hay que volver atrás (ver el final del archivo)
CREATE TABLE IF NOT EXISTS respaldo_mayusculas_20261230 (
    tabla TEXT NOT NULL,
    columna TEXT NOT NULL,
    registro_id INTEGER NOT NULL,
    valor TEXT NOT NULL,
    PRIMARY KEY (tabla, columna, registro_id)
);
-- Tiene datos personales: cerrada al acceso público de Supabase
ALTER TABLE respaldo_mayusculas_20261230 ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
    t RECORD;
    c TEXT;
    repetidos TEXT;
    asignaciones TEXT;
    cambios TEXT;
    condicion TEXT;
    total INTEGER;
BEGIN
    -- Dos registros que solo se diferencian en mayúsculas no pueden quedar iguales
    SELECT STRING_AGG(aviso, E'\n') INTO repetidos FROM (
        SELECT 'personas, CI ' || a_mayusculas(ci) || ' (ids ' || STRING_AGG(id::TEXT, ', ') || ')' AS aviso
        FROM personas GROUP BY a_mayusculas(ci) HAVING COUNT(*) > 1
        UNION ALL
        SELECT 'productos, código ' || a_mayusculas(codigo) || ' (ids ' || STRING_AGG(id::TEXT, ', ') || ')'
        FROM productos WHERE codigo IS NOT NULL GROUP BY a_mayusculas(codigo) HAVING COUNT(*) > 1
        UNION ALL
        SELECT 'cupones, código ' || a_mayusculas(codigo) || ' (ids ' || STRING_AGG(id::TEXT, ', ') || ')'
        FROM cupones GROUP BY a_mayusculas(codigo) HAVING COUNT(*) > 1
        UNION ALL
        SELECT 'cajas, nombre ' || a_mayusculas(nombre) || ' (ids ' || STRING_AGG(id::TEXT, ', ') || ')'
        FROM cajas GROUP BY a_mayusculas(nombre), sucursal_id HAVING COUNT(*) > 1
    ) r;
    IF repetidos IS NOT NULL THEN
        RAISE EXCEPTION E'Hay registros repetidos que solo cambian en mayúsculas. Corrígelos y vuelve a ejecutar:\n%', repetidos;
    END IF;

    FOR t IN
        SELECT * FROM (VALUES
            ('sucursales',                     ARRAY['nombre']),
            ('personas',                       ARRAY['nombres', 'apellidos', 'ci']),
            ('cajas',                          ARRAY['nombre']),
            ('tipos_servicio',                 ARRAY['nombre']),
            ('servicios',                      ARRAY['nombre', 'descripcion']),
            ('productos',                      ARRAY['nombre', 'descripcion', 'codigo']),
            ('cupones',                        ARRAY['codigo', 'descripcion']),
            ('movimientos_stock',              ARRAY['descripcion']),
            ('movimientos_caja',               ARRAY['descripcion']),
            ('ventas_servicios',               ARRAY['descripcion_descuento']),
            ('ventas_productos',               ARRAY['descripcion_descuento']),
            ('movimientos_fechas_inscripcion', ARRAY['descripcion', 'motivo'])
        ) AS v(tabla, columnas)
    LOOP
        asignaciones := '';
        cambios := '';
        condicion := '';

        FOREACH c IN ARRAY t.columnas LOOP
            -- Si se vuelve a correr, se conserva el primer respaldo
            EXECUTE FORMAT(
                'INSERT INTO respaldo_mayusculas_20261230 (tabla, columna, registro_id, valor)
                 SELECT %L, %L, id, %I FROM %I WHERE %I <> a_mayusculas(%I)
                 ON CONFLICT DO NOTHING', t.tabla, c, c, t.tabla, c, c);
            asignaciones := asignaciones || FORMAT('NEW.%I := a_mayusculas(NEW.%I); ', c, c);
            cambios := cambios || FORMAT(', %I = a_mayusculas(%I)', c, c);
            condicion := condicion || FORMAT(' OR %I <> a_mayusculas(%I)', c, c);
        END LOOP;

        EXECUTE FORMAT('UPDATE %I SET %s WHERE %s',
            t.tabla, SUBSTR(cambios, 3), SUBSTR(condicion, 5));
        GET DIAGNOSTICS total = ROW_COUNT;
        RAISE NOTICE '%: % registros convertidos', t.tabla, total;

        EXECUTE FORMAT(
            'CREATE OR REPLACE FUNCTION %I() RETURNS TRIGGER LANGUAGE plpgsql AS %L',
            'mayusculas_' || t.tabla, 'BEGIN ' || asignaciones || 'RETURN NEW; END;');
        EXECUTE FORMAT('DROP TRIGGER IF EXISTS trg_mayusculas ON %I', t.tabla);
        EXECUTE FORMAT(
            'CREATE TRIGGER trg_mayusculas BEFORE INSERT OR UPDATE OF %s ON %I
             FOR EACH ROW EXECUTE FUNCTION %I()',
            ARRAY_TO_STRING(t.columnas, ', '), t.tabla, 'mayusculas_' || t.tabla);
    END LOOP;
END $$;

COMMIT;

-- ============================================================
-- PARA VOLVER ATRÁS (no se ejecuta; copiar sin los guiones si hiciera falta)
-- ============================================================
-- Primero quita la regla de todas las tablas y luego devuelve cada texto.
--
-- DO $$
-- DECLARE r RECORD;
-- BEGIN
--     FOR r IN SELECT tgrelid::regclass AS tabla FROM pg_trigger WHERE tgname = 'trg_mayusculas' LOOP
--         EXECUTE FORMAT('DROP TRIGGER trg_mayusculas ON %s', r.tabla);
--     END LOOP;
--     FOR r IN SELECT DISTINCT tabla, columna FROM respaldo_mayusculas_20261230 LOOP
--         EXECUTE FORMAT(
--             'UPDATE %I d SET %I = b.valor FROM respaldo_mayusculas_20261230 b
--              WHERE b.tabla = %L AND b.columna = %L AND b.registro_id = d.id',
--             r.tabla, r.columna, r.tabla, r.columna);
--     END LOOP;
-- END $$;
