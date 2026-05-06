"use client"

import { useState, useCallback } from "react"
import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd"
import { createClient } from "@/lib/supabase/client"
import { Cliente, EtapaPipeline, ETAPAS_PIPELINE } from "@/lib/types"
import { diasSinContacto, formatDate } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { MapPin, Clock, Wheat, AlertTriangle } from "lucide-react"
import Link from "next/link"
import { useToast } from "@/hooks/use-toast"

const ETAPAS_ORDEN: EtapaPipeline[] = [
  "prospecto",
  "primer_contacto",
  "relevamiento",
  "propuesta_enviada",
  "negociacion",
  "contrato_firmado",
  "cliente_activo",
  "en_riesgo",
]

interface PipelineBoardProps {
  clientes: Cliente[]
}

function ClienteCard({ cliente, index }: { cliente: Cliente; index: number }) {
  const dias = diasSinContacto(cliente.fecha_ultimo_contacto)
  const sinContacto = dias > 7

  return (
    <Draggable draggableId={cliente.id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          className={`rounded-lg border bg-white p-3 shadow-sm transition-shadow ${
            snapshot.isDragging ? "shadow-md ring-1 ring-primary/20" : "hover:shadow"
          }`}
        >
          <Link href={`/clientes/${cliente.id}`} className="block">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-medium leading-tight line-clamp-2">{cliente.razon_social}</p>
              {sinContacto && (
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-500 mt-0.5" />
              )}
            </div>

            <div className="mt-2 flex flex-wrap gap-1">
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <MapPin className="h-3 w-3" />
                {cliente.provincia}
              </div>
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Wheat className="h-3 w-3" />
                {cliente.hectareas_totales?.toLocaleString("es-AR")} ha
              </div>
            </div>

            <div className="mt-2 flex items-center justify-between">
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Clock className="h-3 w-3" />
                {cliente.fecha_ultimo_contacto ? `${dias}d` : "Sin contacto"}
              </div>
              <div
                className="flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white"
                style={{ backgroundColor: cliente.score_prioridad >= 75 ? "#16a34a" : cliente.score_prioridad >= 50 ? "#f59e0b" : "#ef4444" }}
              >
                {cliente.score_prioridad}
              </div>
            </div>
          </Link>
        </div>
      )}
    </Draggable>
  )
}

export function PipelineBoard({ clientes: initialClientes }: PipelineBoardProps) {
  const [clientes, setClientes] = useState(initialClientes)
  const { toast } = useToast()
  const supabase = createClient()

  const groupedClientes = ETAPAS_ORDEN.reduce<Record<EtapaPipeline, Cliente[]>>(
    (acc, etapa) => {
      acc[etapa] = clientes.filter((c) => c.etapa_pipeline === etapa)
      return acc
    },
    {} as Record<EtapaPipeline, Cliente[]>
  )

  const onDragEnd = useCallback(
    async (result: DropResult) => {
      if (!result.destination) return

      const clienteId = result.draggableId
      const nuevaEtapa = result.destination.droppableId as EtapaPipeline

      if (result.source.droppableId === nuevaEtapa) return

      // Optimistic update
      setClientes((prev) =>
        prev.map((c) => (c.id === clienteId ? { ...c, etapa_pipeline: nuevaEtapa } : c))
      )

      const { error } = await supabase
        .from("clientes")
        .update({ etapa_pipeline: nuevaEtapa, updated_at: new Date().toISOString() })
        .eq("id", clienteId)

      if (error) {
        // Rollback
        setClientes(initialClientes)
        toast({ title: "Error al actualizar etapa", variant: "destructive" })
      } else {
        toast({ title: "Etapa actualizada" })
      }
    },
    [supabase, toast, initialClientes]
  )

  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <div className="flex gap-4 overflow-x-auto pb-4">
        {ETAPAS_ORDEN.map((etapa) => {
          const config = ETAPAS_PIPELINE[etapa]
          const items = groupedClientes[etapa] ?? []
          return (
            <div key={etapa} className="flex w-64 shrink-0 flex-col">
              {/* Column header */}
              <div className="mb-2 flex items-center justify-between rounded-lg px-2 py-1.5" style={{ backgroundColor: config.bgColor }}>
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full" style={{ backgroundColor: config.color }} />
                  <span className="text-xs font-semibold" style={{ color: config.color }}>
                    {config.label}
                  </span>
                </div>
                <Badge variant="secondary" className="text-xs px-1.5 py-0">
                  {items.length}
                </Badge>
              </div>

              {/* Droppable zone */}
              <Droppable droppableId={etapa}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={`flex flex-1 flex-col gap-2 rounded-lg p-1.5 transition-colors min-h-[120px] ${
                      snapshot.isDraggingOver ? "bg-primary/5" : "bg-muted/30"
                    }`}
                  >
                    {items.map((cliente, index) => (
                      <ClienteCard key={cliente.id} cliente={cliente} index={index} />
                    ))}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            </div>
          )
        })}
      </div>
    </DragDropContext>
  )
}
