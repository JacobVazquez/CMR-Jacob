import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { validarAdmin } from "@/lib/permisos";
import { registrarAuditoria } from "@/lib/auditoria";

const hace30Dias = () => new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

export async function GET(req: NextRequest) {
  const adminResult = await validarAdmin(); if (adminResult instanceof NextResponse) return adminResult; const { usuario: admin, session: adminSession } = adminResult;

  const desde = hace30Dias();

  const [clientes, pagos, citas, historial, archivos] = await Promise.all([
    prisma.cliente.findMany({
      where: { eliminadoEn: { gte: desde, not: null } },
      orderBy: { eliminadoEn: "desc" },
      select: { id: true, nombre: true, empresa: true, eliminadoEn: true, vendedorId: true },
    }),
    prisma.pago.findMany({
      where: { eliminadoEn: { gte: desde, not: null } },
      orderBy: { eliminadoEn: "desc" },
      include: { cliente: { select: { id: true, nombre: true } } },
    }),
    prisma.cita.findMany({
      where: { eliminadoEn: { gte: desde, not: null } },
      orderBy: { eliminadoEn: "desc" },
      include: { cliente: { select: { id: true, nombre: true } } },
    }),
    prisma.historialInteraccion.findMany({
      where: { eliminadoEn: { gte: desde, not: null } },
      orderBy: { eliminadoEn: "desc" },
      include: { cliente: { select: { id: true, nombre: true } } },
    }),
    prisma.archivoCliente.findMany({
      where: { eliminadoEn: { gte: desde, not: null } },
      orderBy: { eliminadoEn: "desc" },
      select: { id: true, nombre: true, tipo: true, mimeType: true, tamanoBytes: true, clienteId: true, eliminadoEn: true },
    }),
  ]);

  return NextResponse.json({
    data: { clientes, pagos, citas, historial, archivos },
    meta: {
      total: clientes.length + pagos.length + citas.length + historial.length + archivos.length,
    },
  });
}

export async function DELETE(req: NextRequest) {
  const adminResult = await validarAdmin(); if (adminResult instanceof NextResponse) return adminResult; const { usuario: admin, session: adminSession } = adminResult;

  const { searchParams } = new URL(req.url);
  const confirmar = searchParams.get("confirmar");

  if (confirmar !== "si") {
    return NextResponse.json(
      { error: "Debes confirmar la acción con ?confirmar=si para vaciar la papelera" },
      { status: 400 }
    );
  }

  const desde = hace30Dias();

  await prisma.$transaction(async (tx) => {
    // Delete files first (they reference clients)
    await tx.archivoCliente.deleteMany({ where: { eliminadoEn: { gte: desde, not: null } } });
    await tx.historialInteraccion.deleteMany({ where: { eliminadoEn: { gte: desde, not: null } } });
    await tx.pago.deleteMany({ where: { eliminadoEn: { gte: desde, not: null } } });
    await tx.cita.deleteMany({ where: { eliminadoEn: { gte: desde, not: null } } });
    await tx.cliente.deleteMany({ where: { eliminadoEn: { gte: desde, not: null } } });
  });

  await registrarAuditoria({
    usuarioId: admin.id,
    usuarioNombre: admin.nombre,
    accion: "VACIAR_PAPELERA",
    entidad: "Sistema",
    descripcion: "Vació la papelera (eliminación permanente de registros de los últimos 30 días)",
    ip: req.headers.get("x-forwarded-for") ?? undefined,
  });

  return NextResponse.json({ data: { mensaje: "Papelera vaciada correctamente" } });
}
