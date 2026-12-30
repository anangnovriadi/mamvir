import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// saat reload selalu mulai dari section paling atas
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
const isReload = performance.getEntriesByType('navigation')[0]?.type === 'reload'
if (isReload) {
  if (location.hash) history.replaceState(null, '', location.pathname + location.search)
  window.scrollTo(0, 0)
} else if (location.hash) {
  // datang dari halaman lain (mis. /tentang-kami ke /#harga): scroll ke section tujuan
  window.addEventListener(
    'load',
    () => document.querySelector(location.hash)?.scrollIntoView(),
    { once: true },
  )
}

// sembunyikan loader awal setelah halaman (gambar & font) selesai dimuat
const loader = document.getElementById('loader')
const start = performance.now()

function hideLoader() {
  const wait = Math.max(0, 600 - (performance.now() - start))
  setTimeout(() => {
    loader.classList.add('hide')
    // tanda halaman sudah tampil (dipakai untuk animasi awal, mis. tombol bergoyang)
    document.body.classList.add('ready')
    loader.addEventListener('transitionend', () => loader.remove(), { once: true })
  }, wait)
}

if (document.readyState === 'complete') hideLoader()
else window.addEventListener('load', hideLoader, { once: true })
