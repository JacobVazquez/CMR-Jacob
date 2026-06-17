import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { validarAdmin } from "@/lib/permisos";
import { registrarAuditoria } from "@/lib/auditoria";

const restaurarSchema = z.object({
  tipo: z.enum(["cliente", "pago", "cita", "historial", "archivo"]),
  id: z.string().min(1, "El ID es requerido"),
});

export async function POST(req: NextRequest) {
  const adminResult = await validarAdmin(); if (adminResult instanceof NextResponse) return adminResult; const { usuario: admin, session: adminSession } = adminResult;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = restaurarSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos", detalles: parsed.error.flatten() }, { status: 400 });
  }

  const { tipo, id } = parsed.data;

  let restaurado: Record<string, unknown> | null = null;

  switch (tipo) {
    case "cliente": {
      const rec = await prisma.cliente.findUnique({ where: { id } });
      if (!rec || !rec.eliminadoEn) return NextResponse.json({ error: "Registro no encontrado en papelera" }, { status: 404 });
      restaurado = await prisma.cliente.update({ where: { id }, data: { eliminadoEn: null } }) as Record<string, unknown>;
      break;
    }
    case "pago": {
      const rec = await prisma.pago.findUnique({ where: { id } });
      if (!rec || !rec.eliminadoEn) return NextResponse.json({ error: "Registro no encontrado en papelera" }, { status: 404 });
      restaurado = await prisma.pago.update({ where: { id }, data: { eliminadoEn: null } }) as Record<string, unknown>;
      break;
    }
    case "cita": {
      const rec = await prisma.cita.findUnique({ where: { id } });
      if (!rec || !rec.eliminadoEn) return NextResponse.json({ error: "Registro no encontrado en papelera" }, { status: 404 });
      restaurado = await prisma.cita.update({ where: { id }, data: { eliminadoEn: null } }) as Record<string, unknown>;
      break;
    }
    case "historial": {
      const rec = await prisma.historialInteraccion.findUnique({ where: { id } });
      if (!rec || !rec.eliminadoEn) return NextResponse.json({ error: "Registro no encontrado en papelera" }, { status: 404 });
      restaurado = await prisma.historialInteraccion.update({ where: { id }, data: { eliminadoEn: null } }) as Record<string, unknown>;
      break;
    }
    case "archivo": {
      const rec = await prisma.archivoCliente.findUnique({ where: { id } });
      if (!rec || !rec.eliminadoEn) return NextResponse.json({ error: "Registro no encontrado en papelera" }, { status: 404 });
      restaurado = await prisma.archivoCliente.update({ where: { id }, data: { eliminadoEn: null } }) as Record<string, unknown>;
      break;
    }
  }

  await registrarAuditoria({
    usuarioId: admin.id,
    usuarioNombre: admin.nombre,
    accion: "RESTAURAR_REGISTRO",
    entidad: tipo,
    entidadId: id,
    descripcion: `Restauró ${tipo} con ID ${id} desde la papelera`,
    ip: req.headers.get("x-forwarded-for") ?? undefined,
  });

  return NextResponse.json({ data: restaurado });
}
