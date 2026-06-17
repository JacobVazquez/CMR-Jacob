import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { validarSesion } from "@/lib/permisos";
import { registrarAuditoria } from "@/lib/auditoria";
import { EstatusBasePago, MetodoPago } from "@prisma/client";

const actualizarPagoSchema = z.object({
  monto: z.number().positive().optional(),
  metodo: z.nativeEnum(MetodoPago).optional(),
  estatus: z.nativeEnum(EstatusBasePago).optional(),
  fechaPago: z.string().datetime({ offset: true }).optional().or(z.null()),
  fechaVencimiento: z.string().datetime({ offset: true }).optional().or(z.null()),
  concepto: z.string().optional().or(z.null()),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const sesionResult = await validarSesion(); if (sesionResult instanceof NextResponse) return sesionResult; const { usuario: sesion, session } = sesionResult;

  if (sesion.rol === "SOLO_LECTURA") {
    return NextResponse.json({ error: "Sin permiso para editar pagos" }, { status: 403 });
  }

  const pago = await prisma.pago.findUnique({ where: { id: (await params).id, eliminadoEn: null } });
  if (!pago) return NextResponse.json({ error: "Pago no encontrado" }, { status: 404 });

  if (sesion.rol === "VENDEDOR" && pago.vendedorId !== sesion.id) {
    return NextResponse.json({ error: "Sin permiso para editar este pago" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = actualizarPagoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos", detalles: parsed.error.flatten() }, { status: 400 });
  }

  const { fechaPago, fechaVencimiento, ...rest } = parsed.data;

  const updated = await prisma.pago.update({
    where: { id: (await params).id },
    data: {
      ...rest,
      ...(fechaPago !== undefined && { fechaPago: fechaPago ? new Date(fechaPago) : null }),
      ...(fechaVencimiento !== undefined && { fechaVencimiento: fechaVencimiento ? new Date(fechaVencimiento) : null }),
    },
  });

  await registrarAuditoria({
    usuarioId: sesion.id,
    usuarioNombre: sesion.nombre,
    accion: "EDITAR_PAGO",
    entidad: "Pago",
    entidadId: (await params).id,
    descripcion: `Actualizó el pago ${pago.folio ?? (await params).id}`,
    ip: req.headers.get("x-forwarded-for") ?? undefined,
  });

  return NextResponse.json({ data: updated });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const sesionResult = await validarSesion(); if (sesionResult instanceof NextResponse) return sesionResult; const { usuario: sesion, session } = sesionResult;

  if (sesion.rol === "SOLO_LECTURA") {
    return NextResponse.json({ error: "Sin permiso para eliminar pagos" }, { status: 403 });
  }

  const pago = await prisma.pago.findUnique({ where: { id: (await params).id, eliminadoEn: null } });
  if (!pago) return NextResponse.json({ error: "Pago no encontrado" }, { status: 404 });

  if (sesion.rol === "VENDEDOR" && pago.vendedorId !== sesion.id) {
    return NextResponse.json({ error: "Sin permiso para eliminar este pago" }, { status: 403 });
  }

  await prisma.pago.update({
    where: { id: (await params).id },
    data: { eliminadoEn: new Date() },
  });

  await registrarAuditoria({
    usuarioId: sesion.id,
    usuarioNombre: sesion.nombre,
    accion: "ELIMINAR_PAGO",
    entidad: "Pago",
    entidadId: (await params).id,
    descripcion: `Eliminó el pago ${pago.folio ?? (await params).id}`,
    ip: req.headers.get("x-forwarded-for") ?? undefined,
  });

  return NextResponse.json({ data: { mensaje: "Pago eliminado correctamente" } });
}
