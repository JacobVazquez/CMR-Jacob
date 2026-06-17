import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";
import { BadgeEtapa, BadgeTemperatura, BadgeEstado, BadgePago } from "@/components/ui/Badge";
import { ArrowLeft, MessageSquare, Mail, Phone, Building2, Clock, CalendarDays, Wallet, FileText, Sparkles } from "lucide-react";
import { formatDate, formatMoney, formatRelative, formatWhatsApp, estaVencido, diasDesde } from "@/lib/utils";
import { ClienteActionsBar } from "./ClienteActionsBar";

export default async function ClienteDetallePage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const userId = session?.user?.id ?? "";
  const rol = (session?.user as any).rol;
  const { id } = await params;

  const cliente = await prisma.cliente.findUnique({
    where: { id, eliminadoEn: null },
    include: {
      vendedor: { select: { nombre: true } },
      historial: { where: { eliminadoEn: null }, orderBy: { fecha: "desc" }, take: 30 },
      pagos: { where: { eliminadoEn: null }, orderBy: { creadoEn: "desc" } },
      citas: { where: { eliminadoEn: null }, orderBy: { fechaInicio: "desc" }, take: 5 },
      archivos: { where: { eliminadoEn: null }, orderBy: { creadoEn: "desc" } },
      etiquetas: { include: { etiqueta: true } },
    },
  });

  if (!cliente) notFound();
  if (rol !== "ADMIN" && cliente.vendedorId !== userId) notFound();

  const totalPagado = cliente.pagos.filter(p => p.estatus === "PAGADO").reduce((s, p) => s + p.monto, 0);
  const totalPendiente = cliente.pagos.filter(p => p.estatus === "PENDIENTE").reduce((s, p) => s + p.monto, 0);
  const diasSinContacto = diasDesde(cliente.ultimoContacto);
  const waMessage = encodeURIComponent(`Hola ${cliente.nombre.split(" ")[0]}, gracias por tu interés. ¿Te late si agendamos una llamada para platicarte cómo te puedo ayudar?`);
  const waNum = cliente.telefono ? formatWhatsApp(cliente.telefono) : "";

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Back button */}
      <Link href="/clientes" className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 transition-colors">
        <ArrowLeft className="h-4 w-4" /> Volver a Clientes
      </Link>

      {/* Header del cliente */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6">
        <div className="flex flex-wrap items-start gap-4 mb-4">
          <div className="w-14 h-14 rounded-2xl bg-[#5fd08a]/20 flex items-center justify-center text-[#2d8055] dark:text-[#5fd08a] font-bold text-xl flex-shrink-0">
            {cliente.nombre[0]}
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{cliente.nombre}</h1>
            {cliente.empresa && <p className="text-gray-500 dark:text-gray-400 mt-0.5">{cliente.empresaPuesto ? `${cliente.empresaPuesto} en ` : ""}{cliente.empresa}</p>}
            <div className="flex flex-wrap items-center gap-2 mt-2">
              <BadgeEstado estado={cliente.estadoCartera} />
              <BadgeEtapa etapa={cliente.etapa} />
              <BadgeTemperatura temperatura={cliente.temperatura} />
              {cliente.etiquetas.map(e => (
                <span key={e.etiquetaId} className="px-2 py-0.5 rounded-full text-xs font-medium text-white" style={{ backgroundColor: e.etiqueta.color }}>{e.etiqueta.nombre}</span>
              ))}
            </div>
          </div>
          <div className="text-right">
            {cliente.valorEstimado && <div className="text-2xl font-bold text-emerald-600">{formatMoney(cliente.valorEstimado)}</div>}
            {diasSinContacto > 0 && (
              <div className={`text-xs mt-1 ${diasSinContacto > 7 ? "text-red-500 font-semibold" : "text-gray-400"}`}>
                {diasSinContacto} día{diasSinContacto !== 1 ? "s" : ""} sin contacto
              </div>
            )}
          </div>
        </div>

        {/* Próxima acción */}
        {cliente.proximaAccion && (
          <div className={`flex items-start gap-3 p-3 rounded-xl ${estaVencido(cliente.proximaAccionFecha) ? "bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800" : "bg-[#5fd08a]/5 border border-[#5fd08a]/20"}`}>
            <Clock className={`h-4 w-4 mt-0.5 flex-shrink-0 ${estaVencido(cliente.proximaAccionFecha) ? "text-red-500" : "text-[#5fd08a]"}`} />
            <div>
              <div className="text-sm font-medium text-gray-700 dark:text-gray-300">{cliente.proximaAccion}</div>
              {cliente.proximaAccionFecha && <div className={`text-xs mt-0.5 ${estaVencido(cliente.proximaAccionFecha) ? "text-red-500 font-semibold" : "text-gray-400"}`}>{formatDate(cliente.proximaAccionFecha)}</div>}
            </div>
          </div>
        )}

        {/* Botones de contacto */}
        <div className="flex flex-wrap gap-2 mt-4">
          {waNum && (
            <a href={`https://wa.me/${waNum}?text=${waMessage}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#25D366] hover:bg-[#1ebe5d] text-white text-sm font-medium rounded-xl transition-all">
              <MessageSquare className="h-4 w-4" /> WhatsApp
            </a>
          )}
          {cliente.correo && (
            <a href={`mailto:${cliente.correo}?subject=Seguimiento - C.L.A.V.E.&body=Hola ${cliente.nombre.split(" ")[0]},%0D%0A%0D%0A`} className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-500 hover:bg-blue-600 text-white text-sm font-medium rounded-xl transition-all">
              <Mail className="h-4 w-4" /> Enviar correo
            </a>
          )}
          {cliente.telefono && (
            <a href={`tel:${cliente.telefono}`} className="inline-flex items-center gap-2 px-4 py-2.5 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300 text-sm font-medium rounded-xl transition-all">
              <Phone className="h-4 w-4" /> Llamar
            </a>
          )}
        </div>
      </div>

      {/* Acciones de estado + IA (client component) */}
      <ClienteActionsBar cliente={{
        id: cliente.id,
        nombre: cliente.nombre,
        estadoCartera: cliente.estadoCartera,
        etapa: cliente.etapa,
        objecion: cliente.objecion ?? undefined,
        versionEdicion: cliente.versionEdicion,
      }} />

      {/* Información básica */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6">
        <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Información del contacto</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          {[
            ["WhatsApp / Teléfono", cliente.telefono],
            ["Correo", cliente.correo],
            ["Origen", cliente.origen],
            ["Producto de interés", cliente.productoInteres],
            ["Objeción principal", cliente.objecion],
            ["Vendedor asignado", cliente.vendedor?.nombre],
            ["Registro", formatDate(cliente.creadoEn)],
          ].map(([label, val]) => val ? (
            <div key={label as string}>
              <div className="text-xs text-gray-400 mb-0.5">{label as string}</div>
              <div className="text-gray-700 dark:text-gray-300 font-medium">{val as string}</div>
            </div>
          ) : null)}
        </div>
        {cliente.notas && (
          <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800">
            <div className="text-xs text-gray-400 mb-1">Notas</div>
            <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{cliente.notas}</p>
          </div>
        )}
      </div>

      {/* Empresa */}
      {(cliente.empresa || cliente.empresaGiro) && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2"><Building2 className="h-4 w-4 text-blue-400" /> Empresa</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            {[
              ["Empresa", cliente.empresa],
              ["Giro/Industria", cliente.empresaGiro],
              ["Puesto", cliente.empresaPuesto],
              ["RFC", cliente.empresaRfc],
              ["Sitio web", cliente.empresaWeb],
              ["Dirección", cliente.empresaDireccion],
              ["Tamaño", cliente.empresaTamano],
            ].map(([label, val]) => val ? (
              <div key={label as string}>
                <div className="text-xs text-gray-400 mb-0.5">{label as string}</div>
                <div className="text-gray-700 dark:text-gray-300">{val as string}</div>
              </div>
            ) : null)}
          </div>
        </div>
      )}

      {/* Pagos */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6">
        <h2 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2"><Wallet className="h-4 w-4 text-emerald-500" /> Pagos</h2>
        {cliente.pagos.length === 0 ? (
          <p className="text-sm text-gray-400">No hay pagos registrados.</p>
        ) : (
          <>
            {cliente.valorEstimado && (
              <div className="mb-4">
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-500">Cobrado</span>
                  <span className="font-semibold">{formatMoney(totalPagado)} de {formatMoney(cliente.valorEstimado)}</span>
                </div>
                <div className="h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${Math.min(100,(totalPagado/cliente.valorEstimado)*100)}%` }} />
                </div>
                {totalPendiente > 0 && <div className="text-xs text-amber-500 mt-1">Pendiente: {formatMoney(totalPendiente)}</div>}
              </div>
            )}
            <div className="space-y-2">
              {cliente.pagos.map(p => (
                <div key={p.id} className="flex items-center gap-3 py-2 border-b border-gray-50 dark:border-gray-800 last:border-0">
                  <BadgePago estatus={p.estatus} />
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{formatMoney(p.monto)}</span>
                  <span className="text-xs text-gray-400">{p.metodo.replace(/_/g," ")}</span>
                  <span className="text-xs text-gray-400 ml-auto">{p.fechaPago ? formatDate(p.fechaPago) : p.fechaVencimiento ? `Vence ${formatDate(p.fechaVencimiento)}` : "—"}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Historial */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6">
        <h2 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2"><CalendarDays className="h-4 w-4 text-indigo-400" /> Historial de interacciones</h2>
        {cliente.historial.length === 0 ? (
          <p className="text-sm text-gray-400">Sin historial aún.</p>
        ) : (
          <div className="space-y-3">
            {cliente.historial.map(h => (
              <div key={h.id} className="flex gap-3">
                <div className="w-2 h-2 rounded-full bg-[#5fd08a] mt-2 flex-shrink-0" />
                <div className="flex-1 pb-3 border-b border-gray-50 dark:border-gray-800 last:border-0">
                  <div className="text-sm text-gray-700 dark:text-gray-300">{h.descripcion}</div>
                  <div className="text-xs text-gray-400 mt-1 flex gap-3">
                    <span>{formatRelative(h.fecha)}</span>
                    {h.autorNombre && <span>por {h.autorNombre}</span>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Archivos */}
      {cliente.archivos.length > 0 && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2"><FileText className="h-4 w-4 text-amber-400" /> Archivos</h2>
          <div className="space-y-2">
            {cliente.archivos.map(a => (
              <div key={a.id} className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 dark:bg-gray-800/50">
                <FileText className="h-4 w-4 text-gray-400" />
                <span className="text-sm text-gray-700 dark:text-gray-300 flex-1">{a.nombre}</span>
                <span className="text-xs text-gray-400">{a.tipo}</span>
                <span className="text-xs text-gray-400">{formatDate(a.creadoEn)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
