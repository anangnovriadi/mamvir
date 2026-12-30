// Isi halaman Syarat & Ketentuan dan Kebijakan Privasi.
// Setiap bagian berisi paragraf (string) atau daftar ({ list: [...] }).
// Catatan: teks ini draf awal; tinjau ulang bersama penasihat hukum sebelum peluncuran resmi.

export const LEGAL_UPDATED = '30 Desember 2026'

export const terms = {
  path: '/syarat-ketentuan',
  title: 'Syarat & Ketentuan',
  intro:
    'Dengan membuat akun atau memesan layanan Mamvir, Anda menyetujui ketentuan berikut.',
  sections: [
    {
      id: 'layanan',
      title: 'Layanan dan Akun',
      body: [
        'Mamvir menyediakan pendampingan skripsi psikologi secara online. Anda wajib mengisi data akun dengan benar dan menjaga kerahasiaan kata sandi.',
      ],
    },
    {
      id: 'integritas',
      title: 'Integritas Akademik',
      body: [
        'Penelitian tetap milik Anda. Mamvir membantu Anda memahami setiap langkahnya dan menolak permintaan yang melanggar etika akademik, seperti pemalsuan data atau plagiarisme.',
      ],
    },
    {
      id: 'pembayaran',
      title: 'Pembayaran dan Pembatalan',
      body: [
        {
          list: [
            'Tutoring & Asistensi dibayar penuh di awal.',
            'Layanan lain dibayar 50% di awal, sisanya setelah hasil dikirim. File hasil terbuka setelah Pembayaran Akhir diterima.',
            'Pesanan bisa dibatalkan selama belum dibayar. Untuk pesanan yang sudah dibayar, hubungi tim Mamvir.',
          ],
        },
      ],
    },
    {
      id: 'file',
      title: 'Penyimpanan File',
      body: [
        'File disimpan 180 hari setelah pesanan selesai, atau 30 hari setelah dibatalkan, lalu dihapus otomatis. Anda akan diingatkan 7 hari sebelumnya.',
      ],
    },
    {
      id: 'tanggung-jawab',
      title: 'Batasan Tanggung Jawab',
      body: [
        'Mamvir tidak menjamin hasil akademik tertentu seperti nilai atau kelulusan, karena keputusan akhir berada di tangan dosen dan kampus.',
      ],
    },
  ],
}

export const privacy = {
  path: '/kebijakan-privasi',
  title: 'Kebijakan Privasi',
  intro:
    'Kami hanya mengumpulkan data yang dibutuhkan untuk menjalankan layanan, dan menjaganya dengan baik.',
  sections: [
    {
      id: 'data',
      title: 'Data yang Kami Simpan',
      body: [
        'Nama, email, nomor WhatsApp (opsional), detail pesanan, riwayat diskusi, dan file yang Anda unggah. Data kartu atau rekening diproses langsung oleh Midtrans dan tidak kami simpan.',
      ],
    },
    {
      id: 'penggunaan',
      title: 'Penggunaan Data',
      body: [
        'Data dipakai untuk memproses pesanan, menjadwalkan sesi, dan mengirim notifikasi. Kami tidak menjual data Anda.',
      ],
    },
    {
      id: 'pihak-ketiga',
      title: 'Pihak Ketiga',
      body: [
        'Midtrans untuk pembayaran, Google Meet untuk sesi, dan Cloudflare untuk penyimpanan file. Masing-masing hanya menerima data yang dibutuhkan.',
      ],
    },
    {
      id: 'keamanan',
      title: 'Keamanan',
      body: [
        'Kata sandi disimpan terenkripsi, file disimpan secara privat, dan seluruh koneksi dilindungi HTTPS.',
      ],
    },
    {
      id: 'hak',
      title: 'Hak Anda',
      body: [
        'Anda dapat memperbarui data profil kapan saja, atau meminta penghapusan akun dengan menghubungi kami.',
      ],
    },
  ],
}
