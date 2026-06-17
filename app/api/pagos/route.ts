import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { validarSesion, filtroCliente } from "@/lib/permisos";
import { registrarAuditoria } from "@/lib/auditoria";
import { EstatusBasePago, MetodoPago } from "@prisma/client";

const crearPagoSchema = z.object({
  clienteId: z.string().min(1, "El clienteId es requerido"),
  monto: z.number().positive("El monto debe ser positivo"),
  metodo: z.nativeEnum(MetodoPago),
  estatus: z.nativeEnum(EstatusBasePago).optional(),
  fechaPago: z.string().datetime({ offset: true }).optional(),
  fechaVencimiento: z.string().datetime({ offset: true }).optional(),
  concepto: z.string().optional(),
});

async function generarFolio(): Promise<string> {
  const year = new Date().getFullYear();
  const count = await prisma.pago.count({
    where: { folio: { startsWith: `PAG-${year}-` } },
  });
  const num = String(count + 1).padStart(4, "0");
  return `PAG-${year}-${num}`;
}

export async function GET(req: NextRequest) {
  const sesionResult = await validarSesion(); if (sesionResult instanceof NextResponse) return sesionResult; const { usuario: sesion, session } = sesionResult;

  const { searchParams } = new URL(req.url);
  const page = Math.max(1, Number(searchParams.get("page") ?? "1"));
  const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") ?? "25")));
  const skip = (page - 1) * limit;

  const clienteId = searchParams.get("clienteId");
  const estatus = searchParams.get("estatus") as EstatusBasePago | null;
  const vendedorId = searchParams.get("vendedorId");
  const fechaDesde = searchParams.get("fechaDesde");
  const fechaHasta = searchParams.get("fechaHasta");

  // Respect vendor permission: VENDEDOR can only see their own payments
  const filtro = filtroCliente(sesion);
  const vendedorFilter = filtro.vendedorId ? { vendedorId: filtro.vendedorId } : {};

  const where: Record<string, unknown> = {
    ...vendedorFilter,
    eliminadoEn: null,
    ...(clienteId && { clienteId }),
    ...(estatus && { estatus }),
    ...(sesion.rol === "ADMIN" && vendedorId && { vendedorId }),
    ...(fechaDesde && { fechaPago: { gte: new Date(fechaDesde) } }),
    ...(fechaHasta && {
      fechaPago: {
        ...(fechaDesde ? { gte: new Date(fechaDesde) } : {}),
        lte: new Date(fechaHasta),
      },
    }),
  };

  const [total, pagos] = await Promise.all([
    prisma.pago.count({ where }),
    prisma.pago.findMany({
      where,
      skip,
      take: limit,
      orderBy: { creadoEn: "desc" },
      include: {
        cliente: { select: { id: true, nombre: true } },
        vendedor: { select: { id: true, nombre: true } },
      },
    }),
  ]);

  return NextResponse.json({
    data: pagos,
    meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
  });
}

export async function POST(req: NextRequest) {
  const sesionResult = await validarSesion(); if (sesionResult instanceof NextResponse) return sesionResult; const { usuario: sesion, session } = sesionResult;

  if (sesion.rol === "SOLO_LECTURA") {
    return NextResponse.json({ error: "Sin permiso para crear pagos" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = crearPagoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos", detalles: parsed.error.flatten() }, { status: 400 });
  }

  const data = parsed.data;

  // Verify client exists and user has access
  const cliente = await prisma.cliente.findUnique({ where: { id: data.clienteId, eliminadoEn: null } });
  if (!cliente) return NextResponse.json({ error: "Cliente no encontrado" }, { status: 404 });

  if (sesion.rol === "VENDEDOR" && cliente.vendedorId !== sesion.id) {
    return NextResponse.json({ error: "Sin permiso para crear pagos de este cliente" }, { status: 403 });
  }

  const folio = await generarFolio();

  const pago = await prisma.$transaction(async (tx) => {
    const p = await tx.pago.create({
      data: {
        clienteId: data.clienteId,
        vendedorId: cliente.vendedorId ?? sesion.id,
        monto: data.monto,
        metodo: data.metodo,
        estatus: data.estatus ?? "PENDIENTE",
        fechaPago: data.fechaPago ? new Date(data.fechaPago) : undefined,
        fechaVencimiento: data.fechaVencimiento ? new Date(data.fechaVencimiento) : undefined,
        concepto: data.concepto,
        folio,
      },
    });

    await tx.historialInteraccion.create({
      data: {
        clienteId: data.clienteId,
        tipo: "PAGO",
        descripcion: `Pago registrado: ${folio} por $${data.monto} (${data.metodo})`,
        autorId: sesion.id,
        autorNombre: sesion.nombre,
        metadata: JSON.stringify({ folio, monto: data.monto, metodo: data.metodo }),
      },
    });

    return p;
  });

  await registrarAuditoria({
    usuarioId: sesion.id,
    usuarioNombre: sesion.nombre,
    accion: "CREAR_PAGO",
    entidad: "Pago",
    entidadId: pago.id,
    descripcion: `Creó pago ${folio} por $${data.monto}`,
    ip: req.headers.get("x-forwarded-for") ?? undefined,
  });

  return NextResponse.json({ data: pago }, { status: 201 });
}
