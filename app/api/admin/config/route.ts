import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { validarSesion, validarAdmin } from "@/lib/permisos";
import { registrarAuditoria } from "@/lib/auditoria";

const actualizarConfigSchema = z.object({
  nombre: z.string().min(1).optional(),
  logoUrl: z.string().url().optional().or(z.null()),
  colorMarca: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  moneda: z.string().min(1).optional(),
  simboloMoneda: z.string().min(1).optional(),
  husoHorario: z.string().optional(),
  horarioInicio: z.number().min(0).max(23).optional(),
  horarioFin: z.number().min(0).max(23).optional(),
  duracionCita: z.number().min(15).max(120).optional(),
  metaMensual: z.number().min(1).optional(),
  mensajeWhatsApp: z.string().optional(),
  umbralEstancamiento: z.number().min(1).optional(),
  comisionGlobal: z.number().min(0).max(100).optional().or(z.null()),
  motivosPerdida: z.array(z.string()).optional(),
});

export async function GET(req: NextRequest) {
  const sesionResult = await validarSesion(); if (sesionResult instanceof NextResponse) return sesionResult; const { usuario: sesion, session } = sesionResult;

  let config = await prisma.configuracionNegocio.findUnique({ where: { id: "singleton" } });

  if (!config) {
    config = await prisma.configuracionNegocio.create({ data: { id: "singleton" } });
  }

  return NextResponse.json({ data: config });
}

export async function PATCH(req: NextRequest) {
  const adminResult = await validarAdmin(); if (adminResult instanceof NextResponse) return adminResult; const { usuario: admin, session: adminSession } = adminResult;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = actualizarConfigSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos", detalles: parsed.error.flatten() }, { status: 400 });
  }

  const config = await prisma.configuracionNegocio.upsert({
    where: { id: "singleton" },
    create: { id: "singleton", ...parsed.data },
    update: parsed.data,
  });

  await registrarAuditoria({
    usuarioId: admin.id,
    usuarioNombre: admin.nombre,
    accion: "ACTUALIZAR_CONFIG",
    entidad: "ConfiguracionNegocio",
    entidadId: "singleton",
    descripcion: "Actualizó la configuración del negocio",
    ip: req.headers.get("x-forwarded-for") ?? undefined,
  });

  return NextResponse.json({ data: config });
}
