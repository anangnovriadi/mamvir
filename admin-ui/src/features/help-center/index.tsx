import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowDown01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { IconWhatsapp } from '@/assets/brand-icons'
import { whatsappLink } from '@/lib/contact'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/layout/page-header'
import { FAQS, FAQ_CATEGORIES, type FaqCategory } from './data/content'

/** Pusat Bantuan (role user): pertanyaan umum dan kontak admin. */
export function HelpCenter() {
  const [category, setCategory] = useState<FaqCategory>('pemesanan')
  const [open, setOpen] = useState<string | null>(FAQS[0].q)

  const current =
    FAQ_CATEGORIES.find((item) => item.value === category) ?? FAQ_CATEGORIES[0]
  const faqs = FAQS.filter((faq) => faq.category === current.value)

  function selectCategory(value: FaqCategory) {
    setCategory(value)
    setOpen(FAQS.find((faq) => faq.category === value)?.q ?? null)
  }

  return (
    <>
      <Header />
      <PageHeader title='Pusat Bantuan' />
      <Main className='flex flex-col gap-6'>
        {/* pertanyaan umum */}
        <section className='grid gap-4 lg:grid-cols-[16rem_1fr] lg:items-start'>
          <aside className='flex flex-col gap-4 lg:sticky lg:top-20'>
            <nav className='overflow-hidden rounded-sm border bg-card'>
              <p className='border-b px-4 py-3 text-sm font-semibold'>Topik</p>
              <ul className='divide-y'>
                {FAQ_CATEGORIES.map((item) => {
                  const active = item.value === category
                  return (
                    <li key={item.value}>
                      <button
                        type='button'
                        aria-current={active}
                        onClick={() => selectCategory(item.value)}
                        className={cn(
                          'relative flex w-full items-center gap-3 px-4 py-3 text-start text-sm text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground',
                          active &&
                            'bg-muted/60 font-medium text-foreground before:absolute before:inset-y-0 before:start-0 before:w-0.5 before:bg-primary'
                        )}
                      >
                        <HugeiconsIcon
                          icon={item.icon}
                          className='size-4 shrink-0'
                        />
                        <span className='flex-1'>{item.label}</span>
                        <span className='text-xs text-muted-foreground tabular-nums'>
                          {
                            FAQS.filter((faq) => faq.category === item.value)
                              .length
                          }
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </nav>

            {/* kontak */}
            <div className='rounded-sm border bg-card p-4'>
              <p className='font-medium'>Masih butuh bantuan?</p>
              <p className='mt-1 text-sm text-muted-foreground'>
                Hubungi admin lewat WhatsApp.
              </p>
              <div className='mt-4 flex flex-col gap-2'>
                <Button
                  asChild
                  className='bg-[#25D366] text-white hover:bg-[#1EBE5A]'
                >
                  <a
                    href={whatsappLink(
                      'Halo Mamvir, saya butuh bantuan soal akun atau pesanan saya.'
                    )}
                    target='_blank'
                    rel='noreferrer'
                  >
                    <IconWhatsapp className='size-4' />
                    Chat WhatsApp
                  </a>
                </Button>
                <Button variant='outline' asChild>
                  <Link to='/my-services'>Buka Layanan Saya</Link>
                </Button>
              </div>
            </div>
          </aside>

          <div className='overflow-hidden rounded-sm border bg-card'>
            <div className='flex items-center gap-3 border-b px-6 py-4'>
              <span className='flex size-9 shrink-0 items-center justify-center rounded-sm bg-muted text-muted-foreground'>
                <HugeiconsIcon icon={current.icon} className='size-4.5' />
              </span>
              <div>
                <h2 className='font-semibold'>{current.label}</h2>
                <p className='text-sm text-muted-foreground'>{current.desc}</p>
              </div>
            </div>
            <ul className='space-y-2 p-4'>
              {faqs.map((faq) => {
                const expanded = open === faq.q
                return (
                  <li
                    key={faq.q}
                    className={cn(
                      'rounded-sm border transition-colors',
                      expanded && 'bg-muted/40'
                    )}
                  >
                    <button
                      type='button'
                      aria-expanded={expanded}
                      onClick={() => setOpen(expanded ? null : faq.q)}
                      className='flex w-full items-center justify-between gap-4 px-4 py-3 text-start text-sm font-medium'
                    >
                      {faq.q}
                      <HugeiconsIcon
                        icon={ArrowDown01Icon}
                        className={cn(
                          'size-4 shrink-0 text-muted-foreground transition-transform',
                          expanded && 'rotate-180'
                        )}
                      />
                    </button>
                    {expanded && (
                      <p className='px-4 pb-4 text-sm leading-relaxed text-muted-foreground'>
                        {faq.a}
                      </p>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        </section>
      </Main>
    </>
  )
}
