import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatMoney } from "@/lib/utils";
import Link from "next/link";
import { TrendingUp, TrendingDown, Users, CalendarDays, Trophy, Wallet, AlertTriangle, Clock, Target, Zap } from "lucide-react";

async function getTableroData(userId: string, rol: string) {
  const ahora = new Date();
  const inicioMes = new Date(ahora.getFullYear(), ahora.getMonth(), 1);
  const filtroBase = rol === "ADMIN" ? {} : { vendedorId: userId };

  const [
    nuevosEsteMes,
    citasEsteMes,
    ganadosEsteMes,
    pagosEsteMes,
    clientesVencidos,
    sinProximaAccion,
    pagosPendientes,
    leadsFrios,
    configNegocio,
    clientesActivos,
  ] = await Promise.all([
    prisma.cliente.count({ where: { ...filtroBase, creadoEn: { gte: inicioMes }, eliminadoEn: null } }),
    prisma.cita.count({ where: { vendedorId: rol === "ADMIN" ? undefined : userId, fechaInicio: { gte: inicioMes }, eliminadoEn: null } }),
    prisma.cliente.count({ where: { ...filtroBase, estadoCartera: "GANADO", actualizadoEn: { gte: inicioMes }, eliminadoEn: null } }),
    prisma.pago.aggregate({ where: { ...filtroBase, estatus: "PAGADO", fechaPago: { gte: inicioMes }, eliminadoEn: null }, _sum: { monto: true } }),
    prisma.cliente.findMany({ where: { ...filtroBase, estadoCartera: "ACTIVO", proximaAccionFecha: { lt: ahora }, eliminadoEn: null }, select: { id: true, nombre: true, proximaAccionFecha: true }, orderBy: { proximaAccionFecha: "asc" }, take: 5 }),
    prisma.cliente.count({ where: { ...filtroBase, estadoCartera: "ACTIVO", proximaAccion: null, eliminadoEn: null } }),
    prisma.pago.aggregate({ where: { ...filtroBase, estatus: "PENDIENTE", eliminadoEn: null }, _sum: { monto: true } }),
    prisma.cliente.count({ where: { ...filtroBase, etapa: "NUEVO", estadoCartera: "ACTIVO", primerContacto: { lt: new Date(ahora.getTime() - 86400000) }, eliminadoEn: null } }),
    prisma.configuracionNegocio.findUnique({ where: { id: "singleton" } }),
    prisma.cliente.count({ where: { ...filtroBase, estadoCartera: "ACTIVO", eliminadoEn: null } }),
  ]);

  // Últimos 6 meses
  const ultimos6 = await Promise.all(
    Array.from({ length: 6 }, (_, i) => {
      const d = new Date(ahora);
      d.setMonth(d.getMonth() - i);
      const ini = new Date(d.getFullYear(), d.getMonth(), 1);
      const fin = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59);
      return prisma.pago.aggregate({
        where: { ...filtroBase, estatus: "PAGADO", fechaPago: { gte: ini, lte: fin }, eliminadoEn: null },
        _sum: { monto: true },
      }).then(r => ({
        mes: d.toLocaleDateString("es-MX", { month: "short" }),
        ingresos: r._sum.monto ?? 0,
      }));
    })
  );

  return {
    nuevosEsteMes, citasEsteMes, ganadosEsteMes,
    ingresosEsteMes: pagosEsteMes._sum.monto ?? 0,
    clientesVencidos, sinProximaAccion, leadsFrios,
    pendientes: pagosPendientes._sum.monto ?? 0,
    meta: configNegocio?.metaMensual ?? 30,
    clientesActivos,
    ultimos6: ultimos6.reverse(),
  };
}

export default async function TableroPage() {
  const session = await auth();
  const userId = session?.user?.id ?? "";
  const rol = (session?.user as any).rol ?? "VENDEDOR";
  const data = await getTableroData(userId, rol);

  const progreso = Math.min(100, Math.round((data.ganadosEsteMes / data.meta) * 100));

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">
          Tablero <span className="text-[#5fd08a]">—</span>
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">¿Vas a cerrar el mes?</p>
      </div>

      {/* Alertas urgentes */}
      {(data.clientesVencidos.length > 0 || data.leadsFrios > 0) && (
        <div className="space-y-2">
          {data.leadsFrios > 0 && (
            <div className="flex items-center gap-3 px-4 py-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl">
              <AlertTriangle className="h-5 w-5 text-amber-500 flex-shrink-0" />
              <div>
                <span className="font-semibold text-amber-700 dark:text-amber-400">⚠️ {data.leadsFrios} lead{data.leadsFrios > 1 ? "s" : ""} frío{data.leadsFrios > 1 ? "s" : ""} por demora</span>
                <span className="text-amber-600 dark:text-amber-500 text-sm ml-1">— llevan más de 24 h sin contacto.</span>
              </div>
              <Link href="/seguimiento" className="ml-auto text-sm font-medium text-amber-600 hover:underline">Ver ahora</Link>
            </div>
          )}
          {data.clientesVencidos.length > 0 && (
            <div className="flex items-center gap-3 px-4 py-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl">
              <Clock className="h-5 w-5 text-red-500 flex-shrink-0" />
              <span className="font-semibold text-red-700 dark:text-red-400">{data.clientesVencidos.length} acción{data.clientesVencidos.length > 1 ? "es" : ""} vencida{data.clientesVencidos.length > 1 ? "s" : ""}</span>
              <Link href="/seguimiento" className="ml-auto text-sm font-medium text-red-600 hover:underline">Resolver</Link>
            </div>
          )}
        </div>
      )}

      {/* Meta del mes */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5 text-[#5fd08a]" />
            <span className="font-semibold text-gray-900 dark:text-white">Meta del mes</span>
          </div>
          <span className="text-2xl font-bold text-[#5fd08a]">{progreso}%</span>
        </div>
        <div className="h-3 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden mb-2">
          <div className="h-full bg-[#5fd08a] rounded-full transition-all duration-700" style={{ width: `${progreso}%` }} />
        </div>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          <span className="font-semibold text-gray-900 dark:text-white">{data.ganadosEsteMes}</span> clientes ganados de <span className="font-semibold">{data.meta}</span> este mes
          {data.meta - data.ganadosEsteMes > 0 && ` — faltan ${data.meta - data.ganadosEsteMes} para llegar.`}
        </p>
      </div>

      {/* Bento Grid de métricas */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Nuevos leads", value: data.nuevosEsteMes, icon: Zap, color: "text-blue-500", bg: "bg-blue-50 dark:bg-blue-900/20" },
          { label: "Citas agendadas", value: data.citasEsteMes, icon: CalendarDays, color: "text-[#5fd08a]", bg: "bg-[#5fd08a]/10" },
          { label: "Clientes ganados", value: data.ganadosEsteMes, icon: Trophy, color: "text-amber-500", bg: "bg-amber-50 dark:bg-amber-900/20" },
          { label: "Ingresos del mes", value: formatMoney(data.ingresosEsteMes), icon: Wallet, color: "text-emerald-500", bg: "bg-emerald-50 dark:bg-emerald-900/20" },
        ].map(stat => (
          <div key={stat.label} className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-5">
            <div className={`w-10 h-10 rounded-xl ${stat.bg} flex items-center justify-center mb-3`}>
              <stat.icon className={`h-5 w-5 ${stat.color}`} />
            </div>
            <div className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-1">{stat.value}</div>
            <div className="text-xs text-gray-400 dark:text-gray-500">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Gráfica últimos 6 meses */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6">
        <h2 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-[#5fd08a]" />
          Ingresos — últimos 6 meses
        </h2>
        {data.ultimos6.some(d => d.ingresos > 0) ? (
          <div className="flex items-end gap-2 h-32">
            {data.ultimos6.map((d, i) => {
              const max = Math.max(...data.ultimos6.map(x => x.ingresos), 1);
              const pct = (d.ingresos / max) * 100;
              const isLast = i === data.ultimos6.length - 1;
              return (
                <div key={i} className="flex-1 flex flex-col items-center gap-1">
                  <div className="w-full flex flex-col items-center justify-end h-24">
                    <div title={formatMoney(d.ingresos)} className={`w-full rounded-t-lg ${isLast ? "bg-[#5fd08a]" : "bg-[#5fd08a]/30 dark:bg-[#5fd08a]/20"} transition-all duration-700`} style={{ height: `${Math.max(pct, 4)}%` }} />
                  </div>
                  <span className="text-[10px] text-gray-400 capitalize">{d.mes}</span>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-gray-400 text-center py-8">Aún juntando historial — se llena solo con el tiempo.</p>
        )}
      </div>

      {/* Acciones vencidas + sin seguimiento */}
      <div className="grid md:grid-cols-2 gap-4">
        {data.clientesVencidos.length > 0 && (
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-red-100 dark:border-red-900/30 p-5">
            <h2 className="font-semibold text-red-600 dark:text-red-400 mb-3 flex items-center gap-2">
              <Clock className="h-4 w-4" /> Acciones vencidas
            </h2>
            <div className="space-y-2">
              {data.clientesVencidos.map(c => (
                <Link key={c.id} href={`/clientes/${c.id}`} className="flex items-center justify-between py-2 border-b border-gray-50 dark:border-gray-800 last:border-0 hover:bg-red-50 dark:hover:bg-red-900/10 -mx-1 px-1 rounded-lg transition-colors">
                  <span className="text-sm font-medium text-gray-900 dark:text-white hover:underline">{c.nombre}</span>
                  <span className="text-xs text-red-500">vencida</span>
                </Link>
              ))}
            </div>
          </div>
        )}
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-5">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
            <Users className="h-4 w-4 text-blue-500" /> Embudo activo
          </h2>
          <div className="space-y-2">
            <div className="flex justify-between text-sm"><span className="text-gray-500">Clientes activos</span><span className="font-semibold">{data.clientesActivos}</span></div>
            <div className="flex justify-between text-sm"><span className="text-gray-500">Sin próxima acción</span><span className={`font-semibold ${data.sinProximaAccion > 0 ? "text-amber-500" : "text-[#5fd08a]"}`}>{data.sinProximaAccion}</span></div>
            <div className="flex justify-between text-sm"><span className="text-gray-500">Cobros pendientes</span><span className="font-semibold text-amber-500">{formatMoney(data.pendientes)}</span></div>
          </div>
          <Link href="/seguimiento" className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-[#5fd08a] hover:underline">
            Ver Hoy te toca →
          </Link>
        </div>
      </div>
    </div>
  );
}
