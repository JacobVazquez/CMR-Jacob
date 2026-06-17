import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { validarSesion } from "@/lib/permisos";

const actualizarPlantillaSchema = z.object({
  nombre: z.string().min(1).optional(),
  tipo: z.string().min(1).optional(),
  etapa: z.string().optional().or(z.null()),
  objecion: z.string().optional().or(z.null()),
  contenido: z.string().min(1).optional(),
  esFavorita: z.boolean().optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const sesionResult = await validarSesion(); if (sesionResult instanceof NextResponse) return sesionResult; const { usuario: sesion, session } = sesionResult;

  const plantilla = await prisma.plantilla.findUnique({ where: { id: (await params).id } });
  if (!plantilla) return NextResponse.json({ error: "Plantilla no encontrada" }, { status: 404 });

  // System templates can only be edited by admin
  if (plantilla.esSistema && sesion.rol !== "ADMIN") {
    return NextResponse.json({ error: "Solo los administradores pueden editar plantillas del sistema" }, { status: 403 });
  }

  // User can only edit their own non-system templates
  if (!plantilla.esSistema && plantilla.usuarioId !== sesion.id && sesion.rol !== "ADMIN") {
    return NextResponse.json({ error: "Sin permiso para editar esta plantilla" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = actualizarPlantillaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos", detalles: parsed.error.flatten() }, { status: 400 });
  }

  const updated = await prisma.plantilla.update({
    where: { id: (await params).id },
    data: parsed.data,
  });

  return NextResponse.json({ data: updated });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const sesionResult = await validarSesion(); if (sesionResult instanceof NextResponse) return sesionResult; const { usuario: sesion, session } = sesionResult;

  const plantilla = await prisma.plantilla.findUnique({ where: { id: (await params).id } });
  if (!plantilla) return NextResponse.json({ error: "Plantilla no encontrada" }, { status: 404 });

  if (plantilla.esSistema && sesion.rol !== "ADMIN") {
    return NextResponse.json({ error: "Solo los administradores pueden eliminar plantillas del sistema" }, { status: 403 });
  }

  if (!plantilla.esSistema && plantilla.usuarioId !== sesion.id && sesion.rol !== "ADMIN") {
    return NextResponse.json({ error: "Sin permiso para eliminar esta plantilla" }, { status: 403 });
  }

  await prisma.plantilla.delete({ where: { id: (await params).id } });

  return NextResponse.json({ data: { mensaje: "Plantilla eliminada" } });
}
