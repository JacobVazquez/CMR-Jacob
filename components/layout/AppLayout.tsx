'use client'
import React from 'react'
import { usePathname } from 'next/navigation'
import { ThemeProvider } from '../ui/ThemeProvider'
import { TopBar } from './TopBar'
import { Sidebar } from './Sidebar'
import { BottomNav } from './BottomNav'

interface AppLayoutProps {
  children: React.ReactNode
  pageTitle: string
  isAdmin?: boolean
}

export function AppLayout({ children, pageTitle, isAdmin = false }: AppLayoutProps) {
  const pathname = usePathname()

  return (
    <ThemeProvider>
      <div className="flex h-screen bg-gray-50 dark:bg-gray-950">
        <Sidebar userRol={isAdmin ? "ADMIN" : "VENDEDOR"} />
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <TopBar />
          <main className="flex-1 overflow-y-auto p-4 md:p-6 pb-20 md:pb-6">
            {children}
          </main>
        </div>
        <BottomNav />
      </div>
    </ThemeProvider>
  )
}

export default AppLayout
