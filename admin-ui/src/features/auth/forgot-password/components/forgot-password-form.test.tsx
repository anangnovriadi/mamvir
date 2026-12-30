import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, type RenderResult } from 'vitest-browser-react'
import { userEvent, type Locator } from 'vitest/browser'
import { ForgotPasswordForm } from './forgot-password-form'

const post = vi.hoisted(() => vi.fn())
const toastError = vi.hoisted(() => vi.fn())

vi.mock('@/lib/api', () => ({
  api: { post },
  getApiErrorMessage: (_: unknown, fallback: string) => fallback,
}))

vi.mock('sonner', () => ({ toast: { error: toastError } }))

vi.mock('@tanstack/react-router', async (orig) => {
  const actual = await orig<typeof import('@tanstack/react-router')>()
  return {
    ...actual,
    Link: ({
      to,
      children,
      ...props
    }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }) => (
      <a href={to} {...props}>
        {children}
      </a>
    ),
  }
})

describe('ForgotPasswordForm', () => {
  let screen: RenderResult
  let emailInput: Locator
  let sendButton: Locator

  beforeEach(async () => {
    vi.clearAllMocks()
    screen = await render(<ForgotPasswordForm />)
    emailInput = screen.getByRole('textbox', { name: /^Email$/i })
    sendButton = screen.getByRole('button', { name: /^Kirim Tautan$/i })
  })

  it('tombol kirim nonaktif sampai email diisi', async () => {
    await expect.element(sendButton).toBeDisabled()
    await userEvent.fill(emailInput, 'a@b.com')
    await expect.element(sendButton).toBeEnabled()
  })

  it('mengirim email lalu menampilkan pesan cek email', async () => {
    post.mockResolvedValue({ data: undefined })
    await userEvent.fill(emailInput, 'a@b.com')
    await userEvent.click(sendButton)

    expect(post).toHaveBeenCalledWith('/auth/forgot-password', {
      email: 'a@b.com',
    })
    await expect.element(screen.getByText('Cek email Anda')).toBeInTheDocument()
    await expect
      .element(screen.getByRole('button', { name: /Kirim ulang dalam/i }))
      .toBeDisabled()
  })

  it('gagal mengirim: menampilkan pesan error dan tetap di form', async () => {
    post.mockRejectedValue(new Error('network'))
    await userEvent.fill(emailInput, 'a@b.com')
    await userEvent.click(sendButton)
    await vi.waitFor(() =>
      expect(toastError).toHaveBeenCalledWith('Gagal mengirim email.')
    )
    await expect.element(emailInput).toBeInTheDocument()
  })
})
