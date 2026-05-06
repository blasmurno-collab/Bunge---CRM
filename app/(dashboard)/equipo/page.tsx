import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { Usuario } from "@/lib/types"
import { formatDate } from "@/lib/utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { initials } from "@/lib/utils"
import { Users, MapPin, TrendingUp } from "lucide-react"

export default async function EquipoPage() {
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

  if (!usuario || !["superadmin", "gerente"].includes(usuario.rol)) {
    redirect("/")
  }

  let comercialesQuery = supabase
    .from("usuarios")
    .select("*")
    .eq("rol", "comercial")
    .order("nombre_completo")

  if (usuario.rol === "gerente") {
    comercialesQuery = comercialesQuery.eq("gerente_id", user.id) as typeof comercialesQuery
  }

  const { data: comerciales } = await comercialesQuery

  // Get client counts and last contact per comercial
  const comercialesConStats = await Promise.all(
    (comerciales ?? []).map(async (comercial: Usuario) => {
      const [{ count: totalClientes }, { data: ultimaInteraccion }] = await Promise.all([
        supabase
          .from("clientes")
          .select("id", { count: "exact" })
          .eq("comercial_id", comercial.id),
        supabase
          .from("interacciones")
          .select("fecha")
          .eq("comercial_id", comercial.id)
          .order("fecha", { ascending: false })
          .limit(1)
          .single(),
      ])

      const { count: alertasActivas } = await supabase
        .from("alertas")
        .select("id", { count: "exact" })
        .eq("comercial_id", comercial.id)
        .eq("estado", "activa")

      return {
        ...comercial,
        totalClientes: totalClientes ?? 0,
        ultimaActividad: ultimaInteraccion?.fecha ?? null,
        alertasActivas: alertasActivas ?? 0,
      }
    })
  )

  if (usuario.rol === "superadmin") {
    const { data: gerentes } = await supabase
      .from("usuarios")
      .select("*")
      .eq("rol", "gerente")
      .order("nombre_completo")

    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-semibold">Equipo</h2>
          <p className="text-sm text-muted-foreground mt-1">Vista global de todos los usuarios</p>
        </div>

        {gerentes && gerentes.length > 0 && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Gerentes ({gerentes.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {gerentes.map((g: Usuario) => (
                  <div key={g.id} className="flex items-center gap-3 rounded-lg border p-3">
                    <Avatar className="h-9 w-9">
                      <AvatarImage src={g.avatar_url ?? undefined} />
                      <AvatarFallback className="text-xs bg-primary/10 text-primary">
                        {initials(g.nombre_completo)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="text-sm font-medium">{g.nombre_completo}</p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <MapPin className="h-3 w-3" />{g.zona}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <ComercialTable comerciales={comercialesConStats} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Mi equipo</h2>
        <p className="text-sm text-muted-foreground mt-1">
          {comerciales?.length ?? 0} comerciales a cargo
        </p>
      </div>
      <ComercialTable comerciales={comercialesConStats} />
    </div>
  )
}

function ComercialTable({
  comerciales,
}: {
  comerciales: (Usuario & { totalClientes: number; ultimaActividad: string | null; alertasActivas: number })[]
}) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Users className="h-4 w-4" />
          Comerciales ({comerciales.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Comercial</TableHead>
              <TableHead>Zona</TableHead>
              <TableHead>Clientes</TableHead>
              <TableHead>Alertas activas</TableHead>
              <TableHead>Última actividad</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {comerciales.map((c) => (
              <TableRow key={c.id}>
                <TableCell>
                  <div className="flex items-center gap-2.5">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={c.avatar_url ?? undefined} />
                      <AvatarFallback className="text-xs bg-primary/10 text-primary">
                        {initials(c.nombre_completo)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="text-sm font-medium">{c.nombre_completo}</p>
                      <p className="text-xs text-muted-foreground">{c.email}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">{c.zona}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-1 text-sm font-medium">
                    <TrendingUp className="h-3.5 w-3.5 text-muted-foreground" />
                    {c.totalClientes}
                  </div>
                </TableCell>
                <TableCell>
                  {c.alertasActivas > 0 ? (
                    <Badge variant="destructive" className="text-xs">{c.alertasActivas}</Badge>
                  ) : (
                    <Badge variant="secondary" className="text-xs">0</Badge>
                  )}
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {c.ultimaActividad ? formatDate(c.ultimaActividad) : "Sin actividad"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
