import { createHash } from 'node:crypto';
import { MidtransClient } from './midtrans.client.js';

const config = {
  serverKey: 'SB-Mid-server-abc',
  signatureKey: 'signature-secret',
  sandbox: true,
  notificationUrl: '',
  adminUrl: 'http://localhost:5173',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });

describe('MidtransClient', () => {
  const client = new MidtransClient(config);
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });
  afterAll(() => vi.unstubAllGlobals());

  it('createTransaction memakai Server Key dan mengembalikan halaman bayar', async () => {
    fetchMock.mockResolvedValue(
      json(
        {
          token: 'tok-1',
          redirect_url:
            'https://app.sandbox.midtrans.com/snap/v4/redirection/tok-1',
        },
        201,
      ),
    );

    await expect(
      client.createTransaction({
        orderId: 'INV-1-X',
        amount: 50000,
        itemName: 'Bimbingan 1-on-1',
        customer: { name: 'Rina', email: 'a@b.c' },
        finishUrl: 'http://localhost:5173/my-services/o-1',
        expiryMinutes: 60,
      }),
    ).resolves.toEqual({
      token: 'tok-1',
      redirectUrl: 'https://app.sandbox.midtrans.com/snap/v4/redirection/tok-1',
    });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://app.sandbox.midtrans.com/snap/v1/transactions');
    expect(init.headers).toMatchObject({
      Authorization: `Basic ${Buffer.from('SB-Mid-server-abc:').toString('base64')}`,
    });
    expect(init.headers).not.toHaveProperty('X-Override-Notification');
    expect(JSON.parse(init.body as string)).toMatchObject({
      transaction_details: { order_id: 'INV-1-X', gross_amount: 50000 },
      item_details: [{ price: 50000, quantity: 1 }],
      callbacks: { finish: 'http://localhost:5173/my-services/o-1' },
      expiry: { unit: 'minutes', duration: 60 },
    });
  });

  it('createTransaction menerus pesan error Midtrans', async () => {
    fetchMock.mockResolvedValue(
      json(
        { error_messages: ['transaction_details.gross_amount is required'] },
        400,
      ),
    );
    await expect(
      client.createTransaction({
        orderId: 'X',
        amount: 1,
        itemName: 'x',
        customer: { name: 'x', email: 'x@x.x' },
        finishUrl: 'x',
        expiryMinutes: 60,
      }),
    ).rejects.toThrow('gross_amount is required');
  });

  it.each([
    [
      {
        transaction_status: 'settlement',
        payment_type: 'bank_transfer',
        va_numbers: [{ bank: 'bca' }],
      },
      'paid',
      'bca_va',
    ],
    [
      {
        transaction_status: 'settlement',
        payment_type: 'bank_transfer',
        permata_va_number: '8562',
      },
      'paid',
      'permata_va',
    ],
    [
      { transaction_status: 'settlement', payment_type: 'echannel' },
      'paid',
      'mandiri_va',
    ],
    [
      {
        transaction_status: 'settlement',
        payment_type: 'cstore',
        store: 'indomaret',
      },
      'paid',
      'indomaret',
    ],
    [
      {
        transaction_status: 'capture',
        fraud_status: 'accept',
        payment_type: 'credit_card',
      },
      'paid',
      'credit_card',
    ],
    [
      {
        transaction_status: 'capture',
        fraud_status: 'challenge',
        payment_type: 'credit_card',
      },
      'pending',
      'credit_card',
    ],
    [
      { transaction_status: 'pending', payment_type: 'qris' },
      'pending',
      'qris',
    ],
    [
      { transaction_status: 'expire', payment_type: 'gopay' },
      'failed',
      'gopay',
    ],
  ])('status %j menjadi %s', async (body, state, method) => {
    fetchMock.mockResolvedValue(
      json({ status_code: '200', gross_amount: '100000.00', ...body }),
    );
    await expect(client.status('INV-1-X')).resolves.toEqual({
      state,
      amount: 100000,
      method,
    });
    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://api.sandbox.midtrans.com/v2/INV-1-X/status',
    );
  });

  it('status 404 berarti metode belum dipilih', async () => {
    fetchMock.mockResolvedValue(
      json(
        { status_code: '404', status_message: "Transaction doesn't exist." },
        404,
      ),
    );
    await expect(client.status('INV-1-X')).resolves.toEqual({
      state: 'pending',
      amount: 0,
      method: null,
    });
  });

  it('notifikasi diverifikasi dengan Signature Secret Key', () => {
    const payload = {
      order_id: 'INV-1-X',
      status_code: '200',
      gross_amount: '100000.00',
    };
    const signature = createHash('sha512')
      .update('INV-1-X200100000.00signature-secret')
      .digest('hex');
    expect(
      client.isValidNotification({ ...payload, signature_key: signature }),
    ).toBe(true);
    expect(
      client.isValidNotification({
        ...payload,
        gross_amount: '1.00',
        signature_key: signature,
      }),
    ).toBe(false);
    expect(client.isValidNotification(payload)).toBe(false);
  });

  it('notification URL dari .env dipasang sebagai override', async () => {
    const withUrl = new MidtransClient({
      ...config,
      notificationUrl:
        'https://x.trycloudflare.com/api/payments/midtrans/notification',
    });
    fetchMock.mockResolvedValue(json({ token: 't', redirect_url: 'u' }, 201));
    await withUrl.createTransaction({
      orderId: 'X',
      amount: 1,
      itemName: 'x',
      customer: { name: 'x', email: 'x@x.x' },
      finishUrl: 'x',
      expiryMinutes: 60,
    });
    expect((fetchMock.mock.calls[0][1] as RequestInit).headers).toMatchObject({
      'X-Override-Notification':
        'https://x.trycloudflare.com/api/payments/midtrans/notification',
    });
  });
});
