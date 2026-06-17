import { Trophy, XCircle, Archive, CheckCircle } from "lucide-react";
import { cn } from "@/lib/utils";

type EstadoCartera = "ACTIVO" | "GANADO" | "PERDIDO" | "ARCHIVADO";
type EtapaEmbudo = "NUEVO" | "CONTACTADO" | "CITA_AGENDADA" | "PROPUESTA_ENVIADA" | "GANADO" | "PERDIDO";
type Temperatura = "CALIENTE" | "TIBIO" | "FRIO";

export function BadgeEstado({ estado }: { estado: EstadoCartera }) {
  const cfg = {
    ACTIVO: { label: "Activo", className: "bg-[#5fd08a]/15 text-[#2d8055] dark:text-[#5fd08a]", Icon: CheckCircle },
    GANADO: { label: "Ganado", className: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400", Icon: Trophy },
    PERDIDO: { label: "Perdido", className: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400", Icon: XCircle },
    ARCHIVADO: { label: "Archivado", className: "bg-stone-100 text-stone-600 dark:bg-stone-800/50 dark:text-stone-400", Icon: Archive },
  };
  const { label, className, Icon } = cfg[estado] ?? cfg.ACTIVO;
  return (
    <span className={cn("inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium", className)}>
      <Icon className="h-3 w-3" />
      {label}
    </span>
  );
}

export function BadgeEtapa({ etapa }: { etapa: EtapaEmbudo }) {
  const cfg = {
    NUEVO: { label: "Nuevo", className: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" },
    CONTACTADO: { label: "Contactado", className: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400" },
    CITA_AGENDADA: { label: "Cita agendada", className: "bg-[#5fd08a]/15 text-[#2d8055] dark:text-[#5fd08a]" },
    PROPUESTA_ENVIADA: { label: "Propuesta enviada", className: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" },
    GANADO: { label: "Ganado", className: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" },
    PERDIDO: { label: "Perdido", className: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400" },
  };
  const { label, className } = cfg[etapa] ?? cfg.NUEVO;
  return <span className={cn("inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium", className)}>{label}</span>;
}

export function BadgeTemperatura({ temperatura }: { temperatura: Temperatura }) {
  const cfg = {
    CALIENTE: { emoji: "🔥", label: "Caliente" },
    TIBIO: { emoji: "🟡", label: "Tibio" },
    FRIO: { emoji: "🔵", label: "Frío" },
  };
  const { emoji, label } = cfg[temperatura] ?? cfg.TIBIO;
  return <span className="text-base" title={label}>{emoji}</span>;
}

export function BadgePago({ estatus }: { estatus: "PENDIENTE" | "PAGADO" | "VENCIDO" }) {
  const cfg = {
    PAGADO: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
    PENDIENTE: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
    VENCIDO: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  };
  const labels = { PAGADO: "Pagado", PENDIENTE: "Pendiente", VENCIDO: "Vencido" };
  return <span className={cn("inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium", cfg[estatus])}>{labels[estatus]}</span>;
}
