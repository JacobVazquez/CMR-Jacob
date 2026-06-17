import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ClienteLink } from "@/components/ClienteLink";
import { BadgeEtapa, BadgeTemperatura } from "@/components/ui/Badge";
import Link from "next/link";
import { Plus, Search, Users } from "lucide-react";
import { formatDate } from "@/lib/utils";

interface SearchParams { buscar?: string; etapa?: string; temperatura?: string; estado?: string; page?: string; }

export default async function ClientesPage({ searchParams: sp }: { searchParams: Promise<SearchParams> }) {
  const session = await auth();
  const userId = session?.user?.id ?? "";
  const rol = (session?.user as any)?.rol ?? "VENDEDOR";
  const params = await sp;
  const page = Number(params.page ?? 1);
  const limit = 25;

  const filtroBase = rol === "ADMIN" ? {} : { vendedorId: userId };
  
  // Build where clause safely
  const baseWhere = {
    ...filtroBase,
    eliminadoEn: null as null,
    estadoCartera: params.estado ?? "ACTIVO",
  } as any;
  
  if (params.buscar) {
    baseWhere.OR = [
      { nombre: { contains: params.buscar, mode: "insensitive" } },
      { correo: { contains: params.buscar, mode: "insensitive" } },
      { telefono: { contains: params.buscar } },
      { empresa: { contains: params.buscar, mode: "insensitive" } },
    ];
  }
  if (params.etapa) baseWhere.etapa = params.etapa;
  if (params.temperatura) baseWhere.temperatura = params.temperatura;

  const [clientes, total] = await Promise.all([
    prisma.cliente.findMany({
      where: baseWhere,
      include: { vendedor: { select: { nombre: true } }, etiquetas: { include: { etiqueta: true } } },
      orderBy: { actualizadoEn: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.cliente.count({ where: baseWhere }),
  ]);

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
            <Users className="h-7 w-7 text-blue-500" /> Clientes
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1 text-sm">Todas tus personas en un solo lugar</p>
        </div>
        <Link href="/clientes/nuevo" className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#5fd08a] hover:bg-[#4ab87a] text-white font-semibold rounded-xl transition-all text-sm">
          <Plus className="h-4 w-4" /> Nuevo cliente
        </Link>
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-4 flex flex-wrap gap-3">
        <form method="GET" className="flex flex-1 gap-3 flex-wrap">
          <div className="relative flex-1 min-w-48">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input name="buscar" defaultValue={params.buscar} placeholder="Buscar..." className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#5fd08a]/40 focus:border-[#5fd08a]" />
          </div>
          <select name="etapa" defaultValue={params.etapa} className="px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm">
            <option value="">Todas las etapas</option>
            <option value="NUEVO">Nuevo</option>
            <option value="CONTACTADO">Contactado</option>
            <option value="CITA_AGENDADA">Cita agendada</option>
            <option value="PROPUESTA_ENVIADA">Propuesta enviada</option>
          </select>
          <select name="temperatura" defaultValue={params.temperatura} className="px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm">
            <option value="">Toda temperatura</option>
            <option value="CALIENTE">🔥 Caliente</option>
            <option value="TIBIO">🟡 Tibio</option>
            <option value="FRIO">🔵 Frío</option>
          </select>
          <button type="submit" className="px-4 py-2.5 bg-[#5fd08a] hover:bg-[#4ab87a] text-white text-sm font-medium rounded-xl">Filtrar</button>
        </form>
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800">
          <span className="text-sm text-gray-500">Mostrando {Math.min((page-1)*limit+1, total)}–{Math.min(page*limit,total)} de {total} clientes</span>
        </div>
        {clientes.length === 0 ? (
          <div className="text-center py-16">
            <Users className="h-10 w-10 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
            <p className="text-gray-500 font-medium">No se encontraron clientes</p>
            <Link href="/clientes/nuevo" className="inline-flex items-center gap-2 mt-4 px-4 py-2 bg-[#5fd08a] text-white rounded-xl text-sm font-medium hover:bg-[#4ab87a]"><Plus className="h-4 w-4" /> Agregar cliente</Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-800/50 text-xs uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="px-5 py-3 text-left font-semibold">Nombre</th>
                  <th className="px-4 py-3 text-left font-semibold hidden md:table-cell">Empresa</th>
                  <th className="px-4 py-3 text-left font-semibold hidden sm:table-cell">Etapa</th>
                  <th className="px-4 py-3 text-left font-semibold">Temp.</th>
                  <th className="px-4 py-3 text-left font-semibold hidden lg:table-cell">Próxima acción</th>
                  <th className="px-4 py-3 text-left font-semibold hidden lg:table-cell">Actualizado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                {clientes.map(c => (
                  <tr key={c.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                    <td className="px-5 py-3.5">
                      <ClienteLink id={c.id} nombre={c.nombre} />
                      <div className="text-xs text-gray-400 mt-0.5">{c.telefono}</div>
                    </td>
                    <td className="px-4 py-3.5 hidden md:table-cell text-gray-600 dark:text-gray-400">{c.empresa ?? "—"}</td>
                    <td className="px-4 py-3.5 hidden sm:table-cell"><BadgeEtapa etapa={c.etapa} /></td>
                    <td className="px-4 py-3.5"><BadgeTemperatura temperatura={c.temperatura} /></td>
                    <td className="px-4 py-3.5 hidden lg:table-cell">
                      {c.proximaAccion ? (
                        <div>
                          <div className="text-gray-700 dark:text-gray-300 text-xs truncate max-w-[180px]">{c.proximaAccion}</div>
                          {c.proximaAccionFecha && (
                            <div className={`text-xs mt-0.5 ${new Date(c.proximaAccionFecha) < new Date() ? "text-red-500 font-medium" : "text-gray-400"}`}>
                              {formatDate(c.proximaAccionFecha)}
                            </div>
                          )}
                        </div>
                      ) : <span className="text-amber-500 text-xs">🟠 Sin acción</span>}
                    </td>
                    <td className="px-4 py-3.5 hidden lg:table-cell text-gray-400 text-xs">{formatDate(c.actualizadoEn)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          {page > 1 && <Link href={`?page=${page-1}`} className="px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700 text-sm hover:bg-gray-50 dark:hover:bg-gray-800">← Anterior</Link>}
          <span className="text-sm text-gray-500">Página {page} de {totalPages}</span>
          {page < totalPages && <Link href={`?page=${page+1}`} className="px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700 text-sm hover:bg-gray-50 dark:hover:bg-gray-800">Siguiente →</Link>}
        </div>
      )}
    </div>
  );
}
