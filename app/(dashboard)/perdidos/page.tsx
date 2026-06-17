import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ClienteLink } from "@/components/ClienteLink";
import Link from "next/link";
import { XCircle } from "lucide-react";
import { formatDate } from "@/lib/utils";

export default async function PerdidosPage() {
  const session = await auth();
  const userId = session?.user?.id ?? "";
  const rol = (session?.user as any).rol;
  const filtroBase = rol === "ADMIN" ? {} : { vendedorId: userId };

  const clientes = await prisma.cliente.findMany({
    where: { ...filtroBase, estadoCartera: "PERDIDO", eliminadoEn: null },
    orderBy: { actualizadoEn: "desc" },
  });

  const motivosCont: Record<string, number> = {};
  clientes.forEach(c => { if (c.motivoPerdida) motivosCont[c.motivoPerdida] = (motivosCont[c.motivoPerdida] ?? 0) + 1; });
  const motivos = Object.entries(motivosCont).sort((a, b) => b[1] - a[1]);

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
          <XCircle className="h-7 w-7 text-gray-400" /> Perdidos
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">Aprende por qué y reactiva</p>
      </div>

      {motivos.length > 0 && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-5">
          <h2 className="font-semibold text-gray-700 dark:text-gray-300 mb-3 text-sm">¿Por qué perdemos ventas?</h2>
          <div className="space-y-2">
            {motivos.map(([motivo, count]) => (
              <div key={motivo} className="flex items-center gap-3">
                <div className="flex-1 h-6 bg-gray-100 dark:bg-gray-800 rounded-lg overflow-hidden">
                  <div className="h-full bg-gray-300 dark:bg-gray-600 rounded-lg" style={{ width: `${(count / clientes.length) * 100}%` }} />
                </div>
                <span className="text-sm text-gray-600 dark:text-gray-400 w-48 truncate">{motivo}</span>
                <span className="text-sm font-bold text-gray-700 dark:text-gray-300 w-6">{count}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {clientes.length === 0 ? (
        <div className="text-center py-16">
          <XCircle className="h-10 w-10 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-400">No hay clientes perdidos</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-800/50 text-xs uppercase tracking-wider text-gray-500">
              <tr>
                <th className="px-5 py-3 text-left">Cliente</th>
                <th className="px-4 py-3 text-left hidden md:table-cell">Motivo</th>
                <th className="px-4 py-3 text-left hidden md:table-cell">Fecha</th>
                <th className="px-4 py-3 text-left">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
              {clientes.map(c => (
                <tr key={c.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                  <td className="px-5 py-3.5"><ClienteLink id={c.id} nombre={c.nombre} /></td>
                  <td className="px-4 py-3.5 hidden md:table-cell text-gray-500 text-xs">{c.motivoPerdida ?? "—"}</td>
                  <td className="px-4 py-3.5 hidden md:table-cell text-gray-400 text-xs">{formatDate(c.actualizadoEn)}</td>
                  <td className="px-4 py-3.5">
                    <Link href={`/clientes/${c.id}`} className="text-xs text-[#5fd08a] hover:underline">Reactivar</Link>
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
