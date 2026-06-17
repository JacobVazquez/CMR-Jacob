import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { validarAdmin } from "@/lib/permisos";
import { registrarAuditoria } from "@/lib/auditoria";

export async function GET(req: NextRequest) {
  const adminResult = await validarAdmin(); if (adminResult instanceof NextResponse) return adminResult; const { usuario: admin, session: adminSession } = adminResult;

  const [clientes, pagos, citas, historial, usuarios, config] = await Promise.all([
    prisma.cliente.findMany({
      where: { eliminadoEn: null },
      include: { etiquetas: { include: { etiqueta: true } } },
    }),
    prisma.pago.findMany({ where: { eliminadoEn: null } }),
    prisma.cita.findMany({ where: { eliminadoEn: null } }),
    prisma.historialInteraccion.findMany({ where: { eliminadoEn: null } }),
    prisma.usuario.findMany({
      select: {
        id: true,
        nombre: true,
        correo: true,
        rol: true,
        activo: true,
        metaMensual: true,
        comision: true,
        creadoEn: true,
        // passwordHash intentionally excluded
      },
    }),
    prisma.configuracionNegocio.findUnique({ where: { id: "singleton" } }),
  ]);

  await registrarAuditoria({
    usuarioId: admin.id,
    usuarioNombre: admin.nombre,
    accion: "EXPORTAR_DATOS",
    entidad: "Sistema",
    descripcion: "Exportó todos los datos del CRM",
    ip: req.headers.get("x-forwarded-for") ?? undefined,
  });

  const exportData = {
    exportadoEn: new Date().toISOString(),
    exportadoPor: admin.nombre,
    version: "1.0",
    clientes,
    pagos,
    citas,
    historial,
    usuarios,
    config,
  };

  return new NextResponse(JSON.stringify(exportData, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="clave-export-${new Date().toISOString().split("T")[0]}.json"`,
    },
  });
}
