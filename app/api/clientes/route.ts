import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { validarSesion, filtroCliente } from "@/lib/permisos";
import { registrarAuditoria } from "@/lib/auditoria";
import { EtapaEmbudo, EstadoCartera, Temperatura } from "@prisma/client";

const crearClienteSchema = z.object({
  nombre: z.string().min(1, "El nombre es requerido"),
  telefono: z.string().optional(),
  correo: z.string().email("Correo inválido").optional().or(z.literal("")),
  origen: z.string().optional(),
  utmCampaign: z.string().optional(),
  etapa: z.nativeEnum(EtapaEmbudo).optional(),
  temperatura: z.nativeEnum(Temperatura).optional(),
  empresa: z.string().optional(),
  empresaGiro: z.string().optional(),
  empresaPuesto: z.string().optional(),
  empresaRfc: z.string().optional(),
  empresaWeb: z.string().optional(),
  empresaDireccion: z.string().optional(),
  empresaTamano: z.string().optional(),
  empresaNotas: z.string().optional(),
  productoInteres: z.string().optional(),
  valorEstimado: z.number().optional(),
  notas: z.string().optional(),
  vendedorId: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const sesionResult = await validarSesion(); if (sesionResult instanceof NextResponse) return sesionResult; const { usuario: sesion, session } = sesionResult;

  const { searchParams } = new URL(req.url);
  const page = Math.max(1, Number(searchParams.get("page") ?? "1"));
  const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") ?? "25")));
  const skip = (page - 1) * limit;

  const estadoCartera = searchParams.get("estadoCartera") as EstadoCartera | null;
  const etapa = searchParams.get("etapa") as EtapaEmbudo | null;
  const temperatura = searchParams.get("temperatura") as Temperatura | null;
  const vendedorId = searchParams.get("vendedorId");
  const search = searchParams.get("search");
  const etiqueta = searchParams.get("etiqueta");
  const orderBy = searchParams.get("orderBy") ?? "creadoEn";
  const orderDir = searchParams.get("orderDir") ?? "desc";

  const filtro = filtroCliente(sesion);

  const where: Record<string, unknown> = {
    ...filtro,
    eliminadoEn: null,
    ...(estadoCartera && { estadoCartera }),
    ...(etapa && { etapa }),
    ...(temperatura && { temperatura }),
    ...(vendedorId && sesion.rol === "ADMIN" && { vendedorId }),
    ...(search && {
      OR: [
        { nombre: { contains: search, mode: "insensitive" } },
        { correo: { contains: search, mode: "insensitive" } },
        { telefono: { contains: search, mode: "insensitive" } },
        { empresa: { contains: search, mode: "insensitive" } },
      ],
    }),
    ...(etiqueta && {
      etiquetas: { some: { etiqueta: { nombre: etiqueta } } },
    }),
  };

  const validOrders = ["creadoEn", "nombre", "ultimoContacto", "proximaAccionFecha", "valorEstimado"];
  const safeOrderBy = validOrders.includes(orderBy) ? orderBy : "creadoEn";
  const safeDir = orderDir === "asc" ? "asc" : "desc";

  const [total, clientes] = await Promise.all([
    prisma.cliente.count({ where }),
    prisma.cliente.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [safeOrderBy]: safeDir },
      include: {
        vendedor: { select: { id: true, nombre: true } },
        etiquetas: { include: { etiqueta: true } },
        _count: { select: { pagos: true, citas: true, archivos: true } },
      },
    }),
  ]);

  return NextResponse.json({
    data: clientes,
    meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
  });
}

export async function POST(req: NextRequest) {
  const sesionResult = await validarSesion(); if (sesionResult instanceof NextResponse) return sesionResult; const { usuario: sesion, session } = sesionResult;

  if (sesion.rol === "SOLO_LECTURA") {
    return NextResponse.json({ error: "Sin permiso para crear clientes" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = crearClienteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos", detalles: parsed.error.flatten() }, { status: 400 });
  }

  const data = parsed.data;

  // Duplicate check
  const duplicados = [];
  if (data.telefono) {
    const dup = await prisma.cliente.findFirst({ where: { telefono: data.telefono, eliminadoEn: null } });
    if (dup) duplicados.push({ campo: "telefono", clienteId: dup.id, nombre: dup.nombre });
  }
  if (data.correo) {
    const dup = await prisma.cliente.findFirst({ where: { correo: data.correo, eliminadoEn: null } });
    if (dup) duplicados.push({ campo: "correo", clienteId: dup.id, nombre: dup.nombre });
  }
  if (duplicados.length > 0) {
    return NextResponse.json({ error: "Posible duplicado detectado", duplicados }, { status: 409 });
  }

  const vendedorId = sesion.rol === "ADMIN" && data.vendedorId ? data.vendedorId : sesion.id;

  const cliente = await prisma.$transaction(async (tx) => {
    const c = await tx.cliente.create({
      data: {
        ...data,
        correo: data.correo || undefined,
        vendedorId,
        primerContacto: new Date(),
        ultimoContacto: new Date(),
      },
    });

    await tx.historialInteraccion.create({
      data: {
        clienteId: c.id,
        tipo: "CREACION",
        descripcion: `Cliente creado por ${sesion.nombre}`,
        autorId: sesion.id,
        autorNombre: sesion.nombre,
      },
    });

    return c;
  });

  await registrarAuditoria({
    usuarioId: sesion.id,
    usuarioNombre: sesion.nombre,
    accion: "CREAR_CLIENTE",
    entidad: "Cliente",
    entidadId: cliente.id,
    descripcion: `Creó el cliente ${cliente.nombre}`,
    ip: req.headers.get("x-forwarded-for") ?? undefined,
  });

  return NextResponse.json({ data: cliente }, { status: 201 });
}
