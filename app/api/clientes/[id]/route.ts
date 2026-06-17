import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { validarSesion, puedeVerCliente, puedeEditarCliente } from "@/lib/permisos";
import { registrarAuditoria } from "@/lib/auditoria";
import { EtapaEmbudo, EstadoCartera, Temperatura } from "@prisma/client";

const actualizarClienteSchema = z.object({
  nombre: z.string().min(1).optional(),
  telefono: z.string().optional(),
  correo: z.string().email().optional().or(z.literal("")).or(z.null()),
  origen: z.string().optional(),
  utmCampaign: z.string().optional(),
  etapa: z.nativeEnum(EtapaEmbudo).optional(),
  temperatura: z.nativeEnum(Temperatura).optional(),
  objecion: z.string().optional().or(z.null()),
  notas: z.string().optional().or(z.null()),
  proximaAccion: z.string().optional().or(z.null()),
  proximaAccionFecha: z.string().datetime({ offset: true }).optional().or(z.null()),
  valorEstimado: z.number().optional().or(z.null()),
  empresa: z.string().optional().or(z.null()),
  empresaGiro: z.string().optional().or(z.null()),
  empresaPuesto: z.string().optional().or(z.null()),
  empresaRfc: z.string().optional().or(z.null()),
  empresaWeb: z.string().optional().or(z.null()),
  empresaDireccion: z.string().optional().or(z.null()),
  empresaTamano: z.string().optional().or(z.null()),
  empresaNotas: z.string().optional().or(z.null()),
  productoInteres: z.string().optional().or(z.null()),
  vendedorId: z.string().optional().or(z.null()),
  versionEdicion: z.number().int(),
});

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const sesionResult = await validarSesion(); if (sesionResult instanceof NextResponse) return sesionResult; const { usuario: sesion, session } = sesionResult;

  const cliente = await prisma.cliente.findUnique({
    where: { id: (await params).id, eliminadoEn: null },
    include: {
      vendedor: { select: { id: true, nombre: true, correo: true } },
      historial: {
        where: { eliminadoEn: null },
        orderBy: { fecha: "desc" },
        take: 50,
      },
      pagos: { where: { eliminadoEn: null }, orderBy: { creadoEn: "desc" } },
      citas: { where: { eliminadoEn: null }, orderBy: { fechaInicio: "asc" } },
      archivos: {
        where: { eliminadoEn: null },
        orderBy: { creadoEn: "desc" },
        select: { id: true, nombre: true, tipo: true, mimeType: true, tamanoBytes: true, subioPorNombre: true, creadoEn: true, url: true },
      },
      etiquetas: { include: { etiqueta: true } },
      favoritos: { where: { usuarioId: sesion.id } },
    },
  });

  if (!cliente) return NextResponse.json({ error: "Cliente no encontrado" }, { status: 404 });

  if (!puedeVerCliente(sesion, cliente.vendedorId)) {
    return NextResponse.json({ error: "Sin acceso a este cliente" }, { status: 403 });
  }

  return NextResponse.json({ data: cliente });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const sesionResult = await validarSesion(); if (sesionResult instanceof NextResponse) return sesionResult; const { usuario: sesion, session } = sesionResult;

  const cliente = await prisma.cliente.findUnique({ where: { id: (await params).id, eliminadoEn: null } });
  if (!cliente) return NextResponse.json({ error: "Cliente no encontrado" }, { status: 404 });

  if (!puedeEditarCliente(sesion, cliente.vendedorId)) {
    return NextResponse.json({ error: "Sin permiso para editar este cliente" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = actualizarClienteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos", detalles: parsed.error.flatten() }, { status: 400 });
  }

  const { versionEdicion, ...cambios } = parsed.data;

  // Version conflict check
  if (versionEdicion !== cliente.versionEdicion) {
    return NextResponse.json(
      { error: "Conflicto de versión: el cliente fue modificado por otra persona. Recarga y vuelve a intentar." },
      { status: 409 }
    );
  }

  // Only admin can reassign vendor
  const updateData: Record<string, unknown> = { ...cambios };
  if (cambios.vendedorId !== undefined && sesion.rol !== "ADMIN") {
    delete updateData.vendedorId;
  }

  const updated = await prisma.$transaction(async (tx) => {
    const c = await tx.cliente.update({
      where: { id: (await params).id },
      data: { ...updateData, versionEdicion: { increment: 1 }, ultimoContacto: new Date() },
    });

    // Build change description
    const changed = Object.keys(cambios).filter(
      (k) => (cliente as Record<string, unknown>)[k] !== (cambios as Record<string, unknown>)[k]
    );
    if (changed.length > 0) {
      await tx.historialInteraccion.create({
        data: {
          clienteId: (await params).id,
          tipo: "EDICION",
          descripcion: `Campos actualizados: ${changed.join(", ")} por ${sesion.nombre}`,
          autorId: sesion.id,
          autorNombre: sesion.nombre,
        },
      });
    }

    return c;
  });

  await registrarAuditoria({
    usuarioId: sesion.id,
    usuarioNombre: sesion.nombre,
    accion: "EDITAR_CLIENTE",
    entidad: "Cliente",
    entidadId: (await params).id,
    descripcion: `Editó el cliente ${cliente.nombre}`,
    ip: req.headers.get("x-forwarded-for") ?? undefined,
  });

  return NextResponse.json({ data: updated });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const sesionResult = await validarSesion(); if (sesionResult instanceof NextResponse) return sesionResult; const { usuario: sesion, session } = sesionResult;

  const cliente = await prisma.cliente.findUnique({ where: { id: (await params).id, eliminadoEn: null } });
  if (!cliente) return NextResponse.json({ error: "Cliente no encontrado" }, { status: 404 });

  if (!puedeEditarCliente(sesion, cliente.vendedorId)) {
    return NextResponse.json({ error: "Sin permiso para eliminar este cliente" }, { status: 403 });
  }

  await prisma.cliente.update({
    where: { id: (await params).id },
    data: { eliminadoEn: new Date() },
  });

  await registrarAuditoria({
    usuarioId: sesion.id,
    usuarioNombre: sesion.nombre,
    accion: "ELIMINAR_CLIENTE",
    entidad: "Cliente",
    entidadId: (await params).id,
    descripcion: `Movió a papelera el cliente ${cliente.nombre}`,
    ip: req.headers.get("x-forwarded-for") ?? undefined,
  });

  return NextResponse.json({ data: { mensaje: "Cliente movido a la papelera" } });
}
