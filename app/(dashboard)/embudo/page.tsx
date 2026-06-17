import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { EmbudoBoard } from "./EmbudoBoard";

export default async function EmbudoPage() {
  const session = await auth();
  const userId = session?.user?.id ?? "";
  const rol = (session?.user as any).rol;
  const filtroBase = rol === "ADMIN" ? {} : { vendedorId: userId };

  const clientes = await prisma.cliente.findMany({
    where: { ...filtroBase, estadoCartera: "ACTIVO", eliminadoEn: null },
    include: { etiquetas: { include: { etiqueta: true } } },
    orderBy: { actualizadoEn: "desc" },
  });

  const [completados, perdidos, archivados] = await Promise.all([
    prisma.cliente.count({ where: { ...filtroBase, estadoCartera: "GANADO", eliminadoEn: null } }),
    prisma.cliente.count({ where: { ...filtroBase, estadoCartera: "PERDIDO", eliminadoEn: null } }),
    prisma.cliente.count({ where: { ...filtroBase, estadoCartera: "ARCHIVADO", eliminadoEn: null } }),
  ]);

  return <EmbudoBoard clientes={JSON.parse(JSON.stringify(clientes))} completados={completados} perdidos={perdidos} archivados={archivados} />;
}
