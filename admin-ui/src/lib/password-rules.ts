/** Sama dengan backend-api/src/auth/password-policy.ts agar pesan di form dan API selaras. */
const COMMON_PASSWORDS = new Set([
  'password',
  'passw0rd',
  'qwerty',
  'qwertyuiop',
  'asdfghjkl',
  'iloveyou',
  'welcome',
  'admin',
  'administrator',
  'rahasia',
  'katasandi',
  'sandi',
  'bismillah',
  'indonesia',
  'mamvir',
  'skripsi',
  'psikologi',
  'mahasiswa',
])

export type PasswordContext = { name?: string; email?: string }

/** Syarat yang ditampilkan sebagai daftar centang di form. */
export const PASSWORD_RULES: {
  label: string
  test: (value: string) => boolean
}[] = [
  { label: 'Minimal 8 karakter', test: (value) => value.length >= 8 },
  {
    label: 'Huruf besar dan kecil',
    test: (value) => /[a-z]/.test(value) && /[A-Z]/.test(value),
  },
  { label: 'Angka', test: (value) => /\d/.test(value) },
  {
    label: 'Simbol seperti ! @ #',
    test: (value) => /[^A-Za-z0-9]/.test(value),
  },
]

/** Alasan kata sandi ditolak, atau null jika sudah kuat. */
export function passwordProblem(
  password: string,
  { name = '', email = '' }: PasswordContext = {}
): string | null {
  if (password.length < 8) return 'Kata sandi minimal 8 karakter.'
  if (password.length > 128) return 'Kata sandi maksimal 128 karakter.'
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password))
    return 'Kata sandi harus memiliki huruf besar dan huruf kecil.'
  if (!/\d/.test(password)) return 'Kata sandi harus memiliki angka.'
  if (!/[^A-Za-z0-9]/.test(password))
    return 'Kata sandi harus memiliki simbol, misalnya ! @ # atau ?.'
  if (/(.)\1{2,}/.test(password))
    return 'Kata sandi tidak boleh berisi karakter yang sama berulang.'

  const lower = password.toLowerCase()
  const core = lower.replace(/^[^a-z]+|[^a-z]+$/g, '')
  if (COMMON_PASSWORDS.has(core))
    return 'Kata sandi terlalu umum, gunakan kombinasi lain.'

  const personal = [
    ...name.toLowerCase().split(/\s+/),
    email.toLowerCase().split('@')[0] ?? '',
  ].filter((part) => part.length >= 3)
  if (personal.some((part) => lower.includes(part)))
    return 'Kata sandi tidak boleh memuat nama atau email Anda.'

  return null
}
