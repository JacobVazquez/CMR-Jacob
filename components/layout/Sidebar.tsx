"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Users, KanbanSquare, CalendarDays, Wallet, ListChecks, Trophy, XCircle, Archive, Share2, ShieldCheck, UserCog, LogOut, ChevronDown, Settings } from "lucide-react";
import { cn } from "@/lib/utils";
import { signOut } from "next-auth/react";

const navItems = [
  { href: "/", label: "Tablero", icon: LayoutDashboard, accent: "text-[#5fd08a]" },
  { href: "/clientes", label: "Clientes", icon: Users, accent: "text-blue-500" },
  { href: "/embudo", label: "Embudo", icon: KanbanSquare, accent: "text-indigo-500" },
  { href: "/agenda", label: "Agenda", icon: CalendarDays, accent: "text-green-500" },
  { href: "/pagos", label: "Pagos", icon: Wallet, accent: "text-emerald-600" },
  { href: "/seguimiento", label: "Hoy te toca", icon: ListChecks, accent: "text-amber-500" },
  { href: "/completados", label: "Completados", icon: Trophy, accent: "text-green-500" },
  { href: "/perdidos", label: "Perdidos", icon: XCircle, accent: "text-gray-400" },
  { href: "/archivados", label: "Archivados", icon: Archive, accent: "text-stone-400" },
  { href: "/comparte", label: "Comparte y crece", icon: Share2, accent: "text-[#5fd08a]" },
];

const adminItems = [
  { href: "/equipo", label: "Equipo", icon: UserCog, accent: "text-cyan-500" },
  { href: "/admin", label: "Panel Admin", icon: ShieldCheck, accent: "text-[#5fd08a]" },
];

interface SidebarProps { userName?: string; userRol?: string; }

export function Sidebar({ userName, userRol }: SidebarProps) {
  const pathname = usePathname();
  const isAdmin = userRol === "ADMIN";

  return (
    <aside className="hidden md:flex flex-col w-64 h-screen fixed left-0 top-0 bg-[var(--sidebar-bg)] border-r border-[var(--sidebar-border)] z-40">
      {/* Logo */}
      <div className="p-6 border-b border-[var(--sidebar-border)]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#5fd08a] flex items-center justify-center">
            <span className="text-white font-bold text-base">C</span>
          </div>
          <div>
            <div className="font-bold text-gray-900 dark:text-white text-base leading-tight">C.L.A.V.E.</div>
            <div className="text-xs text-gray-500 dark:text-gray-400">CRM</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
        {navItems.map(item => {
          const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
          return (
            <Link key={item.href} href={item.href} className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 group",
              active ? "bg-[#5fd08a]/10 text-[#2d8055] dark:text-[#5fd08a]" : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-200"
            )}>
              <item.icon className={cn("h-5 w-5 flex-shrink-0 transition-colors", active ? item.accent : "text-gray-400 group-hover:text-gray-600 dark:group-hover:text-gray-300")} />
              <span>{item.label}</span>
            </Link>
          );
        })}

        {isAdmin && (
          <>
            <div className="pt-3 pb-1 px-3">
              <div className="text-xs font-medium text-gray-400 dark:text-gray-600 uppercase tracking-wider">Admin</div>
            </div>
            {adminItems.map(item => {
              const active = pathname.startsWith(item.href);
              return (
                <Link key={item.href} href={item.href} className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 group",
                  active ? "bg-[#5fd08a]/10 text-[#2d8055] dark:text-[#5fd08a]" : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-200"
                )}>
                  <item.icon className={cn("h-5 w-5 flex-shrink-0", active ? item.accent : "text-gray-400 group-hover:text-gray-600")} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </>
        )}
      </nav>

      {/* User footer */}
      <div className="p-4 border-t border-[var(--sidebar-border)]">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-9 h-9 rounded-full bg-[#5fd08a]/20 flex items-center justify-center text-[#2d8055] dark:text-[#5fd08a] font-semibold text-sm">
            {userName?.[0] ?? "U"}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-gray-900 dark:text-white truncate">{userName ?? "Usuario"}</div>
            <div className="text-xs text-gray-400 dark:text-gray-500">{userRol === "ADMIN" ? "Administrador" : "Vendedor"}</div>
          </div>
        </div>
        <div className="flex gap-2">
          <Link href="/perfil" className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-xs text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
            <Settings className="h-3.5 w-3.5" />
            Perfil
          </Link>
          <button onClick={() => signOut({ callbackUrl: "/login" })} className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-xs text-gray-500 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-900/20 dark:hover:text-red-400 transition-colors">
            <LogOut className="h-3.5 w-3.5" />
            Salir
          </button>
        </div>
      </div>
    </aside>
  );
}
