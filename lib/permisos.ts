import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function obtenerSesion() {
  const session = await auth();
  return session;
}

// Returns NextResponse if error, else the admin usuario
export async function validarAdmin() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }
  const usuario = await prisma.usuario.findUnique({ where: { id: session.user.id } });
  if (!usuario || usuario.rol !== "ADMIN" || !usuario.activo) {
    return NextResponse.json({ error: "Sin permisos de administrador" }, { status: 403 });
  }
  return { session, usuario };
}

// Returns NextResponse if error, else { session, usuario }
export async function validarSesion() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }
  const usuario = await prisma.usuario.findUnique({ where: { id: session.user.id } });
  if (!usuario || !usuario.activo) {
    return NextResponse.json({ error: "Sin acceso" }, { status: 403 });
  }
  return { session, usuario };
}

export function puedeVerCliente(usuario: { rol: string; id: string }, clienteVendedorId: string | null) {
  if (usuario.rol === "ADMIN") return true;
  return clienteVendedorId === usuario.id;
}

export function puedeEditarCliente(usuario: { rol: string; id: string }, clienteVendedorId: string | null) {
  if (usuario.rol === "ADMIN") return true;
  if (usuario.rol === "SOLO_LECTURA") return false;
  return clienteVendedorId === usuario.id;
}

export function filtroCliente(usuario: { rol: string; id: string }) {
  if (usuario.rol === "ADMIN") return {};
  return { vendedorId: usuario.id };
}
