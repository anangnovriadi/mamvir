import {
  Mortarboard01Icon,
  PencilEdit02Icon,
  UserCheck01Icon,
} from '@hugeicons/core-free-icons'
import { type IconSvgElement } from '@hugeicons/react'
import { type ServiceCategory } from './orders-api'

/** Urutan, ikon, dan ringkasan kategori layanan (sama dengan landing page). */
export const SERVICE_CATEGORIES: {
  value: ServiceCategory
  icon: IconSvgElement
  desc: string
  notesHint: string
}[] = [
  {
    value: 'tutoring',
    icon: Mortarboard01Icon,
    desc: 'Bimbingan langsung bersama mentor psikologi.',
    notesHint:
      'Contoh: skripsi tentang stres akademik, butuh bimbingan bagian metode penelitian.',
  },
  {
    value: 'expert_judgement',
    icon: UserCheck01Icon,
    desc: 'Penilaian ahli untuk validitas isi skala psikologi Anda.',
    notesHint:
      'Contoh: skala self-compassion 24 item, adaptasi dari bahasa Inggris.',
  },
  {
    value: 'editorial',
    icon: PencilEdit02Icon,
    desc: 'Naskah dan data psikologi rapi dan siap pakai.',
    notesHint:
      'Contoh: proofreading bagian hasil penelitian sekitar 20 halaman, format APA edisi 7.',
  },
]
