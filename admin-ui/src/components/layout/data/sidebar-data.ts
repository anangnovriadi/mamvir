import {
  Calendar03Icon,
  Folder01Icon,
  Invoice01Icon,
  Briefcase01Icon,
  ShoppingBag01Icon,
  CheckListIcon,
  DashboardSquare01Icon,
  HelpCircleIcon,
  UserGroupIcon,
  Wallet01Icon,
  StarIcon,
} from '@hugeicons/core-free-icons'
import { type SidebarData } from '../types'

export const sidebarData: SidebarData = {
  user: {
    name: 'satnaing',
    email: 'satnaingdev@gmail.com',
    avatar: '/avatars/shadcn.jpg',
  },
  teams: [
    {
      name: 'Dashboard Mamvir',
      logo: '/images/favicon_mamvir.png',
    },
  ],
  navGroups: [
    {
      title: 'General',
      items: [
        {
          title: 'Dashboard',
          bottomNav: 'Beranda',
          bottomNavFeatured: ['admin'],
          url: '/',
          icon: DashboardSquare01Icon,
        },
        {
          title: 'Layanan Saya',
          bottomNav: 'Layanan',
          bottomNavFeatured: ['user'],
          url: '/my-services',
          icon: Briefcase01Icon,
          roles: ['user'],
        },
        {
          title: 'Jadwal Saya',
          bottomNav: 'Jadwal',
          url: '/my-schedules',
          icon: Calendar03Icon,
          roles: ['user'],
        },
        {
          title: 'Tagihan Saya',
          bottomNav: 'Tagihan',
          url: '/my-invoices',
          icon: Invoice01Icon,
          roles: ['user'],
        },
        {
          title: 'Pesanan',
          bottomNav: 'Pesanan',
          url: '/orders',
          icon: ShoppingBag01Icon,
          roles: ['admin'],
          // jumlah pesanan berstatus Berjalan
          liveBadge: 'inProgressOrders',
        },
        {
          title: 'Tagihan',
          bottomNav: 'Tagihan',
          url: '/invoices',
          icon: Invoice01Icon,
          roles: ['admin'],
          // jumlah tagihan yang belum dibayar
          liveBadge: 'unpaidInvoices',
        },
        {
          title: 'Tugas',
          url: '/tasks',
          icon: CheckListIcon,
          roles: ['admin'],
        },
        {
          title: 'Jadwal',
          bottomNav: 'Jadwal',
          url: '/schedules',
          icon: Calendar03Icon,
          roles: ['admin'],
          // jumlah sesi hari ini
          liveBadge: 'todaySchedules',
        },
        {
          title: 'Users',
          url: '/users',
          icon: UserGroupIcon,
          // hanya terlihat oleh admin internal
          roles: ['admin'],
        },
      ],
    },
    {
      title: 'Lainnya',
      items: [
        {
          title: 'Keuangan',
          url: '/finance',
          icon: Wallet01Icon,
          roles: ['admin'],
        },
        {
          title: 'Ulasan',
          url: '/reviews',
          icon: StarIcon,
          roles: ['admin'],
        },
        {
          title: 'Dokumen',
          url: '/documents',
          icon: Folder01Icon,
        },
        {
          title: 'Pusat Bantuan',
          url: '/help-center',
          icon: HelpCircleIcon,
          roles: ['user'],
        },
      ],
    },
  ],
}
