import { useCallback } from 'react'
import { getRouteApi } from '@tanstack/react-router'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/layout/page-header'
import {
  RegisteredUsersTable,
  type UsersTableState,
} from './components/registered-users-table'

const route = getRouteApi('/_authenticated/users/')

// nilai bawaan tidak ditulis di URL
const DEFAULTS: UsersTableState = {
  page: 1,
  pageSize: 10,
  search: '',
  sortBy: 'createdAt',
  order: 'desc',
}

/** Isi yang kosong (undefined) dengan nilai bawaan. */
function withDefaults(values: Partial<UsersTableState>): UsersTableState {
  const defined = Object.entries(values).filter(([, v]) => v !== undefined)
  return { ...DEFAULTS, ...Object.fromEntries(defined) }
}

export function Users() {
  const search = route.useSearch()
  const navigate = route.useNavigate()
  const state = withDefaults(search)

  const onChange = useCallback(
    (next: Partial<UsersTableState>) =>
      navigate({
        search: (prev) => {
          const merged = withDefaults({ ...withDefaults(prev), ...next })
          return Object.fromEntries(
            Object.entries(merged).filter(
              ([key, value]) => value !== DEFAULTS[key as keyof UsersTableState]
            )
          )
        },
        replace: true,
      }),
    [navigate]
  )

  return (
    <>
      <Header />
      <PageHeader title='Users' />

      <Main className='flex flex-1 flex-col gap-4 sm:gap-6'>
        <RegisteredUsersTable {...state} onChange={onChange} />
      </Main>
    </>
  )
}
