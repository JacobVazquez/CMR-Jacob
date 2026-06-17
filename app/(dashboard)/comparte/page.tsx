import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ComparteClient } from "./ComparteClient";

export default async function CompartePage() {
  const session = await auth();
  const paginasAgenda = await prisma.paginaAgenda.findMany({
    include: { usuario: { select: { nombre: true, activo: true } } },
  });
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://tu-crm.vercel.app";
  return <ComparteClient paginasAgenda={JSON.parse(JSON.stringify(paginasAgenda))} baseUrl={baseUrl} />;
}
