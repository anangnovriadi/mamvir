import { type LinkProps } from '@tanstack/react-router'
import { type IconSvgElement } from '@hugeicons/react'
import { type UserRole } from '@/stores/auth-store'

type User = {
  name: string
  email: string
  avatar: string
}

type Team = {
  name: string
  // A Hugeicons icon, or an image URL (e.g. a brand logo in /public)
  logo: IconSvgElement | string
  plan?: string
}

type BaseNavItem = {
  title: string
  badge?: string
  icon?: IconSvgElement
  /** Jika diisi, menu hanya tampil untuk role ini. */
  roles?: UserRole[]
  /** Keterangan badge, tampil sebagai tooltip saat badge disorot. */
  badgeTooltip?: string
  /** HP: tampil langsung di menu bawah dengan label pendek ini; sisanya masuk Lainnya. */
  bottomNav?: string
  /** HP: role yang melihat menu ini ditonjolkan di tengah menu bawah. */
  bottomNavFeatured?: UserRole[]
  /** Badge angka dari data live (lihat use-nav-groups). */
  liveBadge?: 'inProgressOrders' | 'unpaidInvoices' | 'todaySchedules'
}

type NavLink = BaseNavItem & {
  url: LinkProps['to'] | (string & {})
  items?: never
}

type NavCollapsible = BaseNavItem & {
  items: (BaseNavItem & { url: LinkProps['to'] | (string & {}) })[]
  url?: never
}

type NavItem = NavCollapsible | NavLink

type NavGroup = {
  title: string
  items: NavItem[]
}

type SidebarData = {
  user: User
  teams: Team[]
  navGroups: NavGroup[]
}

export type { SidebarData, NavGroup, NavItem, NavCollapsible, NavLink }
