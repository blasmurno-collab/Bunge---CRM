import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { Sidebar } from "@/components/crm/sidebar"
import { Header } from "@/components/crm/header"
import { Toaster } from "@/components/ui/toaster"
import { Usuario } from "@/lib/types"

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect("/login")

  const { data: usuario } = await supabase
    .from("usuarios")
    .select("*")
    .eq("id", user.id)
    .single()

  if (!usuario) redirect("/login")

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar rol={usuario.rol} />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header usuario={usuario as Usuario} />
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
      <Toaster />
    </div>
  )
}
