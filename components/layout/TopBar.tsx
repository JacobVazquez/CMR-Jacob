"use client";
import { Search, Bell, Sun, Moon, Monitor, HelpCircle } from "lucide-react";
import { useState } from "react";
import { useTheme } from "@/components/ui/ThemeProvider";
import Link from "next/link";

interface TopBarProps { userName?: string; }

export function TopBar({ userName }: TopBarProps) {
  const { theme, setTheme } = useTheme();
  const [showTheme, setShowTheme] = useState(false);

  return (
    <header className="sticky top-0 z-30 glass border-b border-[var(--card-border)] px-4 md:px-6 py-3 flex items-center gap-3">
      {/* Mobile logo */}
      <div className="md:hidden flex items-center gap-2 mr-2">
        <div className="w-7 h-7 rounded-lg bg-[#5fd08a] flex items-center justify-center">
          <span className="text-white font-bold text-xs">C</span>
        </div>
      </div>

      {/* Search button */}
      <Link href="/buscar" className="flex items-center gap-2 flex-1 max-w-xs px-3 py-2 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-400 text-sm hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors">
        <Search className="h-4 w-4" />
        <span className="hidden sm:block">Buscar... (Ctrl+K)</span>
      </Link>

      <div className="flex items-center gap-2 ml-auto">
        {/* Theme selector */}
        <div className="relative">
          <button onClick={() => setShowTheme(!showTheme)} className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400 transition-colors" title="Cambiar tema">
            {theme === "dark" ? <Moon className="h-5 w-5" /> : theme === "light" ? <Sun className="h-5 w-5" /> : <Monitor className="h-5 w-5" />}
          </button>
          {showTheme && (
            <div className="absolute right-0 top-full mt-2 w-44 bg-white dark:bg-gray-900 rounded-xl shadow-xl border border-gray-100 dark:border-gray-800 py-1 z-50">
              {[
                { value: "light" as const, Icon: Sun, label: "☀️ Claro" },
                { value: "dark" as const, Icon: Moon, label: "🌙 Oscuro" },
                { value: "auto" as const, Icon: Monitor, label: "🖥️ Automático" },
              ].map(t => (
                <button key={t.value} onClick={() => { setTheme(t.value); setShowTheme(false); }} className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors ${theme === t.value ? "text-[#5fd08a] font-medium" : "text-gray-700 dark:text-gray-300"}`}>
                  <t.Icon className="h-4 w-4" />
                  {t.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Help */}
        <button className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400 transition-colors" title="Ayuda">
          <HelpCircle className="h-5 w-5" />
        </button>

        {/* Notifications */}
        <Link href="/seguimiento" className="relative p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400 transition-colors">
          <Bell className="h-5 w-5" />
        </Link>

        {/* Avatar */}
        <div className="w-8 h-8 rounded-full bg-[#5fd08a]/20 flex items-center justify-center text-[#2d8055] dark:text-[#5fd08a] font-semibold text-sm cursor-pointer">
          {userName?.[0] ?? "U"}
        </div>
      </div>
    </header>
  );
}
