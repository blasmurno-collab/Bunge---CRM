import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { Cliente } from "@/lib/types"
import { ETAPAS_PIPELINE } from "@/lib/types"
import { formatDate, diasSinContacto } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Card } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { MapPin, Wheat, Clock, AlertTriangle } from "lucide-react"
import Link from "next/link"

export default async function ClientesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; etapa?: string }>
}) {
  const supabase = await createClient()
  const params = await searchParams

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
    .from("clientes")
    .select("*, comercial:usuarios(nombre_completo)")
    .order("score_prioridad", { ascending: false })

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

  if (params.q) {
    query = query.ilike("razon_social", `%${params.q}%`) as typeof query
  }
  if (params.etapa) {
    query = query.eq("etapa_pipeline", params.etapa) as typeof query
  }

  const { data: clientes } = await query

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Clientes</h2>
          <p className="text-sm text-muted-foreground mt-1">{clientes?.length ?? 0} clientes en cartera</p>
        </div>
      </div>

      {/* Filters */}
      <form className="flex gap-3">
        <Input
          name="q"
          placeholder="Buscar por razón social..."
          defaultValue={params.q}
          className="max-w-xs"
        />
        <select
          name="etapa"
          defaultValue={params.etapa ?? ""}
          className="flex h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        >
          <option value="">Todas las etapas</option>
          {Object.entries(ETAPAS_PIPELINE).map(([key, val]) => (
            <option key={key} value={key}>{val.label}</option>
          ))}
        </select>
        <button type="submit" className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90">
          Filtrar
        </button>
      </form>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Razón social</TableHead>
              <TableHead>Ubicación</TableHead>
              <TableHead>Hectáreas</TableHead>
              <TableHead>Etapa</TableHead>
              <TableHead>Último contacto</TableHead>
              <TableHead>Score</TableHead>
              {usuario.rol !== "comercial" && <TableHead>Comercial</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {clientes?.map((cliente: Cliente & { comercial?: { nombre_completo: string } }) => {
              const dias = diasSinContacto(cliente.fecha_ultimo_contacto)
              const etapa = ETAPAS_PIPELINE[cliente.etapa_pipeline]
              return (
                <TableRow key={cliente.id}>
                  <TableCell>
                    <Link
                      href={`/clientes/${cliente.id}`}
                      className="font-medium hover:text-primary transition-colors"
                    >
                      {cliente.razon_social}
                    </Link>
                    <p className="text-xs text-muted-foreground">{cliente.cuit}</p>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                      <MapPin className="h-3.5 w-3.5" />
                      {cliente.localidad}, {cliente.provincia}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1 text-sm">
                      <Wheat className="h-3.5 w-3.5 text-muted-foreground" />
                      {cliente.hectareas_totales?.toLocaleString("es-AR")}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      style={{
                        backgroundColor: etapa?.bgColor,
                        color: etapa?.color,
                        border: `1px solid ${etapa?.color}30`,
                      }}
                      className="text-xs"
                    >
                      {etapa?.label}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5 text-sm">
                      {dias > 7 && <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />}
                      <span className={dias > 14 ? "text-red-600 font-medium" : dias > 7 ? "text-amber-600" : ""}>
                        {cliente.fecha_ultimo_contacto ? `${dias}d` : "Nunca"}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div
                      className="flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold text-white"
                      style={{
                        backgroundColor:
                          cliente.score_prioridad >= 75 ? "#16a34a" : cliente.score_prioridad >= 50 ? "#f59e0b" : "#ef4444",
                      }}
                    >
                      {cliente.score_prioridad}
                    </div>
                  </TableCell>
                  {usuario.rol !== "comercial" && (
                    <TableCell className="text-sm text-muted-foreground">
                      {cliente.comercial?.nombre_completo ?? "—"}
                    </TableCell>
                  )}
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
        {(!clientes || clientes.length === 0) && (
          <div className="py-12 text-center text-sm text-muted-foreground">
            No se encontraron clientes con esos filtros.
          </div>
        )}
      </Card>
    </div>
  )
}
