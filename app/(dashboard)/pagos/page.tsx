import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ClienteLink } from "@/components/ClienteLink";
import { BadgePago } from "@/components/ui/Badge";
import Link from "next/link";
import { Wallet } from "lucide-react";
import { formatDate, formatMoney } from "@/lib/utils";

export default async function PagosPage() {
  const session = await auth();
  const userId = session?.user?.id ?? "";
  const rol = (session?.user as any).rol;
  const filtroBase = rol === "ADMIN" ? {} : { vendedorId: userId };
  const ahora = new Date();
  const inicioMes = new Date(ahora.getFullYear(), ahora.getMonth(), 1);

  const [pagos, cobradoMes, pendiente, vencido] = await Promise.all([
    prisma.pago.findMany({
      where: { ...filtroBase, eliminadoEn: null },
      include: { cliente: { select: { id: true, nombre: true } } },
      orderBy: { creadoEn: "desc" },
      take: 50,
    }),
    prisma.pago.aggregate({ where: { ...filtroBase, estatus: "PAGADO", fechaPago: { gte: inicioMes }, eliminadoEn: null }, _sum: { monto: true } }),
    prisma.pago.aggregate({ where: { ...filtroBase, estatus: "PENDIENTE", eliminadoEn: null }, _sum: { monto: true } }),
    prisma.pago.aggregate({ where: { ...filtroBase, estatus: "VENCIDO", eliminadoEn: null }, _sum: { monto: true } }),
  ]);

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
            <Wallet className="h-7 w-7 text-emerald-500" /> Pagos
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1 text-sm">Lo que cobraste y lo que falta</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Cobrado este mes", value: cobradoMes._sum.monto ?? 0, color: "text-emerald-500", bg: "bg-emerald-50 dark:bg-emerald-900/20" },
          { label: "Pendiente de cobro", value: pendiente._sum.monto ?? 0, color: "text-amber-500", bg: "bg-amber-50 dark:bg-amber-900/20" },
          { label: "Pagos vencidos", value: vencido._sum.monto ?? 0, color: "text-red-500", bg: "bg-red-50 dark:bg-red-900/20" },
        ].map(s => (
          <div key={s.label} className={`${s.bg} rounded-2xl p-5`}>
            <div className={`text-2xl font-bold ${s.color}`}>{formatMoney(s.value)}</div>
            <div className="text-xs text-gray-500 mt-1">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 dark:bg-gray-800/50 text-xs uppercase tracking-wider text-gray-500">
            <tr>
              <th className="px-5 py-3 text-left">Cliente</th>
              <th className="px-4 py-3 text-left">Monto</th>
              <th className="px-4 py-3 text-left hidden md:table-cell">Método</th>
              <th className="px-4 py-3 text-left">Estatus</th>
              <th className="px-4 py-3 text-left hidden lg:table-cell">Fecha</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
            {pagos.map(p => (
              <tr key={p.id} className={`hover:bg-gray-50 dark:hover:bg-gray-800/50 ${p.estatus === "VENCIDO" ? "bg-red-50/50 dark:bg-red-900/5" : ""}`}>
                <td className="px-5 py-3.5">
                  {p.cliente ? <ClienteLink id={p.cliente.id} nombre={p.cliente.nombre} /> : "—"}
                </td>
                <td className="px-4 py-3.5 font-semibold text-gray-900 dark:text-white">{formatMoney(p.monto)}</td>
                <td className="px-4 py-3.5 hidden md:table-cell text-gray-400 text-xs">{p.metodo.replace(/_/g," ")}</td>
                <td className="px-4 py-3.5"><BadgePago estatus={p.estatus} /></td>
                <td className="px-4 py-3.5 hidden lg:table-cell text-gray-400 text-xs">
                  {p.fechaPago ? formatDate(p.fechaPago) : p.fechaVencimiento ? `Vence ${formatDate(p.fechaVencimiento)}` : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
