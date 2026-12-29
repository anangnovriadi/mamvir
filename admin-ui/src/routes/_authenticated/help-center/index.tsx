import { createFileRoute } from '@tanstack/react-router'
import { requireRole } from '@/lib/route-guards'
import { RouteErrorPage } from '@/features/errors/route-error-page'
import { HelpCenter } from '@/features/help-center'

export const Route = createFileRoute('/_authenticated/help-center/')({
  // panduan untuk user (mahasiswa); admin tidak memerlukannya
  beforeLoad: requireRole('user'),
  errorComponent: RouteErrorPage,
  component: HelpCenter,
})
