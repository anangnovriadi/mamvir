import { useCallback, useEffect, useRef, useState } from 'react'
import mamvirLogo from './assets/mamvir-logo.png'
import mamvirLogo2x from './assets/mamvir-logo@2x.png'
import mamvirLogo3x from './assets/mamvir-logo@3x.png'
import whatsappLogo from './assets/social/whatsapp.svg'
import Icon from './components/Icon'
import { ChartLineUp, GraduationCap, Layers, TargetArrow } from 'pulsoicon-react'
import shotHome from './assets/images/dashboard-home.webp'
import shotHomeDark from './assets/images/dashboard-home-dark.webp'
import shotJadwal from './assets/images/dashboard-jadwal.webp'
import shotJadwalDark from './assets/images/dashboard-jadwal-dark.webp'
import shotDetail from './assets/images/dashboard-detail.webp'
import shotDetailDark from './assets/images/dashboard-detail-dark.webp'
import shotOlah from './assets/images/dashboard-olah.webp'
import shotOlahDark from './assets/images/dashboard-olah-dark.webp'
import shotLayanan from './assets/images/dashboard-layanan.webp'
import shotLayananDark from './assets/images/dashboard-layanan-dark.webp'
import graduateArt from './assets/koboyo/person-graduating.svg'
import consultArt from './assets/koboyo/student-raising-hand.svg'
import aboutDiskusi from './assets/images/about-diskusi.webp'
import {
  navLinks,
  highlights,
  paths,
  services,
  footerColumns,
  socials,
  contact,
  whatsapp,
  authLinks,
  aboutValues,
  orderLink,
} from './data/content'
import { LEGAL_UPDATED, privacy, terms } from './data/legal'
import './App.css'

// ikon beranimasi PulsoIcon (https://pulsoicon.com/icons) untuk strip highlight; animasi main sendiri tiap strip masuk layar
const highlightIcons = {
  target: TargetArrow,
  layers: Layers,
  chart: ChartLineUp,
  graduation: GraduationCap,
}

// logo metode pembayaran (sumber: duitku.com), urutan sesuai yang tampil.
// angka = tinggi logo (px) agar bobot visualnya setara: logo lebar atau tebal dibuat lebih pendek
const paymentLogos = import.meta.glob('./assets/payments/*.webp', {
  eager: true,
  import: 'default',
})
const payments = [
  ['qris', 'QRIS', 32],
  ['dana', 'DANA', 32],
  ['ovo', 'OVO', 30],
  ['shopeepay', 'ShopeePay', 29],
  ['linkaja', 'LinkAja', 30],
  ['bca', 'BCA', 32],
  ['mandiri', 'Mandiri', 33],
  ['bri', 'BRI', 29],
  ['bni', 'BNI', 30],
  ['bsi', 'BSI', 34],
  ['cimb', 'CIMB Niaga', 25],
  ['permata', 'Permata Bank', 36],
].map(([id, name, h]) => ({
  name,
  h,
  src: paymentLogos[`./assets/payments/${id}.webp`],
}))

// tema terang/gelap: awalnya mengikuti pengaturan perangkat (diatur di index.html), pilihan disimpan
function useTheme() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'light')
  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', next === 'dark' ? '#000000' : '#ffffff')
    try {
      localStorage.setItem('theme', next)
    } catch {
      // penyimpanan tidak tersedia (mis. mode privat), tema tetap berganti untuk sesi ini
    }
    setTheme(next)
  }
  return [theme, toggle]
}

function Header() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [theme, toggleTheme] = useTheme()

  // navbar transparan di atas hero, setelah discroll berubah jadi "pulau" melayang
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // tandai menu aktif sesuai bagian halaman yang sedang dilihat
  const [active, setActive] = useState(() => (isAboutPage() ? '/tentang-kami' : ''))
  useEffect(() => {
    if (isAboutPage()) return
    const onScroll = () => {
      const line = 220
      const top = (id) => document.getElementById(id)?.getBoundingClientRect().top ?? Infinity
      const layanan = document.getElementById('layanan')
      let current = ''
      if (top('kendala') <= line) current = '/#kendala'
      if (top('layanan') <= line) current = '/#layanan'
      if (top('harga') <= line) current = '/#harga'
      // setelah melewati bagian layanan (CTA, footer) tidak ada menu aktif
      if (layanan && layanan.getBoundingClientRect().bottom <= line) current = ''
      setActive(current)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // tutup menu mobile saat layar dilebarkan ke ukuran desktop
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1025px)')
    const close = (e) => e.matches && setOpen(false)
    desktop.addEventListener('change', close)
    return () => desktop.removeEventListener('change', close)
  }, [])

  // saat menu terbuka: kunci scroll halaman, tutup dengan tombol Esc
  useEffect(() => {
    if (!open) return
    document.body.style.overflow = 'hidden'
    document.body.classList.add('menu-open')
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      document.body.classList.remove('menu-open')
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <>
      <header className={`nav${open ? ' solid' : scrolled ? ' island' : ''}`}>
        <div className="nav-bar">
          <div className="container nav-inner">
            <a href="/" className="nav-logo" aria-label="Mamvir beranda">
              <img
                src={mamvirLogo2x}
                srcSet={`${mamvirLogo2x} 2x, ${mamvirLogo3x} 3x`}
                alt="Mamvir"
                width="141"
                height="20"
              />
            </a>
            <nav className="nav-links">
              {navLinks.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  className={active === link.href ? 'active' : undefined}
                  aria-current={active === link.href ? 'true' : undefined}
                >
                  {link.label}
                </a>
              ))}
            </nav>
            <div className="nav-actions">
              <button
                type="button"
                className="icon-btn theme-toggle"
                aria-label={theme === 'dark' ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
                onClick={toggleTheme}
              >
                <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={18} strokeWidth={1.8} />
              </button>
              <a href={authLinks.login} className="btn btn-outline">
                Masuk
              </a>
              <a href={authLinks.register} className="btn btn-dark">
                Daftar
              </a>
              <button
                type="button"
                className="icon-btn nav-toggle"
                aria-label={open ? 'Tutup menu' : 'Buka menu'}
                aria-expanded={open}
                onClick={() => setOpen(!open)}
              >
                {/* ukuran X dikecilkan sedikit agar seimbang dengan ikon menu */}
                {open ? (
                  <Icon name="close" size={22} strokeWidth={1.95} />
                ) : (
                  <Icon name="menu" size={24} strokeWidth={1.8} />
                )}
              </button>
            </div>
          </div>
        </div>
        {open && (
          <>
            <div className="nav-backdrop" onClick={() => setOpen(false)} />
            <nav className="nav-mobile">
              <div className="container">
                {navLinks.map((link) => (
                  <a
                    key={link.label}
                    href={link.href}
                    className={active === link.href ? 'active' : undefined}
                    aria-current={active === link.href ? 'true' : undefined}
                    onClick={() => setOpen(false)}
                  >
                    {link.label}
                  </a>
                ))}
                <div className="nav-mobile-actions">
                  <a href={authLinks.login} className="btn btn-outline">
                    Masuk
                  </a>
                  <a href={authLinks.register} className="btn btn-dark">
                    Daftar
                  </a>
                </div>
              </div>
            </nav>
          </>
        )}
      </header>
    </>
  )
}

// screenshot dashboard user untuk carousel hero
const heroShots = [
  {
    src: shotHome,
    srcDark: shotHomeDark,
    label: 'Dashboard',
    desc: 'Pilih layanan skripsi psikologi',
    alt: 'Dashboard user Mamvir dengan pilihan layanan skripsi psikologi',
  },
  {
    src: shotJadwal,
    srcDark: shotJadwalDark,
    label: 'Jadwal',
    desc: 'Sesi bimbingan via Google Meet',
    alt: 'Jadwal sesi bimbingan di dashboard Mamvir, lengkap dengan tombol Gabung Google Meet',
  },
  {
    src: shotDetail,
    srcDark: shotDetailDark,
    label: 'Diskusi',
    desc: 'Ngobrol langsung dengan admin',
    alt: 'Diskusi pesanan dengan Admin Mamvir beserta lampiran file dan jadwal sesi',
  },
  {
    src: shotOlah,
    srcDark: shotOlahDark,
    label: 'Progres',
    desc: 'Pantau pengerjaan dan pembayaran',
    alt: 'Progres pengerjaan olah data dengan Pembayaran Awal dan Pembayaran Akhir',
  },
  {
    src: shotLayanan,
    srcDark: shotLayananDark,
    label: 'Pesanan',
    desc: 'Semua pesanan di satu tempat',
    alt: 'Daftar layanan yang dipesan beserta status pembayaran dan pengerjaan',
  },
]
function HeroVisual() {
  const trackRef = useRef(null)
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)

  const goTo = useCallback((index) => {
    const track = trackRef.current
    if (!track) return
    track.scrollTo({ left: index * track.clientWidth, behavior: 'smooth' })
  }, [])

  // slide aktif mengikuti posisi geser (swipe, trackpad, atau titik navigasi)
  const onScroll = () => {
    const track = trackRef.current
    if (track) setActive(Math.round(track.scrollLeft / track.clientWidth))
  }

  // berganti otomatis saat titik aktif terisi penuh (lihat .hero-dot-fill)
  const next = () => goTo((active + 1) % heroShots.length)

  return (
    <div
      className={paused ? 'hero-visual paused' : 'hero-visual'}
      // jeda hanya selama kursor di atas, jari menyentuh, atau fokus keyboard; di HP tidak
      // ada mouseleave, jadi jeda karena sentuhan dilepas saat jari diangkat
      onPointerEnter={(e) => e.pointerType === 'mouse' && setPaused(true)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
      onTouchCancel={() => setPaused(false)}
      onFocus={(e) => e.target.matches(':focus-visible') && setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="hero-shots">
        <div
          ref={trackRef}
          className="hero-track"
          onScroll={onScroll}
          role="region"
          aria-roledescription="carousel"
          aria-label="Tampilan dashboard Mamvir"
        >
          {heroShots.map((shot, index) => (
            // versi terang dan gelap; CSS menampilkan yang sesuai tema
            <div key={shot.label} className="hero-slide" aria-hidden={index !== active}>
              {[
                [shot.src, 'shot-light'],
                [shot.srcDark, 'shot-dark'],
              ].map(([src, className]) => (
                <img
                  key={className}
                  src={src}
                  alt={shot.alt}
                  className={className}
                  width="1600"
                  height="1079"
                  loading={index === 0 ? 'eager' : 'lazy'}
                  fetchPriority={index === 0 ? 'high' : undefined}
                />
              ))}
            </div>
          ))}
        </div>
        {/* label slide di atas gambar, hanya tampil di mobile */}
        <span className="hero-shot-tag" aria-hidden="true">
          {heroShots[active].label}
        </span>
      </div>
      <div className="hero-dots">
        <p className="hero-dots-label" aria-live="polite">
          <strong>{heroShots[active].label}</strong>
          <span className="hero-dots-desc">{heroShots[active].desc}</span>
        </p>
        <div className="hero-dots-list">
          {heroShots.map((shot, index) => (
            <button
              key={shot.label}
              type="button"
              className={index === active ? 'active' : undefined}
              aria-label={shot.label}
              aria-current={index === active ? 'true' : undefined}
              onClick={() => goTo(index)}
            >
              {index === active && (
                <span className="hero-dot-fill" onAnimationEnd={next} />
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

function Hero() {
  const [consult, setConsult] = useState(false)
  const closeConsult = useCallback(() => setConsult(false), [])

  return (
    <section className="hero">
      {/* lingkaran besar bergradasi lembut di latar, gaya halaman tutorial Hostinger */}
      <div className="hero-shapes" aria-hidden="true">
        <span className="shape-tl" />
        <span className="shape-tl-inner" />
        <span className="shape-tr" />
        <span className="shape-tr-inner" />
        <span className="shape-b" />
      </div>
      <div className="container hero-grid">
        <div className="hero-copy">
          <h1>
            Pendampingan
            <br />
            <span className="gradient-text">Skripsi Psikologi</span>
            <br />
            Sampai Sidang
          </h1>
          <p className="tagline">
            Judul. Data. <span>Sidang.</span>
          </p>
          <p className="lead">
            Dampingi skripsi dan tesis psikologi Anda dari cari judul sampai sidang. Bimbingan
            satu-satu, expert judgement skala, olah data, dan proofreading bersama pendamping yang
            paham riset psikologi.
          </p>
          <div className="hero-actions">
            <a href="#layanan" className="btn btn-primary btn-lg">
              Lihat Layanan <Icon name="arrow" size={18} />
            </a>
            <button
              type="button"
              className="btn btn-outline btn-lg btn-shake"
              onClick={() => setConsult(true)}
            >
              <Icon name="chat" size={20} /> Skripsi Stuck? Tanya Dulu
            </button>
          </div>
        </div>
        <HeroVisual />
      </div>

      <div className="container">
        <Highlights />
      </div>
      {consult && <ConsultModal onClose={closeConsult} />}
    </section>
  )
}

function Paths() {
  return (
    <section id="kendala" className="section paths">
      <div className="container">
        <div className="section-head center reveal">
          <h2>Stuck di Bagian Mana?</h2>
          <p>
            Dari judul sampai sidang, tim psikologi Mamvir siap membantu di bagian yang paling Anda
            butuhkan.
          </p>
        </div>
        <div className="path-grid">
          {paths.map((p) => (
            <a key={p.id} href="#layanan" className="path-card reveal">
              <div className="path-text">
                <span className="path-icon">
                  <Icon name={p.icon} size={28} />
                </span>
                <h3>{p.title}</h3>
                <p>{p.desc}</p>
              </div>
              <img src={p.art} alt="" className="path-art" />
            </a>
          ))}
        </div>
      </div>
    </section>
  )
}

// modal terbuka: tutup dengan Esc, kunci scroll halaman, sembunyikan tombol WhatsApp
function useModal(onClose) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    document.body.classList.add('modal-open')
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      document.body.classList.remove('modal-open')
    }
  }, [onClose])
}

// Popup "Skripsi Stuck? Tanya Dulu": ajakan singkat lalu lanjut chat WhatsApp
function ConsultModal({ onClose }) {
  useModal(onClose)
  const { title, text, button, message } = whatsapp.consult

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal consult-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="consult-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="icon-btn modal-close" aria-label="Tutup" onClick={onClose}>
          <Icon name="close" size={20} />
        </button>
        <div className="modal-art" aria-hidden="true">
          <img src={consultArt} alt="" />
        </div>
        <h3 id="consult-title">{title}</h3>
        <p>{text}</p>
        <a
          href={waLink(message)}
          target="_blank"
          rel="noopener noreferrer"
          className="wa-chat-cta consult-cta"
          onClick={onClose}
        >
          <img src={whatsappLogo} alt="" />
          {button}
        </a>
      </div>
    </div>
  )
}

function Programs() {
  return (
    <section id="layanan" className="section programs">
      <div className="container">
        <div className="programs-head reveal">
          <div className="section-head center">
            <h2>
              <span className="gradient-text">Layanan</span> Mamvir
            </h2>
            <p>
              Tutoring, expert judgement, editorial, sampai pendampingan olah data untuk skripsi dan
              tesis psikologi. Kami mendampingi, naskah dan penelitian tetap Anda yang menulis.
            </p>
          </div>
        </div>

        <div id="harga" className="program-grid">
          {services.map((p) => (
            <article key={p.title} className={`program-card reveal${p.popular ? ' popular' : ''}`}>
              <div className="program-top">
                <div className="program-head">
                  <h3>{p.title}</h3>
                  {p.popular && (
                    <span className="popular-badge">
                      <Icon name="star" size={13} strokeWidth={2} /> Populer
                    </span>
                  )}
                </div>
                <p className="program-sub">{p.sub}</p>
                <p className="price-from">Mulai dari</p>
                <p className="price">
                  <span className="price-cur">Rp</span>
                  <span className="price-num">{p.price.replace(/^Rp\s?/, '')}</span>
                  <span className="price-per">{p.unit}</span>
                </p>
                <a
                  href={orderLink(p.category)}
                  className={`btn ${p.popular ? 'btn-primary' : 'btn-soft'}`}
                >
                  Pilih Layanan
                </a>
              </div>
              <div className="program-features">
                <p className="features-label">Yang termasuk</p>
                <ul>
                  {p.items.map((it) => (
                    <li key={it.name}>
                      <span className="tick">
                        <Icon name="tick" size={12} strokeWidth={2.5} />
                      </span>
                      <span>
                        <span className="item-name">{it.name}</span>
                        <span className="item-note">{it.note}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

// strip highlight: ikon beranimasi satu per satu sesuai urutan (animasi tiap ikon ±0,8 detik, jeda 0,95 detik) saat strip terlihat,
// baik di awal halaman maupun saat di-scroll ke sana; diulang setiap kali strip keluar lalu masuk layar lagi
function Highlights() {
  const ref = useRef(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      threshold: 0.6,
    })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [])

  return (
    <div ref={ref} className="highlights reveal">
      {highlights.map((h, i) => (
        <div key={h.label} className="highlight">
          <HighlightIcon name={h.icon} visible={visible} delay={400 + i * 950} />
          <span>{h.label}</span>
        </div>
      ))}
    </div>
  )
}

function HighlightIcon({ name, visible, delay }) {
  const AnimatedIcon = highlightIcons[name]
  const [play, setPlay] = useState(false)

  useEffect(() => {
    if (!visible) return
    const t = setTimeout(() => setPlay(true), delay)
    return () => {
      clearTimeout(t)
      setPlay(false)
    }
  }, [visible, delay])

  return (
    <AnimatedIcon size={26} strokeWidth={1.6} autoAnimated={false} play={play} aria-hidden="true" />
  )
}

// barisan logo pembayaran yang bergeser terus; daftar diulang 4 kali agar layar lebar tetap penuh dan putarannya mulus
function Payments() {
  return (
    <section id="pembayaran" className="payments">
      <div className="container">
        <p className="payments-title reveal">
          Bayar mudah via <strong>QRIS, e-wallet & virtual account bank</strong>
        </p>
      </div>
      <div className="marquee reveal">
        <div className="marquee-track">
          {[0, 1, 2, 3].map((copy) => (
            <ul key={copy} className="marquee-group" aria-hidden={copy > 0 || undefined}>
              {payments.map((p) => (
                <li key={p.name}>
                  <img
                    src={p.src}
                    alt={copy === 0 ? p.name : ''}
                    style={{ '--h': p.h }}
                    loading="lazy"
                  />
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  )
}

function Cta() {
  return (
    <section className="cta">
      <div className="container">
        <div className="cta-card reveal">
          <div className="cta-copy">
            <h2>Siap selesaikan skripsi psikologi Anda?</h2>
            <p>
              Mulai hari ini dan kerjakan skripsi atau tesis Anda dengan arahan yang jelas, langkah
              demi langkah.
            </p>
            <div className="cta-actions">
              <a href={authLinks.register} className="btn btn-light btn-lg">
                Daftar Sekarang <Icon name="arrow" size={18} />
              </a>
              <a href="/#layanan" className="btn btn-ghost-light btn-lg">
                Lihat Layanan
              </a>
            </div>
          </div>
          <div className="cta-art" aria-hidden="true">
            <img src={graduateArt} alt="" />
          </div>
        </div>
      </div>
    </section>
  )
}

const COPYRIGHT_YEAR = new Date().getFullYear()

function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-main">
          <div className="footer-brand">
            <img src={mamvirLogo} alt="Mamvir" className="footer-logo" />
            <p>
              Pendampingan skripsi dan riset psikologi online bersama pendamping berpengalaman, dari
              judul, olah data, sampai sidang.
            </p>
            <div className="socials">
              {socials.map((s) => (
                <a key={s.name} href={s.href} aria-label={s.name}>
                  <img src={s.logo} alt="" />
                </a>
              ))}
            </div>
          </div>
          <div className="footer-cols">
            {footerColumns.map((col) => (
              <div key={col.title}>
                <h4>{col.title}</h4>
                {col.links.map((l) => (
                  <a key={l.label} href={l.href}>
                    {l.label}
                  </a>
                ))}
              </div>
            ))}
            <div className="footer-contact">
              <h4>Kontak</h4>
              <a href={`mailto:${contact.email}`}>
                <Icon name="mail" size={16} />
                {contact.email}
              </a>
              <a href={waLink(whatsapp.message)} target="_blank" rel="noopener noreferrer">
                <Icon name="chat" size={16} />
                {formatPhone(whatsapp.number)}
              </a>
              <p>
                <Icon name="pin" size={16} />
                <span>{contact.address}</span>
              </p>
            </div>
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        <div className="container footer-bottom-inner">
          <p>© {COPYRIGHT_YEAR} Mamvir. All rights reserved.</p>
          <div className="footer-legal">
            <a href={terms.path}>{terms.title}</a>
            <a href={`${terms.path}#pengembalian-dana`}>Pengembalian Dana</a>
            <a href={privacy.path}>{privacy.title}</a>
          </div>
        </div>
      </div>
    </footer>
  )
}

// efek fade-up tipis saat elemen masuk layar
function useReveal() {
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('in')
            io.unobserve(e.target)
          }
        }),
      { threshold: 0.12 },
    )
    const observe = () =>
      document.querySelectorAll('.reveal:not(.in)').forEach((el) => io.observe(el))
    observe()
    // kartu layanan dirender ulang saat tab diganti
    const mo = new MutationObserver(observe)
    mo.observe(document.body, { childList: true, subtree: true })
    return () => {
      io.disconnect()
      mo.disconnect()
    }
  }, [])
}

function waLink(message) {
  return `https://wa.me/${whatsapp.number}?text=${encodeURIComponent(message)}`
}

// 6285816203961 -> 0858-1620-3961
function formatPhone(number) {
  const local = `0${number.replace(/^62/, '')}`
  return local.replace(/^(\d{4})(\d{4})(\d+)$/, '$1-$2-$3')
}

// tombol WhatsApp mengambang: klik membuka kotak sapaan dulu, WhatsApp baru dibuka dari tombol di dalamnya
const OPEN_WA_CHAT = 'mamvir:open-wa-chat'
const openWaChat = () => window.dispatchEvent(new Event(OPEN_WA_CHAT))

function WhatsAppButton() {
  const [open, setOpenState] = useState(false)
  const [typing, setTyping] = useState(true)
  const ref = useRef(null)
  const { title, text, button } = whatsapp.greeting
  // setiap kali dibuka, tampilkan "sedang mengetik" dulu
  const setOpen = useCallback((next) => {
    setOpenState((current) => {
      const value = typeof next === 'function' ? next(current) : next
      if (value && !current) setTyping(true)
      return value
    })
  }, [])

  // tombol lain di halaman (mis. CTA Tentang Kami) membuka kotak sapaan ini
  useEffect(() => {
    const show = () => setOpen(true)
    window.addEventListener(OPEN_WA_CHAT, show)
    return () => window.removeEventListener(OPEN_WA_CHAT, show)
  }, [setOpen])

  // tampilkan "sedang mengetik" sebentar sebelum pesan sapaan muncul
  useEffect(() => {
    if (!open) return
    const t = setTimeout(() => setTyping(false), 900)
    return () => clearTimeout(t)
  }, [open])

  // tutup dengan Esc atau klik di luar kotak
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    const onDown = (e) => !ref.current?.contains(e.target) && setOpen(false)
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDown)
    }
  }, [open, setOpen])

  return (
    <div ref={ref} className={`wa-widget${open ? ' open' : ''}`}>
      {open && (
        <div id="wa-chat" className="wa-chat" role="dialog" aria-label={title}>
          <div className="wa-chat-head">
            <span className="wa-chat-avatar">
              <img src="/favicon.png" alt="" />
            </span>
            <div>
              <strong>Mamvir</strong>
              <span>Pendampingan Skripsi Psikologi</span>
            </div>
            <button
              type="button"
              className="wa-chat-close"
              aria-label="Tutup"
              onClick={() => setOpen(false)}
            >
              <Icon name="close" size={18} />
            </button>
          </div>
          <div className="wa-chat-body">
            {typing ? (
              <p className="wa-chat-bubble wa-chat-typing" aria-label="Sedang mengetik">
                <i />
                <i />
                <i />
              </p>
            ) : (
              <p className="wa-chat-bubble">
                <strong>{title}</strong>
                {text}
              </p>
            )}
          </div>
          <a
            href={waLink(whatsapp.message)}
            target="_blank"
            rel="noopener noreferrer"
            className="wa-chat-cta"
            onClick={() => setOpen(false)}
          >
            <img src={whatsappLogo} alt="" />
            {button}
          </a>
        </div>
      )}
      <button
        type="button"
        className="wa-float"
        aria-label={open ? 'Tutup' : 'Butuh bantuan? Chat via WhatsApp'}
        aria-expanded={open}
        aria-controls="wa-chat"
        onClick={() => setOpen((v) => !v)}
      >
        <span key={open ? 'close' : 'wa'} className="wa-float-icon">
          {open ? <Icon name="close" size={24} /> : <img src={whatsappLogo} alt="" />}
        </span>
      </button>
    </div>
  )
}

const isAboutPage = () => window.location.pathname.replace(/\/$/, '') === '/tentang-kami'

function About() {
  useEffect(() => {
    document.title = 'Tentang Kami | Mamvir'
  }, [])

  return (
    <>
      <section className="about-hero">
        <div className="container about-hero-grid">
          <div>
            <p className="about-eyebrow">Tentang Mamvir</p>
            <h1>
              Teman Skripsi untuk <span className="gradient-text">Pejuang Psikologi</span>
            </h1>
            <p className="lead">
              Mamvir mendampingi skripsi psikologi Anda, dari mencari judul, menyusun alat ukur,
              sampai mengolah data dan bersiap sidang. Semua dengan arahan yang jelas, bahasa yang
              mudah dipahami, dan tim yang paham riset psikologi.
            </p>
          </div>
          <div className="about-hero-media">
            <img
              src={aboutDiskusi}
              alt="Tiga orang berdiskusi dengan laptop di meja kerja"
              className="about-photo-main"
              width="1400"
              height="1050"
              fetchPriority="high"
            />
          </div>
        </div>
      </section>

      <section className="section about-values">
        <div className="container">
          <div className="value-grid">
            {aboutValues.map((value) => (
              <div key={value.title} className="value-card">
                <span className="path-icon">
                  <Icon name={value.icon} size={22} />
                </span>
                <h3>{value.title}</h3>
                <p>{value.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="about-cta">
        <div className="container">
          <div className="about-cta-card reveal">
            <h2>Mulai Bersama Mamvir</h2>
            <p>
              Ceritakan kendala skripsi Anda, mulai dari judul, alat ukur, sampai olah data. Tim
              kami siap membantu menentukan langkah berikutnya, agar skripsi Anda kembali berjalan
              dan selesai tepat waktu.
            </p>
            <div className="about-cta-actions">
              <a href={authLinks.register} className="btn btn-primary btn-lg">
                Daftar Sekarang <Icon name="arrow" size={18} />
              </a>
              <button type="button" className="btn btn-outline btn-lg" onClick={openWaChat}>
                <Icon name="chat" size={20} /> Tanya via WhatsApp
              </button>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

const currentPath = () => window.location.pathname.replace(/\/$/, '')

// halaman legal: isi singkat dalam satu kolom
function LegalPage({ page }) {
  useEffect(() => {
    document.title = `${page.title} | Mamvir`
  }, [page.title])

  return (
    <>
      <section className="legal-hero">
        <div className="container">
          <h1>{page.title}</h1>
          <p className="legal-updated">Diperbarui {LEGAL_UPDATED}</p>
          <p className="legal-intro">{page.intro}</p>
        </div>
      </section>

      <section className="legal">
        <div className="container">
          {page.sections.map((section, index) => (
            <section key={section.id} id={section.id} className="legal-section">
              <h2>
                <span>{index + 1}.</span> {section.title}
              </h2>
              {section.body.map((block, i) =>
                typeof block === 'string' ? (
                  <p key={i}>{block}</p>
                ) : (
                  <ul key={i}>
                    {block.list.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                ),
              )}
            </section>
          ))}

          <div className="legal-contact">
            <Icon name="mail" size={20} />
            <p>
              Ada pertanyaan? Hubungi kami di{' '}
              <a href={`mailto:${contact.email}`}>{contact.email}</a>.
            </p>
          </div>
        </div>
      </section>
    </>
  )
}

export default function App() {
  useReveal()

  return (
    <>
      <Header />
      <main>
        {isAboutPage() ? (
          <About />
        ) : currentPath() === terms.path ? (
          <LegalPage page={terms} />
        ) : currentPath() === privacy.path ? (
          <LegalPage page={privacy} />
        ) : (
          <>
            <Hero />
            <Paths />
            <Programs />
            <Payments />
            <Cta />
          </>
        )}
      </main>
      <Footer />
      <WhatsAppButton />
    </>
  )
}
