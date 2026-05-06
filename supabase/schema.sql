-- =============================================
-- Bunge CRM — Schema SQL para Supabase
-- Ejecutar en el SQL Editor de Supabase
-- =============================================

-- ENUMS
CREATE TYPE rol AS ENUM ('superadmin', 'gerente', 'comercial');

CREATE TYPE etapa_pipeline AS ENUM (
  'prospecto',
  'primer_contacto',
  'relevamiento',
  'propuesta_enviada',
  'negociacion',
  'contrato_firmado',
  'cliente_activo',
  'en_riesgo',
  'inactivo'
);

CREATE TYPE tipo_interaccion AS ENUM ('visita', 'llamada', 'whatsapp', 'email', 'reunion', 'audio');

CREATE TYPE tipo_negocio AS ENUM ('igaris', 'compra_cereal', 'silobolsa', 'otro');

CREATE TYPE estado_negocio AS ENUM ('conversacion', 'propuesta_enviada', 'ganado', 'perdido');

CREATE TYPE tipo_alerta AS ENUM (
  'sin_contacto',
  'propuesta_vencida',
  'renovacion',
  'cosecha',
  'novedad',
  'seguimiento',
  'riesgo'
);

CREATE TYPE prioridad_alerta AS ENUM ('urgente', 'alta', 'media', 'baja');

CREATE TYPE estado_alerta AS ENUM ('activa', 'resuelta', 'ignorada');

CREATE TYPE tipo_cultivo AS ENUM ('soja', 'girasol', 'maiz', 'trigo', 'sorgo', 'otro');

-- =============================================
-- TABLAS
-- =============================================

-- USUARIOS (extiende auth.users)
CREATE TABLE usuarios (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nombre_completo TEXT NOT NULL,
  email TEXT NOT NULL,
  rol rol NOT NULL DEFAULT 'comercial',
  zona TEXT NOT NULL DEFAULT '',
  gerente_id UUID REFERENCES usuarios(id) ON DELETE SET NULL,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- CLIENTES
CREATE TABLE clientes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  razon_social TEXT NOT NULL,
  cuit TEXT UNIQUE NOT NULL,
  provincia TEXT NOT NULL DEFAULT '',
  partido TEXT NOT NULL DEFAULT '',
  localidad TEXT NOT NULL DEFAULT '',
  lat FLOAT,
  lng FLOAT,
  hectareas_totales INTEGER NOT NULL DEFAULT 0,
  etapa_pipeline etapa_pipeline NOT NULL DEFAULT 'prospecto',
  comercial_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  fecha_ultimo_contacto TIMESTAMPTZ,
  fecha_ingreso TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  score_prioridad INTEGER NOT NULL DEFAULT 50 CHECK (score_prioridad BETWEEN 1 AND 100),
  notas_internas TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ESTABLECIMIENTOS
CREATE TABLE establecimientos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cliente_id UUID NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
  nombre TEXT NOT NULL,
  provincia TEXT NOT NULL DEFAULT '',
  partido TEXT NOT NULL DEFAULT '',
  localidad TEXT NOT NULL DEFAULT '',
  hectareas INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- CULTIVOS_CLIENTE
CREATE TABLE cultivos_cliente (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cliente_id UUID NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
  cultivo tipo_cultivo NOT NULL,
  hectareas INTEGER NOT NULL DEFAULT 0
);

-- INTERACCIONES
CREATE TABLE interacciones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cliente_id UUID NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
  comercial_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  tipo tipo_interaccion NOT NULL,
  fecha TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  duracion_min INTEGER,
  notas_comercial TEXT,
  transcript TEXT,
  resumen_ia TEXT,
  proxima_accion_ia TEXT,
  audio_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- NEGOCIOS
CREATE TABLE negocios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cliente_id UUID NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
  tipo tipo_negocio NOT NULL DEFAULT 'otro',
  descripcion TEXT,
  hectareas INTEGER,
  valor_estimado_usd INTEGER,
  estado estado_negocio NOT NULL DEFAULT 'conversacion',
  fecha_cierre_estimada DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ALERTAS
CREATE TABLE alertas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cliente_id UUID NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
  comercial_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  tipo tipo_alerta NOT NULL,
  titulo TEXT NOT NULL,
  descripcion TEXT,
  prioridad prioridad_alerta NOT NULL DEFAULT 'media',
  estado estado_alerta NOT NULL DEFAULT 'activa',
  vencimiento TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================
-- ÍNDICES
-- =============================================
CREATE INDEX idx_clientes_comercial_id ON clientes(comercial_id);
CREATE INDEX idx_clientes_etapa ON clientes(etapa_pipeline);
CREATE INDEX idx_interacciones_cliente_id ON interacciones(cliente_id);
CREATE INDEX idx_interacciones_comercial_id ON interacciones(comercial_id);
CREATE INDEX idx_alertas_cliente_id ON alertas(cliente_id);
CREATE INDEX idx_alertas_comercial_estado ON alertas(comercial_id, estado);

-- =============================================
-- TRIGGER: updated_at automático en clientes
-- =============================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER clientes_updated_at
  BEFORE UPDATE ON clientes
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =============================================
-- ROW LEVEL SECURITY
-- =============================================

ALTER TABLE usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE clientes ENABLE ROW LEVEL SECURITY;
ALTER TABLE establecimientos ENABLE ROW LEVEL SECURITY;
ALTER TABLE cultivos_cliente ENABLE ROW LEVEL SECURITY;
ALTER TABLE interacciones ENABLE ROW LEVEL SECURITY;
ALTER TABLE negocios ENABLE ROW LEVEL SECURITY;
ALTER TABLE alertas ENABLE ROW LEVEL SECURITY;

-- Helper function: get rol of current user
CREATE OR REPLACE FUNCTION get_user_rol()
RETURNS TEXT AS $$
  SELECT rol::text FROM usuarios WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Helper function: get comercial IDs under a gerente
CREATE OR REPLACE FUNCTION get_team_ids(gerente UUID)
RETURNS UUID[] AS $$
  SELECT ARRAY(SELECT id FROM usuarios WHERE gerente_id = gerente OR id = gerente);
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ---- USUARIOS ----
CREATE POLICY "usuarios_select" ON usuarios
  FOR SELECT USING (
    get_user_rol() = 'superadmin'
    OR id = auth.uid()
    OR gerente_id = auth.uid()
  );

CREATE POLICY "usuarios_update_self" ON usuarios
  FOR UPDATE USING (id = auth.uid());

-- ---- CLIENTES ----
CREATE POLICY "clientes_select" ON clientes
  FOR SELECT USING (
    get_user_rol() = 'superadmin'
    OR comercial_id = auth.uid()
    OR (get_user_rol() = 'gerente' AND comercial_id = ANY(get_team_ids(auth.uid())))
  );

CREATE POLICY "clientes_insert" ON clientes
  FOR INSERT WITH CHECK (
    get_user_rol() IN ('superadmin', 'gerente', 'comercial')
  );

CREATE POLICY "clientes_update" ON clientes
  FOR UPDATE USING (
    get_user_rol() = 'superadmin'
    OR comercial_id = auth.uid()
    OR (get_user_rol() = 'gerente' AND comercial_id = ANY(get_team_ids(auth.uid())))
  );

-- ---- ESTABLECIMIENTOS ----
CREATE POLICY "establecimientos_select" ON establecimientos
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM clientes c WHERE c.id = cliente_id AND (
        get_user_rol() = 'superadmin'
        OR c.comercial_id = auth.uid()
        OR (get_user_rol() = 'gerente' AND c.comercial_id = ANY(get_team_ids(auth.uid())))
      )
    )
  );

CREATE POLICY "establecimientos_insert" ON establecimientos
  FOR INSERT WITH CHECK (get_user_rol() IN ('superadmin', 'gerente', 'comercial'));

-- ---- CULTIVOS ----
CREATE POLICY "cultivos_select" ON cultivos_cliente
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM clientes c WHERE c.id = cliente_id AND (
        get_user_rol() = 'superadmin'
        OR c.comercial_id = auth.uid()
        OR (get_user_rol() = 'gerente' AND c.comercial_id = ANY(get_team_ids(auth.uid())))
      )
    )
  );

CREATE POLICY "cultivos_insert" ON cultivos_cliente
  FOR INSERT WITH CHECK (get_user_rol() IN ('superadmin', 'gerente', 'comercial'));

-- ---- INTERACCIONES ----
CREATE POLICY "interacciones_select" ON interacciones
  FOR SELECT USING (
    get_user_rol() = 'superadmin'
    OR comercial_id = auth.uid()
    OR (get_user_rol() = 'gerente' AND comercial_id = ANY(get_team_ids(auth.uid())))
  );

CREATE POLICY "interacciones_insert" ON interacciones
  FOR INSERT WITH CHECK (comercial_id = auth.uid() OR get_user_rol() = 'superadmin');

-- ---- NEGOCIOS ----
CREATE POLICY "negocios_select" ON negocios
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM clientes c WHERE c.id = cliente_id AND (
        get_user_rol() = 'superadmin'
        OR c.comercial_id = auth.uid()
        OR (get_user_rol() = 'gerente' AND c.comercial_id = ANY(get_team_ids(auth.uid())))
      )
    )
  );

CREATE POLICY "negocios_insert" ON negocios
  FOR INSERT WITH CHECK (get_user_rol() IN ('superadmin', 'gerente', 'comercial'));

CREATE POLICY "negocios_update" ON negocios
  FOR UPDATE USING (get_user_rol() IN ('superadmin', 'gerente', 'comercial'));

-- ---- ALERTAS ----
CREATE POLICY "alertas_select" ON alertas
  FOR SELECT USING (
    get_user_rol() = 'superadmin'
    OR comercial_id = auth.uid()
    OR (get_user_rol() = 'gerente' AND comercial_id = ANY(get_team_ids(auth.uid())))
  );

CREATE POLICY "alertas_update" ON alertas
  FOR UPDATE USING (
    get_user_rol() = 'superadmin'
    OR comercial_id = auth.uid()
    OR (get_user_rol() = 'gerente' AND comercial_id = ANY(get_team_ids(auth.uid())))
  );

-- Service role bypass (para Edge Functions)
-- Service role bypasses RLS automatically in Supabase

-- =============================================
-- STORAGE: bucket para audios
-- =============================================
-- Ejecutar en Storage > New bucket:
-- Nombre: "audios", Private: false (public para simplificar)

-- =============================================
-- TRIGGER: crear usuario en tabla usuarios al registrarse
-- =============================================
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO usuarios (id, nombre_completo, email, rol, zona)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'nombre_completo', split_part(NEW.email, '@', 1)),
    NEW.email,
    COALESCE((NEW.raw_user_meta_data->>'rol')::rol, 'comercial'),
    COALESCE(NEW.raw_user_meta_data->>'zona', '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- =============================================
-- DATOS DE PRUEBA (opcional — comentar en prod)
-- =============================================
-- Ver archivo: supabase/seed.sql
