import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { validarAdmin } from "@/lib/permisos";

const actualizarEtiquetaSchema = z.object({
  nombre: z.string().min(1).optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const adminResult = await validarAdmin(); if (adminResult instanceof NextResponse) return adminResult; const { usuario: admin, session: adminSession } = adminResult;

  const etiqueta = await prisma.etiqueta.findUnique({ where: { id: (await params).id } });
  if (!etiqueta) return NextResponse.json({ error: "Etiqueta no encontrada" }, { status: 404 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = actualizarEtiquetaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos", detalles: parsed.error.flatten() }, { status: 400 });
  }

  if (parsed.data.nombre) {
    const dup = await prisma.etiqueta.findFirst({
      where: { nombre: parsed.data.nombre, id: { not: (await params).id } },
    });
    if (dup) return NextResponse.json({ error: "Ya existe una etiqueta con ese nombre" }, { status: 409 });
  }

  const updated = await prisma.etiqueta.update({
    where: { id: (await params).id },
    data: parsed.data,
  });

  return NextResponse.json({ data: updated });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const adminResult = await validarAdmin(); if (adminResult instanceof NextResponse) return adminResult; const { usuario: admin, session: adminSession } = adminResult;

  const etiqueta = await prisma.etiqueta.findUnique({ where: { id: (await params).id } });
  if (!etiqueta) return NextResponse.json({ error: "Etiqueta no encontrada" }, { status: 404 });

  // Remove from all clients then delete the tag
  await prisma.$transaction(async (tx) => {
    await tx.clienteEtiqueta.deleteMany({ where: { etiquetaId: (await params).id } });
    await tx.etiqueta.delete({ where: { id: (await params).id } });
  });

  return NextResponse.json({ data: { mensaje: "Etiqueta eliminada y removida de todos los clientes" } });
}
