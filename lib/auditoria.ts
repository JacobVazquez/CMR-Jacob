import { prisma } from "@/lib/prisma";

export async function registrarAuditoria({
  usuarioId,
  usuarioNombre,
  accion,
  entidad,
  entidadId,
  descripcion,
  ip,
}: {
  usuarioId?: string;
  usuarioNombre?: string;
  accion: string;
  entidad: string;
  entidadId?: string;
  descripcion: string;
  ip?: string;
}) {
  try {
    await prisma.registroAuditoria.create({
      data: { usuarioId, usuarioNombre, accion, entidad, entidadId, descripcion, ip },
    });
  } catch {
    // No rompe el flujo principal si falla la auditoría
  }
}
