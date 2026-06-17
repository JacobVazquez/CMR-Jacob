import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { validarSesion } from "@/lib/permisos";

const crearRecordatorioSchema = z.object({
  titulo: z.string().min(1, "El título es requerido"),
  descripcion: z.string().optional(),
  fecha: z.string().datetime({ offset: true }),
  clienteId: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const sesionResult = await validarSesion(); if (sesionResult instanceof NextResponse) return sesionResult; const { usuario: sesion, session } = sesionResult;

  const { searchParams } = new URL(req.url);
  const page = Math.max(1, Number(searchParams.get("page") ?? "1"));
  const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") ?? "25")));
  const skip = (page - 1) * limit;

  const ahora = new Date();
  const hoyFin = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate(), 23, 59, 59, 999);

  // Fetch today+overdue first, then future
  const [vencidosYHoy, futuros, total] = await Promise.all([
    prisma.recordatorio.findMany({
      where: { usuarioId: sesion.id, completado: false, fecha: { lte: hoyFin } },
      orderBy: { fecha: "asc" },
    }),
    prisma.recordatorio.findMany({
      where: { usuarioId: sesion.id, completado: false, fecha: { gt: hoyFin } },
      orderBy: { fecha: "asc" },
    }),
    prisma.recordatorio.count({ where: { usuarioId: sesion.id, completado: false } }),
  ]);

  const todos = [...vencidosYHoy, ...futuros].slice(skip, skip + limit);

  return NextResponse.json({
    data: todos,
    meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
  });
}

export async function POST(req: NextRequest) {
  const sesionResult = await validarSesion(); if (sesionResult instanceof NextResponse) return sesionResult; const { usuario: sesion, session } = sesionResult;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = crearRecordatorioSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos", detalles: parsed.error.flatten() }, { status: 400 });
  }

  const recordatorio = await prisma.recordatorio.create({
    data: {
      usuarioId: sesion.id,
      titulo: parsed.data.titulo,
      descripcion: parsed.data.descripcion,
      fecha: new Date(parsed.data.fecha),
      clienteId: parsed.data.clienteId,
    },
  });

  return NextResponse.json({ data: recordatorio }, { status: 201 });
}
