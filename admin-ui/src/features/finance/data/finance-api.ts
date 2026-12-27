import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { api } from '@/lib/api'
import { type FinanceCategory, type FinanceEntryType } from './labels'

export type FinanceSummary = {
  month: string
  /** amount: omset kotor, net: setelah potongan payment gateway. */
  revenue: { amount: number; count: number; gatewayFee: number; net: number }
  otherIncome: number
  income: number
  expense: number
  netProfit: number
  margin: number | null
  previous: { income: number; expense: number; netProfit: number }
  expenseByCategory: {
    category: FinanceCategory | 'payment_gateway'
    amount: number
    count: number
    /** true untuk potongan payment gateway yang dihitung otomatis. */
    automatic: boolean
  }[]
  trend: { month: string; income: number; expense: number; netProfit: number }[]
}

export type FinanceTransaction = {
  id: string
  source: 'order' | 'manual'
  type: FinanceEntryType
  category: FinanceCategory | 'order'
  description: string
  amount: number
  gatewayFee: number
  date: string
  notes: string | null
  order: { id: string; code: string; customerName: string } | null
  createdAt: string
}

export type TransactionFilter = 'income' | 'expense'

export type TransactionSortField =
  'description' | 'category' | 'date' | 'amount'

export type TransactionsPage = {
  data: FinanceTransaction[]
  meta: { page: number; limit: number; total: number; totalPages: number }
}

export type FinanceEntryInput = {
  category: FinanceCategory
  description: string
  amount: number
  occurredOn: string
  notes: string | null
}

export function useFinanceSummary(month: string) {
  return useQuery({
    queryKey: ['finance', 'summary', month],
    queryFn: async () =>
      (await api.get<FinanceSummary>('/finance/summary', { params: { month } }))
        .data,
    placeholderData: keepPreviousData,
  })
}

export function useTransactions(query: {
  month: string
  page: number
  limit: number
  type?: TransactionFilter
  search?: string
  sortBy?: TransactionSortField
  order?: 'asc' | 'desc'
}) {
  return useQuery({
    queryKey: ['finance', 'transactions', query],
    queryFn: async () =>
      (
        await api.get<TransactionsPage>('/finance/transactions', {
          params: { ...query, search: query.search || undefined },
        })
      ).data,
    placeholderData: keepPreviousData,
  })
}

function useInvalidateFinance() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: ['finance'] })
}

export function useCreateEntry() {
  const invalidate = useInvalidateFinance()
  return useMutation({
    mutationFn: async (body: FinanceEntryInput) =>
      (await api.post('/finance/entries', body)).data,
    onSuccess: invalidate,
    onError: () => {},
  })
}

export function useUpdateEntry() {
  const invalidate = useInvalidateFinance()
  return useMutation({
    mutationFn: async ({ id, ...body }: FinanceEntryInput & { id: string }) =>
      (await api.patch(`/finance/entries/${id}`, body)).data,
    onSuccess: invalidate,
    onError: () => {},
  })
}

export function useDeleteEntry() {
  const invalidate = useInvalidateFinance()
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/finance/entries/${id}`)
    },
    onSuccess: invalidate,
    onError: () => {},
  })
}
