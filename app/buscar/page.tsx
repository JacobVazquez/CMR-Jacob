"use client";
import { useState, useEffect } from "react";
import { Search, Users, CalendarDays, Wallet, FileText } from "lucide-react";
import Link from "next/link";

interface Resultado { tipo: string; id: string; titulo: string; subtitulo?: string; link: string; }

export default function BuscarPage() {
  const [query, setQuery] = useState("");
  const [resultados, setResultados] = useState<Resultado[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const timer = setTimeout(async () => {
      if (query.length < 2) { setResultados([]); return; }
      setLoading(true);
      try {
        const res = await fetch(`/api/buscar?q=${encodeURIComponent(query)}`);
        const data = await res.json();
        setResultados(data.data ?? []);
      } catch {}
      finally { setLoading(false); }
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const iconos: Record<string, typeof Users> = { cliente: Users, cita: CalendarDays, pago: Wallet, nota: FileText };

  return (
    <div className="max-w-2xl mx-auto pt-6">
      <div className="relative mb-6">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
        <input
          autoFocus
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Busca clientes, empresas, teléfonos, notas..."
          className="w-full pl-12 pr-4 py-4 text-lg rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#5fd08a]/50 focus:border-[#5fd08a] shadow-sm"
        />
      </div>

      {loading && <div className="text-center text-gray-400 py-4">Buscando...</div>}

      {!loading && query.length >= 2 && resultados.length === 0 && (
        <div className="text-center py-10 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800">
          <Search className="h-10 w-10 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
          <p className="text-gray-500 dark:text-gray-400 font-medium">No encontré nada con "{query}"</p>
          <p className="text-sm text-gray-400 mt-1">Revisa cómo lo escribiste o crea un cliente nuevo.</p>
          <Link href="/clientes/nuevo" className="inline-flex items-center gap-2 mt-4 px-4 py-2 bg-[#5fd08a] text-white rounded-xl text-sm font-medium hover:bg-[#4ab87a]">+ Nuevo cliente</Link>
        </div>
      )}

      {resultados.length > 0 && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 divide-y divide-gray-50 dark:divide-gray-800">
          {resultados.map(r => {
            const Icon = iconos[r.tipo] ?? Users;
            return (
              <Link key={r.id} href={r.link} className="flex items-center gap-4 px-5 py-4 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                <div className="w-9 h-9 rounded-xl bg-[#5fd08a]/10 flex items-center justify-center flex-shrink-0">
                  <Icon className="h-4 w-4 text-[#5fd08a]" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-gray-900 dark:text-white text-sm"
                    dangerouslySetInnerHTML={{ __html: r.titulo.replace(new RegExp(query, "gi"), m => `<mark class="bg-[#5fd08a]/20 rounded px-0.5">${m}</mark>`) }}
                  />
                  {r.subtitulo && <div className="text-xs text-gray-400 mt-0.5 truncate">{r.subtitulo}</div>}
                </div>
                <span className="text-xs text-gray-300 dark:text-gray-600 capitalize">{r.tipo}</span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
