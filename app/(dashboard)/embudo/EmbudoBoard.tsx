"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ClienteLink } from "@/components/ClienteLink";
import { BadgeTemperatura } from "@/components/ui/Badge";
import { useToast } from "@/components/ui/Toast";
import { KanbanSquare, Trophy, XCircle, Archive, Clock } from "lucide-react";
import { formatMoney, estaVencido, diasDesde } from "@/lib/utils";

const ETAPAS = [
  { key: "NUEVO", label: "Nuevo", color: "bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800" },
  { key: "CONTACTADO", label: "Contactado", color: "bg-indigo-50 dark:bg-indigo-900/20 border-indigo-200 dark:border-indigo-800" },
  { key: "CITA_AGENDADA", label: "Cita agendada", color: "bg-[#5fd08a]/10 border-[#5fd08a]/30" },
  { key: "PROPUESTA_ENVIADA", label: "Propuesta enviada", color: "bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800" },
];

interface Cliente { id: string; nombre: string; etapa: string; temperatura: string; valorEstimado: number | null; proximaAccion: string | null; proximaAccionFecha: string | null; actualizadoEn: string; }

export function EmbudoBoard({ clientes, completados, perdidos, archivados }: { clientes: Cliente[]; completados: number; perdidos: number; archivados: number; }) {
  const router = useRouter();
  const { toast } = useToast();
  const [dragging, setDragging] = useState<string | null>(null);
  const [optimisticEtapas, setOptimisticEtapas] = useState<Record<string, string>>({});

  const getEtapa = (c: Cliente) => optimisticEtapas[c.id] ?? c.etapa;

  async function moverEtapa(clienteId: string, nuevaEtapa: string) {
    setOptimisticEtapas(prev => ({ ...prev, [clienteId]: nuevaEtapa }));
    try {
      const res = await fetch(`/api/clientes/${clienteId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ etapa: nuevaEtapa }),
      });
      if (!res.ok) throw new Error();
      router.refresh();
    } catch {
      setOptimisticEtapas(prev => { const n = { ...prev }; delete n[clienteId]; return n; });
      toast("No se pudo mover el cliente.", "error");
    }
  }

  const totalPorEtapa = (etapaKey: string) =>
    clientes.filter(c => getEtapa(c) === etapaKey).reduce((s, c) => s + (c.valorEstimado ?? 0), 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
            <KanbanSquare className="h-7 w-7 text-indigo-500" /> Embudo
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1 text-sm">Mueve a cada cliente hacia la venta</p>
        </div>
        <div className="flex gap-3 text-sm">
          <Link href="/completados" className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 hover:bg-green-100 transition-colors">
            <Trophy className="h-3.5 w-3.5" /> {completados}
          </Link>
          <Link href="/perdidos" className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-500 hover:bg-gray-200 transition-colors">
            <XCircle className="h-3.5 w-3.5" /> {perdidos}
          </Link>
          <Link href="/archivados" className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-100 dark:bg-stone-800/50 text-stone-500 hover:bg-stone-200 transition-colors">
            <Archive className="h-3.5 w-3.5" /> {archivados}
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 overflow-x-auto">
        {ETAPAS.map(etapa => {
          const clientesEtapa = clientes.filter(c => getEtapa(c) === etapa.key);
          const total = totalPorEtapa(etapa.key);
          return (
            <div
              key={etapa.key}
              className={`rounded-2xl border p-3 min-h-[400px] ${etapa.color}`}
              onDragOver={e => e.preventDefault()}
              onDrop={e => {
                e.preventDefault();
                if (dragging) moverEtapa(dragging, etapa.key);
                setDragging(null);
              }}
            >
              <div className="flex items-center justify-between mb-3 px-1">
                <div className="font-semibold text-sm text-gray-700 dark:text-gray-300">{etapa.label}</div>
                <div className="text-xs text-gray-400">{clientesEtapa.length} · {total > 0 ? formatMoney(total) : "$0"}</div>
              </div>
              <div className="space-y-2">
                {clientesEtapa.map(c => {
                  const vencida = estaVencido(c.proximaAccionFecha);
                  const diasEstancado = diasDesde(c.actualizadoEn);
                  return (
                    <div
                      key={c.id}
                      draggable
                      onDragStart={() => setDragging(c.id)}
                      onDragEnd={() => setDragging(null)}
                      className={`bg-white dark:bg-gray-900 rounded-xl p-3 shadow-sm cursor-grab active:cursor-grabbing border border-white/50 dark:border-gray-800 hover:shadow-md transition-shadow ${dragging === c.id ? "opacity-50" : ""}`}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <BadgeTemperatura temperatura={c.temperatura as any} />
                        <ClienteLink id={c.id} nombre={c.nombre} className="text-sm flex-1" />
                      </div>
                      {c.valorEstimado && <div className="text-xs font-semibold text-emerald-600">{formatMoney(c.valorEstimado)}</div>}
                      {vencida && (
                        <div className="flex items-center gap-1 mt-1.5 text-xs text-red-500 font-medium">
                          <Clock className="h-3 w-3" /> Acción vencida
                        </div>
                      )}
                      {diasEstancado >= 7 && (
                        <div className="text-xs text-amber-500 mt-1">🕒 {diasEstancado} días sin avanzar</div>
                      )}
                    </div>
                  );
                })}
                {clientesEtapa.length === 0 && (
                  <div className="text-center py-8 text-xs text-gray-400">Arrastra un cliente aquí</div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
