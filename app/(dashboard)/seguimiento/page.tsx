import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ClienteLink } from "@/components/ClienteLink";
import { BadgeTemperatura } from "@/components/ui/Badge";
import Link from "next/link";
import { ListChecks, AlertTriangle, Clock, CheckCircle, CalendarDays, Zap } from "lucide-react";
import { formatDate, formatMoney } from "@/lib/utils";

export default async function SeguimientoPage() {
  const session = await auth();
  const userId = session?.user?.id ?? "";
  const rol = (session?.user as any).rol;
  const filtroBase = rol === "ADMIN" ? {} : { vendedorId: userId };
  const ahora = new Date();
  const hoyInicio = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
  const hoyFin = new Date(hoyInicio.getTime() + 86400000 - 1);

  const [accionesVencidas, contactarHoy, sinAccion, leadsFrios, citasHoy, meta] = await Promise.all([
    prisma.cliente.findMany({ where: { ...filtroBase, estadoCartera: "ACTIVO", eliminadoEn: null, proximaAccionFecha: { lt: hoyInicio } }, orderBy: { temperatura: "asc" }, take: 20, select: { id: true, nombre: true, temperatura: true, proximaAccion: true, proximaAccionFecha: true, valorEstimado: true } }),
    prisma.cliente.findMany({ where: { ...filtroBase, estadoCartera: "ACTIVO", eliminadoEn: null, proximaAccionFecha: { gte: hoyInicio, lte: hoyFin } }, orderBy: [{ temperatura: "asc" }, { valorEstimado: "desc" }], take: 20, select: { id: true, nombre: true, temperatura: true, proximaAccion: true, proximaAccionFecha: true, valorEstimado: true } }),
    prisma.cliente.findMany({ where: { ...filtroBase, estadoCartera: "ACTIVO", eliminadoEn: null, proximaAccion: null }, take: 10, select: { id: true, nombre: true, temperatura: true, etapa: true } }),
    prisma.cliente.findMany({ where: { ...filtroBase, etapa: "NUEVO", estadoCartera: "ACTIVO", eliminadoEn: null, primerContacto: { lt: new Date(ahora.getTime() - 86400000) } }, take: 10, select: { id: true, nombre: true, primerContacto: true } }),
    prisma.cita.findMany({ where: { ...(rol !== "ADMIN" ? { vendedorId: userId } : {}), fechaInicio: { gte: hoyInicio, lte: hoyFin }, eliminadoEn: null }, include: { cliente: { select: { id: true, nombre: true } } }, orderBy: { fechaInicio: "asc" } }),
    prisma.configuracionNegocio.findUnique({ where: { id: "singleton" } }),
  ]);

  const inicioMes = new Date(ahora.getFullYear(), ahora.getMonth(), 1);
  const ganadosEsteMes = await prisma.cliente.count({ where: { ...filtroBase, estadoCartera: "GANADO", actualizadoEn: { gte: inicioMes }, eliminadoEn: null } });
  const metaMensual = meta?.metaMensual ?? 30;

  const horaActual = ahora.getHours();
  const saludo = horaActual < 12 ? "Buenos días" : horaActual < 19 ? "Buenas tardes" : "Buenas noches";

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
          <ListChecks className="h-7 w-7 text-amber-500" /> Hoy te toca
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">{saludo}, {session?.user?.name?.split(" ")[0]} 👋 A quién contactar hoy</p>
      </div>

      {/* Meta del día */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-5">
        <div className="flex items-center gap-3">
          <div className="flex-1 h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
            <div className="h-full bg-[#5fd08a] rounded-full" style={{ width: `${Math.min(100,(ganadosEsteMes/metaMensual)*100)}%` }} />
          </div>
          <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">{ganadosEsteMes}/{metaMensual} cierres</span>
        </div>
      </div>

      {/* Leads fríos por demora */}
      {leadsFrios.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800 rounded-2xl p-5">
          <h2 className="font-semibold text-amber-700 dark:text-amber-400 flex items-center gap-2 mb-3">
            <Zap className="h-5 w-5" /> ⚠️ Leads fríos por demora ({leadsFrios.length})
          </h2>
          <p className="text-sm text-amber-600 dark:text-amber-500 mb-3">Llegaron hace más de 24 h y aún no los has contactado. El primero que contacta, gana.</p>
          <div className="space-y-2">
            {leadsFrios.map(c => (
              <div key={c.id} className="flex items-center justify-between py-2 border-b border-amber-100 dark:border-amber-800/50 last:border-0">
                <ClienteLink id={c.id} nombre={c.nombre} />
                <span className="text-xs text-amber-500">llegó {c.primerContacto ? formatDate(c.primerContacto) : "hoy"}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Acciones vencidas */}
      {accionesVencidas.length > 0 && (
        <div className="bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800 rounded-2xl p-5">
          <h2 className="font-semibold text-red-700 dark:text-red-400 flex items-center gap-2 mb-3">
            <Clock className="h-5 w-5" /> Acciones vencidas ({accionesVencidas.length})
          </h2>
          <div className="space-y-3">
            {accionesVencidas.map(c => (
              <div key={c.id} className="flex items-start gap-3 py-2 border-b border-red-100 dark:border-red-800/50 last:border-0">
                <BadgeTemperatura temperatura={c.temperatura} />
                <div className="flex-1">
                  <ClienteLink id={c.id} nombre={c.nombre} />
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{c.proximaAccion}</p>
                  <p className="text-xs text-red-500 mt-0.5">Venció {c.proximaAccionFecha ? formatDate(c.proximaAccionFecha) : ""}</p>
                </div>
                {c.valorEstimado && <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{formatMoney(c.valorEstimado)}</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Contactar hoy */}
      {contactarHoy.length > 0 && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-5">
          <h2 className="font-semibold text-gray-900 dark:text-white flex items-center gap-2 mb-3">
            <CheckCircle className="h-5 w-5 text-[#5fd08a]" /> Para contactar hoy ({contactarHoy.length})
          </h2>
          <div className="space-y-3">
            {contactarHoy.map(c => (
              <div key={c.id} className="flex items-start gap-3 py-2 border-b border-gray-100 dark:border-gray-800 last:border-0">
                <BadgeTemperatura temperatura={c.temperatura} />
                <div className="flex-1">
                  <ClienteLink id={c.id} nombre={c.nombre} />
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{c.proximaAccion}</p>
                </div>
                {c.valorEstimado && <span className="text-sm font-medium text-emerald-600">{formatMoney(c.valorEstimado)}</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Citas de hoy */}
      {citasHoy.length > 0 && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-[#5fd08a]/20 p-5">
          <h2 className="font-semibold text-gray-900 dark:text-white flex items-center gap-2 mb-3">
            <CalendarDays className="h-5 w-5 text-[#5fd08a]" /> Citas de hoy ({citasHoy.length})
          </h2>
          <div className="space-y-2">
            {citasHoy.map(cita => (
              <div key={cita.id} className="flex items-center gap-3 py-2.5 border-b border-gray-100 dark:border-gray-800 last:border-0">
                <div className="text-center w-14">
                  <div className="text-sm font-bold text-[#5fd08a]">{new Date(cita.fechaInicio).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit", hour12: true })}</div>
                </div>
                <div className="flex-1">
                  <div className="font-medium text-gray-900 dark:text-white text-sm">{cita.titulo}</div>
                  {cita.cliente && <ClienteLink id={cita.cliente.id} nombre={cita.cliente.nombre} className="text-xs" />}
                </div>
                {cita.googleMeetUrl && (
                  <a href={cita.googleMeetUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-500 hover:underline">Abrir Meet</a>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sin próxima acción */}
      {sinAccion.length > 0 && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-amber-200 dark:border-amber-800/50 p-5">
          <h2 className="font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-2 mb-3">
            <AlertTriangle className="h-5 w-5" /> 🟠 Sin próxima acción ({sinAccion.length})
          </h2>
          <p className="text-sm text-gray-400 mb-3">Estos clientes no tienen una próxima acción asignada. Ponles una para no perderlos.</p>
          <div className="flex flex-wrap gap-2">
            {sinAccion.map(c => (
              <Link key={c.id} href={`/clientes/${c.id}`} className="px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-900/20 text-sm text-amber-700 dark:text-amber-400 hover:bg-amber-100 transition-colors">
                {c.nombre}
              </Link>
            ))}
          </div>
        </div>
      )}

      {accionesVencidas.length === 0 && contactarHoy.length === 0 && leadsFrios.length === 0 && (
        <div className="text-center py-16">
          <CheckCircle className="h-12 w-12 text-[#5fd08a] mx-auto mb-3" />
          <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-300">¡Hoy no tienes pendientes! 🎉</h3>
          <p className="text-gray-400 mt-1">Todos tus clientes están al corriente.</p>
        </div>
      )}
    </div>
  );
}
