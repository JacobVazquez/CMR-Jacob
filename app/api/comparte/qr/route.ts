import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";
import { prisma } from "@/lib/prisma";
import { validarSesion } from "@/lib/permisos";

export async function GET(req: NextRequest) {
  const sesionResult = await validarSesion(); if (sesionResult instanceof NextResponse) return sesionResult; const { usuario: sesion, session } = sesionResult;

  const { searchParams } = new URL(req.url);
  const slug = searchParams.get("slug");

  if (!slug) {
    return NextResponse.json({ error: "El parámetro slug es requerido" }, { status: 400 });
  }

  const pagina = await prisma.paginaAgenda.findUnique({
    where: { slug, activa: true },
    select: { slug: true },
  });

  if (!pagina) {
    return NextResponse.json({ error: "Página de agenda no encontrada o inactiva" }, { status: 404 });
  }

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? `https://${req.headers.get("host")}`;
  const url = `${baseUrl}/agenda/${slug}`;

  const pngBuffer = await QRCode.toBuffer(url, {
    type: "png",
    width: 400,
    margin: 2,
    color: {
      dark: "#000000",
      light: "#ffffff",
    },
  });

  return new NextResponse(new Uint8Array(pngBuffer), {
    headers: {
      "Content-Type": "image/png",
      "Content-Disposition": `inline; filename="qr-agenda-${slug}.png"`,
      "Cache-Control": "public, max-age=3600",
    },
  });
}
