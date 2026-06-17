import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { UserCog, Trophy } from "lucide-react";
import { formatMoney } from "@/lib/utils";

export default async function EquipoPage() {
  const session = await auth();
  const rol = (session?.user as any).rol;
  if (rol !== "ADMIN") redirect("/");

  const ahora = new Date();
  const inicioMes = new Date(ahora.getFullYear(), ahora.getMonth(), 1);

  const usuarios = await prisma.usuario.findMany({
    where: { activo: true },
    include: {
      clientes: { where: { eliminadoEn: null }, select: { estadoCartera: true, etapa: true } },
    },
  });

  const stats = await Promise.all(
    usuarios.map(async u => {
      const [ganados, ingresos] = await Promise.all([
        prisma.cliente.count({ where: { vendedorId: u.id, estadoCartera: "GANADO", actualizadoEn: { gte: inicioMes }, eliminadoEn: null } }),
        prisma.pago.aggregate({ where: { vendedorId: u.id, estatus: "PAGADO", fechaPago: { gte: inicioMes }, eliminadoEn: null }, _sum: { monto: true } }),
      ]);
      return { ...u, ganadosMes: ganados, ingresosMes: ingresos._sum.monto ?? 0 };
    })
  );

  const ranking = [...stats].sort((a, b) => b.ganadosMes - a.ganadosMes);
  const medalias = ["🥇", "🥈", "🥉"];

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
          <UserCog className="h-7 w-7 text-cyan-500" /> Equipo
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">Tu gente y sus metas</p>
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center gap-2">
          <Trophy className="h-4 w-4 text-amber-500" />
          <span className="font-semibold text-gray-700 dark:text-gray-300">Ranking este mes</span>
        </div>
        <div className="divide-y divide-gray-50 dark:divide-gray-800">
          {ranking.map((u, i) => {
            const meta = u.metaMensual ?? 0;
            const pct = meta > 0 ? Math.min(100, Math.round((u.ganadosMes / meta) * 100)) : 0;
            return (
              <div key={u.id} className="flex items-center gap-4 px-5 py-4">
                <span className="text-xl w-8">{medalias[i] ?? `${i+1}`}</span>
                <div className="w-10 h-10 rounded-full bg-[#5fd08a]/20 flex items-center justify-center text-[#2d8055] font-semibold">{u.nombre[0]}</div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-gray-900 dark:text-white text-sm">{u.nombre}</div>
                  <div className="flex items-center gap-2 mt-1">
                    <div className="flex-1 h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden max-w-32">
                      <div className="h-full bg-[#5fd08a] rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="text-xs text-gray-400">{pct}% meta</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold text-[#5fd08a]">{u.ganadosMes} cierres</div>
                  <div className="text-xs text-gray-400">{formatMoney(u.ingresosMes)}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
