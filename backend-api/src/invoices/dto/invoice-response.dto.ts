import { OrderStatus } from '../../orders/order-status.enum.js';
import { InvoiceStatus } from '../invoice-status.enum.js';
import { methodLabel } from '../../payments/midtrans-methods.js';
import { paymentInfo, type PaymentInfo } from '../invoice-payments.js';
import type { Invoice } from '../invoice.entity.js';

export class InvoiceResponseDto {
  id: string;
  /** Rincian Pembayaran Awal dan Pembayaran Akhir (layanan selain Tutoring). */
  payment: PaymentInfo;
  code: string;
  amount: number;
  status: InvoiceStatus;
  paidAt: string | null;
  /** Kode metode bayar dan namanya, mis. bca_va dan BCA Virtual Account. */
  paymentMethod: string | null;
  paymentMethodLabel: string | null;
  gatewayFee: number;
  /** Dana yang benar-benar diterima setelah potongan gateway. */
  netAmount: number;
  order: {
    id: string;
    code: string;
    status: OrderStatus;
    serviceName: string;
    deliveredAt: string | null;
  };
  customer: { id: string; name: string; email: string };
  createdAt: string;

  static from(invoice: Invoice): InvoiceResponseDto {
    const { order } = invoice;
    return {
      id: invoice.id,
      payment: paymentInfo(invoice),
      code: invoice.code,
      amount: invoice.amount,
      status: invoice.status,
      paidAt: invoice.paidAt?.toISOString() ?? null,
      paymentMethod: invoice.paymentMethod,
      paymentMethodLabel: methodLabel(invoice.paymentMethod),
      gatewayFee: invoice.gatewayFee,
      netAmount: invoice.amount - invoice.gatewayFee,
      order: {
        id: order.id,
        code: order.code,
        status: order.status,
        serviceName: order.service.name,
        deliveredAt: order.deliveredAt?.toISOString() ?? null,
      },
      customer: {
        id: order.user.id,
        name: order.user.name,
        email: order.user.email,
      },
      createdAt: invoice.createdAt.toISOString(),
    };
  }
}

export class InvoicesSummaryDto {
  unpaid: { count: number; amount: number };
  partial: { count: number; amount: number; received: number };
  paid: { count: number; amount: number };
}
