export const colors = {
  marca: '#5fd08a',
  sections: {
    tablero: '#5fd08a',
    clientes: '#3b82f6',
    embudo: '#6366f1',
    agenda: '#22c55e',
    pagos: '#059669',
    seguimiento: '#f59e0b',
    completados: '#22c55e',
    perdidos: '#9ca3af',
    archivados: '#a8a29e',
    comparte: '#5fd08a',
    admin: '#5fd08a',
  },
} as const

export const sizes = {
  touchTarget: 44,
  sidebarWidth: 256,
  topBarHeight: 64,
  bottomNavHeight: 64,
} as const

export const transitions = {
  fast: 'transition-all duration-150 ease-in-out',
  normal: 'transition-all duration-200 ease-in-out',
  slow: 'transition-all duration-300 ease-in-out',
} as const

export const navItems = [
  { href: '/tablero', label: 'Tablero', iconName: 'LayoutDashboard', accent: '#5fd08a' },
  { href: '/clientes', label: 'Clientes', iconName: 'Users', accent: '#3b82f6' },
  { href: '/embudo', label: 'Embudo', iconName: 'KanbanSquare', accent: '#6366f1' },
  { href: '/agenda', label: 'Agenda', iconName: 'CalendarDays', accent: '#22c55e' },
  { href: '/pagos', label: 'Pagos', iconName: 'Wallet', accent: '#059669' },
  { href: '/seguimiento', label: 'Seguimiento', iconName: 'ListChecks', accent: '#f59e0b' },
  { href: '/completados', label: 'Completados', iconName: 'Trophy', accent: '#22c55e' },
  { href: '/perdidos', label: 'Perdidos', iconName: 'XCircle', accent: '#9ca3af' },
  { href: '/archivados', label: 'Archivados', iconName: 'Archive', accent: '#a8a29e' },
  { href: '/comparte', label: 'Comparte', iconName: 'Share2', accent: '#5fd08a' },
] as const
