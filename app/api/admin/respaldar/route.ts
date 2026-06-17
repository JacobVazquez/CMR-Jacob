import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { validarAdmin } from "@/lib/permisos";
import { registrarAuditoria } from "@/lib/auditoria";

export async function GET(req: NextRequest) {
  const adminResult = await validarAdmin(); if (adminResult instanceof NextResponse) return adminResult; const { usuario: admin, session: adminSession } = adminResult;

  const [clientes, pagos, citas, historial, usuarios, config, etiquetas, recordatorios, plantillas, auditoria] =
    await Promise.all([
      prisma.cliente.findMany({ include: { etiquetas: true } }),
      prisma.pago.findMany(),
      prisma.cita.findMany(),
      prisma.historialInteraccion.findMany(),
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
          actualizadoEn: true,
          // passwordHash never included
        },
      }),
      prisma.configuracionNegocio.findUnique({ where: { id: "singleton" } }),
      prisma.etiqueta.findMany(),
      prisma.recordatorio.findMany(),
      prisma.plantilla.findMany(),
      prisma.registroAuditoria.findMany({ orderBy: { creadoEn: "desc" }, take: 1000 }),
    ]);

  await registrarAuditoria({
    usuarioId: admin.id,
    usuarioNombre: admin.nombre,
    accion: "RESPALDAR_DATOS",
    entidad: "Sistema",
    descripcion: "Generó un respaldo completo del sistema",
    ip: req.headers.get("x-forwarded-for") ?? undefined,
  });

  const backup = {
    tipo: "RESPALDO_COMPLETO",
    version: "1.0",
    respaldadoEn: new Date().toISOString(),
    respaldadoPor: admin.nombre,
    datos: {
      clientes,
      pagos,
      citas,
      historial,
      usuarios,
      config,
      etiquetas,
      recordatorios,
      plantillas,
      auditoria,
    },
  };

  return new NextResponse(JSON.stringify(backup, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="clave-backup-${new Date().toISOString().split("T")[0]}.json"`,
    },
  });
}
