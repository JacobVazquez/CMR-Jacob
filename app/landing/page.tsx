"use client";
import { useState } from "react";
import { CheckCircle, MessageSquare, Star, Shield, Clock } from "lucide-react";

const TESTIMONIOS = [
  { nombre: "Ing. Roberto Salas", empresa: "Planta CEMEX Guadalajara", texto: "Mi equipo dejó de ser el de 'apaga fuegos' para convertirse en el responsable de la confiabilidad. Los paros no planeados bajaron 60%." },
  { nombre: "Claudia Herrera", empresa: "Refinerías del Norte", texto: "Al principio dudé, pero en 4 semanas ya veía el cambio en cómo mi gente analiza los problemas antes de actuar." },
  { nombre: "Miguel Torres", empresa: "LogisMex", texto: "La inversión se recuperó en el primer mes con la reducción de paros. Ahora piensan en confiabilidad, no en reparación." },
];

export default function LandingPage() {
  const [nombre, setNombre] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [correo, setCorreo] = useState("");
  const [enviado, setEnviado] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/clientes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre, telefono: whatsapp, correo,
          origen: "Landing",
          utmCampaign: new URLSearchParams(window.location.search).get("utm_source") ?? "landing",
          proximaAccion: "Contactar en menos de 24 horas",
          etapa: "NUEVO",
          temperatura: "CALIENTE",
        }),
      });
      if (res.ok) {
        setEnviado(true);
      } else {
        const d = await res.json();
        setError(d.error ?? "Algo falló. Intenta de nuevo.");
      }
    } catch {
      setError("Sin conexión — tus datos están guardados, inténtalo de nuevo al reconectar.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-white dark:bg-gray-950">
      {/* Hero */}
      <section className="bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 text-white">
        <div className="max-w-5xl mx-auto px-4 py-16 md:py-24">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-12 rounded-2xl bg-[#5fd08a] flex items-center justify-center">
              <span className="text-white font-bold text-xl">C</span>
            </div>
            <span className="text-2xl font-bold text-white">C.L.A.V.E.</span>
          </div>

          <div className="max-w-3xl">
            <h1 className="text-4xl md:text-5xl font-bold leading-tight mb-5">
              Transforma a tu equipo de mantenimiento en{" "}
              <span className="text-[#5fd08a]">responsables de la confiabilidad</span>
            </h1>
            <p className="text-xl text-gray-300 mb-8">
              De apaga fuegos a guardianes de la producción. Asesoría práctica en cambio de mentalidad técnica para ingenieros y técnicos de mantenimiento industrial en México.
            </p>

            <div className="flex flex-wrap gap-4 mb-10">
              {["+150 técnicos transformados", "Resultados en 4 semanas", "100% online", "Empresas de manufactura, CEMEX, refinerías y más"].map(b => (
                <div key={b} className="flex items-center gap-2 text-sm text-gray-300">
                  <CheckCircle className="h-4 w-4 text-[#5fd08a] flex-shrink-0" />
                  {b}
                </div>
              ))}
            </div>

            <a href="#agendar" className="inline-flex items-center gap-2 px-8 py-4 bg-[#5fd08a] hover:bg-[#4ab87a] text-white font-bold text-lg rounded-2xl transition-all shadow-lg">
              📅 Agenda tu cita gratis
            </a>
          </div>
        </div>
      </section>

      {/* Formulario */}
      <section id="agendar" className="py-16 px-4 bg-gray-50 dark:bg-gray-900">
        <div className="max-w-lg mx-auto">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white text-center mb-2">Agenda tu llamada de 30 min</h2>
          <p className="text-gray-500 dark:text-gray-400 text-center mb-8">Sin compromiso. Te contactamos en menos de 24 horas.</p>

          {enviado ? (
            <div className="text-center py-10 bg-white dark:bg-gray-800 rounded-2xl border border-[#5fd08a]/30 p-8">
              <CheckCircle className="h-14 w-14 text-[#5fd08a] mx-auto mb-4" />
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">¡Listo! Te contactamos pronto 🎉</h3>
              <p className="text-gray-500 dark:text-gray-400 mb-6">Revisamos tu mensaje y te escribimos en menos de 24 horas.</p>
              <a
                href={`https://wa.me/5213312345678?text=${encodeURIComponent("Hola, acabo de llenar el formulario de C.L.A.V.E. y me gustaría agendar mi llamada.")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#25D366] hover:bg-[#1ebe5d] text-white font-semibold rounded-xl transition-all"
              >
                <MessageSquare className="h-5 w-5" /> ¿Quieres atención inmediata? Escríbenos ya por WhatsApp
              </a>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-8 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Tu nombre *</label>
                <input
                  type="text"
                  value={nombre}
                  onChange={e => setNombre(e.target.value)}
                  placeholder="Ej. Roberto Herrera"
                  required
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#5fd08a]/50 focus:border-[#5fd08a] text-base"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">WhatsApp *</label>
                <input
                  type="tel"
                  value={whatsapp}
                  onChange={e => setWhatsapp(e.target.value)}
                  placeholder="Ej. 33 1234 5678"
                  required
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#5fd08a]/50 focus:border-[#5fd08a] text-base"
                />
                <p className="text-xs text-gray-400 mt-1">Solo para contactarte. No enviamos spam.</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Correo electrónico <span className="text-gray-400">(opcional)</span></label>
                <input
                  type="email"
                  value={correo}
                  onChange={e => setCorreo(e.target.value)}
                  placeholder="tu@correo.com"
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#5fd08a]/50 focus:border-[#5fd08a] text-base"
                />
              </div>

              {error && (
                <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl">
                  <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-[#5fd08a] hover:bg-[#4ab87a] disabled:opacity-60 text-white font-bold text-lg rounded-xl transition-all flex items-center justify-center gap-2 min-h-[52px]"
              >
                {loading ? "Enviando..." : "📅 Agenda mi llamada gratis"}
              </button>
              <p className="text-center text-xs text-gray-400">✅ Sin costo · Sin spam · Te respondemos en &lt;24 h</p>
            </form>
          )}
        </div>
      </section>

      {/* Testimonios */}
      <section className="py-16 px-4">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white text-center mb-10">Lo que dicen quienes ya lo hicieron</h2>
          <div className="grid md:grid-cols-3 gap-6">
            {TESTIMONIOS.map(t => (
              <div key={t.nombre} className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6 shadow-sm">
                <div className="flex gap-0.5 mb-3">{[...Array(5)].map((_, i) => <Star key={i} className="h-4 w-4 text-amber-400 fill-amber-400" />)}</div>
                <p className="text-gray-600 dark:text-gray-400 text-sm mb-4 italic">"{t.texto}"</p>
                <div>
                  <div className="font-semibold text-gray-900 dark:text-white text-sm">{t.nombre}</div>
                  <div className="text-xs text-gray-400">{t.empresa}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-8 px-4 text-center text-sm">
        <div className="flex items-center justify-center gap-2 mb-2">
          <div className="w-7 h-7 rounded-lg bg-[#5fd08a] flex items-center justify-center">
            <span className="text-white font-bold text-sm">C</span>
          </div>
          <span className="text-white font-semibold">C.L.A.V.E.</span>
        </div>
        <p className="flex items-center justify-center gap-2 mb-2"><Shield className="h-3.5 w-3.5" /> Tus datos están seguros con nosotros.</p>
        <p>México · <a href="/login" className="hover:text-white">Acceso del equipo</a></p>
      </footer>
    </div>
  );
}
