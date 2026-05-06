import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { EtapaPipeline, ETAPAS_PIPELINE } from "./types"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: string | null | undefined): string {
  if (!date) return "—"
  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(date))
}

export function formatDateTime(date: string | null | undefined): string {
  if (!date) return "—"
  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date))
}

export function formatCurrency(amount: number | null | undefined): string {
  if (amount == null) return "—"
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
  }).format(amount)
}

export function diasSinContacto(fechaUltimoContacto: string | null): number {
  if (!fechaUltimoContacto) return 999
  const diff = Date.now() - new Date(fechaUltimoContacto).getTime()
  return Math.floor(diff / (1000 * 60 * 60 * 24))
}

export function getEtapaLabel(etapa: EtapaPipeline): string {
  return ETAPAS_PIPELINE[etapa]?.label ?? etapa
}

export function getEtapaColor(etapa: EtapaPipeline): string {
  return ETAPAS_PIPELINE[etapa]?.color ?? "#6b7280"
}

export function scoreColor(score: number): string {
  if (score >= 75) return "text-green-600"
  if (score >= 50) return "text-amber-600"
  if (score >= 25) return "text-orange-600"
  return "text-red-600"
}

export function initials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase()
}
