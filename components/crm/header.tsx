"use client"

import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Usuario } from "@/lib/types"
import { initials } from "@/lib/utils"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { LogOut, Bell } from "lucide-react"
import Link from "next/link"

interface HeaderProps {
  usuario: Usuario
  title?: string
}

export function Header({ usuario, title }: HeaderProps) {
  const router = useRouter()

  async function handleLogout() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push("/login")
  }

  return (
    <header className="flex h-16 items-center justify-between border-b bg-white px-6">
      <h1 className="text-base font-semibold text-foreground">{title ?? "Bunge CRM"}</h1>

      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/alertas">
            <Bell className="h-4 w-4" />
          </Link>
        </Button>

        <div className="flex items-center gap-2.5">
          <Avatar className="h-8 w-8">
            <AvatarImage src={usuario.avatar_url ?? undefined} />
            <AvatarFallback className="text-xs bg-primary/10 text-primary">
              {initials(usuario.nombre_completo)}
            </AvatarFallback>
          </Avatar>
          <div className="hidden sm:block leading-tight">
            <p className="text-sm font-medium leading-none">{usuario.nombre_completo}</p>
            <p className="text-xs text-muted-foreground">{usuario.zona}</p>
          </div>
        </div>

        <Button variant="ghost" size="icon" onClick={handleLogout}>
          <LogOut className="h-4 w-4" />
        </Button>
      </div>
    </header>
  )
}
