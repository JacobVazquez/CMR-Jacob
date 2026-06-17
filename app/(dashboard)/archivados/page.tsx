import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ClienteLink } from "@/components/ClienteLink";
import Link from "next/link";
import { Archive } from "lucide-react";
import { formatDate } from "@/lib/utils";

export default async function ArchivadosPage() {
  const session = await auth();
  const userId = session?.user?.id ?? "";
  const rol = (session?.user as any).rol;
  const filtroBase = rol === "ADMIN" ? {} : { vendedorId: userId };

  const clientes = await prisma.cliente.findMany({
    where: { ...filtroBase, estadoCartera: "ARCHIVADO", eliminadoEn: null },
    orderBy: { actualizadoEn: "desc" },
  });

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
          <Archive className="h-7 w-7 text-stone-400" /> Archivados
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">Guardados sin perder nada</p>
      </div>

      {clientes.length === 0 ? (
        <div className="text-center py-16">
          <Archive className="h-10 w-10 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-400">No hay nada archivado</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-800/50 text-xs uppercase tracking-wider text-gray-500">
              <tr>
                <th className="px-5 py-3 text-left">Cliente</th>
                <th className="px-4 py-3 text-left hidden md:table-cell">Etapa anterior</th>
                <th className="px-4 py-3 text-left hidden md:table-cell">Archivado</th>
                <th className="px-4 py-3 text-left">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
              {clientes.map(c => (
                <tr key={c.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                  <td className="px-5 py-3.5"><ClienteLink id={c.id} nombre={c.nombre} /></td>
                  <td className="px-4 py-3.5 hidden md:table-cell text-gray-400 text-xs">{c.etapaAnterior ?? c.etapa}</td>
                  <td className="px-4 py-3.5 hidden md:table-cell text-gray-400 text-xs">{formatDate(c.actualizadoEn)}</td>
                  <td className="px-4 py-3.5">
                    <Link href={`/clientes/${c.id}`} className="text-xs text-[#5fd08a] hover:underline">Restaurar</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
