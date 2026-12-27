import { estimateDuitkuFee } from './duitku-fees.js';

describe('estimateDuitkuFee', () => {
  it('menghitung biaya tetap, persentase, dan gabungan', () => {
    expect(estimateDuitkuFee('va_bca', 100000)).toBe(5000);
    expect(estimateDuitkuFee('qris', 100000)).toBe(700);
    // 2,9% dari 75.000 = 2.175, ditambah Rp 2.500
    expect(estimateDuitkuFee('credit_card', 75000)).toBe(4675);
    // 1,67% dari 10.000 = 167
    expect(estimateDuitkuFee('ovo', 10000)).toBe(167);
  });

  it('persentase pecahan dibulatkan ke atas', () => {
    // 0,7% dari 15.000 = 105; dari 15.050 = 105,35 menjadi 106
    expect(estimateDuitkuFee('qris', 15050)).toBe(106);
  });
});
