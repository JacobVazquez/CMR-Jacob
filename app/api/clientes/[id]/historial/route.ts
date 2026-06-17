import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { validarSesion, puedeVerCliente, puedeEditarCliente } from "@/lib/permisos";

const agregarHistorialSchema = z.object({
  tipo: z.string().min(1, "El tipo es requerido"),
  descripcion: z.string().min(1, "La descripción es requerida"),
  fechaEditable: z.string().datetime({ offset: true }).optional(),
});

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const sesionResult = await validarSesion(); if (sesionResult instanceof NextResponse) return sesionResult; const { usuario: sesion, session } = sesionResult;

  const cliente = await prisma.cliente.findUnique({ where: { id: (await params).id, eliminadoEn: null } });
  if (!cliente) return NextResponse.json({ error: "Cliente no encontrado" }, { status: 404 });

  if (!puedeVerCliente(sesion, cliente.vendedorId)) {
    return NextResponse.json({ error: "Sin acceso a este cliente" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const page = Math.max(1, Number(searchParams.get("page") ?? "1"));
  const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") ?? "25")));
  const skip = (page - 1) * limit;

  const [total, historial] = await Promise.all([
    prisma.historialInteraccion.count({ where: { clienteId: (await params).id, eliminadoEn: null } }),
    prisma.historialInteraccion.findMany({
      where: { clienteId: (await params).id, eliminadoEn: null },
      orderBy: { fecha: "desc" },
      skip,
      take: limit,
    }),
  ]);

  return NextResponse.json({
    data: historial,
    meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
  });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const sesionResult = await validarSesion(); if (sesionResult instanceof NextResponse) return sesionResult; const { usuario: sesion, session } = sesionResult;

  const cliente = await prisma.cliente.findUnique({ where: { id: (await params).id, eliminadoEn: null } });
  if (!cliente) return NextResponse.json({ error: "Cliente no encontrado" }, { status: 404 });

  if (!puedeEditarCliente(sesion, cliente.vendedorId)) {
    return NextResponse.json({ error: "Sin permiso para agregar al historial de este cliente" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = agregarHistorialSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos", detalles: parsed.error.flatten() }, { status: 400 });
  }

  const entrada = await prisma.$transaction(async (tx) => {
    const h = await tx.historialInteraccion.create({
      data: {
        clienteId: (await params).id,
        tipo: parsed.data.tipo,
        descripcion: parsed.data.descripcion,
        fechaEditable: parsed.data.fechaEditable ? new Date(parsed.data.fechaEditable) : undefined,
        autorId: sesion.id,
        autorNombre: sesion.nombre,
      },
    });

    await tx.cliente.update({
      where: { id: (await params).id },
      data: { ultimoContacto: new Date() },
    });

    return h;
  });

  return NextResponse.json({ data: entrada }, { status: 201 });
}
