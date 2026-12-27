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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { DatePicker } from '@/components/date-picker'
import {
  type Task,
  useCreateTask,
  usePaidOrders,
  useUpdateTask,
} from '../data/tasks-api'

/** Tambah tugas baru (task kosong) atau ubah tugas yang ada. Pakai key agar state segar. */
type Props = { task: Task | null; onClose: () => void }

export function TaskDialog({ task, onClose }: Props) {
  const isEdit = task !== null
  const { data: orders = [], isLoading } = usePaidOrders(!isEdit)
  const createTask = useCreateTask()
  const updateTask = useUpdateTask()
  const [orderId, setOrderId] = useState(task?.order.id ?? '')
  const [title, setTitle] = useState(task?.title ?? '')
  const [dueDate, setDueDate] = useState(task?.dueDate ?? '')
  const saving = createTask.isPending || updateTask.isPending

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    try {
      if (isEdit) {
        await updateTask.mutateAsync({
          id: task.id,
          title: title.trim(),
          dueDate: dueDate || null,
        })
        toast.success('Tugas diperbarui.')
      } else {
        await createTask.mutateAsync({
          orderId,
          title: title.trim(),
          dueDate: dueDate || null,
        })
        toast.success('Tugas ditambahkan.')
      }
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
            <DialogTitle>{isEdit ? 'Ubah Tugas' : 'Tambah Tugas'}</DialogTitle>
            <DialogDescription>
              {isEdit
                ? `${task.order.code} untuk ${task.customer.name}.`
                : 'Tugas hanya untuk pesanan yang tagihannya sudah lunas.'}
            </DialogDescription>
          </DialogHeader>

          {!isEdit && (
            <div className='grid gap-2'>
              <label htmlFor='task-order' className='text-sm font-medium'>
                Pesanan
              </label>
              <Select value={orderId} onValueChange={setOrderId}>
                <SelectTrigger id='task-order' className='w-full'>
                  <SelectValue
                    placeholder={
                      isLoading
                        ? 'Memuat pesanan...'
                        : orders.length === 0
                          ? 'Belum ada pesanan lunas'
                          : 'Pilih pesanan'
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {orders.map((order) => (
                    <SelectItem key={order.id} value={order.id}>
                      {order.code} · {order.serviceName} · {order.customerName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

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
              disabled={!title.trim() || (!isEdit && !orderId) || saving}
            >
              {saving && <Spinner />}
              {isEdit ? 'Simpan' : 'Tambah Tugas'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
