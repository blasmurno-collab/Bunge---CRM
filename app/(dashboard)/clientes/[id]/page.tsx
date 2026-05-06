import { redirect, notFound } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { ETAPAS_PIPELINE, type EtapaPipeline } from "@/lib/types"
import { formatDate, formatDateTime, diasSinContacto } from "@/lib/utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Separator } from "@/components/ui/separator"
import {
  MapPin,
  Wheat,
  Phone,
  Mail,
  Clock,
  AlertTriangle,
  Building2,
  Mic,
  FileText,
  Sparkles,
  ChevronLeft,
} from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

const TIPO_INTERACCION_ICON: Record<string, React.ReactNode> = {
  visita: <MapPin className="h-3.5 w-3.5" />,
  llamada: <Phone className="h-3.5 w-3.5" />,
  whatsapp: <Phone className="h-3.5 w-3.5" />,
  email: <Mail className="h-3.5 w-3.5" />,
  reunion: <Building2 className="h-3.5 w-3.5" />,
  audio: <Mic className="h-3.5 w-3.5" />,
}

export default async function ClientePage({ params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient()
  const { id } = await params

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

  // RLS guarantees access scope
  const { data: cliente } = await supabase
    .from("clientes")
    .select("*, comercial:usuarios(nombre_completo, zona, email)")
    .eq("id", id)
    .single()

  if (!cliente) notFound()

  const [{ data: interacciones }, { data: negocios }, { data: establecimientos }, { data: cultivos }, { data: alertas }] =
    await Promise.all([
      supabase
        .from("interacciones")
        .select("*, comercial:usuarios(nombre_completo)")
        .eq("cliente_id", id)
        .order("fecha", { ascending: false })
        .limit(20),
      supabase.from("negocios").select("*").eq("cliente_id", id).order("created_at", { ascending: false }),
      supabase.from("establecimientos").select("*").eq("cliente_id", id),
      supabase.from("cultivos_cliente").select("*").eq("cliente_id", id),
      supabase.from("alertas").select("*").eq("cliente_id", id).eq("estado", "activa").order("created_at", { ascending: false }),
    ])

  const etapa = ETAPAS_PIPELINE[cliente.etapa_pipeline as EtapaPipeline]
  const dias = diasSinContacto(cliente.fecha_ultimo_contacto)

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/clientes">
            <ChevronLeft className="h-4 w-4" />
            Clientes
          </Link>
        </Button>
      </div>

      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold">{cliente.razon_social}</h2>
          <p className="text-sm text-muted-foreground">CUIT {cliente.cuit}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Badge
              style={{
                backgroundColor: etapa?.bgColor,
                color: etapa?.color,
                border: `1px solid ${etapa?.color}30`,
              }}
            >
              {etapa?.label}
            </Badge>
            {dias > 7 && (
              <Badge variant="outline" className="text-amber-600 border-amber-300 bg-amber-50">
                <AlertTriangle className="h-3 w-3 mr-1" />
                {dias}d sin contacto
              </Badge>
            )}
          </div>
        </div>
        <Button asChild>
          <Link href={`/registro?cliente_id=${id}`}>
            Registrar interacción
          </Link>
        </Button>
      </div>

      {/* Alertas activas */}
      {alertas && alertas.length > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 space-y-1">
          <p className="text-sm font-semibold text-amber-800">
            {alertas.length} alerta{alertas.length > 1 ? "s" : ""} activa{alertas.length > 1 ? "s" : ""}
          </p>
          {alertas.map((alerta) => (
            <p key={alerta.id} className="text-sm text-amber-700">
              · {alerta.titulo}
            </p>
          ))}
        </div>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Hectáreas", value: `${cliente.hectareas_totales?.toLocaleString("es-AR")} ha`, icon: Wheat },
          { label: "Provincia", value: cliente.provincia, icon: MapPin },
          { label: "Score", value: cliente.score_prioridad?.toString() ?? "—", icon: AlertTriangle },
          { label: "Ingreso", value: formatDate(cliente.fecha_ingreso), icon: Clock },
        ].map((item) => (
          <Card key={item.label}>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                <item.icon className="h-3.5 w-3.5" />
                {item.label}
              </div>
              <p className="text-sm font-semibold">{item.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Tabs */}
      <Tabs defaultValue="interacciones">
        <TabsList>
          <TabsTrigger value="interacciones">
            Interacciones ({interacciones?.length ?? 0})
          </TabsTrigger>
          <TabsTrigger value="negocios">
            Negocios ({negocios?.length ?? 0})
          </TabsTrigger>
          <TabsTrigger value="info">Info del cliente</TabsTrigger>
        </TabsList>

        {/* INTERACCIONES */}
        <TabsContent value="interacciones" className="mt-4 space-y-3">
          {interacciones && interacciones.length > 0 ? (
            interacciones.map((interaccion) => (
              <Card key={interaccion.id}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">
                        {TIPO_INTERACCION_ICON[interaccion.tipo]}
                      </span>
                      <span className="text-sm font-medium capitalize">{interaccion.tipo}</span>
                      {interaccion.duracion_min && (
                        <span className="text-xs text-muted-foreground">{interaccion.duracion_min} min</span>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground">{formatDateTime(interaccion.fecha)}</span>
                  </div>

                  {interaccion.notas_comercial && (
                    <div className="mt-3 flex gap-2">
                      <FileText className="h-3.5 w-3.5 shrink-0 text-muted-foreground mt-0.5" />
                      <p className="text-sm text-muted-foreground">{interaccion.notas_comercial}</p>
                    </div>
                  )}

                  {interaccion.resumen_ia && (
                    <div className="mt-3 rounded-lg bg-blue-50 border border-blue-100 p-3">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-700 mb-1">
                        <Sparkles className="h-3.5 w-3.5" />
                        Resumen IA
                      </div>
                      <p className="text-sm text-blue-800">{interaccion.resumen_ia}</p>
                      {interaccion.proxima_accion_ia && (
                        <>
                          <Separator className="my-2 bg-blue-100" />
                          <p className="text-xs font-medium text-blue-700">Próxima acción sugerida:</p>
                          <p className="text-sm text-blue-800">{interaccion.proxima_accion_ia}</p>
                        </>
                      )}
                    </div>
                  )}

                  {interaccion.audio_url && (
                    <div className="mt-3">
                      <audio controls src={interaccion.audio_url} className="h-8 w-full" />
                    </div>
                  )}

                  <p className="mt-2 text-xs text-muted-foreground">
                    Por {interaccion.comercial?.nombre_completo ?? "—"}
                  </p>
                </CardContent>
              </Card>
            ))
          ) : (
            <div className="py-10 text-center text-sm text-muted-foreground">
              Sin interacciones registradas aún.
            </div>
          )}
        </TabsContent>

        {/* NEGOCIOS */}
        <TabsContent value="negocios" className="mt-4 space-y-3">
          {negocios && negocios.length > 0 ? (
            negocios.map((negocio) => (
              <Card key={negocio.id}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm font-medium capitalize">{negocio.tipo.replace("_", " ")}</p>
                      {negocio.descripcion && (
                        <p className="text-sm text-muted-foreground mt-1">{negocio.descripcion}</p>
                      )}
                    </div>
                    <Badge
                      variant={
                        negocio.estado === "ganado"
                          ? "default"
                          : negocio.estado === "perdido"
                          ? "destructive"
                          : "outline"
                      }
                      className="capitalize"
                    >
                      {negocio.estado.replace("_", " ")}
                    </Badge>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
                    {negocio.hectareas && (
                      <span>{negocio.hectareas.toLocaleString("es-AR")} ha</span>
                    )}
                    {negocio.valor_estimado_usd && (
                      <span>USD {negocio.valor_estimado_usd.toLocaleString("es-AR")}</span>
                    )}
                    {negocio.fecha_cierre_estimada && (
                      <span>Cierre est.: {formatDate(negocio.fecha_cierre_estimada)}</span>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <div className="py-10 text-center text-sm text-muted-foreground">
              Sin negocios registrados aún.
            </div>
          )}
        </TabsContent>

        {/* INFO */}
        <TabsContent value="info" className="mt-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold">Datos generales</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {[
                  ["Localidad", cliente.localidad],
                  ["Partido", cliente.partido],
                  ["Provincia", cliente.provincia],
                  ["CUIT", cliente.cuit],
                  ["Comercial", cliente.comercial?.nombre_completo],
                  ["Zona", cliente.comercial?.zona],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between">
                    <span className="text-muted-foreground">{label}</span>
                    <span className="font-medium">{value ?? "—"}</span>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold">Cultivos</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {cultivos && cultivos.length > 0 ? (
                  cultivos.map((c) => (
                    <div key={c.id} className="flex items-center justify-between text-sm">
                      <span className="capitalize">{c.cultivo}</span>
                      <span className="font-medium">{c.hectareas.toLocaleString("es-AR")} ha</span>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground">Sin cultivos cargados.</p>
                )}
              </CardContent>
            </Card>

            {establecimientos && establecimientos.length > 0 && (
              <Card className="sm:col-span-2">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold">Establecimientos</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {establecimientos.map((est) => (
                      <div key={est.id} className="flex items-center justify-between rounded-lg border p-3 text-sm">
                        <div>
                          <p className="font-medium">{est.nombre}</p>
                          <p className="text-xs text-muted-foreground">{est.localidad}, {est.partido}, {est.provincia}</p>
                        </div>
                        <span className="font-medium">{est.hectareas.toLocaleString("es-AR")} ha</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {cliente.notas_internas && (
              <Card className="sm:col-span-2">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold">Notas internas</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap">{cliente.notas_internas}</p>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
