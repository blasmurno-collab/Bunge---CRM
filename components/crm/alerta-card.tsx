"use client"

import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { CheckCircle2, XCircle } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import Link from "next/link"

interface AlertaActionsProps {
  alertaId: string
  clienteId: string
}

export function AlertaActions({ alertaId, clienteId }: AlertaActionsProps) {
  const router = useRouter()
  const { toast } = useToast()
  const supabase = createClient()

  async function updateEstado(estado: "resuelta" | "ignorada") {
    const { error } = await supabase
      .from("alertas")
      .update({ estado })
      .eq("id", alertaId)

    if (error) {
      toast({ title: "Error al actualizar alerta", variant: "destructive" })
      return
    }
    toast({ title: estado === "resuelta" ? "Alerta resuelta" : "Alerta ignorada" })
    router.refresh()
  }

  return (
    <div className="flex items-center gap-1 shrink-0">
      <Button
        variant="ghost"
        size="sm"
        className="text-green-600 hover:text-green-700 hover:bg-green-50"
        onClick={() => updateEstado("resuelta")}
      >
        <CheckCircle2 className="h-4 w-4" />
        <span className="hidden sm:inline">Resolver</span>
      </Button>
      <Button
        variant="ghost"
        size="sm"
        className="text-muted-foreground hover:text-foreground"
        onClick={() => updateEstado("ignorada")}
      >
        <XCircle className="h-4 w-4" />
        <span className="hidden sm:inline">Ignorar</span>
      </Button>
      <Button variant="ghost" size="sm" asChild>
        <Link href={`/registro?cliente_id=${clienteId}`}>Registrar</Link>
      </Button>
    </div>
  )
}
