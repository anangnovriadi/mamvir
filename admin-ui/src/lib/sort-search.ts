import z from 'zod'

/** Field sortBy dan order untuk skema search di URL. */
export function sortSearchSchema<
  const F extends readonly [string, ...string[]],
>(fields: F) {
  return {
    sortBy: z.enum(fields).optional().catch(undefined),
    order: z.enum(['asc', 'desc']).optional().catch(undefined),
  }
}
