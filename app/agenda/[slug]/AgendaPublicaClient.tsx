"use client";
import { useState } from "react";
import { CalendarDays, CheckCircle, MessageSquare } from "lucide-react";

export function AgendaPublicaClient({ slug, vendedorNombre, titulo, slotsLibres }: {
  slug: string; vendedorNombre: string; titulo: string; slotsLibres: string[];
}) {
  const [slotSeleccionado, setSlotSeleccionado] = useState("");
  const [nombre, setNombre] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [correo, setCorreo] = useState("");
  const [enviado, setEnviado] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const slotsPorDia: Record<string, string[]> = {};
  slotsLibres.forEach(s => {
    const dia = s.slice(0, 10);
    if (!slotsPorDia[dia]) slotsPorDia[dia] = [];
    slotsPorDia[dia].push(s);
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!slotSeleccionado) { setError("Elige un horario"); return; }
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/agenda-publica/${slug}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nombre, telefono: whatsapp, correo, fechaInicio: slotSeleccionado }),
      });
      if (res.ok) setEnviado(true);
      else { const d = await res.json(); setError(d.error ?? "Algo falló"); }
    } catch { setError("Sin conexión. Intenta de nuevo."); }
    finally { setLoading(false); }
  }

  const formatSlot = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit", hour12: true });
  };

  const formatDia = (dia: string) => {
    const d = new Date(dia + "T12:00:00");
    return d.toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long" });
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 py-12 px-4">
      <div className="max-w-lg mx-auto">
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-[#5fd08a] flex items-center justify-center text-white font-bold text-2xl mx-auto mb-3">
            {vendedorNombre[0]}
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{titulo}</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Con {vendedorNombre} · 30 minutos</p>
        </div>

        {enviado ? (
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-[#5fd08a]/30 p-8 text-center">
            <CheckCircle className="h-14 w-14 text-[#5fd08a] mx-auto mb-4" />
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">¡Cita agendada! 🎉</h2>
            <p className="text-gray-500 dark:text-gray-400 mb-6">Nos vemos el {new Date(slotSeleccionado).toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long" })} a las {formatSlot(slotSeleccionado)}.</p>
            <a href={`https://wa.me/?text=${encodeURIComponent(`Hola ${vendedorNombre}, acabo de agendar mi cita para el ${new Date(slotSeleccionado).toLocaleString("es-MX")}. ¡Nos vemos!`)}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-6 py-3 bg-[#25D366] text-white font-semibold rounded-xl">
              <MessageSquare className="h-4 w-4" /> Confirmar por WhatsApp
            </a>
          </div>
        ) : (
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 p-6 space-y-6">
            {/* Slots */}
            <div>
              <h2 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2"><CalendarDays className="h-4 w-4 text-[#5fd08a]" /> Elige un horario</h2>
              {Object.entries(slotsPorDia).map(([dia, slots]) => (
                <div key={dia} className="mb-4">
                  <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-2 capitalize">{formatDia(dia)}</div>
                  <div className="flex flex-wrap gap-2">
                    {slots.map(s => (
                      <button
                        key={s}
                        onClick={() => setSlotSeleccionado(s)}
                        className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${slotSeleccionado === s ? "bg-[#5fd08a] text-white" : "border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-[#5fd08a]"}`}
                      >
                        {formatSlot(s)}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Formulario */}
            {slotSeleccionado && (
              <form onSubmit={handleSubmit} className="space-y-3 border-t border-gray-100 dark:border-gray-800 pt-5">
                <div className="text-sm font-medium text-[#5fd08a] mb-1">
                  ✅ {new Date(slotSeleccionado).toLocaleString("es-MX", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", hour12: true })}
                </div>
                {[
                  { label: "Tu nombre *", value: nombre, set: setNombre, type: "text", ph: "Ej. Roberto Herrera", req: true },
                  { label: "WhatsApp *", value: whatsapp, set: setWhatsapp, type: "tel", ph: "33 1234 5678", req: true },
                  { label: "Correo (opcional)", value: correo, set: setCorreo, type: "email", ph: "tu@correo.com", req: false },
                ].map(f => (
                  <div key={f.label}>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{f.label}</label>
                    <input type={f.type} value={f.value} onChange={e => f.set(e.target.value)} placeholder={f.ph} required={f.req} className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#5fd08a]/50 focus:border-[#5fd08a] text-sm" />
                  </div>
                ))}
                {error && <p className="text-sm text-red-500">{error}</p>}
                <button type="submit" disabled={loading} className="w-full py-3 bg-[#5fd08a] hover:bg-[#4ab87a] disabled:opacity-60 text-white font-semibold rounded-xl transition-all">
                  {loading ? "Agendando..." : "Confirmar cita"}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
