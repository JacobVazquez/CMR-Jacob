import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { validarSesion } from "@/lib/permisos";

const actualizarRecordatorioSchema = z.object({
  accion: z.enum(["completar", "posponer"]).optional(),
  titulo: z.string().min(1).optional(),
  descripcion: z.string().optional().or(z.null()),
  fecha: z.string().datetime({ offset: true }).optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const sesionResult = await validarSesion(); if (sesionResult instanceof NextResponse) return sesionResult; const { usuario: sesion, session } = sesionResult;

  const recordatorio = await prisma.recordatorio.findUnique({ where: { id: (await params).id } });
  if (!recordatorio) return NextResponse.json({ error: "Recordatorio no encontrado" }, { status: 404 });

  if (recordatorio.usuarioId !== sesion.id) {
    return NextResponse.json({ error: "Sin permiso para modificar este recordatorio" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = actualizarRecordatorioSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos", detalles: parsed.error.flatten() }, { status: 400 });
  }

  const { accion, fecha, ...rest } = parsed.data;

  let updateData: Record<string, unknown> = { ...rest };

  if (accion === "completar") {
    updateData.completado = true;
  } else if (accion === "posponer") {
    const nuevaFecha = new Date(recordatorio.fecha);
    nuevaFecha.setDate(nuevaFecha.getDate() + 1);
    updateData.fecha = nuevaFecha;
    updateData.pospuesto = true;
  } else if (fecha) {
    updateData.fecha = new Date(fecha);
  }

  const updated = await prisma.recordatorio.update({
    where: { id: (await params).id },
    data: updateData,
  });

  return NextResponse.json({ data: updated });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const sesionResult = await validarSesion(); if (sesionResult instanceof NextResponse) return sesionResult; const { usuario: sesion, session } = sesionResult;

  const recordatorio = await prisma.recordatorio.findUnique({ where: { id: (await params).id } });
  if (!recordatorio) return NextResponse.json({ error: "Recordatorio no encontrado" }, { status: 404 });

  if (recordatorio.usuarioId !== sesion.id && sesion.rol !== "ADMIN") {
    return NextResponse.json({ error: "Sin permiso para eliminar este recordatorio" }, { status: 403 });
  }

  await prisma.recordatorio.delete({ where: { id: (await params).id } });

  return NextResponse.json({ data: { mensaje: "Recordatorio eliminado" } });
}
