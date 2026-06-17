import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { validarSesion, puedeVerCliente } from "@/lib/permisos";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const sesionResult = await validarSesion(); if (sesionResult instanceof NextResponse) return sesionResult; const { usuario: sesion, session } = sesionResult;

  const cliente = await prisma.cliente.findUnique({ where: { id: (await params).id, eliminadoEn: null } });
  if (!cliente) return NextResponse.json({ error: "Cliente no encontrado" }, { status: 404 });

  if (!puedeVerCliente(sesion, cliente.vendedorId)) {
    return NextResponse.json({ error: "Sin acceso a este cliente" }, { status: 403 });
  }

  const existente = await prisma.favorito.findUnique({
    where: { usuarioId_clienteId: { usuarioId: sesion.id, clienteId: (await params).id } },
  });

  if (existente) {
    await prisma.favorito.delete({
      where: { usuarioId_clienteId: { usuarioId: sesion.id, clienteId: (await params).id } },
    });
    return NextResponse.json({ data: { favorito: false, mensaje: "Removido de favoritos" } });
  } else {
    await prisma.favorito.create({
      data: { usuarioId: sesion.id, clienteId: (await params).id },
    });
    return NextResponse.json({ data: { favorito: true, mensaje: "Agregado a favoritos" } }, { status: 201 });
  }
}
