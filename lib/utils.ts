import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatMoney(amount: number, currency = "MXN") {
  return new Intl.NumberFormat("es-MX", { style: "currency", currency, minimumFractionDigits: 0 }).format(amount);
}

export function formatDate(date: Date | string) {
  return new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", year: "numeric" }).format(new Date(date));
}

export function formatDateTime(date: Date | string) {
  return new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(date));
}

export function formatRelative(date: Date | string) {
  const now = new Date();
  const d = new Date(date);
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHrs = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);
  
  if (diffMins < 1) return "hace un momento";
  if (diffMins < 60) return `hace ${diffMins} min`;
  if (diffHrs < 24) return `hace ${diffHrs} h`;
  if (diffDays === 1) return "ayer";
  if (diffDays < 7) return `hace ${diffDays} días`;
  return formatDate(d);
}

export function nombreInicial(nombre: string) {
  return nombre.split(" ").slice(0,2).map(n => n[0]).join("").toUpperCase();
}

export function formatWhatsApp(numero: string) {
  const limpio = numero.replace(/\D/g, "");
  if (limpio.startsWith("52")) return limpio;
  return `52${limpio}`;
}

export function estaVencido(fecha: Date | string | null) {
  if (!fecha) return false;
  return new Date(fecha) < new Date();
}

export function diasDesde(fecha: Date | string | null) {
  if (!fecha) return 0;
  return Math.floor((new Date().getTime() - new Date(fecha).getTime()) / 86400000);
}
