import { NextRequest, NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/server"

// Called by a cron job or Supabase Edge Function to generate automatic alerts
export async function POST(req: NextRequest) {
  // Simple bearer token for cron protection
  const auth = req.headers.get("authorization")
  if (auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  }

  const supabase = await createServiceClient()

  const now = new Date()
  let creadas = 0

  // Fetch all active clients (non-inactive)
  const { data: clientes } = await supabase
    .from("clientes")
    .select("id, razon_social, comercial_id, etapa_pipeline, fecha_ultimo_contacto")
    .neq("etapa_pipeline", "inactivo")

  if (!clientes) return NextResponse.json({ creadas: 0 })

  for (const cliente of clientes) {
    // Check existing active alerts to avoid duplicates
    const { data: existentes } = await supabase
      .from("alertas")
      .select("tipo")
      .eq("cliente_id", cliente.id)
      .eq("estado", "activa")

    const tiposExistentes = new Set(existentes?.map((a) => a.tipo) ?? [])

    const diasSinContacto = cliente.fecha_ultimo_contacto
      ? Math.floor((now.getTime() - new Date(cliente.fecha_ultimo_contacto).getTime()) / (1000 * 60 * 60 * 24))
      : 999

    // Rule: 14 days without contact → urgent
    if (diasSinContacto >= 14 && !tiposExistentes.has("sin_contacto")) {
      await supabase.from("alertas").insert({
        cliente_id: cliente.id,
        comercial_id: cliente.comercial_id,
        tipo: "sin_contacto",
        titulo: `Sin contacto hace ${diasSinContacto} días`,
        descripcion: `${cliente.razon_social} no tuvo interacciones en los últimos ${diasSinContacto} días.`,
        prioridad: "urgente",
        estado: "activa",
        vencimiento: null,
      })
      creadas++
    }
    // Rule: 7-13 days without contact → medium
    else if (diasSinContacto >= 7 && diasSinContacto < 14 && !tiposExistentes.has("sin_contacto")) {
      await supabase.from("alertas").insert({
        cliente_id: cliente.id,
        comercial_id: cliente.comercial_id,
        tipo: "sin_contacto",
        titulo: `Sin contacto hace ${diasSinContacto} días`,
        descripcion: `${cliente.razon_social} lleva ${diasSinContacto} días sin interacción.`,
        prioridad: "media",
        estado: "activa",
        vencimiento: null,
      })
      creadas++
    }

    // Rule: proposal > 7 days without response
    if (cliente.etapa_pipeline === "propuesta_enviada" && !tiposExistentes.has("propuesta_vencida")) {
      if (diasSinContacto >= 7) {
        await supabase.from("alertas").insert({
          cliente_id: cliente.id,
          comercial_id: cliente.comercial_id,
          tipo: "propuesta_vencida",
          titulo: "Propuesta sin respuesta",
          descripcion: `La propuesta enviada a ${cliente.razon_social} lleva más de 7 días sin respuesta.`,
          prioridad: "alta",
          estado: "activa",
          vencimiento: null,
        })
        creadas++
      }
    }

    // Rule: en_riesgo → riesgo alert
    if (cliente.etapa_pipeline === "en_riesgo" && !tiposExistentes.has("riesgo")) {
      await supabase.from("alertas").insert({
        cliente_id: cliente.id,
        comercial_id: cliente.comercial_id,
        tipo: "riesgo",
        titulo: "Cliente en riesgo",
        descripcion: `${cliente.razon_social} está marcado como cliente en riesgo. Requiere atención inmediata.`,
        prioridad: "urgente",
        estado: "activa",
        vencimiento: null,
      })
      creadas++
    }
  }

  return NextResponse.json({ creadas, procesados: clientes.length })
}
