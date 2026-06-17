import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { validarSesion, validarAdmin } from "@/lib/permisos";

const crearEtiquetaSchema = z.object({
  nombre: z.string().min(1, "El nombre es requerido"),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Color debe ser un hex válido como #5fd08a").optional(),
});

export async function GET(req: NextRequest) {
  const sesionResult = await validarSesion(); if (sesionResult instanceof NextResponse) return sesionResult; const { usuario: sesion, session } = sesionResult;

  const etiquetas = await prisma.etiqueta.findMany({
    orderBy: { nombre: "asc" },
    include: {
      _count: { select: { clientes: true } },
    },
  });

  return NextResponse.json({ data: etiquetas });
}

export async function POST(req: NextRequest) {
  const adminResult = await validarAdmin(); if (adminResult instanceof NextResponse) return adminResult; const { usuario: admin, session: adminSession } = adminResult;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = crearEtiquetaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos", detalles: parsed.error.flatten() }, { status: 400 });
  }

  const existente = await prisma.etiqueta.findUnique({ where: { nombre: parsed.data.nombre } });
  if (existente) {
    return NextResponse.json({ error: "Ya existe una etiqueta con ese nombre" }, { status: 409 });
  }

  const etiqueta = await prisma.etiqueta.create({ data: parsed.data });

  return NextResponse.json({ data: etiqueta }, { status: 201 });
}
