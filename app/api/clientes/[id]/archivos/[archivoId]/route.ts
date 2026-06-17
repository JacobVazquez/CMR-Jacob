import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { validarSesion, puedeVerCliente, puedeEditarCliente } from "@/lib/permisos";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; archivoId: string }> }
) {
  const sesionResult = await validarSesion(); if (sesionResult instanceof NextResponse) return sesionResult; const { usuario: sesion, session } = sesionResult;

  const cliente = await prisma.cliente.findUnique({ where: { id: (await params).id, eliminadoEn: null } });
  if (!cliente) return NextResponse.json({ error: "Cliente no encontrado" }, { status: 404 });

  if (!puedeVerCliente(sesion, cliente.vendedorId)) {
    return NextResponse.json({ error: "Sin acceso a este cliente" }, { status: 403 });
  }

  const archivo = await prisma.archivoCliente.findUnique({
    where: { id: (await params).archivoId, eliminadoEn: null },
  });

  if (!archivo || archivo.clienteId !== (await params).id) {
    return NextResponse.json({ error: "Archivo no encontrado" }, { status: 404 });
  }

  // If stored in DB as bytes
  if (archivo.datos) {
    const base64 = Buffer.from(archivo.datos as Uint8Array).toString("base64");
    return NextResponse.json({
      data: {
        id: archivo.id,
        nombre: archivo.nombre,
        mimeType: archivo.mimeType,
        tamanoBytes: archivo.tamanoBytes,
        base64,
      },
    });
  }

  // If stored as URL
  if (archivo.url) {
    return NextResponse.json({
      data: {
        id: archivo.id,
        nombre: archivo.nombre,
        mimeType: archivo.mimeType,
        tamanoBytes: archivo.tamanoBytes,
        url: archivo.url,
      },
    });
  }

  return NextResponse.json({ error: "Archivo sin contenido" }, { status: 404 });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; archivoId: string }> }
) {
  const sesionResult = await validarSesion(); if (sesionResult instanceof NextResponse) return sesionResult; const { usuario: sesion, session } = sesionResult;

  const cliente = await prisma.cliente.findUnique({ where: { id: (await params).id, eliminadoEn: null } });
  if (!cliente) return NextResponse.json({ error: "Cliente no encontrado" }, { status: 404 });

  if (!puedeEditarCliente(sesion, cliente.vendedorId)) {
    return NextResponse.json({ error: "Sin permiso para eliminar archivos de este cliente" }, { status: 403 });
  }

  const archivo = await prisma.archivoCliente.findUnique({
    where: { id: (await params).archivoId, eliminadoEn: null },
  });

  if (!archivo || archivo.clienteId !== (await params).id) {
    return NextResponse.json({ error: "Archivo no encontrado" }, { status: 404 });
  }

  await prisma.archivoCliente.update({
    where: { id: (await params).archivoId },
    data: { eliminadoEn: new Date() },
  });

  return NextResponse.json({ data: { mensaje: "Archivo eliminado correctamente" } });
}
