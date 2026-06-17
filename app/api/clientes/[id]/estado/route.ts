import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { validarSesion, puedeEditarCliente } from "@/lib/permisos";
import { registrarAuditoria } from "@/lib/auditoria";
import { EstadoCartera, EtapaEmbudo } from "@prisma/client";

const cambiarEstadoSchema = z.discriminatedUnion("estadoCartera", [
  z.object({
    estadoCartera: z.literal("PERDIDO"),
    motivoPerdida: z.string().min(1, "El motivo de pérdida es requerido"),
    etapa: z.nativeEnum(EtapaEmbudo).optional(),
  }),
  z.object({
    estadoCartera: z.literal("GANADO"),
    etapa: z.nativeEnum(EtapaEmbudo).optional(),
  }),
  z.object({
    estadoCartera: z.literal("ACTIVO"),
    etapa: z.nativeEnum(EtapaEmbudo).optional(),
  }),
  z.object({
    estadoCartera: z.literal("ARCHIVADO"),
    etapa: z.nativeEnum(EtapaEmbudo).optional(),
  }),
]);

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const sesionResult = await validarSesion(); if (sesionResult instanceof NextResponse) return sesionResult; const { usuario: sesion, session } = sesionResult;

  const cliente = await prisma.cliente.findUnique({ where: { id: (await params).id, eliminadoEn: null } });
  if (!cliente) return NextResponse.json({ error: "Cliente no encontrado" }, { status: 404 });

  if (!puedeEditarCliente(sesion, cliente.vendedorId)) {
    return NextResponse.json({ error: "Sin permiso para cambiar el estado de este cliente" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = cambiarEstadoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos", detalles: parsed.error.flatten() }, { status: 400 });
  }

  const data = parsed.data;
  const nuevoEstado = data.estadoCartera as EstadoCartera;
  const estadoAnterior = cliente.estadoCartera;
  const etapaAnterior = cliente.etapa;

  const updateData: Record<string, unknown> = {
    estadoCartera: nuevoEstado,
    estadoAnterior: estadoAnterior,
    etapaAnterior: etapaAnterior,
  };

  if (data.etapa) {
    updateData.etapa = data.etapa;
  } else if (nuevoEstado === "GANADO") {
    updateData.etapa = "GANADO" as EtapaEmbudo;
  } else if (nuevoEstado === "PERDIDO") {
    updateData.etapa = "PERDIDO" as EtapaEmbudo;
  }

  if (nuevoEstado === "PERDIDO" && "motivoPerdida" in data) {
    updateData.motivoPerdida = data.motivoPerdida;
  }

  const descripcionHistorial = `Estado cambiado de ${estadoAnterior} a ${nuevoEstado}${
    nuevoEstado === "PERDIDO" && "motivoPerdida" in data ? ` (motivo: ${data.motivoPerdida})` : ""
  } por ${sesion.nombre}`;

  const updated = await prisma.$transaction(async (tx) => {
    const c = await tx.cliente.update({
      where: { id: (await params).id },
      data: updateData,
    });

    await tx.historialInteraccion.create({
      data: {
        clienteId: (await params).id,
        tipo: "CAMBIO_ESTADO",
        descripcion: descripcionHistorial,
        autorId: sesion.id,
        autorNombre: sesion.nombre,
        metadata: JSON.stringify({ estadoAnterior, nuevoEstado }),
      },
    });

    return c;
  });

  await registrarAuditoria({
    usuarioId: sesion.id,
    usuarioNombre: sesion.nombre,
    accion: "CAMBIAR_ESTADO_CLIENTE",
    entidad: "Cliente",
    entidadId: (await params).id,
    descripcion: descripcionHistorial,
    ip: req.headers.get("x-forwarded-for") ?? undefined,
  });

  return NextResponse.json({ data: updated });
}
