import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { Alerta, ETAPAS_PIPELINE } from "@/lib/types"
import { formatDate } from "@/lib/utils"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { AlertTriangle, Bell, Clock, CheckCircle2, XCircle } from "lucide-react"
import Link from "next/link"
import { AlertaActions } from "@/components/crm/alerta-card"

const PRIORIDAD_CONFIG = {
  urgente: { label: "Urgente", color: "bg-red-50 border-red-200", badge: "destructive" as const },
  alta: { label: "Alta", color: "bg-orange-50 border-orange-200", badge: "outline" as const },
  media: { label: "Media", color: "bg-amber-50 border-amber-200", badge: "outline" as const },
  baja: { label: "Baja", color: "bg-muted border-border", badge: "secondary" as const },
}

const TIPO_ICON: Record<string, React.ReactNode> = {
  sin_contacto: <Clock className="h-4 w-4" />,
  propuesta_vencida: <AlertTriangle className="h-4 w-4" />,
  renovacion: <Bell className="h-4 w-4" />,
  cosecha: <Bell className="h-4 w-4" />,
  novedad: <Bell className="h-4 w-4" />,
  seguimiento: <Bell className="h-4 w-4" />,
  riesgo: <AlertTriangle className="h-4 w-4" />,
}

export default async function AlertasPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const { data: usuario } = await supabase
    .from("usuarios")
    .select("rol")
    .eq("id", user.id)
    .single()
  if (!usuario) redirect("/login")

  let query = supabase
    .from("alertas")
    .select("*, cliente:clientes(id, razon_social, provincia)")
    .eq("estado", "activa")
    .order("prioridad")
    .order("created_at", { ascending: false })

  if (usuario.rol === "comercial") {
    query = query.eq("comercial_id", user.id) as typeof query
  } else if (usuario.rol === "gerente") {
    const { data: comerciales } = await supabase
      .from("usuarios")
      .select("id")
      .eq("gerente_id", user.id)
    const ids = [user.id, ...(comerciales?.map((c) => c.id) ?? [])]
    query = query.in("comercial_id", ids) as typeof query
  }

  const { data: alertas } = await query

  const urgentes = alertas?.filter((a) => a.prioridad === "urgente") ?? []
  const otras = alertas?.filter((a) => a.prioridad !== "urgente") ?? []

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Alertas</h2>
        <p className="text-sm text-muted-foreground mt-1">
          {alertas?.length ?? 0} alerta{alertas?.length !== 1 ? "s" : ""} activa{alertas?.length !== 1 ? "s" : ""}
        </p>
      </div>

      {urgentes.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-red-600 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            Urgentes ({urgentes.length})
          </h3>
          {urgentes.map((alerta) => (
            <AlertaCard key={alerta.id} alerta={alerta as Alerta & { cliente?: { id: string; razon_social: string; provincia: string } }} />
          ))}
        </div>
      )}

      {otras.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-muted-foreground">
            Otras alertas ({otras.length})
          </h3>
          {otras.map((alerta) => (
            <AlertaCard key={alerta.id} alerta={alerta as Alerta & { cliente?: { id: string; razon_social: string; provincia: string } }} />
          ))}
        </div>
      )}

      {(!alertas || alertas.length === 0) && (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <CheckCircle2 className="h-12 w-12 text-green-500 mb-3" />
          <p className="text-lg font-semibold">Sin alertas activas</p>
          <p className="text-sm text-muted-foreground mt-1">Tu cartera está al día. ¡Buen trabajo!</p>
        </div>
      )}
    </div>
  )
}

function AlertaCard({
  alerta,
}: {
  alerta: Alerta & { cliente?: { id: string; razon_social: string; provincia: string } }
}) {
  const config = PRIORIDAD_CONFIG[alerta.prioridad]
  return (
    <Card className={`border ${config.color}`}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 flex-1 min-w-0">
            <div className="mt-0.5 text-muted-foreground shrink-0">
              {TIPO_ICON[alerta.tipo]}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-sm font-semibold">{alerta.titulo}</p>
                <Badge variant={config.badge} className="text-xs">
                  {config.label}
                </Badge>
              </div>
              {alerta.descripcion && (
                <p className="text-sm text-muted-foreground mt-1">{alerta.descripcion}</p>
              )}
              {alerta.cliente && (
                <Link
                  href={`/clientes/${alerta.cliente.id}`}
                  className="text-xs text-primary hover:underline mt-1 block"
                >
                  {alerta.cliente.razon_social} · {alerta.cliente.provincia}
                </Link>
              )}
              {alerta.vencimiento && (
                <p className="text-xs text-muted-foreground mt-1">
                  Vence: {formatDate(alerta.vencimiento)}
                </p>
              )}
            </div>
          </div>
          <AlertaActions alertaId={alerta.id} clienteId={alerta.cliente_id} />
        </div>
      </CardContent>
    </Card>
  )
}
