"use client";
import { useState } from "react";
import { Share2, Copy, Check, Link as LinkIcon, Download, QrCode } from "lucide-react";
import { useToast } from "@/components/ui/Toast";

const UTM_CANALES = [
  { canal: "instagram", label: "Instagram", emoji: "📸" },
  { canal: "facebook", label: "Facebook", emoji: "👥" },
  { canal: "whatsapp", label: "WhatsApp", emoji: "💬" },
  { canal: "volante", label: "Volante/impreso", emoji: "📄" },
];

interface PaginaAgenda { id: string; slug: string; titulo: string | null; activa: boolean; usuario: { nombre: string; activo: boolean } | null; }

export function ComparteClient({ paginasAgenda, baseUrl }: { paginasAgenda: PaginaAgenda[]; baseUrl: string }) {
  const { toast } = useToast();
  const [copiado, setCopiado] = useState("");
  const landingUrl = `${baseUrl}/landing`;

  const copiar = (texto: string, clave: string) => {
    navigator.clipboard.writeText(texto).then(() => {
      setCopiado(clave);
      toast("Liga copiada ✓", "success");
      setTimeout(() => setCopiado(""), 2000);
    });
  };

  const descargarQR = async (slug?: string) => {
    const url = `/api/comparte/qr${slug ? `?slug=${slug}` : ""}`;
    const res = await fetch(url);
    if (!res.ok) { toast("No se pudo generar el QR", "error"); return; }
    const blob = await res.blob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `qr-clave${slug ? `-${slug}` : ""}.png`;
    a.click();
    toast("QR descargado ✓");
  };

  const compartirWA = (url: string) => {
    window.open(`https://wa.me/?text=${encodeURIComponent(`🎯 Agenda tu consulta con C.L.A.V.E.: ${url}`)}`, "_blank");
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
          <Share2 className="h-7 w-7 text-[#5fd08a]" /> Comparte y crece
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1 text-sm">Difunde tu landing y mide qué canal vende</p>
      </div>

      {/* Landing principal */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6">
        <h2 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2"><LinkIcon className="h-4 w-4 text-[#5fd08a]" /> Tu landing pública</h2>
        <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-xl mb-4">
          <span className="text-sm text-gray-600 dark:text-gray-300 flex-1 truncate font-mono">{landingUrl}</span>
          <button onClick={() => copiar(landingUrl, "landing")} className="flex items-center gap-1 px-3 py-1.5 bg-[#5fd08a] hover:bg-[#4ab87a] text-white text-xs font-medium rounded-lg transition-all flex-shrink-0">
            {copiado === "landing" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copiado === "landing" ? "Copiado ✓" : "Copiar liga"}
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => compartirWA(landingUrl)} className="flex items-center gap-2 px-4 py-2 bg-[#25D366] hover:bg-[#1ebe5d] text-white text-sm font-medium rounded-xl transition-all">💬 Compartir en WhatsApp</button>
          <button onClick={() => descargarQR()} className="flex items-center gap-2 px-4 py-2 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 text-sm font-medium rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-all">
            <Download className="h-4 w-4" /> Descargar QR
          </button>
        </div>
      </div>

      {/* UTM por canal */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6">
        <h2 className="font-semibold text-gray-900 dark:text-white mb-3">Ligas marcadas por canal</h2>
        <p className="text-sm text-gray-400 mb-4">Comparte la liga de cada canal para saber de dónde vienen tus clientes.</p>
        <div className="space-y-3">
          {UTM_CANALES.map(({ canal, label, emoji }) => {
            const url = `${landingUrl}?utm_source=${canal}&utm_campaign=${canal}`;
            const clave = `utm-${canal}`;
            return (
              <div key={canal} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-xl">
                <span className="text-xl">{emoji}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-gray-700 dark:text-gray-300">{label}</div>
                  <div className="text-xs text-gray-400 truncate font-mono">{url}</div>
                </div>
                <button onClick={() => copiar(url, clave)} className="flex items-center gap-1 px-3 py-1.5 border border-gray-200 dark:border-gray-700 text-xs font-medium rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-all flex-shrink-0">
                  {copiado === clave ? <Check className="h-3 w-3 text-[#5fd08a]" /> : <Copy className="h-3 w-3" />}
                  {copiado === clave ? "Copiado" : "Copiar"}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Páginas de agenda */}
      {paginasAgenda.length > 0 && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Páginas de agenda por vendedor</h2>
          <div className="space-y-3">
            {paginasAgenda.map(p => {
              const url = `${baseUrl}/agenda/${p.slug}`;
              const clave = `agenda-${p.slug}`;
              return (
                <div key={p.id} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-xl">
                  <div className="w-8 h-8 rounded-full bg-[#5fd08a]/20 flex items-center justify-center text-[#5fd08a] font-semibold text-sm">
                    {p.usuario?.nombre?.[0] ?? "?"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-gray-700 dark:text-gray-300">{p.usuario?.nombre ?? "Vendedor"}</div>
                    <div className="text-xs text-gray-400 truncate font-mono">{url}</div>
                  </div>
                  <button onClick={() => copiar(url, clave)} className="flex items-center gap-1 px-3 py-1.5 border border-gray-200 dark:border-gray-700 text-xs font-medium rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-all flex-shrink-0">
                    {copiado === clave ? <Check className="h-3 w-3 text-[#5fd08a]" /> : <Copy className="h-3 w-3" />}
                    {copiado === clave ? "Copiado" : "Copiar"}
                  </button>
                  <button onClick={() => descargarQR(p.slug)} className="p-1.5 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors" title="Descargar QR">
                    <QrCode className="h-4 w-4 text-gray-400" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
