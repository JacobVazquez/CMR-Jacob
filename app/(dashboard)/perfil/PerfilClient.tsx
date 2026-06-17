"use client";
import { useState } from "react";
import { User, Eye, EyeOff } from "lucide-react";
import { useToast } from "@/components/ui/Toast";

export function PerfilClient({ usuario }: { usuario: { id: string; nombre: string; correo: string; rol: string; preferenciaTema: string; onboardingCompletado: boolean } }) {
  const { toast } = useToast();
  const [nombre, setNombre] = useState(usuario.nombre);
  const [passActual, setPassActual] = useState("");
  const [passNueva, setPassNueva] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const body: Record<string, string> = { nombre };
      if (passNueva) { body.passwordActual = passActual; body.passwordNueva = passNueva; }
      const res = await fetch(`/api/admin/usuarios/${usuario.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (res.ok) { toast("Perfil actualizado ✓"); setPassActual(""); setPassNueva(""); }
      else { const d = await res.json(); toast(d.error ?? "Error", "error"); }
    } catch { toast("Error de conexión", "error"); }
    finally { setLoading(false); }
  }

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-3"><User className="h-6 w-6 text-[#5fd08a]" /> Mi perfil</h1>
      </div>
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-6">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-16 h-16 rounded-2xl bg-[#5fd08a]/20 flex items-center justify-center text-[#2d8055] font-bold text-2xl">{nombre[0]}</div>
          <div>
            <div className="font-semibold text-gray-900 dark:text-white">{nombre}</div>
            <div className="text-sm text-gray-400">{usuario.correo}</div>
            <div className="text-xs text-[#5fd08a] mt-0.5">{usuario.rol === "ADMIN" ? "Administrador" : "Vendedor"}</div>
          </div>
        </div>

        <form onSubmit={guardar} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">Nombre</label>
            <input value={nombre} onChange={e => setNombre(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5fd08a]/50 focus:border-[#5fd08a]" />
          </div>
          <div className="border-t border-gray-100 dark:border-gray-800 pt-4">
            <div className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Cambiar contraseña</div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Contraseña actual</label>
                <div className="relative">
                  <input type={showPass ? "text" : "password"} value={passActual} onChange={e => setPassActual(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5fd08a]/50 pr-10" />
                  <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"><Eye className="h-4 w-4" /></button>
                </div>
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Nueva contraseña (mínimo 8 caracteres)</label>
                <input type={showPass ? "text" : "password"} value={passNueva} onChange={e => setPassNueva(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5fd08a]/50" />
              </div>
            </div>
          </div>
          <button type="submit" disabled={loading} className="w-full py-3 bg-[#5fd08a] hover:bg-[#4ab87a] disabled:opacity-60 text-white font-semibold rounded-xl transition-all">
            {loading ? "Guardando..." : "Guardar cambios"}
          </button>
        </form>
      </div>
    </div>
  );
}
