import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { validarSesion } from "@/lib/permisos";
import { registrarAuditoria } from "@/lib/auditoria";

const actualizarCitaSchema = z.object({
  titulo: z.string().min(1).optional(),
  fechaInicio: z.string().datetime({ offset: true }).optional(),
  fechaFin: z.string().datetime({ offset: true }).optional(),
  notas: z.string().optional().or(z.null()),
  estatus: z.string().optional(),
  clienteId: z.string().optional().or(z.null()),
});

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const sesionResult = await validarSesion(); if (sesionResult instanceof NextResponse) return sesionResult; const { usuario: sesion, session } = sesionResult;

  const cita = await prisma.cita.findUnique({
    where: { id: (await params).id, eliminadoEn: null },
    include: {
      cliente: { select: { id: true, nombre: true, empresa: true, telefono: true } },
      vendedor: { select: { id: true, nombre: true } },
    },
  });

  if (!cita) return NextResponse.json({ error: "Cita no encontrada" }, { status: 404 });

  if (sesion.rol !== "ADMIN" && cita.vendedorId !== sesion.id) {
    return NextResponse.json({ error: "Sin acceso a esta cita" }, { status: 403 });
  }

  return NextResponse.json({ data: cita });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const sesionResult = await validarSesion(); if (sesionResult instanceof NextResponse) return sesionResult; const { usuario: sesion, session } = sesionResult;

  if (sesion.rol === "SOLO_LECTURA") {
    return NextResponse.json({ error: "Sin permiso para editar citas" }, { status: 403 });
  }

  const cita = await prisma.cita.findUnique({ where: { id: (await params).id, eliminadoEn: null } });
  if (!cita) return NextResponse.json({ error: "Cita no encontrada" }, { status: 404 });

  if (sesion.rol !== "ADMIN" && cita.vendedorId !== sesion.id) {
    return NextResponse.json({ error: "Sin permiso para editar esta cita" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = actualizarCitaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos", detalles: parsed.error.flatten() }, { status: 400 });
  }

  const { fechaInicio, fechaFin, ...rest } = parsed.data;

  const updated = await prisma.cita.update({
    where: { id: (await params).id },
    data: {
      ...rest,
      ...(fechaInicio && { fechaInicio: new Date(fechaInicio) }),
      ...(fechaFin && { fechaFin: new Date(fechaFin) }),
    },
  });

  return NextResponse.json({ data: updated });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const sesionResult = await validarSesion(); if (sesionResult instanceof NextResponse) return sesionResult; const { usuario: sesion, session } = sesionResult;

  if (sesion.rol === "SOLO_LECTURA") {
    return NextResponse.json({ error: "Sin permiso para eliminar citas" }, { status: 403 });
  }

  const cita = await prisma.cita.findUnique({ where: { id: (await params).id, eliminadoEn: null } });
  if (!cita) return NextResponse.json({ error: "Cita no encontrada" }, { status: 404 });

  if (sesion.rol !== "ADMIN" && cita.vendedorId !== sesion.id) {
    return NextResponse.json({ error: "Sin permiso para eliminar esta cita" }, { status: 403 });
  }

  await prisma.cita.update({
    where: { id: (await params).id },
    data: { eliminadoEn: new Date() },
  });

  await registrarAuditoria({
    usuarioId: sesion.id,
    usuarioNombre: sesion.nombre,
    accion: "ELIMINAR_CITA",
    entidad: "Cita",
    entidadId: (await params).id,
    descripcion: `Eliminó la cita "${cita.titulo}"`,
    ip: req.headers.get("x-forwarded-for") ?? undefined,
  });

  return NextResponse.json({ data: { mensaje: "Cita eliminada correctamente" } });
}
