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
import { Textarea } from '@/components/ui/textarea'
import { DatePicker } from '@/components/date-picker'
import { RupiahInput } from '@/components/rupiah-input'
import {
  type FinanceTransaction,
  useCreateEntry,
  useUpdateEntry,
} from '../data/finance-api'
import {
  CATEGORY_META,
  EXPENSE_CATEGORIES,
  type FinanceCategory,
} from '../data/labels'

type Props = {
  /** null: catat baru, transaksi manual: ubah. */
  entry: FinanceTransaction | null
  /** Tanggal awal untuk catatan baru, YYYY-MM-DD. */
  defaultDate: string
  onClose: () => void
}

export function EntryDialog({ entry, defaultDate, onClose }: Props) {
  const isEdit = entry !== null
  const createEntry = useCreateEntry()
  const updateEntry = useUpdateEntry()
  const [category, setCategory] = useState<FinanceCategory | ''>(
    entry && entry.category !== 'order' ? entry.category : ''
  )
  const [description, setDescription] = useState(entry?.description ?? '')
  const [amount, setAmount] = useState<number | null>(entry?.amount ?? null)
  const [occurredOn, setOccurredOn] = useState(entry?.date ?? defaultDate)
  const [notes, setNotes] = useState(entry?.notes ?? '')
  const saving = createEntry.isPending || updateEntry.isPending
  const valid =
    category !== '' &&
    description.trim() !== '' &&
    (amount ?? 0) > 0 &&
    occurredOn

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!valid) return
    const body = {
      category: category as FinanceCategory,
      description: description.trim(),
      amount: amount ?? 0,
      occurredOn,
      notes: notes.trim() || null,
    }
    try {
      if (isEdit) {
        await updateEntry.mutateAsync({ id: entry.id, ...body })
        toast.success('Pengeluaran diperbarui.')
      } else {
        await createEntry.mutateAsync(body)
        toast.success('Pengeluaran dicatat.')
      }
      onClose()
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Gagal menyimpan pengeluaran.'))
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className='sm:max-w-md'>
        <form onSubmit={submit} className='grid gap-5'>
          <DialogHeader>
            <DialogTitle>
              {isEdit ? 'Ubah Pengeluaran' : 'Catat Pengeluaran'}
            </DialogTitle>
            <DialogDescription>
              Biaya server, domain, dan kebutuhan lain. Pemasukan tercatat
              otomatis dari pesanan yang lunas.
            </DialogDescription>
          </DialogHeader>

          <div className='grid gap-2'>
            <label htmlFor='entry-category' className='text-sm font-medium'>
              Kategori
            </label>
            <Select
              value={category}
              onValueChange={(value) => setCategory(value as FinanceCategory)}
            >
              <SelectTrigger id='entry-category' className='w-full'>
                <SelectValue placeholder='Pilih kategori' />
              </SelectTrigger>
              <SelectContent>
                {EXPENSE_CATEGORIES.map((value) => (
                  <SelectItem key={value} value={value}>
                    {CATEGORY_META[value].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className='grid gap-2'>
            <label htmlFor='entry-description' className='text-sm font-medium'>
              Keterangan
            </label>
            <Input
              id='entry-description'
              value={description}
              maxLength={150}
              onChange={(event) => setDescription(event.target.value)}
              placeholder='Contoh: Perpanjang domain mamvir.com'
            />
          </div>

          <div className='grid gap-5'>
            <div className='grid gap-2'>
              <label htmlFor='entry-amount' className='text-sm font-medium'>
                Nominal
              </label>
              <RupiahInput
                id='entry-amount'
                value={amount}
                onValueChange={setAmount}
              />
            </div>
            <div className='grid gap-2'>
              <label htmlFor='entry-date' className='text-sm font-medium'>
                Tanggal
              </label>
              <DatePicker
                id='entry-date'
                selected={occurredOn ? parseISO(occurredOn) : undefined}
                onSelect={(date) =>
                  date && setOccurredOn(format(date, 'yyyy-MM-dd'))
                }
              />
            </div>
          </div>

          <div className='grid gap-2'>
            <label htmlFor='entry-notes' className='text-sm font-medium'>
              Catatan{' '}
              <span className='font-normal text-muted-foreground'>
                (opsional)
              </span>
            </label>
            <Textarea
              id='entry-notes'
              value={notes}
              maxLength={500}
              rows={2}
              onChange={(event) => setNotes(event.target.value)}
              placeholder='Contoh: paket 12 bulan, jatuh tempo Desember'
              className='resize-none'
            />
          </div>

          <DialogFooter>
            <Button type='button' variant='outline' onClick={onClose}>
              Batal
            </Button>
            <Button type='submit' disabled={!valid || saving}>
              {saving && <Spinner />}
              {isEdit ? 'Simpan' : 'Catat'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
