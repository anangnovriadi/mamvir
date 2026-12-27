import {
  CreditCardIcon,
  Shield01Icon,
  UserCheck01Icon,
  UserGroupIcon,
} from '@hugeicons/core-free-icons'
import { type UserStatus } from './schema'

export const callTypes = new Map<UserStatus, string>([
  ['active', 'bg-success/10 text-success border-success/20'],
  ['inactive', 'bg-muted text-muted-foreground border-border'],
  ['invited', 'bg-primary/10 text-primary border-primary/20'],
  ['suspended', 'bg-destructive/10 text-destructive border-destructive/20'],
])

export const statuses: { label: string; value: UserStatus }[] = [
  { label: 'Aktif', value: 'active' },
  { label: 'Nonaktif', value: 'inactive' },
  { label: 'Diundang', value: 'invited' },
  { label: 'Ditangguhkan', value: 'suspended' },
]

export const roles = [
  {
    label: 'Superadmin',
    value: 'superadmin',
    icon: Shield01Icon,
  },
  {
    label: 'Admin',
    value: 'admin',
    icon: UserCheck01Icon,
  },
  {
    label: 'Manajer',
    value: 'manager',
    icon: UserGroupIcon,
  },
  {
    label: 'Kasir',
    value: 'cashier',
    icon: CreditCardIcon,
  },
] as const
