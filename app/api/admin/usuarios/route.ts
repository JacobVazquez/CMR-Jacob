import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { validarAdmin } from "@/lib/permisos";
import { registrarAuditoria } from "@/lib/auditoria";
import { Rol } from "@prisma/client";
import bcrypt from "bcryptjs";

const crearUsuarioSchema = z.object({
  nombre: z.string().min(1, "El nombre es requerido"),
  correo: z.string().email("Correo inválido"),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres"),
  rol: z.nativeEnum(Rol).optional(),
  metaMensual: z.number().optional(),
  comision: z.number().optional(),
});

function generarSlug(nombre: string): string {
  return (
    nombre
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") +
    "-" +
    Math.random().toString(36).slice(2, 7)
  );
}

export async function GET(req: NextRequest) {
  const adminResult = await validarAdmin(); if (adminResult instanceof NextResponse) return adminResult; const { usuario: admin, session: adminSession } = adminResult;

  const { searchParams } = new URL(req.url);
  const page = Math.max(1, Number(searchParams.get("page") ?? "1"));
  const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") ?? "25")));
  const skip = (page - 1) * limit;

  const [total, usuarios] = await Promise.all([
    prisma.usuario.count(),
    prisma.usuario.findMany({
      skip,
      take: limit,
      orderBy: { creadoEn: "desc" },
      select: {
        id: true,
        nombre: true,
        correo: true,
        rol: true,
        activo: true,
        avatarUrl: true,
        metaMensual: true,
        comision: true,
        onboardingCompletado: true,
        creadoEn: true,
        actualizadoEn: true,
        paginaAgenda: { select: { slug: true, activa: true } },
        _count: { select: { clientes: true } },
      },
    }),
  ]);

  return NextResponse.json({
    data: usuarios,
    meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
  });
}

export async function POST(req: NextRequest) {
  const adminResult = await validarAdmin(); if (adminResult instanceof NextResponse) return adminResult; const { usuario: admin, session: adminSession } = adminResult;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = crearUsuarioSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos", detalles: parsed.error.flatten() }, { status: 400 });
  }

  const existente = await prisma.usuario.findUnique({ where: { correo: parsed.data.correo } });
  if (existente) {
    return NextResponse.json({ error: "Ya existe un usuario con ese correo" }, { status: 409 });
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const slug = generarSlug(parsed.data.nombre);

  const usuario = await prisma.$transaction(async (tx) => {
    const u = await tx.usuario.create({
      data: {
        nombre: parsed.data.nombre,
        correo: parsed.data.correo,
        passwordHash,
        rol: parsed.data.rol ?? "VENDEDOR",
        metaMensual: parsed.data.metaMensual,
        comision: parsed.data.comision,
      },
      select: {
        id: true, nombre: true, correo: true, rol: true, activo: true, creadoEn: true,
      },
    });

    await tx.paginaAgenda.create({
      data: {
        usuarioId: u.id,
        slug,
        titulo: `Agenda de ${parsed.data.nombre}`,
      },
    });

    return u;
  });

  await registrarAuditoria({
    usuarioId: admin.id,
    usuarioNombre: admin.nombre,
    accion: "CREAR_USUARIO",
    entidad: "Usuario",
    entidadId: usuario.id,
    descripcion: `Creó el usuario ${usuario.nombre} (${usuario.correo})`,
    ip: req.headers.get("x-forwarded-for") ?? undefined,
  });

  return NextResponse.json({ data: usuario }, { status: 201 });
}
