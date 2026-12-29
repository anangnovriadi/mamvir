import { z } from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { Dashboard } from '@/features/dashboard'

export const Route = createFileRoute('/_authenticated/')({
  // ?pesan=tutoring dari tombol Pilih Layanan di landing page
  validateSearch: z.object({
    pesan: z
      .enum(['tutoring', 'expert_judgement', 'editorial'])
      .optional()
      .catch(undefined),
  }),
  component: Dashboard,
})
