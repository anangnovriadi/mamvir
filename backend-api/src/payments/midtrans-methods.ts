/** Kode metode bayar yang kita simpan (diturunkan dari status Midtrans) dan namanya. */
export const MIDTRANS_METHODS: Record<string, string> = {
  bca_va: 'BCA Virtual Account',
  bni_va: 'BNI Virtual Account',
  bri_va: 'BRI Virtual Account',
  cimb_va: 'CIMB Niaga Virtual Account',
  permata_va: 'Permata Virtual Account',
  mandiri_va: 'Mandiri Virtual Account',
  bsi_va: 'BSI Virtual Account',
  danamon_va: 'Danamon Virtual Account',
  seabank_va: 'SeaBank Virtual Account',
  other_va: 'Virtual Account',
  qris: 'QRIS',
  other_qris: 'QRIS',
  gopay: 'GoPay',
  shopeepay: 'ShopeePay',
  dana: 'DANA',
  indomaret: 'Indomaret',
  alfamart: 'Alfamart',
  credit_card: 'Kartu Kredit',
  akulaku: 'Akulaku',
  kredivo: 'Kredivo',
};

export const methodLabel = (code: string | null) =>
  code ? (MIDTRANS_METHODS[code] ?? code) : null;
