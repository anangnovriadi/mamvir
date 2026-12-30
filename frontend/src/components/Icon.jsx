import { HugeiconsIcon } from '@hugeicons/react'
import {
  Appointment02Icon,
  ArrowRight02Icon,
  Book02Icon,
  Briefcase01Icon,
  Building03Icon,
  Calendar03Icon,
  CalendarAdd01Icon,
  Cancel01Icon,
  ChartIncreaseIcon,
  CheckmarkCircle02Icon,
  Chatting01Icon,
  Clock01Icon,
  FlashIcon,
  HelpCircleIcon,
  Globe02Icon,
  Layers01Icon,
  Location01Icon,
  Mail01Icon,
  MentoringIcon,
  Moon02Icon,
  Mortarboard02Icon,
  PencilEdit02Icon,
  SecurityCheckIcon,
  SourceCodeIcon,
  StarIcon,
  Sun03Icon,
  Target02Icon,
  Tick02Icon,
  UserGroupIcon,
} from '@hugeicons/core-free-icons'

// Ikon menu kustom (gaya Hugeicons): tiga garis, garis tengah lebih pendek rata kiri
const line = (d, key) => [
  'path',
  {
    d,
    stroke: 'currentColor',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    strokeWidth: '1.5',
    key,
  },
]
const MenuShortMiddleIcon = [
  line('M4 6L20 6', '0'),
  line('M4 12L14 12', '1'),
  line('M4 18L20 18', '2'),
]

// Ikon dari Hugeicons (https://hugeicons.com/icons). Tambah ikon baru di sini.
const icons = {
  book: Book02Icon,
  pencil: PencilEdit02Icon,
  target: Target02Icon,
  code: SourceCodeIcon,
  briefcase: Briefcase01Icon,
  globe: Globe02Icon,
  graduation: Mortarboard02Icon,
  users: UserGroupIcon,
  calendar: Calendar03Icon,
  calendarAdd: CalendarAdd01Icon,
  appointment: Appointment02Icon,
  mentoring: MentoringIcon,
  chart: ChartIncreaseIcon,
  layers: Layers01Icon,
  zap: FlashIcon,
  shield: SecurityCheckIcon,
  building: Building03Icon,
  clock: Clock01Icon,
  pin: Location01Icon,
  mail: Mail01Icon,
  chat: Chatting01Icon,
  star: StarIcon,
  arrow: ArrowRight02Icon,
  menu: MenuShortMiddleIcon,
  check: CheckmarkCircle02Icon,
  tick: Tick02Icon,
  close: Cancel01Icon,
  help: HelpCircleIcon,
  sun: Sun03Icon,
  moon: Moon02Icon,
}

export default function Icon({ name, size = 20, strokeWidth = 1.5 }) {
  return (
    <HugeiconsIcon
      icon={icons[name]}
      size={size}
      strokeWidth={strokeWidth}
      color="currentColor"
      aria-hidden="true"
    />
  )
}
