/** Google Identity Services: memuat skrip tombol "Lanjutkan dengan Google" sekali saja. */

type CredentialResponse = { credential: string }

type GoogleAccountsId = {
  initialize: (options: {
    client_id: string
    callback: (response: CredentialResponse) => void
    ux_mode?: 'popup' | 'redirect'
    cancel_on_tap_outside?: boolean
  }) => void
  renderButton: (
    parent: HTMLElement,
    options: {
      type?: 'standard' | 'icon'
      theme?: 'outline' | 'filled_blue' | 'filled_black'
      size?: 'large' | 'medium' | 'small'
      text?: 'signin_with' | 'signup_with' | 'continue_with'
      shape?: 'rectangular' | 'pill'
      width?: number
      locale?: string
    }
  ) => void
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleAccountsId } }
  }
}

export const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? ''

let loading: Promise<GoogleAccountsId> | null = null

export function loadGoogleIdentity(): Promise<GoogleAccountsId> {
  if (window.google?.accounts?.id)
    return Promise.resolve(window.google.accounts.id)
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.onload = () =>
      window.google?.accounts?.id
        ? resolve(window.google.accounts.id)
        : reject(new Error('Google Identity Services tidak tersedia'))
    script.onerror = () => {
      loading = null
      reject(new Error('Gagal memuat Google Identity Services'))
    }
    document.head.appendChild(script)
  })
  return loading
}
