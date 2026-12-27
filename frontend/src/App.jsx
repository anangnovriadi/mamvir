import { useCallback, useEffect, useRef, useState } from 'react'
import mamvirLogo from './assets/mamvir-logo.png'
import mamvirLogo2x from './assets/mamvir-logo@2x.png'
import mamvirLogo3x from './assets/mamvir-logo@3x.png'
import whatsappLogo from './assets/social/whatsapp.svg'
import Icon from './components/Icon'
import { ChartLineUp, GraduationCap, Layers, TargetArrow } from 'pulsoicon-react'
import mentorArt from './assets/koboyo/whiteboard-diagram.svg'
import mentorPeep from './assets/peeps/peep-63.svg'
import studentPeep from './assets/peeps/peep-46.svg'
import graduateArt from './assets/koboyo/person-graduating.svg'
import soonArt from './assets/koboyo/hourglass.svg'
import consultArt from './assets/koboyo/student-raising-hand.svg'
import {
  navLinks,
  highlights,
  paths,
  services,
  footerColumns,
  socials,
  whatsapp,
  authLinks,
} from './data/content'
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
  const [active, setActive] = useState('')
  useEffect(() => {
    if (window.location.pathname.replace(/\/$/, '') === '/jadi-mentor') {
      setActive('/jadi-mentor')
      return
    }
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

function HeroVisual() {
  return (
    <div className="hero-visual" aria-hidden="true">
      <div className="meet">
        <div className="meet-stage">
          <div className="meet-tile speaking">
            <img src={mentorPeep} alt="" className="stage-peep" />
            <span className="audio-bars">
              <i />
              <i />
              <i />
            </span>
            <span className="meet-name">Rina, M.Psi · Mentor</span>
          </div>
          <div className="meet-self">
            <img src={studentPeep} alt="" />
            <span className="meet-name">Anda</span>
          </div>
        </div>

        <div className="meet-bar">
          <span className="meet-info">
            24.15 <i /> Sesi Revisi
          </span>
          <div className="meet-controls">
            <span className="ctrl">
              <Icon name="mic" size={18} />
            </span>
            <span className="ctrl">
              <Icon name="video" size={18} />
            </span>
            <span className="ctrl hide-sm">
              <Icon name="caption" size={18} />
            </span>
            <span className="ctrl hide-sm">
              <Icon name="smile" size={18} />
            </span>
            <span className="ctrl">
              <Icon name="share" size={18} />
            </span>
            <span className="ctrl">
              <Icon name="more" size={18} />
            </span>
            <span className="ctrl end">
              <Icon name="callEnd" size={18} />
            </span>
          </div>
          <div className="meet-side">
            <Icon name="info" size={18} />
            <Icon name="people" size={18} />
            <Icon name="chat" size={18} />
          </div>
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
            Sampai Lulus
          </h1>
          <p className="tagline">
            Judul. Data. <span>Sidang.</span>
          </p>
          <p className="lead">
            Dampingi skripsi dan tesis psikologi Anda dari cari judul sampai sidang. Bimbingan
            satu-satu, expert judgement skala, olah data, dan proofreading bersama mentor yang paham
            riset psikologi.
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
            Dari judul sampai sidang, mentor psikologi siap membantu di bagian yang paling Anda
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

// Fitur yang belum dibuka (pemesanan layanan): tampilkan info segera hadir
function SoonModal({ children, onClose }) {
  useModal(onClose)

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="soon-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="icon-btn modal-close" aria-label="Tutup" onClick={onClose}>
          <Icon name="close" size={20} />
        </button>
        <div className="modal-art" aria-hidden="true">
          <img src={soonArt} alt="" />
        </div>
        <h3 id="soon-title">Segera Hadir</h3>
        <p>{children}</p>
        <button type="button" className="btn btn-primary" onClick={onClose} autoFocus>
          Mengerti
        </button>
      </div>
    </div>
  )
}

function Programs() {
  const [selected, setSelected] = useState(null)

  return (
    <section id="layanan" className="section programs">
      <div className="container">
        <div className="programs-head reveal">
          <div className="section-head center">
            <h2>
              <span className="gradient-text">Layanan</span> Mamvir
            </h2>
            <p>
              Tutoring, expert judgement, editorial, sampai olah data untuk skripsi dan tesis
              psikologi, bersama mentor kompeten.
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
                <button
                  type="button"
                  className={`btn ${p.popular ? 'btn-primary' : 'btn-soft'}`}
                  onClick={() => setSelected(p.title)}
                >
                  Pilih Layanan
                </button>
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
      {selected && (
        <SoonModal onClose={() => setSelected(null)}>
          Pemesanan layanan <strong>{selected}</strong> sedang kami siapkan. Nantikan informasi
          selengkapnya dalam waktu dekat.
        </SoonModal>
      )}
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
              <a href="#layanan" className="btn btn-ghost-light btn-lg">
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

function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-main">
          <div className="footer-brand">
            <img src={mamvirLogo} alt="Mamvir" className="footer-logo" />
            <p>
              Pendampingan skripsi dan riset psikologi online bersama mentor berpengalaman, dari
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
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        <div className="container footer-bottom-inner">
          <p>© {new Date().getFullYear()} Mamvir. All rights reserved.</p>
          <div className="footer-legal">
            <a href="#">Syarat &amp; Ketentuan</a>
            <a href="#">Kebijakan Privasi</a>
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

// tombol WhatsApp mengambang: klik membuka kotak sapaan dulu, WhatsApp baru dibuka dari tombol di dalamnya
function WhatsAppButton() {
  const [open, setOpen] = useState(false)
  const [typing, setTyping] = useState(true)
  const ref = useRef(null)
  const { title, text, button } = whatsapp.greeting

  // tampilkan "sedang mengetik" sebentar sebelum pesan sapaan muncul
  useEffect(() => {
    if (!open) return
    setTyping(true)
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
  }, [open])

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

// Halaman "Jadi Mentor" (sementara coming soon)
function MentorComingSoon() {
  useEffect(() => {
    document.title = 'Jadi Mentor - Segera Hadir | Mamvir'
  }, [])

  return (
    <section className="soon">
      <div className="container soon-inner">
        <div className="soon-art" aria-hidden="true">
          <img src={mentorArt} alt="" />
        </div>
        <h1>
          Jadi <span className="gradient-text">Mentor</span> di Mamvir
        </h1>
        <p>
          Kami sedang menyiapkan program untuk Anda yang ingin berbagi ilmu dan membimbing mahasiswa
          psikologi menyelesaikan skripsinya. Nantikan informasi selengkapnya.
        </p>
        <a href="/" className="btn btn-primary btn-lg soon-btn">
          Kembali ke Beranda
        </a>
      </div>
    </section>
  )
}

export default function App() {
  useReveal()
  const isMentorPage = window.location.pathname.replace(/\/$/, '') === '/jadi-mentor'

  return (
    <>
      <Header />
      <main>
        {isMentorPage ? (
          <MentorComingSoon />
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
