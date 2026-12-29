import { passwordProblem } from './password-policy.js';

describe('passwordProblem', () => {
  const user = { name: 'Rina Putri', email: 'rina.putri@mail.com' };

  it('menerima kata sandi yang kuat', () => {
    expect(passwordProblem('Senja#Biru27', user)).toBeNull();
  });

  it.each([
    ['Ab1!', 'minimal 8 karakter'],
    ['rahasia123!', 'huruf besar dan huruf kecil'],
    ['Rahasiaku!', 'angka'],
    ['Rahasia123', 'simbol'],
    ['Aaaa1234!x', 'berulang'],
    ['Password123!', 'terlalu umum'],
    ['Psikologi2026!', 'terlalu umum'],
    ['Rina#2026xy', 'nama atau email'],
    ['Putri.Kece9', 'nama atau email'],
  ])('menolak %s (%s)', (password, reason) => {
    expect(passwordProblem(password, user)).toContain(reason);
  });
});
