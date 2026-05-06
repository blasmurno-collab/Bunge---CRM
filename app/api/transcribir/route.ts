import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "No autorizado" }, { status: 401 })

  try {
    const formData = await req.formData()
    const audio = formData.get("audio") as Blob | null
    if (!audio) return NextResponse.json({ error: "No se recibió audio" }, { status: 400 })

    const openaiFormData = new FormData()
    openaiFormData.append("file", audio, "audio.webm")
    openaiFormData.append("model", "whisper-1")
    openaiFormData.append("language", "es")

    const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: openaiFormData,
    })

    if (!res.ok) {
      const err = await res.text()
      return NextResponse.json({ error: `Error Whisper: ${err}` }, { status: 500 })
    }

    const data = await res.json()
    return NextResponse.json({ transcripcion: data.text })
  } catch (error) {
    return NextResponse.json({ error: "Error interno al transcribir" }, { status: 500 })
  }
}
