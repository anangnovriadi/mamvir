import { type ErrorComponentProps } from '@tanstack/react-router'
import { ForbiddenRouteError } from '@/lib/route-guards'
import { ForbiddenError } from './forbidden'
import { GeneralError } from './general-error'

/** errorComponent halaman dashboard: 403 untuk role yang tidak berhak, selain itu 500. */
export function RouteErrorPage({ error }: ErrorComponentProps) {
  if (error instanceof ForbiddenRouteError) return <ForbiddenError />
  return <GeneralError />
}
