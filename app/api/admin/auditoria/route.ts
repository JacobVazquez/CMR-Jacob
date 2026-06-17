import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { validarAdmin } from "@/lib/permisos";

export async function GET(req: NextRequest) {
  const adminResult = await validarAdmin(); if (adminResult instanceof NextResponse) return adminResult; const { usuario: admin, session: adminSession } = adminResult;

  const { searchParams } = new URL(req.url);
  const page = Math.max(1, Number(searchParams.get("page") ?? "1"));
  const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") ?? "25")));
  const skip = (page - 1) * limit;

  const usuarioId = searchParams.get("usuarioId");
  const fechaDesde = searchParams.get("fechaDesde");
  const fechaHasta = searchParams.get("fechaHasta");
  const accion = searchParams.get("accion");
  const entidad = searchParams.get("entidad");

  const where: Record<string, unknown> = {
    ...(usuarioId && { usuarioId }),
    ...(accion && { accion: { contains: accion, mode: "insensitive" } }),
    ...(entidad && { entidad }),
    ...(fechaDesde && {
      creadoEn: {
        gte: new Date(fechaDesde),
        ...(fechaHasta && { lte: new Date(fechaHasta) }),
      },
    }),
    ...(!fechaDesde && fechaHasta && { creadoEn: { lte: new Date(fechaHasta) } }),
  };

  const [total, registros] = await Promise.all([
    prisma.registroAuditoria.count({ where }),
    prisma.registroAuditoria.findMany({
      where,
      skip,
      take: limit,
      orderBy: { creadoEn: "desc" },
    }),
  ]);

  return NextResponse.json({
    data: registros,
    meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
  });
}
