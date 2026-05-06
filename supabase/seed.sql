-- =============================================
-- Bunge CRM — Datos de prueba (seed)
-- Ejecutar DESPUÉS de schema.sql
-- IMPORTANTE: Primero crear los usuarios en Supabase Auth Dashboard
-- o via API, luego correr este seed con los UUIDs reales
-- =============================================

-- Ejemplo: insertar un superadmin manualmente
-- (reemplazar los UUIDs con los de auth.users reales)

/*
INSERT INTO usuarios (id, nombre_completo, email, rol, zona)
VALUES
  ('00000000-0000-0000-0000-000000000001', 'Admin Bunge', 'admin@bunge.com', 'superadmin', 'Nacional'),
  ('00000000-0000-0000-0000-000000000002', 'María González', 'mgonzalez@bunge.com', 'gerente', 'Buenos Aires Norte'),
  ('00000000-0000-0000-0000-000000000003', 'Carlos Fernández', 'cfernandez@bunge.com', 'comercial', 'Buenos Aires Norte'),
  ('00000000-0000-0000-0000-000000000004', 'Ana Martínez', 'amartinez@bunge.com', 'comercial', 'Santa Fe');

-- Asignar gerente a comerciales
UPDATE usuarios SET gerente_id = '00000000-0000-0000-0000-000000000002'
WHERE id IN ('00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000004');

-- Clientes de prueba
INSERT INTO clientes (razon_social, cuit, provincia, partido, localidad, hectareas_totales, etapa_pipeline, comercial_id, score_prioridad, fecha_ultimo_contacto)
VALUES
  ('Agropecuaria Los Pinos S.A.', '30-12345678-9', 'Buenos Aires', 'Trenque Lauquen', 'Trenque Lauquen', 3500, 'cliente_activo', '00000000-0000-0000-0000-000000000003', 85, NOW() - INTERVAL '3 days'),
  ('El Trigal S.R.L.', '30-98765432-1', 'Santa Fe', 'Casilda', 'Casilda', 1200, 'propuesta_enviada', '00000000-0000-0000-0000-000000000004', 60, NOW() - INTERVAL '10 days'),
  ('Campos del Sur', '20-11111111-1', 'Buenos Aires', 'Bolívar', 'Bolívar', 800, 'primer_contacto', '00000000-0000-0000-0000-000000000003', 40, NOW() - INTERVAL '2 days'),
  ('Estancias Pampeanas', '27-22222222-2', 'La Pampa', 'General Pico', 'General Pico', 5000, 'negociacion', '00000000-0000-0000-0000-000000000003', 90, NOW() - INTERVAL '1 day'),
  ('AgroSur Mendoza', '30-33333333-3', 'Mendoza', 'San Rafael', 'San Rafael', 600, 'en_riesgo', '00000000-0000-0000-0000-000000000004', 25, NOW() - INTERVAL '20 days');
*/
