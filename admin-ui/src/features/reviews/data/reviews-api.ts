import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { api } from '@/lib/api'

export type Review = {
  id: string
  rating: number
  comment: string | null
  createdAt: string
  updatedAt: string
  order: { id: string; code: string; serviceName: string }
  customer: { id: string; name: string }
}

export type ReviewsSummary = {
  total: number
  average: number | null
  byRating: { rating: number; count: number }[]
}

export type ReviewsQuery = {
  page: number
  limit: number
  rating?: number
}

export function useOrderReview(orderId: string, enabled = true) {
  return useQuery({
    queryKey: ['reviews', 'order', orderId],
    queryFn: async () =>
      (await api.get<Review | null>(`/orders/${orderId}/review`)).data,
    enabled,
  })
}

export function useSaveReview() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      orderId,
      rating,
      comment,
    }: {
      orderId: string
      rating: number
      comment: string | null
    }) =>
      (await api.put<Review>(`/orders/${orderId}/review`, { rating, comment }))
        .data,
    onSuccess: () =>
      Promise.all(
        ['reviews', 'dashboard'].map((key) =>
          queryClient.invalidateQueries({ queryKey: [key] })
        )
      ),
    onError: () => {},
  })
}

export function useReviews(query: ReviewsQuery) {
  return useQuery({
    queryKey: ['reviews', 'list', query],
    queryFn: async () =>
      (
        await api.get<{
          data: Review[]
          meta: {
            page: number
            limit: number
            total: number
            totalPages: number
          }
        }>('/reviews', { params: query })
      ).data,
    placeholderData: keepPreviousData,
  })
}

export function useReviewsSummary() {
  return useQuery({
    queryKey: ['reviews', 'summary'],
    queryFn: async () =>
      (await api.get<ReviewsSummary>('/reviews/summary')).data,
  })
}
