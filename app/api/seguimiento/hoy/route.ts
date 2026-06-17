import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { validarSesion } from "@/lib/permisos";

export async function GET(req: NextRequest) {
  const sesionResult = await validarSesion(); if (sesionResult instanceof NextResponse) return sesionResult; const { usuario: sesion, session } = sesionResult;

  const ahora = new Date();
  const hoyInicio = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate(), 0, 0, 0);
  const hoyFin = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate(), 23, 59, 59, 999);

  const hace24h = new Date(ahora.getTime() - 24 * 60 * 60 * 1000);

  const filtroVendedor = sesion.rol === "ADMIN" ? {} : { vendedorId: sesion.id };

  const [
    clientesContactarHoy,
    accionesVencidas,
    sinProximaAccion,
    leadsFrios,
    citasHoy,
  ] = await Promise.all([
    // Clients with proximaAccionFecha = today, active
    prisma.cliente.findMany({
      where: {
        ...filtroVendedor,
        eliminadoEn: null,
        estadoCartera: "ACTIVO",
        proximaAccionFecha: { gte: hoyInicio, lte: hoyFin },
      },
      orderBy: [
        { temperatura: "asc" }, // CALIENTE first (asc alphabetically C < F < T)
        { proximaAccionFecha: "asc" },
      ],
      include: { vendedor: { select: { id: true, nombre: true } } },
    }),

    // Overdue active clients
    prisma.cliente.findMany({
      where: {
        ...filtroVendedor,
        eliminadoEn: null,
        estadoCartera: "ACTIVO",
        proximaAccionFecha: { lt: hoyInicio },
      },
      orderBy: { proximaAccionFecha: "asc" },
      include: { vendedor: { select: { id: true, nombre: true } } },
    }),

    // Active clients with no proximaAccion set
    prisma.cliente.findMany({
      where: {
        ...filtroVendedor,
        eliminadoEn: null,
        estadoCartera: "ACTIVO",
        proximaAccionFecha: null,
      },
      orderBy: { creadoEn: "desc" },
      take: 50,
      include: { vendedor: { select: { id: true, nombre: true } } },
    }),

    // NUEVO stage leads created >24h ago still not CONTACTADO
    prisma.cliente.findMany({
      where: {
        ...filtroVendedor,
        eliminadoEn: null,
        etapa: "NUEVO",
        primerContacto: { lt: hace24h },
      },
      orderBy: { primerContacto: "asc" },
      include: { vendedor: { select: { id: true, nombre: true } } },
    }),

    // Today's appointments
    prisma.cita.findMany({
      where: {
        ...filtroVendedor,
        eliminadoEn: null,
        fechaInicio: { gte: hoyInicio, lte: hoyFin },
      },
      orderBy: { fechaInicio: "asc" },
      include: {
        cliente: { select: { id: true, nombre: true, empresa: true } },
      },
    }),
  ]);

  // Sort clientesContactarHoy by temperatura: CALIENTE > TIBIO > FRIO
  const ordenTemperatura: Record<string, number> = { CALIENTE: 0, TIBIO: 1, FRIO: 2 };
  const clientesOrdenados = [...clientesContactarHoy].sort(
    (a, b) => (ordenTemperatura[a.temperatura] ?? 1) - (ordenTemperatura[b.temperatura] ?? 1)
  );

  return NextResponse.json({
    data: {
      clientesContactarHoy: clientesOrdenados,
      accionesVencidas,
      sinProximaAccion,
      leadsFrios,
      citasHoy,
      resumen: {
        totalContactarHoy: clientesContactarHoy.length,
        totalVencidas: accionesVencidas.length,
        totalSinAccion: sinProximaAccion.length,
        totalLeadsFrios: leadsFrios.length,
        totalCitasHoy: citasHoy.length,
      },
    },
  });
}
