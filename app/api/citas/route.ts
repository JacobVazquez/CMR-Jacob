import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { validarSesion, filtroCliente } from "@/lib/permisos";
import { registrarAuditoria } from "@/lib/auditoria";

const crearCitaSchema = z.object({
  clienteId: z.string().optional(),
  titulo: z.string().min(1, "El título es requerido"),
  fechaInicio: z.string().datetime({ offset: true }),
  fechaFin: z.string().datetime({ offset: true }),
  notas: z.string().optional(),
  vendedorId: z.string().optional(),
});

function redondearA30Min(fecha: Date): Date {
  const ms = 30 * 60 * 1000;
  return new Date(Math.round(fecha.getTime() / ms) * ms);
}

export async function GET(req: NextRequest) {
  const sesionResult = await validarSesion(); if (sesionResult instanceof NextResponse) return sesionResult; const { usuario: sesion, session } = sesionResult;

  const { searchParams } = new URL(req.url);
  const page = Math.max(1, Number(searchParams.get("page") ?? "1"));
  const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") ?? "25")));
  const skip = (page - 1) * limit;

  const vendedorId = searchParams.get("vendedorId");
  const fechaDesde = searchParams.get("fechaDesde");
  const fechaHasta = searchParams.get("fechaHasta");

  const filtroVendedor = sesion.rol === "ADMIN"
    ? (vendedorId ? { vendedorId } : {})
    : { vendedorId: sesion.id };

  const where: Record<string, unknown> = {
    ...filtroVendedor,
    eliminadoEn: null,
    ...(fechaDesde && { fechaInicio: { gte: new Date(fechaDesde) } }),
    ...(fechaHasta && {
      fechaInicio: {
        ...(fechaDesde ? { gte: new Date(fechaDesde) } : {}),
        lte: new Date(fechaHasta),
      },
    }),
  };

  const [total, citas] = await Promise.all([
    prisma.cita.count({ where }),
    prisma.cita.findMany({
      where,
      skip,
      take: limit,
      orderBy: { fechaInicio: "asc" },
      include: {
        cliente: { select: { id: true, nombre: true, empresa: true } },
        vendedor: { select: { id: true, nombre: true } },
      },
    }),
  ]);

  return NextResponse.json({
    data: citas,
    meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
  });
}

export async function POST(req: NextRequest) {
  const sesionResult = await validarSesion(); if (sesionResult instanceof NextResponse) return sesionResult; const { usuario: sesion, session } = sesionResult;

  if (sesion.rol === "SOLO_LECTURA") {
    return NextResponse.json({ error: "Sin permiso para crear citas" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = crearCitaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos", detalles: parsed.error.flatten() }, { status: 400 });
  }

  const data = parsed.data;
  const vendedorId = sesion.rol === "ADMIN" && data.vendedorId ? data.vendedorId : sesion.id;

  const fechaInicio = new Date(data.fechaInicio);
  const fechaFin = new Date(data.fechaFin);

  if (fechaFin <= fechaInicio) {
    return NextResponse.json({ error: "La fecha de fin debe ser posterior a la fecha de inicio" }, { status: 400 });
  }

  // Validate business hours (09:00-18:00)
  const horaInicio = fechaInicio.getHours();
  const horaFin = fechaFin.getHours() + (fechaFin.getMinutes() > 0 ? 1 : 0);
  if (horaInicio < 9 || horaFin > 18) {
    return NextResponse.json({ error: "Las citas deben estar dentro del horario de 09:00 a 18:00" }, { status: 400 });
  }

  // Check for overlapping appointments
  const traslape = await prisma.cita.findFirst({
    where: {
      vendedorId,
      eliminadoEn: null,
      OR: [
        { fechaInicio: { lt: fechaFin }, fechaFin: { gt: fechaInicio } },
      ],
    },
  });

  if (traslape) {
    return NextResponse.json(
      { error: "Ya existe una cita agendada en ese horario para este vendedor" },
      { status: 409 }
    );
  }

  const cita = await prisma.$transaction(async (tx) => {
    const c = await tx.cita.create({
      data: {
        clienteId: data.clienteId,
        vendedorId,
        titulo: data.titulo,
        fechaInicio,
        fechaFin,
        notas: data.notas,
      },
    });

    if (data.clienteId) {
      await tx.historialInteraccion.create({
        data: {
          clienteId: data.clienteId,
          tipo: "CITA",
          descripcion: `Cita agendada: "${data.titulo}" para ${fechaInicio.toISOString()}`,
          autorId: sesion.id,
          autorNombre: sesion.nombre,
          metadata: JSON.stringify({ citaId: c.id }),
        },
      });

      await tx.cliente.update({
        where: { id: data.clienteId },
        data: { etapa: "CITA_AGENDADA", proximaAccionFecha: fechaInicio },
      });
    }

    return c;
  });

  await registrarAuditoria({
    usuarioId: sesion.id,
    usuarioNombre: sesion.nombre,
    accion: "CREAR_CITA",
    entidad: "Cita",
    entidadId: cita.id,
    descripcion: `Creó cita "${data.titulo}"`,
    ip: req.headers.get("x-forwarded-for") ?? undefined,
  });

  return NextResponse.json({ data: cita }, { status: 201 });
}
