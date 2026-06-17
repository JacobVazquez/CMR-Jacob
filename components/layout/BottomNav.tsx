"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, Users, KanbanSquare, ListChecks, Plus, MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";

const mainItems = [
  { href: "/", label: "Tablero", icon: LayoutDashboard },
  { href: "/clientes", label: "Clientes", icon: Users },
  { href: "/embudo", label: "Embudo", icon: KanbanSquare },
  { href: "/seguimiento", label: "Hoy", icon: ListChecks },
];

export function BottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [showMore, setShowMore] = useState(false);

  return (
    <>
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 dark:bg-gray-900/95 backdrop-blur border-t border-gray-200 dark:border-gray-800 safe-area-pb">
        <div className="flex items-center justify-around h-16 px-2">
          {mainItems.map(item => {
            const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
            return (
              <Link key={item.href} href={item.href} className={cn(
                "flex flex-col items-center gap-1 px-3 py-1 rounded-xl transition-colors min-w-[60px]",
                active ? "text-[#5fd08a]" : "text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              )}>
                <item.icon className="h-5 w-5" />
                <span className="text-[10px] font-medium">{item.label}</span>
              </Link>
            );
          })}
          {/* + Nuevo */}
          <button onClick={() => router.push("/clientes/nuevo")} className="flex flex-col items-center gap-1 px-3 py-1 min-w-[60px]">
            <div className="w-10 h-10 rounded-full bg-[#5fd08a] flex items-center justify-center -mt-4 shadow-lg">
              <Plus className="h-5 w-5 text-white" />
            </div>
            <span className="text-[10px] text-[#5fd08a] font-medium mt-0.5">Nuevo</span>
          </button>
          <button onClick={() => setShowMore(true)} className="flex flex-col items-center gap-1 px-3 py-1 text-gray-400 min-w-[60px]">
            <MoreHorizontal className="h-5 w-5" />
            <span className="text-[10px] font-medium">Más</span>
          </button>
        </div>
      </nav>
      {showMore && (
        <div className="md:hidden fixed inset-0 z-50 flex items-end" onClick={() => setShowMore(false)}>
          <div className="absolute inset-0 bg-black/40" />
          <div className="relative w-full bg-white dark:bg-gray-900 rounded-t-2xl p-6 pb-10">
            <div className="text-base font-semibold mb-4 text-gray-900 dark:text-white">Más opciones</div>
            {[
              { href: "/agenda", label: "Agenda" },
              { href: "/pagos", label: "Pagos" },
              { href: "/completados", label: "Completados" },
              { href: "/perdidos", label: "Perdidos" },
              { href: "/archivados", label: "Archivados" },
              { href: "/comparte", label: "Comparte y crece" },
              { href: "/admin", label: "Admin" },
            ].map(i => (
              <Link key={i.href} href={i.href} onClick={() => setShowMore(false)} className="block py-3 text-base text-gray-700 dark:text-gray-300 border-b border-gray-100 dark:border-gray-800 last:border-0">
                {i.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
