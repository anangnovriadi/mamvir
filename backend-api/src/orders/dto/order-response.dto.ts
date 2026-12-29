import { DocumentFileDto } from '../../documents/dto/document-response.dto.js';
import { filesExpireAt } from '../../documents/file-retention.js';
import {
  paymentInfo,
  type PaymentInfo,
} from '../../invoices/invoice-payments.js';
import { InvoiceStatus } from '../../invoices/invoice-status.enum.js';
import { RoleName } from '../../roles/role-name.enum.js';
import { ServiceItemResponseDto } from '../../service-items/dto/service-item-response.dto.js';
import type { OrderMessage } from '../order-message.entity.js';
import { OrderStatus } from '../order-status.enum.js';
import type { Order } from '../order.entity.js';

export class OrderResponseDto {
  id: string;
  code: string;
  status: OrderStatus;
  notes: string | null;
  service: ServiceItemResponseDto;
  customer: { id: string; name: string; email: string; phone: string | null };
  invoice: {
    id: string;
    code: string;
    amount: number;
    status: InvoiceStatus;
    paidAt: string | null;
    payment: PaymentInfo;
  } | null;
  /** Pertama kali file hasil dikirim admin. */
  deliveredAt: string | null;
  /** Kapan file pesanan dihapus otomatis; null selama pesanan berjalan. */
  filesExpireAt: string | null;
  createdAt: string;
  updatedAt: string;

  static from(order: Order): OrderResponseDto {
    return {
      id: order.id,
      code: order.code,
      status: order.status,
      notes: order.notes,
      service: ServiceItemResponseDto.from(order.service),
      customer: {
        id: order.user.id,
        name: order.user.name,
        email: order.user.email,
        phone: order.user.phone ?? null,
      },
      invoice: order.invoice
        ? {
            id: order.invoice.id,
            code: order.invoice.code,
            amount: order.invoice.amount,
            status: order.invoice.status,
            paidAt: order.invoice.paidAt?.toISOString() ?? null,
            payment: paymentInfo(order.invoice),
          }
        : null,
      deliveredAt: order.deliveredAt?.toISOString() ?? null,
      filesExpireAt: filesExpireAt(order)?.toISOString() ?? null,
      createdAt: order.createdAt.toISOString(),
      updatedAt: order.updatedAt.toISOString(),
    };
  }
}

export class PaginatedOrdersDto {
  data: OrderResponseDto[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}

export class OrderMessageResponseDto {
  id: string;
  body: string;
  sender: { id: string; name: string; role: RoleName };
  attachments: DocumentFileDto[];
  createdAt: string;

  static from(message: OrderMessage): OrderMessageResponseDto {
    return {
      id: message.id,
      body: message.body,
      sender: {
        id: message.sender.id,
        name: message.sender.name,
        role: message.sender.role.name,
      },
      attachments: (message.attachments ?? []).map((document) =>
        DocumentFileDto.from(document),
      ),
      createdAt: message.createdAt.toISOString(),
    };
  }
}
