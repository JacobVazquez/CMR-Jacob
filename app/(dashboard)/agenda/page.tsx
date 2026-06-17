import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ClienteLink } from "@/components/ClienteLink";
import { CalendarDays } from "lucide-react";
import { formatMoney } from "@/lib/utils";

export default async function AgendaPage() {
  const session = await auth();
  const userId = session?.user?.id ?? "";
  const rol = (session?.user as any).rol;
  const ahora = new Date();
  const inicioMes = new Date(ahora.getFullYear(), ahora.getMonth(), 1);
  const finMes = new Date(ahora.getFullYear(), ahora.getMonth() + 1, 0, 23, 59, 59);

  const citas = await prisma.cita.findMany({
    where: {
      ...(rol !== "ADMIN" ? { vendedorId: userId } : {}),
      fechaInicio: { gte: inicioMes, lte: finMes },
      eliminadoEn: null,
    },
    include: { cliente: { select: { id: true, nombre: true } }, vendedor: { select: { nombre: true } } },
    orderBy: { fechaInicio: "asc" },
  });

  // Group by day
  const citasPorDia: Record<string, typeof citas> = {};
  citas.forEach(c => {
    const dia = c.fechaInicio.toISOString().slice(0, 10);
    if (!citasPorDia[dia]) citasPorDia[dia] = [];
    citasPorDia[dia].push(c);
  });

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
          <CalendarDays className="h-7 w-7 text-[#5fd08a]" /> Agenda
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1 text-sm">Tus citas, organizadas solas</p>
      </div>

      {citas.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800">
          <CalendarDays className="h-12 w-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
          <h3 className="text-lg font-semibold text-gray-500 dark:text-gray-400">No tienes citas este mes</h3>
          <p className="text-sm text-gray-400 mt-1">Las citas agendadas desde la landing o el embudo aparecerán aquí.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {Object.entries(citasPorDia).map(([dia, citas]) => {
            const fecha = new Date(dia + "T12:00:00");
            const esHoy = fecha.toDateString() === ahora.toDateString();
            return (
              <div key={dia} className={`bg-white dark:bg-gray-900 rounded-2xl border ${esHoy ? "border-[#5fd08a]" : "border-gray-100 dark:border-gray-800"} p-5`}>
                <h2 className={`font-semibold mb-3 ${esHoy ? "text-[#5fd08a]" : "text-gray-700 dark:text-gray-300"}`}>
                  {esHoy ? "🔵 HOY — " : ""}
                  {fecha.toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long" })}
                </h2>
                <div className="space-y-3">
                  {citas.map(cita => (
                    <div key={cita.id} className="flex items-center gap-4 p-3 rounded-xl bg-gray-50 dark:bg-gray-800/50">
                      <div className="text-center w-16 flex-shrink-0">
                        <div className="text-sm font-bold text-[#5fd08a]">
                          {cita.fechaInicio.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit", hour12: true })}
                        </div>
                        <div className="text-xs text-gray-400">
                          {cita.fechaFin.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit", hour12: true })}
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-gray-900 dark:text-white text-sm truncate">{cita.titulo}</div>
                        {cita.cliente && (
                          <ClienteLink id={cita.cliente.id} nombre={cita.cliente.nombre} className="text-xs" />
                        )}
                        {rol === "ADMIN" && cita.vendedor && (
                          <div className="text-xs text-gray-400">Con {cita.vendedor.nombre}</div>
                        )}
                      </div>
                      {cita.googleMeetUrl && (
                        <a href={cita.googleMeetUrl} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 bg-blue-500 hover:bg-blue-600 text-white text-xs font-medium rounded-lg transition-colors flex-shrink-0">
                          Abrir Meet
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
