import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { validarSesion, puedeVerCliente, puedeEditarCliente } from "@/lib/permisos";
import { TipoArchivo } from "@prisma/client";

const MAX_BYTES = 10 * 1024 * 1024; // 10MB
const MIME_PERMITIDOS = ["application/pdf", "image/jpeg", "image/jpg", "image/png"];

const subirArchivoSchema = z.object({
  nombre: z.string().min(1, "El nombre es requerido"),
  tipo: z.nativeEnum(TipoArchivo),
  mimeType: z.string().refine((m) => MIME_PERMITIDOS.includes(m), {
    message: "Tipo de archivo no permitido. Solo PDF, JPG, JPEG y PNG.",
  }),
  base64: z.string().min(1, "El contenido del archivo es requerido"),
});

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const sesionResult = await validarSesion(); if (sesionResult instanceof NextResponse) return sesionResult; const { usuario: sesion, session } = sesionResult;

  const cliente = await prisma.cliente.findUnique({ where: { id: (await params).id, eliminadoEn: null } });
  if (!cliente) return NextResponse.json({ error: "Cliente no encontrado" }, { status: 404 });

  if (!puedeVerCliente(sesion, cliente.vendedorId)) {
    return NextResponse.json({ error: "Sin acceso a este cliente" }, { status: 403 });
  }

  const archivos = await prisma.archivoCliente.findMany({
    where: { clienteId: (await params).id, eliminadoEn: null },
    orderBy: { creadoEn: "desc" },
    select: {
      id: true,
      nombre: true,
      tipo: true,
      mimeType: true,
      tamanoBytes: true,
      subioPorNombre: true,
      url: true,
      creadoEn: true,
    },
  });

  return NextResponse.json({ data: archivos });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const sesionResult = await validarSesion(); if (sesionResult instanceof NextResponse) return sesionResult; const { usuario: sesion, session } = sesionResult;

  const cliente = await prisma.cliente.findUnique({ where: { id: (await params).id, eliminadoEn: null } });
  if (!cliente) return NextResponse.json({ error: "Cliente no encontrado" }, { status: 404 });

  if (!puedeEditarCliente(sesion, cliente.vendedorId)) {
    return NextResponse.json({ error: "Sin permiso para subir archivos a este cliente" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = subirArchivoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos", detalles: parsed.error.flatten() }, { status: 400 });
  }

  const { nombre, tipo, mimeType, base64 } = parsed.data;

  let buffer: Buffer;
  try {
    buffer = Buffer.from(base64, "base64");
  } catch {
    return NextResponse.json({ error: "Base64 inválido" }, { status: 400 });
  }

  if (buffer.byteLength > MAX_BYTES) {
    return NextResponse.json({ error: "El archivo excede el tamaño máximo de 10MB" }, { status: 400 });
  }

  const archivo = await prisma.archivoCliente.create({
    data: {
      clienteId: (await params).id,
      nombre,
      tipo,
      mimeType,
      tamanoBytes: buffer.byteLength,
      datos: new Uint8Array(buffer),
      subioPorId: sesion.id,
      subioPorNombre: sesion.nombre,
    },
    select: {
      id: true,
      nombre: true,
      tipo: true,
      mimeType: true,
      tamanoBytes: true,
      subioPorNombre: true,
      creadoEn: true,
    },
  });

  return NextResponse.json({ data: archivo }, { status: 201 });
}
