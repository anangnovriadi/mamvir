import { ServiceCategory } from '../service-items/service-category.enum.js';
import { InvoiceStatus } from './invoice-status.enum.js';
import type { Invoice } from './invoice.entity.js';

/** Tahap pembayaran: tunggal (Tutoring), atau Pembayaran Awal lalu Pembayaran Akhir. */
export type PaymentStage = 'full' | 'initial' | 'final';

/** Selain Tutoring & Asistensi, layanan dibayar dua tahap. */
export const usesInstallment = (category: ServiceCategory) =>
  category !== ServiceCategory.Tutoring;

/** Pembayaran Awal: 50% dari total, dibulatkan ke atas. */
export const initialDue = (amount: number) => Math.ceil(amount / 2);

/** Tagihan sudah dibayar (sebagian atau penuh), jadi pesanan boleh dikerjakan. */
export const WORK_STARTED = [InvoiceStatus.Partial, InvoiceStatus.Paid];

type Payable = Pick<
  Invoice,
  'amount' | 'status' | 'installment' | 'initialAmount'
>;

/** Tahap yang dibayar berikutnya; null bila lunas atau dibatalkan. */
export function nextStage(invoice: Payable): PaymentStage | null {
  if (invoice.status === InvoiceStatus.Unpaid)
    return invoice.installment ? 'initial' : 'full';
  if (invoice.status === InvoiceStatus.Partial) return 'final';
  return null;
}

/** Nominal tahap berikutnya. */
export function amountDue(invoice: Payable) {
  switch (nextStage(invoice)) {
    case 'initial':
      return initialDue(invoice.amount);
    case 'final':
      return invoice.amount - invoice.initialAmount;
    case 'full':
      return invoice.amount;
    default:
      return 0;
  }
}

/** Uang yang sudah masuk dari satu tagihan, per tahap beserta waktunya (untuk omset). */
export function receivedParts(
  invoice: Pick<
    Invoice,
    | 'amount'
    | 'status'
    | 'installment'
    | 'initialAmount'
    | 'initialPaidAt'
    | 'paidAt'
  >,
): { stage: PaymentStage; amount: number; at: Date }[] {
  const parts: { stage: PaymentStage; amount: number; at: Date }[] = [];
  if (invoice.installment) {
    if (WORK_STARTED.includes(invoice.status) && invoice.initialPaidAt)
      parts.push({
        stage: 'initial',
        amount: invoice.initialAmount,
        at: invoice.initialPaidAt,
      });
    if (invoice.status === InvoiceStatus.Paid && invoice.paidAt)
      parts.push({
        stage: 'final',
        amount: invoice.amount - invoice.initialAmount,
        at: invoice.paidAt,
      });
  } else if (invoice.status === InvoiceStatus.Paid && invoice.paidAt) {
    parts.push({ stage: 'full', amount: invoice.amount, at: invoice.paidAt });
  }
  return parts;
}

/** Rincian dua tahap untuk ditampilkan; nominal awal = yang dibayar, atau yang akan dibayar. */
export function paymentInfo(
  invoice: Pick<
    Invoice,
    'amount' | 'status' | 'installment' | 'initialAmount' | 'initialPaidAt'
  >,
) {
  const initialAmount = invoice.initialPaidAt
    ? invoice.initialAmount
    : initialDue(invoice.amount);
  return {
    installment: invoice.installment,
    initialAmount: invoice.installment ? initialAmount : 0,
    finalAmount: invoice.installment ? invoice.amount - initialAmount : 0,
    initialPaidAt: invoice.initialPaidAt?.toISOString() ?? null,
    nextStage: nextStage(invoice),
    amountDue: amountDue(invoice),
  };
}

export type PaymentInfo = ReturnType<typeof paymentInfo>;
