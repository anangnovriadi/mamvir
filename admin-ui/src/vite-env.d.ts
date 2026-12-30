/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string
  readonly VITE_FRONTEND_URL?: string
  /** OAuth client tipe Web application untuk tombol "Lanjutkan dengan Google"; kosong berarti tombol disembunyikan. */
  readonly VITE_GOOGLE_CLIENT_ID?: string
}
