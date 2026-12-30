import {
  Calendar03Icon,
  Folder01Icon,
  UserCircleIcon,
  Invoice01Icon,
  ShoppingBag01Icon,
} from '@hugeicons/core-free-icons'
import { type IconSvgElement } from '@hugeicons/react'

export type FaqCategory =
  'pemesanan' | 'pembayaran' | 'jadwal' | 'dokumen' | 'akun'

export const FAQ_CATEGORIES: {
  value: FaqCategory
  label: string
  desc: string
  icon: IconSvgElement
}[] = [
  {
    value: 'pemesanan',
    label: 'Pemesanan',
    desc: 'Cara memesan, status pesanan, dan diskusi dengan admin.',
    icon: ShoppingBag01Icon,
  },
  {
    value: 'pembayaran',
    label: 'Pembayaran',
    desc: 'Cara membayar, metode pembayaran, dan refund.',
    icon: Invoice01Icon,
  },
  {
    value: 'jadwal',
    label: 'Sesi dan Jadwal',
    desc: 'Memilih jadwal, bergabung ke sesi, dan ganti jadwal.',
    icon: Calendar03Icon,
  },
  {
    value: 'dokumen',
    label: 'Dokumen',
    desc: 'Mengunggah file dan melihat file dari admin.',
    icon: Folder01Icon,
  },
  {
    value: 'akun',
    label: 'Akun',
    desc: 'Mengubah data diri dan kata sandi.',
    icon: UserCircleIcon,
  },
]

export const FAQS: { category: FaqCategory; q: string; a: string }[] = [
  // pemesanan
  {
    category: 'pemesanan',
    q: 'Bagaimana cara memesan layanan?',
    a: 'Buka Dashboard lalu pilih layanan di bagian Pesan Layanan, atau tekan Pesan Layanan di halaman Layanan Saya. Pilih layanannya, ceritakan kebutuhan Anda, lampirkan file jika ada, lalu tekan Pesan Sekarang. Anda langsung dibawa ke halaman pesanan untuk membayar tagihan.',
  },
  {
    category: 'pemesanan',
    q: 'Layanan apa saja yang tersedia?',
    a: 'Ada tiga kelompok: Tutoring & Asistensi (bimbingan langsung secara personal), Expert Judgement (penilaian ahli untuk validitas isi skala psikologi), serta Editorial & Konversi (proofreading, format APA, input dan olah data penelitian).',
  },
  {
    category: 'pemesanan',
    q: 'Kenapa saya tidak bisa memesan layanan yang sama lagi?',
    a: 'Selama pesanan sebelumnya untuk layanan yang sama belum dibayar, layanan itu belum bisa dipesan lagi agar tagihan tidak menumpuk. Selesaikan pembayarannya dulu, lalu Anda bisa memesan kembali.',
  },
  {
    category: 'pemesanan',
    q: 'Kenapa diskusi pesanan belum bisa dipakai?',
    a: 'Diskusi dibuka setelah tagihan pesanan dibayar. Begitu pembayaran Anda diterima, Anda bisa langsung berdiskusi dan mengirim file kepada admin.',
  },
  {
    category: 'pemesanan',
    q: 'Berapa lama admin membalas pesan?',
    a: 'Setelah tagihan dibayar, admin membalas di diskusi pesanan pada jam kerja. Anda mendapat notifikasi setiap ada pesan baru, jadi tidak perlu membuka halaman terus menerus.',
  },
  {
    category: 'pemesanan',
    q: 'Apa arti status pesanan?',
    a: 'Menunggu Pembayaran berarti pesanan sudah dibuat dan tagihannya belum dibayar. Berjalan berarti sedang dikerjakan. Selesai berarti layanan sudah tuntas. Dibatalkan berarti pesanan tidak dilanjutkan.',
  },
  {
    category: 'pemesanan',
    q: 'Kenapa nominal tagihan berbeda dari harga di katalog?',
    a: 'Harga di katalog adalah harga mulai per sesi, per item, atau per halaman. Admin bisa menyesuaikan nominal tagihan sesuai catatan pesanan Anda, misalnya jumlah item atau halaman. Selalu bayar sesuai nominal yang tertera di tagihan.',
  },
  // pembayaran
  {
    category: 'pembayaran',
    q: 'Bagaimana cara membayar?',
    a: 'Tekan Bayar di Dashboard atau tombol bayar di detail pesanan. Anda dibawa ke halaman pembayaran Midtrans, pilih metodenya, lalu ikuti petunjuk di sana. Setelah selesai, Anda kembali ke halaman pesanan secara otomatis.',
  },
  {
    category: 'pembayaran',
    q: 'Apakah pembayaran bisa dicicil?',
    a: 'Untuk Expert Judgement serta Editorial & Konversi, pembayaran dibagi dua. Pembayaran Awal 50% dibayar dulu agar pesanan mulai dikerjakan. Pembayaran Akhir dibayar setelah hasil pengerjaan dikirim, dan file hasil langsung bisa dibuka. Tutoring & Asistensi dibayar sekaligus di awal.',
  },
  {
    category: 'pembayaran',
    q: 'Di mana melihat semua tagihan dan kwitansi?',
    a: 'Buka menu Tagihan Saya. Di sana ada semua tagihan beserta statusnya, tombol bayar untuk tahap yang sedang berjalan, dan tombol Kwitansi untuk mengunduh bukti pembayaran dalam bentuk PDF.',
  },
  {
    category: 'pembayaran',
    q: 'Kenapa file hasil saya terkunci?',
    a: 'File hasil terbuka setelah Pembayaran Akhir diterima. Buka detail pesanan, lalu tekan Bayar Pembayaran Akhir. Begitu pembayaran berhasil, file bisa dilihat dan diunduh.',
  },
  {
    category: 'pembayaran',
    q: 'Bagaimana memantau progres pesanan?',
    a: 'Buka detail pesanan di Layanan Saya. Bagian Progres Pengerjaan menampilkan tahapan pesanan beserta langkah pengerjaan dari admin, sampai hasil dikirim.',
  },
  {
    category: 'pembayaran',
    q: 'Metode pembayaran apa saja yang tersedia?',
    a: 'Virtual Account berbagai bank (BCA, Mandiri, BNI, BRI, dan lainnya), QRIS, e-wallet seperti GoPay dan ShopeePay, serta gerai Alfamart dan Indomaret. Pilihan yang tampil mengikuti halaman pembayaran Midtrans.',
  },
  {
    category: 'pembayaran',
    q: 'Kapan tagihan saya berubah menjadi Lunas?',
    a: 'Otomatis, biasanya beberapa detik setelah pembayaran berhasil. Tidak perlu mengirim bukti transfer. Anda mendapat notifikasi saat pembayaran diterima.',
  },
  {
    category: 'pembayaran',
    q: 'Halaman pembayaran saya kedaluwarsa, bagaimana?',
    a: 'Tekan Bayar Sekarang lagi di detail pesanan. Halaman pembayaran baru akan dibuat dengan nominal yang sama.',
  },
  {
    category: 'pembayaran',
    q: 'Apakah bisa refund jika pesanan dibatalkan?',
    a: 'Hubungi admin lewat diskusi pesanan atau WhatsApp. Pengembalian dana dibahas sesuai progres pengerjaan pesanan Anda.',
  },
  // jadwal
  {
    category: 'jadwal',
    q: 'Bagaimana cara menjadwalkan sesi Tutoring & Asistensi?',
    a: 'Setelah pembayaran lunas, buka Jadwal Saya lalu tekan Pilih Jadwal pada pesanan Anda. Pilih tanggal, lalu salah satu jam yang tersedia (paling cepat 24 jam dari sekarang, paling jauh 30 hari ke depan). Link Google Meet dibuat otomatis dan muncul di Jadwal Saya.',
  },
  {
    category: 'jadwal',
    q: 'Kenapa jam yang saya inginkan tidak bisa dipilih?',
    a: 'Jam yang bisa dipilih mengikuti jadwal yang dibuka admin. Jam bertanda Terisi sudah dipilih user lain, jadi silakan pilih jam lain. Jika tidak ada jam yang cocok, tanyakan lewat diskusi pesanan.',
  },
  {
    category: 'jadwal',
    q: 'Bagaimana cara bergabung ke sesi?',
    a: 'Buka Jadwal Saya, lalu tekan Gabung pada sesi yang akan berlangsung untuk masuk ke Google Meet. Anda juga bisa menyalin link atau menyimpan sesi ke Google Calendar.',
  },
  {
    category: 'jadwal',
    q: 'Bisakah saya mengganti jadwal sesi?',
    a: 'Bisa. Tekan Ganti Jadwal pada sesi di Jadwal Saya, pilih tanggal dan jam lain yang tersedia, lalu kirim. Ganti jadwal paling lambat 24 jam sebelum sesi dimulai. Jam yang Anda usulkan ditahan untuk Anda sampai admin menyetujui atau menolak permintaan Anda.',
  },
  {
    category: 'jadwal',
    q: 'Link Google Meet belum muncul, bagaimana?',
    a: 'Link dibuat otomatis begitu jadwal tersimpan. Jika sudah dekat waktu sesi dan link belum ada, tanyakan lewat diskusi pesanan atau WhatsApp admin.',
  },
  // dokumen
  {
    category: 'dokumen',
    q: 'File apa saja yang bisa diunggah?',
    a: 'PDF, Word, Excel, PowerPoint, CSV, TXT, gambar (PNG, JPG), ZIP, RAR, serta file SPSS, JASP, dan jamovi. Ukuran maksimal 10 MB per file.',
  },
  {
    category: 'dokumen',
    q: 'Di mana saya melihat file dari admin?',
    a: 'File yang dikirim admin ada di diskusi pesanan dan di menu Dokumen. Sebagian besar file bisa dipratinjau langsung tanpa diunduh.',
  },
  // akun
  {
    category: 'akun',
    q: 'Bagaimana cara mengubah nama?',
    a: 'Buka menu profil di kanan atas, pilih Profil, lalu ubah nama lengkap dan simpan. Email tidak bisa diubah.',
  },
  {
    category: 'akun',
    q: 'Saya lupa kata sandi, bagaimana?',
    a: 'Hubungi admin lewat WhatsApp dengan menyebutkan email akun Anda agar dibantu.',
  },
]
