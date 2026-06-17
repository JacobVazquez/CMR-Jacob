import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { validarSesion } from "@/lib/permisos";

const crearPlantillaSchema = z.object({
  nombre: z.string().min(1, "El nombre es requerido"),
  tipo: z.string().min(1, "El tipo es requerido"),
  etapa: z.string().optional(),
  objecion: z.string().optional(),
  contenido: z.string().min(1, "El contenido es requerido"),
  esFavorita: z.boolean().optional(),
});

export async function GET(req: NextRequest) {
  const sesionResult = await validarSesion(); if (sesionResult instanceof NextResponse) return sesionResult; const { usuario: sesion, session } = sesionResult;

  const plantillas = await prisma.plantilla.findMany({
    where: {
      OR: [
        { esSistema: true },
        { usuarioId: sesion.id },
      ],
    },
    orderBy: [{ esSistema: "desc" }, { nombre: "asc" }],
  });

  return NextResponse.json({ data: plantillas });
}

export async function POST(req: NextRequest) {
  const sesionResult = await validarSesion(); if (sesionResult instanceof NextResponse) return sesionResult; const { usuario: sesion, session } = sesionResult;

  if (sesion.rol === "SOLO_LECTURA") {
    return NextResponse.json({ error: "Sin permiso para crear plantillas" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = crearPlantillaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos", detalles: parsed.error.flatten() }, { status: 400 });
  }

  const plantilla = await prisma.plantilla.create({
    data: {
      ...parsed.data,
      usuarioId: sesion.id,
      esSistema: false,
    },
  });

  return NextResponse.json({ data: plantilla }, { status: 201 });
}
