import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { validarSesion, puedeEditarCliente } from "@/lib/permisos";

const etiquetaSchema = z.object({
  etiquetaId: z.string().min(1, "El ID de etiqueta es requerido"),
});

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const sesionResult = await validarSesion(); if (sesionResult instanceof NextResponse) return sesionResult; const { usuario: sesion, session } = sesionResult;

  const cliente = await prisma.cliente.findUnique({ where: { id: (await params).id, eliminadoEn: null } });
  if (!cliente) return NextResponse.json({ error: "Cliente no encontrado" }, { status: 404 });

  if (!puedeEditarCliente(sesion, cliente.vendedorId)) {
    return NextResponse.json({ error: "Sin permiso para modificar etiquetas de este cliente" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = etiquetaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos", detalles: parsed.error.flatten() }, { status: 400 });
  }

  const etiqueta = await prisma.etiqueta.findUnique({ where: { id: parsed.data.etiquetaId } });
  if (!etiqueta) return NextResponse.json({ error: "Etiqueta no encontrada" }, { status: 404 });

  // Upsert to avoid duplicates
  await prisma.clienteEtiqueta.upsert({
    where: { clienteId_etiquetaId: { clienteId: (await params).id, etiquetaId: parsed.data.etiquetaId } },
    create: { clienteId: (await params).id, etiquetaId: parsed.data.etiquetaId },
    update: {},
  });

  return NextResponse.json({ data: { mensaje: "Etiqueta agregada" } }, { status: 201 });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const sesionResult = await validarSesion(); if (sesionResult instanceof NextResponse) return sesionResult; const { usuario: sesion, session } = sesionResult;

  const cliente = await prisma.cliente.findUnique({ where: { id: (await params).id, eliminadoEn: null } });
  if (!cliente) return NextResponse.json({ error: "Cliente no encontrado" }, { status: 404 });

  if (!puedeEditarCliente(sesion, cliente.vendedorId)) {
    return NextResponse.json({ error: "Sin permiso para modificar etiquetas de este cliente" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = etiquetaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos", detalles: parsed.error.flatten() }, { status: 400 });
  }

  await prisma.clienteEtiqueta.deleteMany({
    where: { clienteId: (await params).id, etiquetaId: parsed.data.etiquetaId },
  });

  return NextResponse.json({ data: { mensaje: "Etiqueta removida" } });
}
