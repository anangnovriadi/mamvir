import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/layout/page-header'
import { Analytics } from './components/analytics'

export function DashboardAnalytics() {
  return (
    <>
      <Header />
      <PageHeader title='Analitik' />

      <Main>
        <Analytics />
      </Main>
    </>
  )
}
