import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, type RenderResult } from 'vitest-browser-react'
import { type Locator, userEvent } from 'vitest/browser'
import { UserAuthForm } from './user-auth-form'

const navigate = vi.fn()
const setSession = vi.fn()
const post = vi.hoisted(() => vi.fn())
const toastError = vi.hoisted(() => vi.fn())

const session = {
  accessToken: 'token',
  expiresAt: '2030-01-01T00:00:00.000Z',
  user: {
    id: '1',
    name: 'Admin',
    email: 'a@b.com',
    role: 'admin',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
}

vi.mock('@/stores/auth-store', () => ({
  useAuthStore: () => ({ auth: { setSession } }),
}))

vi.mock('@/lib/api', () => ({
  api: { post },
  getApiErrorMessage: (_: unknown, fallback: string) => fallback,
}))

vi.mock('sonner', () => ({ toast: { error: toastError } }))

vi.mock('@tanstack/react-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/react-router')>()
  return {
    ...actual,
    useNavigate: () => navigate,
    // render Link as a plain anchor so the form works without a router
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

describe('UserAuthForm', () => {
  describe('Rendering without redirectTo', () => {
    let screen: RenderResult
    let emailInput: Locator
    let passwordInput: Locator
    let signInButton: Locator
    let forgotPasswordLink: Locator

    beforeEach(async () => {
      vi.clearAllMocks()
      post.mockResolvedValue({ data: session })
      screen = await render(<UserAuthForm />)
      emailInput = screen.getByRole('textbox', { name: /^Email$/i })
      passwordInput = screen.getByLabelText(/^Kata Sandi$/i)
      signInButton = screen.getByRole('button', { name: /^Masuk$/i })
      forgotPasswordLink = screen.getByText(/^Lupa kata sandi\?$/i)
    })

    it('renders fields, submit button, and forgot password link', async () => {
      await expect.element(emailInput).toBeInTheDocument()
      await expect.element(passwordInput).toBeInTheDocument()
      await expect.element(signInButton).toBeInTheDocument()
      await expect.element(forgotPasswordLink).toBeInTheDocument()
    })

    it('keeps the submit button disabled until all fields are filled', async () => {
      await expect.element(signInButton).toBeDisabled()

      await userEvent.fill(emailInput, 'a@b.com')
      await expect.element(signInButton).toBeDisabled()

      await userEvent.fill(passwordInput, '1234567')
      await expect.element(signInButton).toBeEnabled()
    })

    it('signs in through the API and navigates to the dashboard', async () => {
      await userEvent.fill(emailInput, 'a@b.com')
      await userEvent.fill(passwordInput, '1234567')

      await userEvent.click(signInButton)

      await vi.waitFor(() => expect(setSession).toHaveBeenCalledWith(session))
      expect(post).toHaveBeenCalledWith('/auth/login', {
        email: 'a@b.com',
        password: '1234567',
      })
      expect(navigate).toHaveBeenCalledWith({ to: '/', replace: true })
    })

    it('shows an error and stays on the page when sign-in fails', async () => {
      post.mockRejectedValueOnce(new Error('401'))
      await userEvent.fill(emailInput, 'a@b.com')
      await userEvent.fill(passwordInput, 'salah')

      await userEvent.click(signInButton)

      await vi.waitFor(() => expect(toastError).toHaveBeenCalledOnce())
      expect(setSession).not.toHaveBeenCalled()
      expect(navigate).not.toHaveBeenCalled()
      await expect.element(signInButton).toBeEnabled()
    })
  })

  it('navigates to redirectTo when provided', async () => {
    vi.clearAllMocks()
    post.mockResolvedValue({ data: session })

    const { getByRole, getByLabelText } = await render(
      <UserAuthForm redirectTo='/settings' />
    )

    await userEvent.fill(getByRole('textbox', { name: /Email/i }), 'a@b.com')
    await userEvent.fill(getByLabelText('Kata Sandi'), '1234567')

    await userEvent.click(getByRole('button', { name: /Masuk/i }))

    await vi.waitFor(() =>
      expect(navigate).toHaveBeenCalledWith({
        to: '/settings',
        replace: true,
      })
    )
  })
})
