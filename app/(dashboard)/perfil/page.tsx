import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PerfilClient } from "./PerfilClient";

export default async function PerfilPage() {
  const session = await auth();
  const usuario = await prisma.usuario.findUnique({ where: { id: session?.user?.id ?? "" } });
  if (!usuario) return null;
  return <PerfilClient usuario={{ id: usuario.id, nombre: usuario.nombre, correo: usuario.correo, rol: usuario.rol, preferenciaTema: usuario.preferenciaTema, onboardingCompletado: usuario.onboardingCompletado }} />;
}
