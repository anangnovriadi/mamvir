import { useCallback, useState } from 'react'
import { getRouteApi } from '@tanstack/react-router'
import { Add01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { Button } from '@/components/ui/button'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/layout/page-header'
import { TaskDialog } from './components/task-dialog'
import { TasksList, type TasksListState } from './components/tasks-list'
import { type Task } from './data/tasks-api'

const route = getRouteApi('/_authenticated/tasks/')

/** Menu Tugas (admin, sekaligus mentor): pekerjaan dari pesanan yang sudah lunas. */
export function Tasks() {
  const search = route.useSearch()
  const navigate = route.useNavigate()
  // null: tambah baru, Task: ubah, undefined: dialog tertutup
  const [dialog, setDialog] = useState<Task | null | undefined>(undefined)

  const state: TasksListState = {
    page: search.page ?? 1,
    pageSize: search.pageSize ?? 10,
    search: search.search ?? '',
    status: search.status,
    sortBy: search.sortBy,
    order: search.order,
  }

  const onChange = useCallback(
    (next: Partial<TasksListState>) =>
      navigate({
        search: (prev) => {
          const merged = { ...prev, ...next }
          // nilai bawaan tidak ditulis di URL
          return {
            page: merged.page && merged.page > 1 ? merged.page : undefined,
            pageSize:
              merged.pageSize && merged.pageSize !== 10
                ? merged.pageSize
                : undefined,
            search: merged.search || undefined,
            status: merged.status,
            sortBy: merged.sortBy,
            order: merged.sortBy ? merged.order : undefined,
          }
        },
        replace: true,
      }),
    [navigate]
  )

  return (
    <>
      <Header />
      <PageHeader
        title='Tugas'
        actions={
          <Button size='sm' onClick={() => setDialog(null)}>
            <HugeiconsIcon icon={Add01Icon} className='size-4' />
            Tambah Tugas
          </Button>
        }
      />
      <Main>
        <TasksList
          {...state}
          onChange={onChange}
          onEdit={(task) => setDialog(task)}
        />
      </Main>
      {dialog !== undefined && (
        <TaskDialog
          key={dialog?.id ?? 'new'}
          task={dialog}
          onClose={() => setDialog(undefined)}
        />
      )}
    </>
  )
}
