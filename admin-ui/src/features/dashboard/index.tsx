import { useEffect, useState } from 'react'
import { getRouteApi, Link } from '@tanstack/react-router'
import {
  Add01Icon,
  ArrowRight01Icon,
  DollarCircleIcon,
  Invoice01Icon,
  Moon02Icon,
  PackageIcon,
  Sun03Icon,
  SunriseIcon,
  SunsetIcon,
  UserMultipleIcon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useAuthStore } from '@/stores/auth-store'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { CreateOrderDialog } from '@/features/orders/components/create-order-dialog'
import { formatRupiah } from '@/features/orders/data/labels'
import { PendingReviews } from '@/features/reviews/components/pending-reviews'
import { PendingPayments } from './components/pending-payments'
import { RecentOrders } from './components/recent-orders'
import { RevenueChart } from './components/revenue-chart'
import { ServiceCatalog } from './components/service-catalog'
import { StatCard } from './components/stat-card'
import {
  type AdminDashboard,
  type StudentDashboard,
  useDashboard,
} from './data/dashboard-api'

const route = getRouteApi('/_authenticated/')

function DashboardSkeleton() {
  return (
    <div className='space-y-4'>
      <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className='h-32' />
        ))}
      </div>
      <div className='grid gap-4 lg:grid-cols-7'>
        <Skeleton className='h-96 lg:col-span-4' />
        <Skeleton className='h-96 lg:col-span-3' />
      </div>
    </div>
  )
}

function AdminView({ data }: { data: AdminDashboard }) {
  const { stats } = data
  const thisMonth = data.monthlyRevenue[data.monthlyRevenue.length - 1]
  return (
    <div className='space-y-4'>
      <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
        <StatCard
          title='Total Pendapatan'
          value={formatRupiah(stats.revenue)}
          icon={DollarCircleIcon}
          tone='emerald'
          caption={`dari ${stats.paidCount} tagihan lunas`}
        />
        <StatCard
          title='Pesanan Aktif'
          value={String(stats.activeOrders)}
          icon={PackageIcon}
          tone='blue'
          caption={`${stats.pendingOrders} menunggu pembayaran`}
        />
        <StatCard
          title='Belum Dibayar'
          value={formatRupiah(stats.unpaidAmount)}
          icon={Invoice01Icon}
          tone='amber'
          caption={`${stats.unpaidCount} tagihan belum lunas`}
        />
        <StatCard
          title='User'
          value={String(stats.students)}
          icon={UserMultipleIcon}
          tone='violet'
          caption='akun terdaftar'
        />
      </div>
      <div className='grid grid-cols-1 gap-4 lg:grid-cols-7'>
        <Card className='col-span-1 lg:col-span-4'>
          <CardHeader>
            <CardTitle>Pendapatan</CardTitle>
            <CardDescription>
              Tagihan lunas per bulan, 12 bulan terakhir. Bulan ini{' '}
              {formatRupiah(thisMonth?.amount ?? 0)}.
            </CardDescription>
          </CardHeader>
          <CardContent className='ps-2'>
            <RevenueChart data={data.monthlyRevenue} />
          </CardContent>
        </Card>
        <Card className='col-span-1 gap-4 pb-0 lg:col-span-3'>
          <CardHeader>
            <CardTitle>Pesanan Terbaru</CardTitle>
            <CardDescription>Empat pesanan terakhir dari user.</CardDescription>
            <CardAction>
              <Button
                variant='ghost'
                size='sm'
                className='-me-2 text-muted-foreground'
                asChild
              >
                <Link to='/orders'>
                  Lihat semua
                  <HugeiconsIcon icon={ArrowRight01Icon} className='size-4' />
                </Link>
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className='px-0'>
            <RecentOrders orders={data.recentOrders} mode='admin' />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

/** Sapaan dan ikon sesuai waktu setempat. */
function greetingNow() {
  const hour = new Date().getHours()
  if (hour >= 4 && hour < 11) return { text: 'Selamat pagi', icon: SunriseIcon }
  if (hour >= 11 && hour < 15) return { text: 'Selamat siang', icon: Sun03Icon }
  if (hour >= 15 && hour < 18) return { text: 'Selamat sore', icon: SunsetIcon }
  return { text: 'Selamat malam', icon: Moon02Icon }
}

function StudentView({ data }: { data: StudentDashboard }) {
  const name = useAuthStore((state) => state.auth.user?.name)
  const search = route.useSearch()
  const navigate = route.useNavigate()
  // null: pilih layanan di form, angka: layanan dari katalog, undefined: tertutup
  // datang dari landing page (?pesan=...): form langsung terbuka di kategori itu
  const [ordering, setOrdering] = useState<number | null | undefined>(
    search.pesan ? null : undefined
  )
  const [fromLanding] = useState(search.pesan)
  const greeting = greetingNow()
  const today = new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  // hapus ?pesan dari URL agar form tidak terbuka lagi saat halaman dimuat ulang
  useEffect(() => {
    if (search.pesan) navigate({ search: {}, replace: true })
  }, [search.pesan, navigate])
  return (
    <div className='space-y-4'>
      <Card className='gap-0 p-0'>
        <div className='flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6'>
          <div className='flex min-w-0 items-start gap-4 sm:items-center'>
            <div className='flex size-12 shrink-0 items-center justify-center rounded-lg border bg-muted text-foreground'>
              <HugeiconsIcon icon={greeting.icon} className='size-6' />
            </div>
            <div className='min-w-0 space-y-0.5'>
              <p className='text-xs font-medium text-muted-foreground'>
                {today}
              </p>
              <h2 className='text-lg leading-tight font-semibold'>
                {greeting.text}, {name?.split(' ')[0] ?? 'User'}
              </h2>
              <p className='text-sm text-muted-foreground'>
                Pesan layanan skripsi psikologi, lalu diskusikan langsung dengan
                admin Mamvir.
              </p>
            </div>
          </div>
          {/* HP: dua tombol berbagi lebar kartu */}
          <div className='grid w-full shrink-0 grid-cols-2 gap-2 sm:flex sm:w-auto'>
            <Button variant='outline' className='max-sm:px-2' asChild>
              <Link to='/my-services'>Layanan Saya</Link>
            </Button>
            <Button className='max-sm:px-2' onClick={() => setOrdering(null)}>
              <HugeiconsIcon icon={Add01Icon} className='size-4' />
              Pesan Layanan
            </Button>
          </div>
        </div>
      </Card>
      <PendingPayments invoices={data.unpaidInvoices} />
      <PendingReviews orders={data.pendingReviews} />
      <ServiceCatalog onOrder={(service) => setOrdering(service.id)} />
      <Card className='gap-4 pb-0'>
        <CardHeader>
          <CardTitle>Pesanan Saya</CardTitle>
          <CardDescription>
            Status layanan yang sudah Anda pesan.
          </CardDescription>
          <CardAction>
            <Button
              variant='ghost'
              size='sm'
              className='-me-2 text-muted-foreground'
              asChild
            >
              <Link to='/my-services'>
                Lihat semua
                <HugeiconsIcon icon={ArrowRight01Icon} className='size-4' />
              </Link>
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent className='px-0'>
          <RecentOrders orders={data.recentOrders} mode='user' />
        </CardContent>
      </Card>
      {ordering !== undefined && (
        <CreateOrderDialog
          key={ordering ?? 'new'}
          open
          defaultServiceId={ordering ?? undefined}
          defaultCategory={fromLanding}
          onOpenChange={(open) => !open && setOrdering(undefined)}
        />
      )}
    </div>
  )
}

export function Dashboard() {
  const { data, isLoading, isError, refetch } = useDashboard()

  return (
    <>
      {/* ===== Top Heading ===== */}
      <Header />

      {/* ===== Main ===== */}
      <Main>
        <h1 className='sr-only'>Dashboard</h1>
        {isLoading ? (
          <DashboardSkeleton />
        ) : isError || !data ? (
          <div className='flex flex-col items-center gap-2 rounded-sm border bg-card px-4 py-16 text-center'>
            <p className='font-medium'>Gagal memuat dashboard</p>
            <p className='text-sm text-muted-foreground'>
              Periksa koneksi ke server, lalu coba lagi.
            </p>
            <Button
              variant='outline'
              size='sm'
              className='mt-1'
              onClick={() => refetch()}
            >
              Coba Lagi
            </Button>
          </div>
        ) : data.role === 'admin' ? (
          <AdminView data={data} />
        ) : (
          <StudentView data={data} />
        )}
      </Main>
    </>
  )
}
