import { useEffect, useRef, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { type AuthSession, useAuthStore } from '@/stores/auth-store'
import { api, getApiErrorMessage } from '@/lib/api'
import { googleClientId, loadGoogleIdentity } from '@/lib/google-identity'
import { redirectTarget } from '@/lib/redirect'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'

type GoogleAuthProps = {
  disabled?: boolean
  redirectTo?: string
}

/**
 * Masuk atau daftar dengan Google. Tampilan memakai tombol Mamvir; klik diteruskan ke tombol
 * resmi Google yang diletakkan transparan di atasnya, lalu ID token diperiksa backend.
 */
export function GoogleAuth({ disabled, redirectTo }: GoogleAuthProps) {
  const overlayRef = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)
  const [signingIn, setSigningIn] = useState(false)
  const navigate = useNavigate()
  const { auth } = useAuthStore()

  useEffect(() => {
    const overlay = overlayRef.current
    if (!googleClientId || !overlay) return
    let active = true
    loadGoogleIdentity()
      .then((google) => {
        if (!active) return
        google.initialize({
          client_id: googleClientId,
          ux_mode: 'popup',
          callback: async ({ credential }) => {
            setSigningIn(true)
            try {
              const { data: session } = await api.post<AuthSession>(
                '/auth/google',
                { credential }
              )
              auth.setSession(session)
              navigate(redirectTarget(redirectTo))
            } catch (error) {
              toast.error(
                getApiErrorMessage(error, 'Gagal masuk dengan Google.')
              )
            } finally {
              setSigningIn(false)
            }
          },
        })
        overlay.replaceChildren()
        google.renderButton(overlay, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'rectangular',
          // tombol Google paling lebar 400px; area klik mengikuti tombol Mamvir
          width: Math.min(400, Math.round(overlay.offsetWidth)),
          locale: 'id',
        })
        setReady(true)
      })
      .catch(() => {
        // skrip Google gagal dimuat (mis. offline): tombol tetap tampil tetapi tidak aktif
        if (active) setReady(false)
      })
    return () => {
      active = false
    }
  }, [auth, navigate, redirectTo])

  if (!googleClientId) return null
  const busy = disabled || signingIn

  return (
    <>
      <div className='relative my-1 flex items-center gap-3'>
        <span className='h-px flex-1 bg-border' />
        <span className='text-xs text-muted-foreground uppercase'>atau</span>
        <span className='h-px flex-1 bg-border' />
      </div>
      <div className='relative'>
        <Button
          variant='outline'
          type='button'
          className='h-10 w-full'
          disabled={busy || !ready}
          tabIndex={-1}
          aria-hidden='true'
        >
          {signingIn ? (
            <Spinner />
          ) : (
            <img src='/images/google.svg' alt='' className='size-[18px]' />
          )}
          Lanjutkan dengan Google
        </Button>
        {/* tombol resmi Google, transparan, menerima klik di atas tombol Mamvir */}
        <div
          ref={overlayRef}
          aria-label='Lanjutkan dengan Google'
          className={
            busy || !ready
              ? 'pointer-events-none absolute inset-0 overflow-hidden opacity-0'
              : 'absolute inset-0 flex cursor-pointer items-center justify-center overflow-hidden opacity-[0.0001]'
          }
        />
      </div>
    </>
  )
}
