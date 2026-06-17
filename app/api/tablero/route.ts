import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { validarSesion, filtroCliente } from "@/lib/permisos";

export async function GET(req: NextRequest) {
  const sesionResult = await validarSesion(); if (sesionResult instanceof NextResponse) return sesionResult; const { usuario: sesion, session } = sesionResult;

  const ahora = new Date();
  const inicioMes = new Date(ahora.getFullYear(), ahora.getMonth(), 1);
  const finMes = new Date(ahora.getFullYear(), ahora.getMonth() + 1, 0, 23, 59, 59, 999);

  const filtro = filtroCliente(sesion);

  // Last 6 months
  const meses6 = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(ahora.getFullYear(), ahora.getMonth() - (5 - i), 1);
    return {
      inicio: d,
      fin: new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999),
      label: d.toLocaleString("es-MX", { month: "short", year: "numeric" }),
    };
  });

  const [
    nuevosInteresados,
    citasAgendadas,
    propuestasEnviadas,
    clientesGanados,
    ingresosCobradosAgg,
    pagosPendientesAgg,
    config,
    totalEmbudo,
    motivosPerdidaRaw,
  ] = await Promise.all([
    prisma.cliente.count({
      where: { ...filtro, eliminadoEn: null, creadoEn: { gte: inicioMes, lte: finMes } },
    }),
    prisma.cliente.count({
      where: { ...filtro, eliminadoEn: null, etapa: "CITA_AGENDADA", creadoEn: { gte: inicioMes, lte: finMes } },
    }),
    prisma.cliente.count({
      where: { ...filtro, eliminadoEn: null, etapa: "PROPUESTA_ENVIADA", creadoEn: { gte: inicioMes, lte: finMes } },
    }),
    prisma.cliente.count({
      where: { ...filtro, eliminadoEn: null, estadoCartera: "GANADO", actualizadoEn: { gte: inicioMes, lte: finMes } },
    }),
    prisma.pago.aggregate({
      where: { ...filtro, eliminadoEn: null, estatus: "PAGADO", fechaPago: { gte: inicioMes, lte: finMes } },
      _sum: { monto: true },
    }),
    prisma.pago.aggregate({
      where: { ...filtro, eliminadoEn: null, estatus: "PENDIENTE" },
      _sum: { monto: true },
    }),
    prisma.configuracionNegocio.findUnique({ where: { id: "singleton" } }),
    prisma.cliente.aggregate({
      where: { ...filtro, eliminadoEn: null, estadoCartera: "ACTIVO" },
      _sum: { valorEstimado: true },
      _count: true,
    }),
    prisma.cliente.groupBy({
      by: ["motivoPerdida"],
      where: { ...filtro, eliminadoEn: null, estadoCartera: "PERDIDO", motivoPerdida: { not: null } },
      _count: true,
      orderBy: { _count: { motivoPerdida: "desc" } },
      take: 10,
    }),
  ]);

  const ingresosCobrados = ingresosCobradosAgg._sum.monto ?? 0;
  const pagosPendientes = pagosPendientesAgg._sum.monto ?? 0;
  const metaMensual = sesion.metaMensual ?? config?.metaMensual ?? 30;

  // Progress toward monthly goal (clients won)
  const progresoMeta = metaMensual > 0 ? Math.round((clientesGanados / metaMensual) * 100) : 0;

  // Last 6 months stats
  const ultimos6Meses = await Promise.all(
    meses6.map(async ({ inicio, fin, label }) => {
      const [ingresos, ganados] = await Promise.all([
        prisma.pago.aggregate({
          where: { ...filtro, eliminadoEn: null, estatus: "PAGADO", fechaPago: { gte: inicio, lte: fin } },
          _sum: { monto: true },
        }),
        prisma.cliente.count({
          where: { ...filtro, eliminadoEn: null, estadoCartera: "GANADO", actualizadoEn: { gte: inicio, lte: fin } },
        }),
      ]);
      return { mes: label, ingresos: ingresos._sum.monto ?? 0, clientesGanados: ganados };
    })
  );

  // Desglose por origen
  const origenRaw = await prisma.cliente.groupBy({
    by: ["origen"],
    where: { ...filtro, eliminadoEn: null },
    _count: true,
    orderBy: { _count: { origen: "desc" } },
    take: 10,
  });

  const desglosePorOrigen = await Promise.all(
    origenRaw.map(async (o) => {
      const ingresosOrigen = await prisma.pago.aggregate({
        where: {
          ...filtro,
          eliminadoEn: null,
          estatus: "PAGADO",
          cliente: { origen: o.origen },
        },
        _sum: { monto: true },
      });
      return {
        origen: o.origen ?? "Sin origen",
        leads: o._count,
        ingresos: ingresosOrigen._sum.monto ?? 0,
      };
    })
  );

  // Tasa de cierre
  const totalLeads = await prisma.cliente.count({ where: { ...filtro, eliminadoEn: null } });
  const totalGanados = await prisma.cliente.count({ where: { ...filtro, eliminadoEn: null, estadoCartera: "GANADO" } });
  const tasaCierre = totalLeads > 0 ? Math.round((totalGanados / totalLeads) * 100) : 0;

  // Pronóstico del mes (simple linear based on current progress)
  const diasTranscurridos = ahora.getDate();
  const diasEnMes = new Date(ahora.getFullYear(), ahora.getMonth() + 1, 0).getDate();
  const pronosticoMes = diasTranscurridos > 0
    ? Math.round((ingresosCobrados / diasTranscurridos) * diasEnMes)
    : 0;

  return NextResponse.json({
    data: {
      mesActual: {
        nuevosInteresados,
        citasAgendadas,
        propuestasEnviadas,
        clientesGanados,
        ingresosCobrados,
        pagosPendientes,
      },
      metaMensual: {
        meta: metaMensual,
        actual: clientesGanados,
        progreso: progresoMeta,
      },
      ultimos6Meses,
      tasaCierre,
      valorEmbudo: totalEmbudo._sum.valorEstimado ?? 0,
      pronosticoMes,
      desglosePorOrigen,
      motivosPerdida: motivosPerdidaRaw.map((m) => ({
        motivo: m.motivoPerdida ?? "Sin especificar",
        cantidad: m._count,
      })),
    },
  });
}
