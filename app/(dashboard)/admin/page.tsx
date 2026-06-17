import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { ShieldCheck, Users, Download, Trash2, Settings, BarChart3 } from "lucide-react";
import { formatDate } from "@/lib/utils";

export default async function AdminPage() {
  const session = await auth();
  const rol = (session?.user as any).rol;
  if (rol !== "ADMIN") redirect("/");

  const [usuarios, configNegocio, auditoria] = await Promise.all([
    prisma.usuario.findMany({ orderBy: { creadoEn: "asc" } }),
    prisma.configuracionNegocio.findUnique({ where: { id: "singleton" } }),
    prisma.registroAuditoria.findMany({ orderBy: { creadoEn: "desc" }, take: 20 }),
  ]);

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
          <ShieldCheck className="h-7 w-7 text-[#5fd08a]" /> Panel Admin
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">Tu equipo, tus datos, tu negocio</p>
      </div>

      {/* Accesos rápidos */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Usuarios", icon: Users, href: "#usuarios", bg: "bg-blue-50 dark:bg-blue-900/20", color: "text-blue-500" },
          { label: "Exportar datos", icon: Download, href: "/api/admin/exportar", bg: "bg-emerald-50 dark:bg-emerald-900/20", color: "text-emerald-500" },
          { label: "Papelera", icon: Trash2, href: "#papelera", bg: "bg-red-50 dark:bg-red-900/20", color: "text-red-400" },
          { label: "Configuración", icon: Settings, href: "#config", bg: "bg-[#5fd08a]/10", color: "text-[#5fd08a]" },
        ].map(item => (
          <a key={item.label} href={item.href} className={`${item.bg} rounded-2xl p-5 flex flex-col items-center gap-2 hover:opacity-90 transition-opacity`}>
            <item.icon className={`h-8 w-8 ${item.color}`} />
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{item.label}</span>
          </a>
        ))}
      </div>

      {/* Usuarios */}
      <div id="usuarios" className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-900 dark:text-white flex items-center gap-2"><Users className="h-5 w-5 text-blue-500" /> Usuarios del equipo</h2>
          <Link href="/equipo" className="text-sm text-[#5fd08a] hover:underline">Ver detalle →</Link>
        </div>
        <div className="space-y-2">
          {usuarios.map(u => (
            <div key={u.id} className="flex items-center gap-4 p-3 rounded-xl bg-gray-50 dark:bg-gray-800/50">
              <div className="w-9 h-9 rounded-full bg-[#5fd08a]/20 flex items-center justify-center text-[#2d8055] font-semibold text-sm">{u.nombre[0]}</div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-gray-900 dark:text-white">{u.nombre}</div>
                <div className="text-xs text-gray-400">{u.correo}</div>
              </div>
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${u.rol === "ADMIN" ? "bg-[#5fd08a]/15 text-[#2d8055]" : "bg-blue-100 text-blue-600"}`}>{u.rol}</span>
              <span className={`text-xs ${u.activo ? "text-[#5fd08a]" : "text-gray-400"}`}>{u.activo ? "Activo" : "Inactivo"}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Actividad reciente */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6">
        <h2 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2"><BarChart3 className="h-5 w-5 text-indigo-400" /> Actividad reciente del equipo</h2>
        {auditoria.length === 0 ? (
          <p className="text-sm text-gray-400">Sin actividad registrada.</p>
        ) : (
          <div className="space-y-2">
            {auditoria.map(a => (
              <div key={a.id} className="flex items-start gap-3 py-2 border-b border-gray-50 dark:border-gray-800 last:border-0">
                <div className="w-2 h-2 rounded-full bg-[#5fd08a] mt-2 flex-shrink-0" />
                <div className="flex-1">
                  <span className="text-sm text-gray-700 dark:text-gray-300">{a.descripcion}</span>
                  <div className="text-xs text-gray-400 mt-0.5">{a.usuarioNombre ?? "Sistema"} · {formatDate(a.creadoEn)}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Configuración del negocio */}
      <div id="config" className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6">
        <h2 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2"><Settings className="h-5 w-5 text-[#5fd08a]" /> Configuración del negocio</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
          {[
            ["Nombre", configNegocio?.nombre],
            ["Color de marca", configNegocio?.colorMarca],
            ["Moneda", configNegocio?.moneda],
            ["Huso horario", configNegocio?.husoHorario],
            ["Meta mensual", `${configNegocio?.metaMensual} clientes`],
            ["Duración de cita", `${configNegocio?.duracionCita} minutos`],
          ].map(([label, val]) => (
            <div key={label as string} className="p-3 bg-gray-50 dark:bg-gray-800/50 rounded-xl">
              <div className="text-xs text-gray-400 mb-0.5">{label as string}</div>
              <div className="font-medium text-gray-700 dark:text-gray-300">{val as string ?? "—"}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
