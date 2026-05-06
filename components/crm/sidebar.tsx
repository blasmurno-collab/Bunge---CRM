"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { Rol } from "@/lib/types"
import {
  LayoutDashboard,
  Users,
  KanbanSquare,
  Bell,
  PlusCircle,
  UserCog,
  Wheat,
} from "lucide-react"

interface SidebarProps {
  rol: Rol
}

const navItems = [
  {
    href: "/",
    label: "Dashboard",
    icon: LayoutDashboard,
    roles: ["superadmin", "gerente", "comercial"] as Rol[],
  },
  {
    href: "/pipeline",
    label: "Pipeline",
    icon: KanbanSquare,
    roles: ["superadmin", "gerente", "comercial"] as Rol[],
  },
  {
    href: "/clientes",
    label: "Clientes",
    icon: Users,
    roles: ["superadmin", "gerente", "comercial"] as Rol[],
  },
  {
    href: "/alertas",
    label: "Alertas",
    icon: Bell,
    roles: ["superadmin", "gerente", "comercial"] as Rol[],
  },
  {
    href: "/registro",
    label: "Registrar",
    icon: PlusCircle,
    roles: ["superadmin", "gerente", "comercial"] as Rol[],
  },
  {
    href: "/equipo",
    label: "Equipo",
    icon: UserCog,
    roles: ["superadmin", "gerente"] as Rol[],
  },
]

export function Sidebar({ rol }: SidebarProps) {
  const pathname = usePathname()

  const visible = navItems.filter((item) => item.roles.includes(rol))

  return (
    <aside className="flex h-full w-60 flex-col border-r border-sidebar-border bg-sidebar">
      {/* Logo */}
      <div className="flex h-16 items-center gap-2.5 border-b border-sidebar-border px-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Wheat className="h-4 w-4" />
        </div>
        <div className="leading-tight">
          <p className="text-sm font-semibold">Bunge CRM</p>
          <p className="text-xs text-muted-foreground capitalize">{rol}</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-0.5 p-3">
        {visible.map((item) => {
          const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href))
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              )}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              {item.label}
            </Link>
          )
        })}
      </nav>

      {/* Footer */}
      <div className="border-t border-sidebar-border p-3">
        <p className="px-3 text-xs text-muted-foreground">© 2025 Bunge Argentina</p>
      </div>
    </aside>
  )
}
