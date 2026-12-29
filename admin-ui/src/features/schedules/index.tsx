import { useCallback, useState } from 'react'
import {
  addDays,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  parseISO,
  startOfMonth,
  startOfWeek,
} from 'date-fns'
import { getRouteApi } from '@tanstack/react-router'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/layout/page-header'
import { AvailabilityButton } from './components/availability-dialog'
import { ScheduleAgenda } from './components/schedule-agenda'
import { ScheduleCalendar } from './components/schedule-calendar'
import { ScheduleDialog } from './components/schedule-dialog'
import {
  type Schedule,
  useCalendarSchedules,
  useSchedulesSummary,
} from './data/schedules-api'

const route = getRouteApi('/_authenticated/schedules/')

/**
 * Menu Jadwal (admin, sekaligus mentor): kalender bulan di kiri, agenda tanggal
 * terpilih di kanan. Di layar besar semuanya muat tanpa menggulir halaman.
 */
export function Schedules() {
  const search = route.useSearch()
  const navigate = route.useNavigate()
  const { data: summary } = useSchedulesSummary()
  const [selected, setSelected] = useState(() => new Date())
  // jadwal dibuat otomatis dari pesanan; admin hanya mengubah sesi yang ada
  const [editing, setEditing] = useState<Schedule | null>(null)

  // bulan aktif disimpan di URL (?month=2026-12) agar tetap saat refresh
  const month = search.month ? parseISO(`${search.month}-01`) : new Date()
  const setMonth = useCallback(
    (next: Date) =>
      navigate({
        search: (prev) => ({
          ...prev,
          month: isSameMonth(next, new Date())
            ? undefined
            : format(next, 'yyyy-MM'),
        }),
        replace: true,
      }),
    [navigate]
  )

  // grid dimulai Senin, mencakup minggu pertama dan terakhir bulan ini
  const gridStart = startOfWeek(startOfMonth(month), { weekStartsOn: 1 })
  const gridEnd = endOfWeek(endOfMonth(month), { weekStartsOn: 1 })
  const { data: schedules = [], isFetching } = useCalendarSchedules(
    gridStart,
    addDays(gridEnd, 1)
  )
  const daySchedules = schedules.filter((s) =>
    isSameDay(new Date(s.startsAt), selected)
  )

  return (
    <>
      <Header />
      <PageHeader title='Jadwal' actions={<AvailabilityButton />} />
      <Main fixed>
        <div className='grid min-h-0 flex-1 gap-4 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_22rem] lg:overflow-hidden'>
          <ScheduleCalendar
            month={month}
            gridStart={gridStart}
            gridEnd={gridEnd}
            schedules={schedules}
            loading={isFetching}
            selected={selected}
            summary={summary}
            onMonthChange={setMonth}
            onSelect={(day) => {
              setSelected(day)
              if (!isSameMonth(day, month)) setMonth(day)
            }}
          />
          <ScheduleAgenda
            day={selected}
            schedules={daySchedules}
            onEdit={(schedule) => setEditing(schedule)}
          />
        </div>
      </Main>
      {editing && (
        <ScheduleDialog
          key={editing.id}
          schedule={editing}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  )
}
