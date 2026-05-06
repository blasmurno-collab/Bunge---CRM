import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import Anthropic from "@anthropic-ai/sdk"

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 })

  const { texto } = await req.json()
  if (!texto?.trim()) return NextResponse.json({ error: "Sin texto" }, { status: 400 })

  try {
    const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 1024,
      system: `Sos un asistente comercial para Bunge Argentina, empresa agroexportadora.
Tu tarea es analizar notas o transcripciones de interacciones entre comerciales y productores/clientes.
Respondé SIEMPRE con un JSON válido con exactamente estas dos claves:
- "resumen": string con 3-4 líneas resumiendo los puntos clave de la interacción
- "proxima_accion": string con una acción concreta y específica que el comercial debe hacer como seguimiento

Sé directo, práctico y orientado a resultados comerciales. Usá lenguaje informal y claro.`,
      messages: [
        {
          role: "user",
          content: `Analizá esta interacción y generá el JSON:\n\n${texto}`,
        },
      ],
    })

    const content = message.content[0]
    if (content.type !== "text") throw new Error("Respuesta inesperada")

    // Extract JSON from response (may be wrapped in markdown)
    const jsonMatch = content.text.match(/\{[\s\S]*\}/)
    if (!jsonMatch) throw new Error("No se encontró JSON en la respuesta")

    const parsed = JSON.parse(jsonMatch[0])

    return NextResponse.json({
      resumen: parsed.resumen ?? "",
      proxima_accion: parsed.proxima_accion ?? "",
    })
  } catch (error) {
    console.error("Error Anthropic:", error)
    return NextResponse.json({ error: "Error al generar resumen" }, { status: 500 })
  }
}
