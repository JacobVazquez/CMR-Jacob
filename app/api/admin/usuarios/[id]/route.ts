import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { validarAdmin } from "@/lib/permisos";
import { registrarAuditoria } from "@/lib/auditoria";
import { Rol } from "@prisma/client";
import bcrypt from "bcryptjs";

const actualizarUsuarioSchema = z.object({
  nombre: z.string().min(1).optional(),
  correo: z.string().email().optional(),
  rol: z.nativeEnum(Rol).optional(),
  activo: z.boolean().optional(),
  metaMensual: z.number().optional().or(z.null()),
  comision: z.number().optional().or(z.null()),
  password: z.string().min(8).optional(),
  transferirClientesA: z.string().optional(), // used when deactivating
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const adminResult = await validarAdmin(); if (adminResult instanceof NextResponse) return adminResult; const { usuario: admin, session: adminSession } = adminResult;

  const usuario = await prisma.usuario.findUnique({ where: { id: (await params).id } });
  if (!usuario) return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = actualizarUsuarioSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos", detalles: parsed.error.flatten() }, { status: 400 });
  }

  const { password, transferirClientesA, ...rest } = parsed.data;

  const updateData: Record<string, unknown> = { ...rest };

  if (password) {
    updateData.passwordHash = await bcrypt.hash(password, 12);
  }

  if (parsed.data.correo && parsed.data.correo !== usuario.correo) {
    const dup = await prisma.usuario.findUnique({ where: { correo: parsed.data.correo } });
    if (dup) return NextResponse.json({ error: "Ya existe un usuario con ese correo" }, { status: 409 });
  }

  const updated = await prisma.$transaction(async (tx) => {
    // If deactivating and transfer requested
    if (parsed.data.activo === false && transferirClientesA) {
      const destino = await tx.usuario.findUnique({ where: { id: transferirClientesA } });
      if (!destino) throw new Error("Usuario destino no encontrado");

      await tx.cliente.updateMany({
        where: { vendedorId: (await params).id, eliminadoEn: null },
        data: { vendedorId: transferirClientesA },
      });
    }

    return tx.usuario.update({
      where: { id: (await params).id },
      data: updateData,
      select: {
        id: true, nombre: true, correo: true, rol: true, activo: true, metaMensual: true, comision: true,
      },
    });
  });

  await registrarAuditoria({
    usuarioId: admin.id,
    usuarioNombre: admin.nombre,
    accion: "ACTUALIZAR_USUARIO",
    entidad: "Usuario",
    entidadId: (await params).id,
    descripcion: `Actualizó el usuario ${usuario.nombre}`,
    ip: req.headers.get("x-forwarded-for") ?? undefined,
  });

  return NextResponse.json({ data: updated });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const adminResult = await validarAdmin(); if (adminResult instanceof NextResponse) return adminResult; const { usuario: admin, session: adminSession } = adminResult;

  if ((await params).id === admin.id) {
    return NextResponse.json({ error: "No puedes desactivar tu propia cuenta" }, { status: 400 });
  }

  const usuario = await prisma.usuario.findUnique({ where: { id: (await params).id } });
  if (!usuario) return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });

  const { searchParams } = new URL(req.url);
  const transferirA = searchParams.get("transferirA");

  await prisma.$transaction(async (tx) => {
    if (transferirA) {
      const destino = await tx.usuario.findUnique({ where: { id: transferirA } });
      if (!destino || !destino.activo) {
        throw new Error("Usuario destino no válido");
      }
      await tx.cliente.updateMany({
        where: { vendedorId: (await params).id, eliminadoEn: null },
        data: { vendedorId: transferirA },
      });
    }

    await tx.usuario.update({
      where: { id: (await params).id },
      data: { activo: false },
    });
  });

  await registrarAuditoria({
    usuarioId: admin.id,
    usuarioNombre: admin.nombre,
    accion: "DESACTIVAR_USUARIO",
    entidad: "Usuario",
    entidadId: (await params).id,
    descripcion: `Desactivó el usuario ${usuario.nombre}`,
    ip: req.headers.get("x-forwarded-for") ?? undefined,
  });

  return NextResponse.json({ data: { mensaje: "Usuario desactivado correctamente" } });
}
