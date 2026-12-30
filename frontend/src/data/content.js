import proposalArt from '../assets/koboyo/carrying-stack-textbooks.svg'
import penelitianArt from '../assets/koboyo/carrying-laptop-meeting.svg'
import sidangArt from '../assets/koboyo/lecturer-podium.svg'
import instagramLogo from '../assets/social/instagram.svg'
import linkedinLogo from '../assets/social/linkedin.svg'

// Konten landing page. Ubah teks, layanan, dan harga di sini.
// Target: mahasiswa psikologi, jadi teks sebaiknya spesifik psikologi, bukan semua jurusan.
// Catatan: angka dan harga di bawah masih contoh.

export const navLinks = [
  { label: 'Layanan', href: '/#layanan' },
  { label: 'Kendala Skripsi', href: '/#kendala' },
  { label: 'Harga', href: '/#harga' },
  { label: 'Tentang Kami', href: '/tentang-kami' },
]

export const highlights = [
  { icon: 'target', label: 'Bimbingan 1-on-1' },
  { icon: 'layers', label: 'Pendampingan Menyeluruh' },
  { icon: 'chart', label: 'Pendampingan Olah Data' },
  { icon: 'graduation', label: 'Persiapan Sidang' },
]

// Kendala skripsi psikologi yang paling sering dialami, masing-masing mengarah ke layanan
export const paths = [
  {
    id: 'judul',
    icon: 'pencil',
    title: 'Judul dan Proposal',
    art: proposalArt,
    desc: 'Bingung cari fenomena dan judul? Susun kajian teori dan rancangan penelitian bersama pendamping.',
  },
  {
    id: 'data',
    icon: 'chart',
    title: 'Alat Ukur dan Data',
    art: penelitianArt,
    desc: 'Expert judgement skala, uji validitas dan reliabilitas, sampai pendampingan olah data dengan JASP dan Jamovi.',
  },
  {
    id: 'sidang',
    icon: 'graduation',
    title: 'Seminar dan Sidang',
    art: sidangArt,
    desc: 'Latihan menjawab penguji lewat simulasi seminar proposal, seminar hasil, dan sidang akhir.',
  },
]

export const services = [
  {
    title: 'Expert Judgement',
    category: 'expert_judgement',
    sub: 'Penilaian ahli untuk validitas isi skala psikologi Anda.',
    price: 'Rp10.000',
    unit: 'per item',
    items: [
      { name: 'Alat Ukur Psikologi', note: 'Untuk skala baru maupun adaptasi' },
      { name: 'Kesesuaian Indikator', note: 'Cek setiap item dengan aspek dan indikatornya' },
      { name: 'Review Bahasa Item', note: 'Kalimat jelas dan mudah dipahami responden' },
      { name: 'Saran Perbaikan Item', note: 'Masukan revisi untuk item yang kurang tepat' },
      { name: 'Lembar Penilaian Ahli', note: 'Hasil penilaian siap dilampirkan' },
    ],
  },
  {
    title: 'Tutoring & Asistensi',
    category: 'tutoring',
    sub: 'Bimbingan langsung bersama pendamping psikologi.',
    price: 'Rp100.000',
    unit: 'per sesi',
    popular: true,
    items: [
      { name: 'Bimbingan 1-on-1', note: 'Pendampingan bertahap per bagian skripsi' },
      { name: 'Simulasi Sidang', note: 'Seminar proposal, seminar hasil, dan sidang akhir' },
      { name: 'Pencarian Ide Judul', note: 'Topik psikologi untuk skripsi dan tesis' },
      { name: 'Paket Seminar Proposal', note: 'Bimbingan bertahap dari pendahuluan sampai metode penelitian' },
      { name: 'Paket Sidang', note: 'Bimbingan bertahap dari pendahuluan sampai kesimpulan' },
    ],
  },
  {
    title: 'Editorial & Konversi',
    category: 'editorial',
    sub: 'Rapikan naskah dan data penelitian Anda sesuai pedoman.',
    price: 'Rp5.000',
    unit: 'per halaman',
    items: [
      { name: 'Proofreading', note: 'Ejaan, tata bahasa, dan kejelasan kalimat' },
      { name: 'Template Formatting', note: 'Sesuai pedoman kampus dan gaya APA' },
      { name: 'Data Entry', note: 'Input data skala dan kuesioner dari responden Anda' },
      { name: 'Cleaning Data', note: 'Cek data kosong, tidak valid, dan outlier' },
      { name: 'Olah Data Penelitian', note: 'JASP, Jamovi, atau RStudio, beserta penjelasan hasilnya' },
    ],
  },
]

export const footerColumns = [
  {
    title: 'Menu',
    links: [
      { label: 'Layanan', href: '/#layanan' },
      { label: 'Kendala Skripsi', href: '/#kendala' },
      { label: 'Harga', href: '/#harga' },
      { label: 'Tentang Kami', href: '/tentang-kami' },
    ],
  },
  {
    title: 'Layanan',
    links: [
      { label: 'Tutoring & Asistensi', href: '/#layanan' },
      { label: 'Expert Judgement', href: '/#layanan' },
      { label: 'Editorial & Konversi', href: '/#layanan' },
    ],
  },
]

// Kontak di footer. Alamat sama dengan yang didaftarkan ke Midtrans.
export const contact = {
  email: 'admin@mamvir.id',
  address: 'Dusun Krajan RT 024 RW 006, Desa Pagerwojo, Kec. Kesamben, Kab. Blitar, Jawa Timur',
}

// Ganti href dengan link akun asli.
export const socials = [
  { name: 'Instagram', logo: instagramLogo, href: '#' },
  { name: 'LinkedIn', logo: linkedinLogo, href: '#' },
]

// Tombol WhatsApp mengambang. Ganti nomor (format 62xxx, tanpa + dan spasi).
export const whatsapp = {
  number: '6285816203961',
  message: 'Halo Mamvir, saya mahasiswa psikologi, saya mau tanya soal layanan Mamvir.',
  // isi kotak sapaan yang muncul saat tombol WhatsApp diklik
  greeting: {
    title: 'Butuh bantuan?',
    text: 'Halo! Ada yang ingin Anda tanyakan seputar layanan, paket, atau jadwal? Silakan chat tim Mamvir lewat WhatsApp, kami siap membantu.',
    button: 'Chat via WhatsApp',
  },
  // popup saat tombol "Skripsi Stuck? Tanya Dulu" di hero diklik
  consult: {
    title: 'Skripsi Stuck?',
    text: 'Ceritakan kondisi skripsi Anda, tim Mamvir bantu arahkan langkah dan layanan yang paling pas.',
    button: 'Tanya via WhatsApp',
    message: 'Halo Mamvir, saya mau tanya dulu.',
  },
}

// Tombol Masuk dan Daftar membuka halaman akun di dashboard (admin-ui).
// Isi VITE_ADMIN_URL dengan alamat dashboard; tanpa itu dipakai server dev lokal.
const adminUrl = (import.meta.env.VITE_ADMIN_URL || 'http://localhost:5173').replace(/\/$/, '')
export const authLinks = {
  login: `${adminUrl}/login`,
  register: `${adminUrl}/register`,
}

// Pilih Layanan: buka form pesan di dashboard user; yang belum login diarahkan masuk dulu
export const orderLink = (category) => `${adminUrl}/?pesan=${category}`

// Halaman Tentang Kami
export const aboutValues = [
  { icon: 'book', title: 'Khusus Psikologi', desc: 'Alat ukur, expert judgement, dan statistik riset psikologi.' },
  { icon: 'chat', title: 'Personal', desc: 'Setiap pesanan punya ruang diskusi sendiri.' },
  { icon: 'shield', title: 'Berintegritas', desc: 'Penelitian tetap milik Anda, kami membantu Anda memahaminya.' },
  { icon: 'check', title: 'Transparan', desc: 'Harga jelas sejak awal, bayar 50% di depan.' },
]
