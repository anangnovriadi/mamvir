import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, type RenderResult } from 'vitest-browser-react'
import { type Locator, userEvent } from 'vitest/browser'
import { SignUpForm } from './sign-up-form'

const FORM_MESSAGES = {
  passwordTooShort: 'Kata sandi minimal 8 karakter.',
  passwordMismatch: 'Kata sandi tidak cocok.',
  passwordCommon: 'Kata sandi terlalu umum, gunakan kombinasi lain.',
  passwordPersonal: 'Kata sandi tidak boleh memuat nama atau email Anda.',
} as const

const navigate = vi.fn()
const setSession = vi.fn()
const post = vi.hoisted(() => vi.fn())
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }))

vi.mock('@/stores/auth-store', () => ({
  useAuthStore: () => ({ auth: { setSession } }),
}))

vi.mock('@/lib/api', () => ({
  api: { post },
  getApiErrorMessage: (_: unknown, fallback: string) => fallback,
}))

vi.mock('sonner', () => ({ toast }))

vi.mock('@tanstack/react-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/react-router')>()
  return { ...actual, useNavigate: () => navigate }
})

describe('SignUpForm', () => {
  let screen: RenderResult
  let nameInput: Locator
  let emailInput: Locator
  let passwordInput: Locator
  let confirmPasswordInput: Locator
  let submitButton: Locator

  async function fillAll(password = 'Senja#Biru27', confirm = password) {
    await userEvent.fill(nameInput, 'Rina Putri')
    await userEvent.fill(emailInput, 'rina@mail.com')
    await userEvent.fill(passwordInput, password)
    await userEvent.fill(confirmPasswordInput, confirm)
  }

  beforeEach(async () => {
    vi.clearAllMocks()

    screen = await render(<SignUpForm />)
    nameInput = screen.getByRole('textbox', { name: /^Nama Lengkap$/i })
    emailInput = screen.getByRole('textbox', { name: /^Email$/i })
    passwordInput = screen.getByLabelText(/^Kata Sandi$/i)
    confirmPasswordInput = screen.getByLabelText(/^Konfirmasi Kata Sandi$/i)
    submitButton = screen.getByRole('button', { name: /^Buat Akun$/i })
  })

  it('keeps the submit button disabled until all fields are filled', async () => {
    await expect.element(submitButton).toBeDisabled()

    await userEvent.fill(nameInput, 'Rina Putri')
    await userEvent.fill(emailInput, 'rina@mail.com')
    await userEvent.fill(passwordInput, 'Senja#Biru27')
    await expect.element(submitButton).toBeDisabled()

    await userEvent.fill(confirmPasswordInput, 'Senja#Biru27')
    await expect.element(submitButton).toBeEnabled()
  })

  it('shows a mismatch error when passwords do not match', async () => {
    await fillAll('Senja#Biru27', 'Senja#Biru28')

    await userEvent.click(submitButton)
    await expect
      .element(screen.getByText(FORM_MESSAGES.passwordMismatch))
      .toBeInTheDocument()
    expect(post).not.toHaveBeenCalled()
  })

  it('requires at least 8 characters, like the API', async () => {
    await fillAll('Ab1!xyz')

    await userEvent.click(submitButton)
    await expect
      .element(screen.getByText(FORM_MESSAGES.passwordTooShort))
      .toBeInTheDocument()
    expect(post).not.toHaveBeenCalled()
  })

  it('rejects a common password', async () => {
    await fillAll('Password123!')

    await userEvent.click(submitButton)
    await expect
      .element(screen.getByText(FORM_MESSAGES.passwordCommon))
      .toBeInTheDocument()
    expect(post).not.toHaveBeenCalled()
  })

  it('rejects a password that contains the name', async () => {
    await fillAll('Rina#2026xy')

    await userEvent.click(submitButton)
    await expect
      .element(screen.getByText(FORM_MESSAGES.passwordPersonal))
      .toBeInTheDocument()
    expect(post).not.toHaveBeenCalled()
  })

  it('registers through the API, signs in and goes to the dashboard', async () => {
    const session = { accessToken: 't', expiresAt: '2030-01-01T00:00:00Z' }
    post.mockResolvedValueOnce({ data: session })
    await fillAll()

    await userEvent.click(submitButton)

    await vi.waitFor(() => expect(setSession).toHaveBeenCalledWith(session))
    expect(post).toHaveBeenCalledWith('/auth/register', {
      name: 'Rina Putri',
      email: 'rina@mail.com',
      password: 'Senja#Biru27',
    })
    expect(navigate).toHaveBeenCalledWith({ to: '/', replace: true })
  })

  it('shows the API error when the email is already registered', async () => {
    post.mockRejectedValueOnce(new Error('409'))
    await fillAll()

    await userEvent.click(submitButton)

    await vi.waitFor(() => expect(toast.error).toHaveBeenCalledOnce())
    expect(setSession).not.toHaveBeenCalled()
    await expect.element(submitButton).toBeEnabled()
  })
})
