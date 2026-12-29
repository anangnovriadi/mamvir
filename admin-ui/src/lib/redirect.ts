/** Hanya path internal (diawali satu "/") yang boleh dipakai sebagai tujuan setelah login. */
export function safeRedirect(value: string | undefined) {
  return value && value.startsWith('/') && !value.startsWith('//')
    ? value
    : undefined
}

/** Opsi navigate untuk tujuan setelah login; path dengan query memakai href. */
export function redirectTarget(value: string | undefined) {
  const target = safeRedirect(value) ?? '/'
  return target.includes('?')
    ? { href: target, replace: true }
    : { to: target, replace: true }
}
