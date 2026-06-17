"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/Toast";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Trophy, XCircle, Archive, RotateCcw, Sparkles } from "lucide-react";

const MOTIVOS_PERDIDA = ["Precio", "Se fue con la competencia", "No contestó", "No era buen momento", "No calificaba", "Otro"];

export function ClienteActionsBar({ cliente }: {
  cliente: { id: string; nombre: string; estadoCartera: string; etapa: string; objecion?: string; versionEdicion: number };
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState<string | null>(null);
  const [showPerdidoModal, setShowPerdidoModal] = useState(false);
  const [showArchivarConfirm, setShowArchivarConfirm] = useState(false);
  const [showGanadoConfirm, setShowGanadoConfirm] = useState(false);
  const [motivoPerdida, setMotivoPerdida] = useState(MOTIVOS_PERDIDA[0]);
  const [showIA, setShowIA] = useState(false);
  const [iaResultado, setIaResultado] = useState("");
  const [iaLoading, setIaLoading] = useState(false);

  async function cambiarEstado(estadoNuevo: string, extra?: Record<string, string>) {
    setLoading(estadoNuevo);
    try {
      const res = await fetch(`/api/clientes/${cliente.id}/estado`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estadoNuevo, ...extra }),
      });
      if (!res.ok) throw new Error();
      toast(`Cliente marcado como ${estadoNuevo === "GANADO" ? "Ganado 🎉" : estadoNuevo === "PERDIDO" ? "Perdido" : "Archivado"}`);
      router.refresh();
    } catch {
      toast("Algo falló. Intenta de nuevo.", "error");
    } finally {
      setLoading(null);
    }
  }

  async function llamarIA(tipo: string) {
    setIaLoading(true);
    setIaResultado("");
    try {
      const res = await fetch("/api/ia", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tipo, clienteId: cliente.id }),
      });
      const data = await res.json();
      setIaResultado(data.resultado ?? "No se pudo obtener resultado.");
    } catch {
      setIaResultado("Error al conectar con el asistente. Intenta de nuevo.");
    } finally {
      setIaLoading(false);
    }
  }

  const estaActivo = cliente.estadoCartera === "ACTIVO";

  return (
    <>
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-5">
        <div className="flex flex-wrap gap-3 items-center">
          {estaActivo ? (
            <>
              <Button onClick={() => setShowGanadoConfirm(true)} variant="primary" loading={loading === "GANADO"}>
                <Trophy className="h-4 w-4" /> Marcar como ganado 🎉
              </Button>
              <Button onClick={() => setShowPerdidoModal(true)} variant="outline" loading={loading === "PERDIDO"}>
                <XCircle className="h-4 w-4" /> Marcar como perdido
              </Button>
              <Button onClick={() => setShowArchivarConfirm(true)} variant="outline" loading={loading === "ARCHIVADO"}>
                <Archive className="h-4 w-4" /> Archivar
              </Button>
            </>
          ) : (
            <Button onClick={() => cambiarEstado("ACTIVO")} variant="outline" loading={loading === "ACTIVO"}>
              <RotateCcw className="h-4 w-4" /> Reactivar cliente
            </Button>
          )}
          <Button onClick={() => setShowIA(true)} variant="ghost">
            <Sparkles className="h-4 w-4 text-[#5fd08a]" /> Asistente IA
          </Button>
        </div>
      </div>

      {/* Modal IA */}
      <Modal open={showIA} onClose={() => setShowIA(false)} title="✨ Asistente de IA — Tu copiloto de ventas" size="lg">
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {[
              { tipo: "mensaje", label: "📩 Redactar mensaje que cierra" },
              { tipo: "temperatura", label: "🌡️ Clasificar temperatura" },
              { tipo: "accion", label: "📋 Sugerir próxima acción" },
              { tipo: "resumen", label: "📄 Resumir expediente" },
              { tipo: "objecion", label: "💪 Manejar objeción" },
            ].map(btn => (
              <Button key={btn.tipo} variant="outline" onClick={() => llamarIA(btn.tipo)} loading={iaLoading} className="justify-start">
                {btn.label}
              </Button>
            ))}
          </div>
          {iaResultado && (
            <div className="mt-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-xl text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
              {iaResultado}
            </div>
          )}
          {!iaResultado && !iaLoading && (
            <p className="text-sm text-gray-400 text-center pt-2">Elige una opción arriba para que el asistente te ayude.</p>
          )}
        </div>
      </Modal>

      {/* Confirmar Ganado */}
      <ConfirmDialog
        open={showGanadoConfirm}
        onClose={() => setShowGanadoConfirm(false)}
        onConfirm={() => { setShowGanadoConfirm(false); cambiarEstado("GANADO"); }}
        title="Marcar como Ganado 🎉"
        description={`Esto marcará a ${cliente.nombre} como cliente ganado y lo moverá a "Completados". ¿Seguro?`}
        confirmLabel="¡Sí, lo cerré! 🎉"
        variant="neutral"
        loading={loading === "GANADO"}
      />

      {/* Modal Perdido */}
      <Modal open={showPerdidoModal} onClose={() => setShowPerdidoModal(false)} title="¿Por qué no cerró?" size="sm">
        <div className="space-y-4">
          <p className="text-sm text-gray-500">Registrar el motivo te ayuda a aprender y mejorar. Sin regaños.</p>
          <select
            value={motivoPerdida}
            onChange={e => setMotivoPerdida(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
          >
            {MOTIVOS_PERDIDA.map(m => <option key={m}>{m}</option>)}
          </select>
          <div className="flex gap-3 justify-end">
            <Button variant="outline" onClick={() => setShowPerdidoModal(false)}>Cancelar</Button>
            <Button onClick={() => { setShowPerdidoModal(false); cambiarEstado("PERDIDO", { motivoPerdida }); }} loading={loading === "PERDIDO"}>
              Registrar como perdido
            </Button>
          </div>
        </div>
      </Modal>

      {/* Confirmar Archivar */}
      <ConfirmDialog
        open={showArchivarConfirm}
        onClose={() => setShowArchivarConfirm(false)}
        onConfirm={() => { setShowArchivarConfirm(false); cambiarEstado("ARCHIVADO"); }}
        title={`¿Archivar a ${cliente.nombre}?`}
        description="Se guardará en Archivados y podrás restaurarlo cuando quieras. No se pierde nada."
        confirmLabel="Sí, archivar"
        variant="neutral"
        loading={loading === "ARCHIVADO"}
      />
    </>
  );
}
