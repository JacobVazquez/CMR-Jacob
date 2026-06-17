"use client"
import { useState } from "react"
import { CheckCircle2, Loader2, ChevronDown, ChevronUp } from "lucide-react"

interface SlotDay {
  date: string
  dateLabel: string
  slots: string[]
}

interface Props {
  slots: SlotDay[]
  vendedorNombre: string
  paginaId: string
  vendedorId: string
}

export function AgendaPublicaForm({ slots, vendedorNombre, paginaId, vendedorId }: Props) {
  const [selectedDay, setSelectedDay] = useState<string | null>(null)
  const [selectedTime, setSelectedTime] = useState<string | null>(null)
  const [nombre, setNombre] = useState("")
  const [whatsapp, setWhatsapp] = useState("")
  const [correo, setCorreo] = useState("")
  const [loading, setLoading] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const [error, setError] = useState("")
  const [expandedDay, setExpandedDay] = useState<string | null>(slots[0]?.date || null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedDay || !selectedTime) {
      setError("Por favor selecciona un día y horario.")
      return
    }
    if (!nombre.trim() || !whatsapp.trim()) {
      setError("Por favor llena tu nombre y WhatsApp.")
      return
    }
    setLoading(true)
    setError("")
    try {
      const dayData = slots.find((s) => s.date === selectedDay)
      if (!dayData) throw new Error("Día inválido")

      const fechaInicio = new Date(selectedDay)
      const [h, m] = selectedTime.split(":").map(Number)
      fechaInicio.setHours(h, m, 0, 0)
      const fechaFin = new Date(fechaInicio.getTime() + 60 * 60 * 1000)

      const res = await fetch("/api/agenda/publica", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paginaId,
          vendedorId,
          nombre: nombre.trim(),
          whatsapp: whatsapp.trim(),
          correo: correo.trim() || null,
          fechaInicio: fechaInicio.toISOString(),
          fechaFin: fechaFin.toISOString(),
        }),
      })

      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || "No se pudo agendar. Intenta de nuevo.")
      }

      setConfirmed(true)
    } catch (err: any) {
      setError(err.message || "Algo falló. Intenta de nuevo.")
    } finally {
      setLoading(false)
    }
  }

  if (confirmed) {
    const dayData = slots.find((s) => s.date === selectedDay)
    return (
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center">
        <div
          className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4"
          style={{ backgroundColor: "#5fd08a" }}
        >
          <CheckCircle2 className="w-8 h-8 text-white" />
        </div>
        <h2 className="text-xl font-bold text-gray-900 mb-2">¡Cita confirmada! 🎉</h2>
        <p className="text-gray-600 text-sm mb-4">
          Hola <strong>{nombre}</strong>, tu cita ha sido agendada exitosamente.
        </p>
        <div className="bg-gray-50 rounded-xl p-4 text-sm text-gray-700 mb-4">
          <p>
            <strong>Fecha:</strong>{" "}
            <span className="capitalize">{dayData?.dateLabel}</span>
          </p>
          <p>
            <strong>Hora:</strong> {selectedTime} hrs
          </p>
          <p>
            <strong>Con:</strong> {vendedorNombre}
          </p>
        </div>
        <p className="text-xs text-gray-400">
          Te contactaremos por WhatsApp al número <strong>{whatsapp}</strong> para confirmar los detalles.
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Day + time selection */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        {slots.map((day) => {
          const isExpanded = expandedDay === day.date
          return (
            <div key={day.date} className="border-b border-gray-50 last:border-0">
              <button
                type="button"
                onClick={() => setExpandedDay(isExpanded ? null : day.date)}
                className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-gray-50 transition-colors"
              >
                <span className="font-medium text-gray-800 text-sm capitalize">{day.dateLabel}</span>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-400">{day.slots.length} horarios</span>
                  {isExpanded ? (
                    <ChevronUp className="w-4 h-4 text-gray-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-gray-400" />
                  )}
                </div>
              </button>
              {isExpanded && (
                <div className="px-5 pb-4 grid grid-cols-3 gap-2">
                  {day.slots.map((slot) => {
                    const isSelected = selectedDay === day.date && selectedTime === slot
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => {
                          setSelectedDay(day.date)
                          setSelectedTime(slot)
                        }}
                        className={`py-2 rounded-lg text-sm font-medium border transition-all ${
                          isSelected
                            ? "text-white border-transparent"
                            : "text-gray-700 border-gray-200 hover:border-[#5fd08a] hover:text-[#5fd08a]"
                        }`}
                        style={isSelected ? { backgroundColor: "#5fd08a", borderColor: "#5fd08a" } : {}}
                      >
                        {slot}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Selected slot confirmation */}
      {selectedDay && selectedTime && (
        <div
          className="flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium text-white"
          style={{ backgroundColor: "#5fd08a" }}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>
            Seleccionaste:{" "}
            <span className="capitalize">
              {slots.find((s) => s.date === selectedDay)?.dateLabel}
            </span>{" "}
            a las {selectedTime}
          </span>
        </div>
      )}

      {/* Contact form */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 space-y-4">
        <h3 className="font-semibold text-gray-800">Tus datos de contacto</h3>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Nombre completo <span className="text-red-400">*</span>
          </label>
          <input
            type="text"
            required
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#5fd08a] focus:border-transparent"
            placeholder="Tu nombre completo"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            WhatsApp <span className="text-red-400">*</span>
          </label>
          <input
            type="tel"
            required
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#5fd08a] focus:border-transparent"
            placeholder="+52 55 0000 0000"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Correo electrónico <span className="text-gray-400 font-normal">(opcional)</span>
          </label>
          <input
            type="email"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#5fd08a] focus:border-transparent"
            placeholder="tu@correo.com"
          />
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm">
          {error}
        </div>
      )}

      {/* Submit */}
      <button
        type="submit"
        disabled={loading || !selectedDay || !selectedTime}
        className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl text-white font-semibold text-base disabled:opacity-50 transition-opacity hover:opacity-90"
        style={{ backgroundColor: "#5fd08a" }}
      >
        {loading && <Loader2 className="w-5 h-5 animate-spin" />}
        {loading ? "Agendando..." : "Confirmar cita →"}
      </button>
      <p className="text-xs text-gray-400 text-center">
        Al confirmar, aceptas que te contactemos por WhatsApp para el seguimiento de tu cita.
      </p>
    </form>
  )
}
