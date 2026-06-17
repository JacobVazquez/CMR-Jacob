import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { validarSesion, filtroCliente } from "@/lib/permisos";

export async function GET(req: NextRequest) {
  const sesionResult = await validarSesion(); if (sesionResult instanceof NextResponse) return sesionResult; const { usuario: sesion, session } = sesionResult;

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim();

  if (!q || q.length < 2) {
    return NextResponse.json({ error: "El parámetro q debe tener al menos 2 caracteres" }, { status: 400 });
  }

  const filtro = filtroCliente(sesion);
  const filtroVendedor = filtro.vendedorId ? { vendedorId: filtro.vendedorId } : {};

  const [clientes, historial, citas, pagos] = await Promise.all([
    prisma.cliente.findMany({
      where: {
        ...filtroVendedor,
        eliminadoEn: null,
        OR: [
          { nombre: { contains: q, mode: "insensitive" } },
          { empresa: { contains: q, mode: "insensitive" } },
          { telefono: { contains: q, mode: "insensitive" } },
          { correo: { contains: q, mode: "insensitive" } },
        ],
      },
      take: 10,
      select: {
        id: true,
        nombre: true,
        empresa: true,
        telefono: true,
        correo: true,
        etapa: true,
        estadoCartera: true,
        temperatura: true,
      },
    }),

    prisma.historialInteraccion.findMany({
      where: {
        eliminadoEn: null,
        descripcion: { contains: q, mode: "insensitive" },
        cliente: { ...filtroVendedor, eliminadoEn: null },
      },
      take: 5,
      include: {
        cliente: { select: { id: true, nombre: true } },
      },
    }),

    prisma.cita.findMany({
      where: {
        ...filtroVendedor,
        eliminadoEn: null,
        titulo: { contains: q, mode: "insensitive" },
      },
      take: 5,
      include: {
        cliente: { select: { id: true, nombre: true } },
      },
    }),

    prisma.pago.findMany({
      where: {
        ...filtroVendedor,
        eliminadoEn: null,
        OR: [
          { concepto: { contains: q, mode: "insensitive" } },
          { folio: { contains: q, mode: "insensitive" } },
        ],
      },
      take: 5,
      include: {
        cliente: { select: { id: true, nombre: true } },
      },
    }),
  ]);

  return NextResponse.json({
    data: {
      clientes,
      historial,
      citas,
      pagos,
      total: clientes.length + historial.length + citas.length + pagos.length,
    },
  });
}
