/** Nomor WhatsApp admin (format 62xxx), sama dengan tombol WhatsApp di landing page. */
export const WHATSAPP_NUMBER =
  import.meta.env.VITE_WHATSAPP_NUMBER || '6285816203961'

export function whatsappLink(message: string) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`
}
