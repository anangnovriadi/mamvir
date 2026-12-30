// Isi halaman Syarat & Ketentuan dan Kebijakan Privasi.
// Setiap bagian berisi paragraf (string) atau daftar ({ list: [...] }).
// Catatan: teks ini draf awal; tinjau ulang bersama penasihat hukum sebelum peluncuran resmi.

export const LEGAL_UPDATED = '31 Desember 2026'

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
        'Mamvir adalah layanan pendampingan, bukan jasa pembuatan skripsi. Penelitian dan naskah tetap ditulis dan menjadi milik Anda; kami membimbing, meninjau, dan menjelaskan setiap langkahnya.',
        {
          list: [
            'Kami tidak menerima pesanan untuk menuliskan skripsi, tesis, atau tugas atas nama Anda.',
            'Kami menolak pemalsuan atau manipulasi data, plagiarisme, dan joki ujian.',
            'Data yang diolah harus berasal dari penelitian Anda sendiri.',
            'Pesanan yang melanggar ketentuan ini dapat kami tolak atau hentikan.',
          ],
        },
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
            'Pesanan bisa dibatalkan selama belum dibayar. Pesanan yang sudah dibayar mengikuti ketentuan pengembalian dana di bawah.',
          ],
        },
      ],
    },
    {
      id: 'pengembalian-dana',
      title: 'Pengembalian Dana',
      body: [
        {
          list: [
            'Pembayaran yang sudah masuk tidak dapat dikembalikan karena pembatalan dari pihak Anda.',
            'Jadwal sesi yang belum berlangsung bisa dipindah ke waktu lain.',
            'Dana dikembalikan bila Mamvir tidak dapat menyelesaikan layanan, sesuai bagian yang belum dikerjakan, atau bila terjadi pembayaran ganda.',
            'Ajukan lewat email ke admin@mamvir.id dengan menyertakan kode pesanan. Pengajuan yang disetujui diproses paling lambat 14 hari kerja ke rekening bank atau e-wallet atas nama pemesan.',
          ],
        },
      ],
    },
    {
      id: 'file',
      title: 'Penyimpanan File',
      body: [
        'Setiap file disimpan 30 hari sejak diunggah, lalu dihapus otomatis. File hasil dihitung sejak terbuka setelah Pembayaran Akhir. Sisa waktunya tampil di setiap file, jadi unduh dan simpan salinan Anda sebelum waktunya habis.',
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
