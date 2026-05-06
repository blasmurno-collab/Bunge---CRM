"use client"

import { useState, useRef, useCallback } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { TipoInteraccion } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import {
  Mic,
  Square,
  Loader2,
  Sparkles,
  CheckCircle2,
  AlertCircle,
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface Cliente {
  id: string
  razon_social: string
}

interface InteraccionFormProps {
  clientes: Cliente[]
  defaultClienteId?: string
  comercialId: string
}

export function InteraccionForm({ clientes, defaultClienteId, comercialId }: InteraccionFormProps) {
  const router = useRouter()
  const { toast } = useToast()
  const supabase = createClient()

  const [clienteId, setClienteId] = useState(defaultClienteId ?? "")
  const [tipo, setTipo] = useState<TipoInteraccion>("visita")
  const [notas, setNotas] = useState("")
  const [duracion, setDuracion] = useState("")
  const [loading, setLoading] = useState(false)
  const [step, setStep] = useState<"idle" | "recording" | "processing" | "done">("idle")

  // AI results
  const [resumenIa, setResumenIa] = useState("")
  const [proximaAccionIa, setProximaAccionIa] = useState("")
  const [transcript, setTranscript] = useState("")
  const [audioUrl, setAudioUrl] = useState("")

  // Recording
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const [isRecording, setIsRecording] = useState(false)
  const [recordingTime, setRecordingTime] = useState(0)
  const timerRef = useRef<NodeJS.Timeout | null>(null)

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mr = new MediaRecorder(stream, { mimeType: "audio/webm" })
      chunksRef.current = []

      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data)
      }

      mr.start(1000)
      mediaRecorderRef.current = mr
      setIsRecording(true)
      setRecordingTime(0)

      timerRef.current = setInterval(() => {
        setRecordingTime((t) => t + 1)
      }, 1000)
    } catch {
      toast({ title: "No se pudo acceder al micrófono", variant: "destructive" })
    }
  }, [toast])

  const stopRecording = useCallback(
    () =>
      new Promise<Blob>((resolve) => {
        const mr = mediaRecorderRef.current!
        mr.onstop = () => {
          const blob = new Blob(chunksRef.current, { type: "audio/webm" })
          resolve(blob)
        }
        mr.stop()
        mr.stream.getTracks().forEach((t) => t.stop())
        setIsRecording(false)
        if (timerRef.current) clearInterval(timerRef.current)
      }),
    []
  )

  const handleProcessAudio = useCallback(async () => {
    setStep("processing")
    const blob = await stopRecording()

    const formData = new FormData()
    formData.append("audio", blob, "interaccion.webm")

    try {
      const res = await fetch("/api/transcribir", { method: "POST", body: formData })
      const { transcripcion, error } = await res.json()
      if (error) throw new Error(error)

      setTranscript(transcripcion)

      // Generate AI summary
      const resIA = await fetch("/api/resumir", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ texto: transcripcion }),
      })
      const { resumen, proxima_accion } = await resIA.json()
      setResumenIa(resumen)
      setProximaAccionIa(proxima_accion)

      // Upload audio to Supabase Storage
      const filename = `interacciones/${comercialId}/${Date.now()}.webm`
      const { data: uploadData } = await supabase.storage.from("audios").upload(filename, blob, { contentType: "audio/webm" })
      if (uploadData) {
        const { data: urlData } = supabase.storage.from("audios").getPublicUrl(filename)
        setAudioUrl(urlData.publicUrl)
      }

      setStep("done")
      setTipo("audio")
    } catch (err) {
      toast({ title: "Error al procesar el audio", variant: "destructive" })
      setStep("idle")
    }
  }, [stopRecording, comercialId, supabase, toast])

  async function handleGenerateFromNotes() {
    if (!notas.trim()) return
    setLoading(true)
    try {
      const res = await fetch("/api/resumir", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ texto: notas }),
      })
      const { resumen, proxima_accion } = await res.json()
      setResumenIa(resumen)
      setProximaAccionIa(proxima_accion)
    } catch {
      toast({ title: "Error al generar resumen", variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!clienteId) {
      toast({ title: "Seleccioná un cliente", variant: "destructive" })
      return
    }

    setLoading(true)
    const { error } = await supabase.from("interacciones").insert({
      cliente_id: clienteId,
      comercial_id: comercialId,
      tipo,
      fecha: new Date().toISOString(),
      duracion_min: duracion ? parseInt(duracion) : null,
      notas_comercial: notas || null,
      transcript: transcript || null,
      resumen_ia: resumenIa || null,
      proxima_accion_ia: proximaAccionIa || null,
      audio_url: audioUrl || null,
    })

    // Update fecha_ultimo_contacto on cliente
    await supabase
      .from("clientes")
      .update({ fecha_ultimo_contacto: new Date().toISOString() })
      .eq("id", clienteId)

    setLoading(false)

    if (error) {
      toast({ title: "Error al guardar", variant: "destructive" })
      return
    }

    toast({ title: "Interacción guardada correctamente" })
    router.push(`/clientes/${clienteId}`)
    router.refresh()
  }

  const formatTime = (s: number) => `${Math.floor(s / 60).toString().padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-2xl">
      {/* Cliente */}
      <div className="space-y-2">
        <Label>Cliente *</Label>
        <Select value={clienteId} onValueChange={setClienteId}>
          <SelectTrigger>
            <SelectValue placeholder="Seleccionar cliente..." />
          </SelectTrigger>
          <SelectContent>
            {clientes.map((c) => (
              <SelectItem key={c.id} value={c.id}>{c.razon_social}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Tipo + duración */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Tipo de interacción</Label>
          <Select value={tipo} onValueChange={(v) => setTipo(v as TipoInteraccion)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(["visita", "llamada", "whatsapp", "email", "reunion", "audio"] as TipoInteraccion[]).map((t) => (
                <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Duración (minutos)</Label>
          <Input type="number" min={1} value={duracion} onChange={(e) => setDuracion(e.target.value)} placeholder="Ej: 30" />
        </div>
      </div>

      {/* Notes */}
      <div className="space-y-2">
        <Label>Notas del comercial</Label>
        <Textarea
          value={notas}
          onChange={(e) => setNotas(e.target.value)}
          placeholder="Describí brevemente la interacción..."
          className="min-h-[100px]"
        />
        {notas.trim() && (
          <Button type="button" variant="outline" size="sm" onClick={handleGenerateFromNotes} disabled={loading}>
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            Generar resumen con IA
          </Button>
        )}
      </div>

      <Separator />

      {/* Audio recording */}
      <div className="space-y-3">
        <Label>Grabación de audio (opcional)</Label>
        <div className="flex items-center gap-3">
          {step === "idle" && !isRecording && (
            <Button type="button" variant="outline" onClick={startRecording}>
              <Mic className="h-4 w-4" />
              Iniciar grabación
            </Button>
          )}
          {isRecording && (
            <>
              <div className="flex items-center gap-2 text-sm text-red-600 font-medium">
                <div className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
                Grabando {formatTime(recordingTime)}
              </div>
              <Button type="button" variant="outline" onClick={handleProcessAudio}>
                <Square className="h-4 w-4" />
                Detener y procesar
              </Button>
            </>
          )}
          {step === "processing" && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Transcribiendo y analizando con IA...
            </div>
          )}
          {step === "done" && (
            <div className="flex items-center gap-2 text-sm text-green-600">
              <CheckCircle2 className="h-4 w-4" />
              Audio procesado correctamente
            </div>
          )}
        </div>

        {transcript && (
          <Card>
            <CardContent className="p-4 space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Transcripción</p>
              <p className="text-sm">{transcript}</p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* AI results */}
      {(resumenIa || proximaAccionIa) && (
        <Card className="border-blue-100 bg-blue-50">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center gap-1.5 text-sm font-semibold text-blue-700">
              <Sparkles className="h-4 w-4" />
              Análisis de IA
            </div>
            {resumenIa && (
              <div>
                <p className="text-xs text-blue-600 font-medium mb-1">Resumen</p>
                <p className="text-sm text-blue-900">{resumenIa}</p>
              </div>
            )}
            {proximaAccionIa && (
              <div>
                <p className="text-xs text-blue-600 font-medium mb-1">Próxima acción sugerida</p>
                <p className="text-sm text-blue-900">{proximaAccionIa}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <div className="flex gap-3">
        <Button type="submit" disabled={loading || !clienteId}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Guardar interacción
        </Button>
        <Button type="button" variant="ghost" onClick={() => router.back()}>
          Cancelar
        </Button>
      </div>
    </form>
  )
}
