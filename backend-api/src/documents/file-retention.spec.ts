import { InvoiceStatus } from '../invoices/invoice-status.enum.js';
import { OrderStatus } from '../orders/order-status.enum.js';
import { filesExpireAt } from './file-retention.js';

const at = (iso: string) => new Date(iso);
const base = {
  closedAt: null,
  deliveredAt: null,
  filesRemindedAt: null,
  invoice: null,
};

describe('filesExpireAt', () => {
  it('180 hari setelah selesai, 30 hari setelah batal', () => {
    expect(
      filesExpireAt({
        ...base,
        status: OrderStatus.Completed,
        closedAt: at('2027-01-01T00:00:00Z'),
      }),
    ).toEqual(at('2027-06-30T00:00:00Z'));
    expect(
      filesExpireAt({
        ...base,
        status: OrderStatus.Cancelled,
        closedAt: at('2027-01-01T00:00:00Z'),
      }),
    ).toEqual(at('2027-01-31T00:00:00Z'));
  });

  it('pesanan berjalan tidak pernah kedaluwarsa', () => {
    expect(filesExpireAt({ ...base, status: OrderStatus.InProgress })).toBe(
      null,
    );
    expect(
      filesExpireAt({
        ...base,
        status: OrderStatus.InProgress,
        invoice: { status: InvoiceStatus.Partial },
      }),
    ).toBe(null);
  });

  it('Pembayaran Akhir tak kunjung masuk: 180 hari setelah hasil dikirim', () => {
    expect(
      filesExpireAt({
        ...base,
        status: OrderStatus.InProgress,
        deliveredAt: at('2027-01-01T00:00:00Z'),
        invoice: { status: InvoiceStatus.Partial },
      }),
    ).toEqual(at('2027-06-30T00:00:00Z'));
  });

  it('tidak pernah dihapus kurang dari 7 hari setelah pengingat', () => {
    expect(
      filesExpireAt({
        ...base,
        status: OrderStatus.Cancelled,
        closedAt: at('2027-01-01T00:00:00Z'),
        filesRemindedAt: at('2027-03-01T00:00:00Z'),
      }),
    ).toEqual(at('2027-03-08T00:00:00Z'));
  });
});
