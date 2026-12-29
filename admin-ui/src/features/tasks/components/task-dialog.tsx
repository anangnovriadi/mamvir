import { useState } from 'react'
import { format, parseISO } from 'date-fns'
import { toast } from 'sonner'
import { getApiErrorMessage } from '@/lib/api'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { DatePicker } from '@/components/date-picker'
import { type Task, useUpdateTask } from '../data/tasks-api'

/** Ubah judul dan tenggat tugas. Pakai key agar state segar. */
type Props = { task: Task; onClose: () => void }

export function TaskDialog({ task, onClose }: Props) {
  const updateTask = useUpdateTask()
  const [title, setTitle] = useState(task.title)
  const [dueDate, setDueDate] = useState(task.dueDate ?? '')

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    try {
      await updateTask.mutateAsync({
        id: task.id,
        title: title.trim(),
        dueDate: dueDate || null,
      })
      toast.success('Tugas diperbarui.')
      onClose()
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal menyimpan tugas.'))
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className='sm:max-w-md'>
        <form onSubmit={submit} className='grid gap-5'>
          <DialogHeader>
            <DialogTitle>Ubah Tugas</DialogTitle>
            <DialogDescription>
              {task.order.code} untuk {task.customer.name}.
            </DialogDescription>
          </DialogHeader>

          <div className='grid gap-2'>
            <label htmlFor='task-title' className='text-sm font-medium'>
              Judul tugas
            </label>
            <Input
              id='task-title'
              value={title}
              maxLength={200}
              onChange={(event) => setTitle(event.target.value)}
              placeholder='Contoh: Review bagian metode penelitian'
            />
          </div>

          <div className='grid gap-2'>
            <label htmlFor='task-due' className='text-sm font-medium'>
              Tenggat{' '}
              <span className='font-normal text-muted-foreground'>
                (opsional)
              </span>
            </label>
            <DatePicker
              id='task-due'
              clearable
              placeholder='Pilih tanggal tenggat'
              selected={dueDate ? parseISO(dueDate) : undefined}
              onSelect={(date) =>
                setDueDate(date ? format(date, 'yyyy-MM-dd') : '')
              }
            />
          </div>

          <DialogFooter>
            <Button type='button' variant='outline' onClick={onClose}>
              Batal
            </Button>
            <Button
              type='submit'
              disabled={!title.trim() || updateTask.isPending}
            >
              {updateTask.isPending && <Spinner />}
              Simpan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
