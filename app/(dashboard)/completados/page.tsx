import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ClienteLink } from "@/components/ClienteLink";
import Link from "next/link";
import { Trophy, RotateCcw } from "lucide-react";
import { formatDate, formatMoney } from "@/lib/utils";

export default async function CompletadosPage() {
  const session = await auth();
  const userId = session?.user?.id ?? "";
  const rol = (session?.user as any).rol;
  const filtroBase = rol === "ADMIN" ? {} : { vendedorId: userId };

  const clientes = await prisma.cliente.findMany({
    where: { ...filtroBase, estadoCartera: "GANADO", eliminadoEn: null },
    include: { pagos: { where: { eliminadoEn: null } } },
    orderBy: { actualizadoEn: "desc" },
  });

  const totalGanado = clientes.reduce((sum, c) => sum + c.pagos.filter(p => p.estatus === "PAGADO").reduce((s, p) => s + p.monto, 0), 0);

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
          <Trophy className="h-7 w-7 text-amber-500" /> Completados
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">Tu muro de victorias 🏆</p>
      </div>

      {clientes.length > 0 && (
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-5">
            <div className="text-3xl font-bold text-[#5fd08a] mb-1">{clientes.length}</div>
            <div className="text-sm text-gray-400">Clientes ganados</div>
          </div>
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-5">
            <div className="text-3xl font-bold text-emerald-500 mb-1">{formatMoney(totalGanado)}</div>
            <div className="text-sm text-gray-400">Total cobrado</div>
          </div>
        </div>
      )}

      {clientes.length === 0 ? (
        <div className="text-center py-20">
          <Trophy className="h-12 w-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
          <h3 className="text-lg font-semibold text-gray-500 dark:text-gray-400">Aún no tienes clientes completados</h3>
          <p className="text-sm text-gray-400 mt-1">Cierra tu primera venta y aparecerá aquí 🎉</p>
          <Link href="/embudo" className="inline-flex items-center gap-2 mt-4 px-4 py-2 bg-[#5fd08a] text-white rounded-xl text-sm font-medium hover:bg-[#4ab87a]">Ver embudo</Link>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-800/50 text-xs uppercase tracking-wider text-gray-500">
              <tr>
                <th className="px-5 py-3 text-left">Cliente</th>
                <th className="px-4 py-3 text-left hidden md:table-cell">Valor</th>
                <th className="px-4 py-3 text-left hidden md:table-cell">Cerrado</th>
                <th className="px-4 py-3 text-left">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
              {clientes.map(c => (
                <tr key={c.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                  <td className="px-5 py-3.5">
                    <ClienteLink id={c.id} nombre={c.nombre} />
                    <div className="text-xs text-gray-400 mt-0.5">{c.empresa ?? ""}</div>
                  </td>
                  <td className="px-4 py-3.5 hidden md:table-cell font-medium text-emerald-600">{c.valorEstimado ? formatMoney(c.valorEstimado) : "—"}</td>
                  <td className="px-4 py-3.5 hidden md:table-cell text-gray-400 text-xs">{formatDate(c.actualizadoEn)}</td>
                  <td className="px-4 py-3.5">
                    <Link href={`/clientes/${c.id}`} className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-[#5fd08a] transition-colors">
                      <RotateCcw className="h-3 w-3" /> Reactivar
                    </Link>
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
