"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/Toast";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function NuevoClientePage() {
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ nombre: "", telefono: "", correo: "", empresa: "", productoInteres: "", origen: "Manual", temperatura: "TIBIO", etapa: "NUEVO", valorEstimado: "", proximaAccion: "", notas: "" });

  const set = (k: string, v: string) => setForm(prev => ({ ...prev, [k]: v }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/clientes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, valorEstimado: form.valorEstimado ? Number(form.valorEstimado) : undefined }),
      });
      if (res.ok) {
        const data = await res.json();
        toast("Cliente creado ✓");
        router.push(`/clientes/${data.data?.id ?? ""}`);
      } else {
        const d = await res.json();
        toast(d.error ?? "Algo falló", "error");
      }
    } catch { toast("Error de conexión", "error"); }
    finally { setLoading(false); }
  }

  const inputCls = "w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#5fd08a]/50 focus:border-[#5fd08a] text-base";
  const labelCls = "block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5";

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Link href="/clientes" className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
        <ArrowLeft className="h-4 w-4" /> Volver a Clientes
      </Link>
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Nuevo cliente</h1>
        <p className="text-gray-400 mt-1 text-sm">Agrega en segundos</p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6 space-y-4">
        <div className="grid md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className={labelCls}>Nombre completo *</label>
            <input className={inputCls} value={form.nombre} onChange={e => set("nombre", e.target.value)} placeholder="Ej. Juan Pérez García" required />
          </div>
          <div>
            <label className={labelCls}>WhatsApp / Teléfono</label>
            <input className={inputCls} type="tel" value={form.telefono} onChange={e => set("telefono", e.target.value)} placeholder="33 1234 5678" />
          </div>
          <div>
            <label className={labelCls}>Correo electrónico</label>
            <input className={inputCls} type="email" value={form.correo} onChange={e => set("correo", e.target.value)} placeholder="juan@empresa.com" />
          </div>
          <div>
            <label className={labelCls}>Empresa</label>
            <input className={inputCls} value={form.empresa} onChange={e => set("empresa", e.target.value)} placeholder="Nombre de su empresa" />
          </div>
          <div>
            <label className={labelCls}>Origen / canal</label>
            <select className={inputCls} value={form.origen} onChange={e => set("origen", e.target.value)}>
              {["Manual", "Landing", "Instagram", "Facebook", "WhatsApp", "Recomendado", "Otro"].map(o => <option key={o}>{o}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>Temperatura</label>
            <select className={inputCls} value={form.temperatura} onChange={e => set("temperatura", e.target.value)}>
              <option value="CALIENTE">🔥 Caliente</option>
              <option value="TIBIO">🟡 Tibio</option>
              <option value="FRIO">🔵 Frío</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Valor estimado ($)</label>
            <input className={inputCls} type="number" value={form.valorEstimado} onChange={e => set("valorEstimado", e.target.value)} placeholder="45000" />
          </div>
          <div className="md:col-span-2">
            <label className={labelCls}>Producto de interés</label>
            <select className={inputCls} value={form.productoInteres} onChange={e => set("productoInteres", e.target.value)}>
              <option value="">Selecciona...</option>
              <option value="Programa de Confiabilidad Industrial 12 semanas">Programa de Confiabilidad Industrial 12 semanas</option>
              <option value="Taller intensivo de mentalidad de confiabilidad">Taller intensivo de mentalidad de confiabilidad</option>
              <option value="Certificación en Mantenimiento Predictivo">Certificación en Mantenimiento Predictivo</option>
              <option value="Otro">Otro</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label className={labelCls}>Próxima acción</label>
            <input className={inputCls} value={form.proximaAccion} onChange={e => set("proximaAccion", e.target.value)} placeholder="Ej. Llamar para presentar el programa" />
          </div>
          <div className="md:col-span-2">
            <label className={labelCls}>Notas</label>
            <textarea className={inputCls} rows={3} value={form.notas} onChange={e => set("notas", e.target.value)} placeholder="Observaciones, contexto, cómo llegó..." />
          </div>
        </div>

        <div className="flex gap-3 pt-2">
          <Link href="/clientes" className="flex-1 py-3 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 font-medium rounded-xl text-center hover:bg-gray-50 dark:hover:bg-gray-800 transition-all">Cancelar</Link>
          <button type="submit" disabled={loading} className="flex-1 py-3 bg-[#5fd08a] hover:bg-[#4ab87a] disabled:opacity-60 text-white font-semibold rounded-xl transition-all">
            {loading ? "Guardando..." : "Crear cliente"}
          </button>
        </div>
      </form>
    </div>
  );
}
