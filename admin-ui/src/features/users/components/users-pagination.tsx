import { type Table } from '@tanstack/react-table'
import { PaginationBar } from '@/components/pagination-bar'

/** PaginationBar yang terhubung ke state TanStack Table. */
export function UsersPagination<TData>({ table }: { table: Table<TData> }) {
  const { pageIndex, pageSize } = table.getState().pagination
  return (
    <PaginationBar
      page={pageIndex + 1}
      pageCount={table.getPageCount()}
      pageSize={pageSize}
      onPageChange={(page) => table.setPageIndex(page - 1)}
      onPageSizeChange={(size) => table.setPageSize(size)}
    />
  )
}
