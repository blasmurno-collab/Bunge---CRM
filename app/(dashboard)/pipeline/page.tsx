import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { PipelineBoard } from "@/components/crm/pipeline-board"

export default async function PipelinePage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const { data: usuario } = await supabase
    .from("usuarios")
    .select("rol, gerente_id")
    .eq("id", user.id)
    .single()

  if (!usuario) redirect("/login")

  let query = supabase
    .from("clientes")
    .select("*, comercial:usuarios(nombre_completo, zona)")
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

  const { data: clientes } = await query

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold">Pipeline comercial</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Arrastrar las tarjetas para cambiar la etapa del cliente
        </p>
      </div>
      <PipelineBoard clientes={clientes ?? []} />
    </div>
  )
}
