import Link from "next/link";

interface ClienteLinkProps {
  id: string;
  nombre: string;
  className?: string;
}

export function ClienteLink({ id, nombre, className = "" }: ClienteLinkProps) {
  return (
    <Link
      href={`/clientes/${id}`}
      className={`font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer min-h-[44px] inline-flex items-center ${className}`}
    >
      {nombre}
    </Link>
  );
}
