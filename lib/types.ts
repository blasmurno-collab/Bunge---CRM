export type Rol = "superadmin" | "gerente" | "comercial"

export type EtapaPipeline =
  | "prospecto"
  | "primer_contacto"
  | "relevamiento"
  | "propuesta_enviada"
  | "negociacion"
  | "contrato_firmado"
  | "cliente_activo"
  | "en_riesgo"
  | "inactivo"

export type TipoInteraccion = "visita" | "llamada" | "whatsapp" | "email" | "reunion" | "audio"

export type TipoNegocio = "igaris" | "compra_cereal" | "silobolsa" | "otro"

export type EstadoNegocio = "conversacion" | "propuesta_enviada" | "ganado" | "perdido"

export type TipoAlerta =
  | "sin_contacto"
  | "propuesta_vencida"
  | "renovacion"
  | "cosecha"
  | "novedad"
  | "seguimiento"
  | "riesgo"

export type PrioridadAlerta = "urgente" | "alta" | "media" | "baja"

export type EstadoAlerta = "activa" | "resuelta" | "ignorada"

export type TipoCultivo = "soja" | "girasol" | "maiz" | "trigo" | "sorgo" | "otro"

export interface Usuario {
  id: string
  nombre_completo: string
  email: string
  rol: Rol
  zona: string
  gerente_id: string | null
  avatar_url: string | null
  created_at: string
}

export interface Cliente {
  id: string
  razon_social: string
  cuit: string
  provincia: string
  partido: string
  localidad: string
  lat: number | null
  lng: number | null
  hectareas_totales: number
  etapa_pipeline: EtapaPipeline
  comercial_id: string
  fecha_ultimo_contacto: string | null
  fecha_ingreso: string
  score_prioridad: number
  notas_internas: string | null
  created_at: string
  updated_at: string
  comercial?: Usuario
  cultivos?: CultivoCliente[]
  establecimientos?: Establecimiento[]
}

export interface Establecimiento {
  id: string
  cliente_id: string
  nombre: string
  provincia: string
  partido: string
  localidad: string
  hectareas: number
  created_at: string
}

export interface CultivoCliente {
  id: string
  cliente_id: string
  cultivo: TipoCultivo
  hectareas: number
}

export interface Interaccion {
  id: string
  cliente_id: string
  comercial_id: string
  tipo: TipoInteraccion
  fecha: string
  duracion_min: number | null
  notas_comercial: string | null
  transcript: string | null
  resumen_ia: string | null
  proxima_accion_ia: string | null
  audio_url: string | null
  created_at: string
  comercial?: Usuario
  cliente?: Cliente
}

export interface Negocio {
  id: string
  cliente_id: string
  tipo: TipoNegocio
  descripcion: string | null
  hectareas: number | null
  valor_estimado_usd: number | null
  estado: EstadoNegocio
  fecha_cierre_estimada: string | null
  created_at: string
}

export interface Alerta {
  id: string
  cliente_id: string
  comercial_id: string
  tipo: TipoAlerta
  titulo: string
  descripcion: string | null
  prioridad: PrioridadAlerta
  estado: EstadoAlerta
  vencimiento: string | null
  created_at: string
  cliente?: Cliente
  comercial?: Usuario
}

export const ETAPAS_PIPELINE: Record<EtapaPipeline, { label: string; color: string; bgColor: string }> = {
  prospecto: { label: "Prospecto", color: "#94a3b8", bgColor: "#f1f5f9" },
  primer_contacto: { label: "Primer contacto", color: "#60a5fa", bgColor: "#eff6ff" },
  relevamiento: { label: "Relevamiento", color: "#818cf8", bgColor: "#eef2ff" },
  propuesta_enviada: { label: "Propuesta", color: "#f59e0b", bgColor: "#fffbeb" },
  negociacion: { label: "Negociación", color: "#f97316", bgColor: "#fff7ed" },
  contrato_firmado: { label: "Contrato firmado", color: "#22c55e", bgColor: "#f0fdf4" },
  cliente_activo: { label: "Cliente activo", color: "#16a34a", bgColor: "#f0fdf4" },
  en_riesgo: { label: "En riesgo", color: "#ef4444", bgColor: "#fef2f2" },
  inactivo: { label: "Inactivo", color: "#6b7280", bgColor: "#f9fafb" },
}

export const PRIORIDAD_COLORS: Record<PrioridadAlerta, string> = {
  urgente: "destructive",
  alta: "outline",
  media: "secondary",
  baja: "secondary",
}
