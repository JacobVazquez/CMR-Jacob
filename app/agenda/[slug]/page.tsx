import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { AgendaPublicaClient } from "./AgendaPublicaClient";

export default async function AgendaPublicaPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const pagina = await prisma.paginaAgenda.findUnique({
    where: { slug, activa: true },
    include: { usuario: { select: { nombre: true, avatarUrl: true } } },
  });

  if (!pagina) notFound();

  // Get available slots for next 7 days
  const ahora = new Date();
  const slots: string[] = [];
  for (let d = 1; d <= 7; d++) {
    const dia = new Date(ahora);
    dia.setDate(dia.getDate() + d);
    if (dia.getDay() === 0 || dia.getDay() === 6) continue; // skip weekends
    for (let h = 9; h < 18; h++) {
      const slot = new Date(dia);
      slot.setHours(h, 0, 0, 0);
      slots.push(slot.toISOString());
    }
  }

  // Get existing appointments
  const fechaInicio = new Date();
  fechaInicio.setDate(fechaInicio.getDate() + 1);
  const fechaFin = new Date();
  fechaFin.setDate(fechaFin.getDate() + 8);

  const citasExistentes = await prisma.cita.findMany({
    where: { vendedorId: pagina.usuarioId, fechaInicio: { gte: fechaInicio, lte: fechaFin }, eliminadoEn: null },
    select: { fechaInicio: true },
  });

  const ocupados = citasExistentes.map(c => c.fechaInicio.toISOString());
  const slotsLibres = slots.filter(s => !ocupados.some(o => o.slice(0, 16) === s.slice(0, 16)));

  return (
    <AgendaPublicaClient
      slug={slug}
      vendedorNombre={pagina.usuario?.nombre ?? "Vendedor"}
      titulo={pagina.titulo ?? `Agenda con ${pagina.usuario?.nombre ?? "nosotros"}`}
      slotsLibres={slotsLibres}
    />
  );
}
