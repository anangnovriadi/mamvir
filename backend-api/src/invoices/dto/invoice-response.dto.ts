import { OrderStatus } from '../../orders/order-status.enum.js';
import { InvoiceStatus } from '../invoice-status.enum.js';
import type { PaymentMethod } from '../../payments/duitku-fees.js';
import type { Invoice } from '../invoice.entity.js';

export class InvoiceResponseDto {
  id: string;
  code: string;
  amount: number;
  status: InvoiceStatus;
  paidAt: string | null;
  paymentMethod: PaymentMethod | null;
  gatewayFee: number;
  /** Dana yang benar-benar diterima setelah potongan gateway. */
  netAmount: number;
  order: { id: string; code: string; status: OrderStatus; serviceName: string };
  customer: { id: string; name: string; email: string };
  createdAt: string;

  static from(invoice: Invoice): InvoiceResponseDto {
    const { order } = invoice;
    return {
      id: invoice.id,
      code: invoice.code,
      amount: invoice.amount,
      status: invoice.status,
      paidAt: invoice.paidAt?.toISOString() ?? null,
      paymentMethod: invoice.paymentMethod,
      gatewayFee: invoice.gatewayFee,
      netAmount: invoice.amount - invoice.gatewayFee,
      order: {
        id: order.id,
        code: order.code,
        status: order.status,
        serviceName: order.service.name,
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
  paid: { count: number; amount: number };
}
