import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Users, KanbanSquare, Bell, TrendingUp } from "lucide-react"
import Link from "next/link"

export default async function HomePage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const { data: usuario } = await supabase
    .from("usuarios")
    .select("*")
    .eq("id", user.id)
    .single()

  if (!usuario) redirect("/login")

  // Contadores básicos
  let clientesQuery = supabase.from("clientes").select("id, etapa_pipeline, score_prioridad", { count: "exact" })
  let alertasQuery = supabase.from("alertas").select("id", { count: "exact" }).eq("estado", "activa")

  if (usuario.rol === "comercial") {
    clientesQuery = clientesQuery.eq("comercial_id", user.id) as typeof clientesQuery
    alertasQuery = alertasQuery.eq("comercial_id", user.id) as typeof alertasQuery
  } else if (usuario.rol === "gerente") {
    const { data: comerciales } = await supabase
      .from("usuarios")
      .select("id")
      .eq("gerente_id", user.id)
    const ids = [user.id, ...(comerciales?.map((c) => c.id) ?? [])]
    clientesQuery = clientesQuery.in("comercial_id", ids) as typeof clientesQuery
    alertasQuery = alertasQuery.in("comercial_id", ids) as typeof alertasQuery
  }

  const [{ count: totalClientes, data: clientes }, { count: alertasActivas }] = await Promise.all([
    clientesQuery,
    alertasQuery,
  ])

  const clientesActivos = clientes?.filter((c) => c.etapa_pipeline === "cliente_activo").length ?? 0
  const enRiesgo = clientes?.filter((c) => c.etapa_pipeline === "en_riesgo").length ?? 0

  const stats = [
    {
      title: "Total clientes",
      value: totalClientes ?? 0,
      icon: Users,
      href: "/clientes",
      description: "en cartera",
      color: "text-blue-600",
      bg: "bg-blue-50",
    },
    {
      title: "Clientes activos",
      value: clientesActivos,
      icon: TrendingUp,
      href: "/clientes",
      description: "contratos vigentes",
      color: "text-green-600",
      bg: "bg-green-50",
    },
    {
      title: "En riesgo",
      value: enRiesgo,
      icon: KanbanSquare,
      href: "/pipeline",
      description: "requieren atención",
      color: "text-red-600",
      bg: "bg-red-50",
    },
    {
      title: "Alertas activas",
      value: alertasActivas ?? 0,
      icon: Bell,
      href: "/alertas",
      description: "pendientes de acción",
      color: "text-amber-600",
      bg: "bg-amber-50",
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">
          Bienvenido, {usuario.nombre_completo.split(" ")[0]} 👋
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          {usuario.zona} · <span className="capitalize">{usuario.rol}</span>
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Link key={stat.title} href={stat.href}>
            <Card className="hover:shadow-md transition-shadow cursor-pointer">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{stat.title}</CardTitle>
                <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${stat.bg}`}>
                  <stat.icon className={`h-4 w-4 ${stat.color}`} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stat.value}</div>
                <p className="text-xs text-muted-foreground mt-1">{stat.description}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Acciones rápidas</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <Link href="/registro" className="flex items-center gap-3 rounded-lg border p-3 hover:bg-muted/50 transition-colors">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                <KanbanSquare className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium">Registrar interacción</p>
                <p className="text-xs text-muted-foreground">Con IA y grabación de audio</p>
              </div>
            </Link>
            <Link href="/clientes" className="flex items-center gap-3 rounded-lg border p-3 hover:bg-muted/50 transition-colors">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-green-50">
                <Users className="h-4 w-4 text-green-600" />
              </div>
              <div>
                <p className="text-sm font-medium">Ver mi cartera</p>
                <p className="text-xs text-muted-foreground">Lista completa de clientes</p>
              </div>
            </Link>
            <Link href="/pipeline" className="flex items-center gap-3 rounded-lg border p-3 hover:bg-muted/50 transition-colors">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50">
                <Bell className="h-4 w-4 text-blue-600" />
              </div>
              <div>
                <p className="text-sm font-medium">Pipeline kanban</p>
                <p className="text-xs text-muted-foreground">Estado del embudo comercial</p>
              </div>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Distribución del pipeline</CardTitle>
          </CardHeader>
          <CardContent>
            {clientes && clientes.length > 0 ? (
              <div className="space-y-2">
                {[
                  { key: "prospecto", label: "Prospectos", color: "bg-slate-400" },
                  { key: "primer_contacto", label: "Primer contacto", color: "bg-blue-400" },
                  { key: "propuesta_enviada", label: "Propuesta", color: "bg-amber-400" },
                  { key: "negociacion", label: "Negociación", color: "bg-orange-500" },
                  { key: "cliente_activo", label: "Activos", color: "bg-green-500" },
                ].map((etapa) => {
                  const count = clientes.filter((c) => c.etapa_pipeline === etapa.key).length
                  const pct = totalClientes ? Math.round((count / totalClientes) * 100) : 0
                  return (
                    <div key={etapa.key} className="flex items-center gap-3">
                      <div className={`h-2.5 w-2.5 rounded-full ${etapa.color}`} />
                      <span className="flex-1 text-xs text-muted-foreground">{etapa.label}</span>
                      <span className="text-xs font-medium">{count}</span>
                      <div className="w-20 rounded-full bg-muted h-1.5">
                        <div className={`h-1.5 rounded-full ${etapa.color}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Sin datos aún.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
