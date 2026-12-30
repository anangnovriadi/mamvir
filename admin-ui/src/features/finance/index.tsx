import { useCallback, useState } from 'react'
import { format } from 'date-fns'
import { getRouteApi } from '@tanstack/react-router'
import { Add01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Button } from '@/components/ui/button'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/layout/page-header'
import { CashflowChart } from './components/cashflow-chart'
import { EntryDialog } from './components/entry-dialog'
import { ExpenseBreakdown } from './components/expense-breakdown'
import { MonthSwitcher } from './components/month-switcher'
import { SummaryCards } from './components/summary-cards'
import {
  TransactionsList,
  type TransactionsState,
} from './components/transactions-list'
import { type FinanceTransaction, useFinanceSummary } from './data/finance-api'
import { currentMonth } from './data/labels'

const route = getRouteApi('/_authenticated/finance/')

type DialogState = { entry: FinanceTransaction | null }

/** Menu Keuangan (admin): omset, pemasukan lain, pengeluaran, dan laba bersih per bulan. */
export function Finance() {
  const search = route.useSearch()
  const navigate = route.useNavigate()
  const [dialog, setDialog] = useState<DialogState>()
  const month = search.month ?? currentMonth()
  const {
    data: summary,
    isError: summaryError,
    refetch: refetchSummary,
  } = useFinanceSummary(month)

  const state: TransactionsState = {
    page: search.page ?? 1,
    pageSize: search.pageSize ?? 10,
    search: search.search ?? '',
    type: search.type,
    sortBy: search.sortBy,
    order: search.order,
  }

  const onChange = useCallback(
    (next: Partial<TransactionsState> & { month?: string }) =>
      navigate({
        search: (prev) => {
          const merged = { ...prev, ...next }
          // nilai bawaan tidak ditulis di URL
          return {
            month:
              merged.month && merged.month !== currentMonth()
                ? merged.month
                : undefined,
            page: merged.page && merged.page > 1 ? merged.page : undefined,
            pageSize:
              merged.pageSize && merged.pageSize !== 10
                ? merged.pageSize
                : undefined,
            search: merged.search || undefined,
            type: merged.type,
            sortBy: merged.sortBy,
            order: merged.sortBy ? merged.order : undefined,
          }
        },
        replace: true,
      }),
    [navigate]
  )

  // catatan baru di bulan lain memakai tanggal 1 bulan tersebut
  const defaultDate =
    month === currentMonth() ? format(new Date(), 'yyyy-MM-dd') : `${month}-01`

  return (
    <>
      <Header />
      <PageHeader
        title='Keuangan'
        actions={
          <div className='flex w-full items-center gap-2 sm:w-auto'>
            <MonthSwitcher
              month={month}
              onChange={(next) => onChange({ month: next, page: 1 })}
            />
            <Button
              size='sm'
              aria-label='Catat Pengeluaran'
              onClick={() => setDialog({ entry: null })}
            >
              <HugeiconsIcon icon={Add01Icon} className='size-4' />
              <span className='sm:hidden'>Catat</span>
              <span className='hidden sm:inline'>Catat Pengeluaran</span>
            </Button>
          </div>
        }
      />
      <Main className='space-y-4'>
        {summaryError && !summary && (
          <div className='flex flex-wrap items-center justify-between gap-3 rounded-sm border bg-card px-4 py-3'>
            <div>
              <p className='text-sm font-medium'>
                Gagal memuat ringkasan keuangan
              </p>
              <p className='text-sm text-muted-foreground'>
                Periksa koneksi ke server, lalu coba lagi.
              </p>
            </div>
            <Button
              variant='outline'
              size='sm'
              onClick={() => refetchSummary()}
            >
              Coba Lagi
            </Button>
          </div>
        )}
        <SummaryCards summary={summary} />
        <div className='grid gap-4 lg:grid-cols-3'>
          <CashflowChart summary={summary} />
          <ExpenseBreakdown
            summary={summary}
            onAdd={() => setDialog({ entry: null })}
          />
        </div>
        <TransactionsList
          {...state}
          month={month}
          onChange={onChange}
          onEdit={(entry) => setDialog({ entry })}
          onAdd={() => setDialog({ entry: null })}
        />
      </Main>
      {dialog && (
        <EntryDialog
          key={dialog.entry?.id ?? 'new'}
          entry={dialog.entry}
          defaultDate={defaultDate}
          onClose={() => setDialog(undefined)}
        />
      )}
    </>
  )
}
