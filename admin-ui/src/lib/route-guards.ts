import { type UserRole, useAuthStore } from '@/stores/auth-store'

/** Dilempar saat role tidak berhak membuka halaman; ditampilkan oleh RouteErrorPage. */
export class ForbiddenRouteError extends Error {
  constructor() {
    super('Akses ditolak')
    this.name = 'ForbiddenRouteError'
  }
}

/**
 * beforeLoad: halaman hanya untuk role tertentu. URL tidak berubah; halaman
 * diganti tampilan Akses Ditolak di dalam layout dashboard.
 */
export function requireRole(role: UserRole) {
  return () => {
    if (useAuthStore.getState().auth.user?.role !== role) {
      throw new ForbiddenRouteError()
    }
  }
}
