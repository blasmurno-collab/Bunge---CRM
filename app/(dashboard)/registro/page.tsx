import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { InteraccionForm } from "@/components/crm/interaccion-form"

export default async function RegistroPage({
  searchParams,
}: {
  searchParams: Promise<{ cliente_id?: string }>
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

  let clientesQuery = supabase
    .from("clientes")
    .select("id, razon_social")
    .order("razon_social")

  if (usuario.rol === "comercial") {
    clientesQuery = clientesQuery.eq("comercial_id", user.id) as typeof clientesQuery
  } else if (usuario.rol === "gerente") {
    const { data: comerciales } = await supabase
      .from("usuarios")
      .select("id")
      .eq("gerente_id", user.id)
    const ids = [user.id, ...(comerciales?.map((c) => c.id) ?? [])]
    clientesQuery = clientesQuery.in("comercial_id", ids) as typeof clientesQuery
  }

  const { data: clientes } = await clientesQuery

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Registrar interacción</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Escribí notas o grabá un audio — la IA resumirá y sugerirá la próxima acción
        </p>
      </div>
      <InteraccionForm
        clientes={clientes ?? []}
        defaultClienteId={params.cliente_id}
        comercialId={user.id}
      />
    </div>
  )
}
