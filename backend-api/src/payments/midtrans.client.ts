import { createHash, timingSafeEqual } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { midtransConfig } from '../config/midtrans.config.js';

export type SnapRequest = {
  orderId: string;
  amount: number;
  itemName: string;
  customer: { name: string; email: string };
  /** Tujuan kembali setelah membayar; Midtrans menambahkan order_id dan status di belakangnya. */
  finishUrl: string;
  /** Menit. */
  expiryMinutes: number;
};

/** Notifikasi HTTP dari Midtrans (JSON); field yang dipakai saja. */
export type MidtransNotification = Partial<
  Record<'order_id' | 'status_code' | 'gross_amount' | 'signature_key', string>
>;

/** Balasan JSON Midtrans; field yang dipakai saja. */
type MidtransResponse = {
  token?: string;
  redirect_url?: string;
  error_messages?: string[];
  status_code?: string;
  status_message?: string;
  transaction_status?: string;
  fraud_status?: string;
  gross_amount?: string;
  payment_type?: string;
  va_numbers?: { bank?: string }[];
  permata_va_number?: string;
  store?: string;
};

export type MidtransState = 'pending' | 'paid' | 'failed';

export type MidtransStatus = {
  state: MidtransState;
  amount: number;
  /** Kode metode bayar, lihat midtrans-methods.ts; null bila belum memilih. */
  method: string | null;
};

/** Kode metode dari status transaksi, mis. bank_transfer + bca menjadi bca_va. */
const methodOf = (data: MidtransResponse): string | null => {
  switch (data.payment_type) {
    case undefined:
    case '':
      return null;
    case 'bank_transfer': {
      const bank = data.permata_va_number
        ? 'permata'
        : data.va_numbers?.[0]?.bank;
      return bank ? `${bank}_va` : 'other_va';
    }
    case 'echannel':
      return 'mandiri_va';
    case 'cstore':
      return data.store ?? 'cstore';
    default:
      return data.payment_type.slice(0, 20);
  }
};

/** Status Midtrans dipetakan ke tiga keadaan yang kita pakai. */
const stateOf = (data: MidtransResponse): MidtransState => {
  switch (data.transaction_status) {
    case 'settlement':
      return 'paid';
    case 'capture':
      // kartu kredit: baru lunas bila lolos pemeriksaan fraud
      return data.fraud_status === 'accept' ? 'paid' : 'pending';
    case 'deny':
    case 'cancel':
    case 'expire':
    case 'failure':
      return 'failed';
    default:
      return 'pending';
  }
};

/**
 * Midtrans Snap (https://docs.midtrans.com/docs/snap-snap-integration-guide), mode redirect.
 * Notifikasi diverifikasi dengan Signature Secret Key (terpisah dari Server Key sejak Oktober 2026).
 */
@Injectable()
export class MidtransClient {
  constructor(
    @Inject(midtransConfig.KEY)
    private readonly config: ConfigType<typeof midtransConfig>,
  ) {}

  get configured() {
    return Boolean(this.config.serverKey && this.config.signatureKey);
  }

  get adminUrl() {
    return this.config.adminUrl;
  }

  private async request(
    url: string,
    init: {
      method: 'GET' | 'POST';
      body?: string;
      headers?: Record<string, string>;
    },
  ) {
    const auth = Buffer.from(`${this.config.serverKey}:`).toString('base64');
    const response = await fetch(url, {
      method: init.method,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Basic ${auth}`,
        ...init.headers,
      },
      body: init.body,
      signal: AbortSignal.timeout(15_000),
    });
    const text = await response.text();
    let data: MidtransResponse = {};
    try {
      data = JSON.parse(text) as MidtransResponse;
    } catch {
      // balasan bukan JSON: pakai teks mentah sebagai pesan
    }
    return { ok: response.ok, httpStatus: response.status, data, text };
  }

  /** Membuat transaksi Snap; hasilnya token dan alamat halaman bayar. */
  async createTransaction(snap: SnapRequest) {
    const host = this.config.sandbox
      ? 'https://app.sandbox.midtrans.com'
      : 'https://app.midtrans.com';
    const headers: Record<string, string> = {};
    if (this.config.notificationUrl) {
      headers['X-Override-Notification'] = this.config.notificationUrl;
    }
    const { ok, httpStatus, data, text } = await this.request(
      `${host}/snap/v1/transactions`,
      {
        method: 'POST',
        headers,
        body: JSON.stringify({
          transaction_details: {
            order_id: snap.orderId,
            gross_amount: snap.amount,
          },
          item_details: [
            {
              id: snap.orderId,
              name: snap.itemName.slice(0, 50),
              price: snap.amount,
              quantity: 1,
            },
          ],
          customer_details: {
            first_name: snap.customer.name.slice(0, 255),
            email: snap.customer.email,
          },
          callbacks: { finish: snap.finishUrl },
          expiry: { unit: 'minutes', duration: snap.expiryMinutes },
        }),
      },
    );
    if (!ok || !data.token || !data.redirect_url) {
      const message = data.error_messages?.join('; ') ?? text.slice(0, 200);
      throw new Error(`Midtrans ${httpStatus}: ${message}`);
    }
    return { token: data.token, redirectUrl: data.redirect_url };
  }

  /** Status terbaru satu transaksi langsung dari Midtrans. */
  async status(orderId: string): Promise<MidtransStatus> {
    const host = this.config.sandbox
      ? 'https://api.sandbox.midtrans.com'
      : 'https://api.midtrans.com';
    const { ok, httpStatus, data, text } = await this.request(
      `${host}/v2/${encodeURIComponent(orderId)}/status`,
      { method: 'GET' },
    );
    // 404: halaman bayar sudah dibuka tetapi metode belum dipilih
    if (httpStatus === 404 || data.status_code === '404') {
      return { state: 'pending', amount: 0, method: null };
    }
    if (!ok) {
      throw new Error(
        `Midtrans ${httpStatus}: ${data.status_message ?? text.slice(0, 200)}`,
      );
    }
    return {
      state: stateOf(data),
      amount: Math.round(Number(data.gross_amount ?? 0)),
      method: methodOf(data),
    };
  }

  /** Notifikasi benar dari Midtrans: SHA512(order_id + status_code + gross_amount + Signature Secret Key). */
  isValidNotification(payload: MidtransNotification) {
    if (!this.configured) return false;
    // nilai mentah apa adanya, termasuk format gross_amount (mis. 100000.00)
    const expected = createHash('sha512')
      .update(
        (payload.order_id ?? '') +
          (payload.status_code ?? '') +
          (payload.gross_amount ?? '') +
          this.config.signatureKey,
      )
      .digest('hex');
    const received = (payload.signature_key ?? '').toLowerCase();
    return (
      received.length === expected.length &&
      timingSafeEqual(Buffer.from(received), Buffer.from(expected))
    );
  }
}
