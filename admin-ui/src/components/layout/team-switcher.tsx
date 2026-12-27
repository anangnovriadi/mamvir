import { Link } from '@tanstack/react-router'
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react'
import { cn } from '@/lib/utils'
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar'

type TeamSwitcherProps = {
  teams: {
    name: string
    logo: IconSvgElement | string
    plan?: string
  }[]
}

function TeamLogo({
  logo,
  className,
}: {
  logo: IconSvgElement | string
  className?: string
}) {
  return typeof logo === 'string' ? (
    <img src={logo} alt='' className={cn('object-contain', className)} />
  ) : (
    <HugeiconsIcon icon={logo} className={className} />
  )
}

export function TeamSwitcher({ teams }: TeamSwitcherProps) {
  const activeTeam = teams[0]

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton
          size='lg'
          asChild
          className='hover:bg-transparent active:bg-transparent'
        >
          <Link to='/'>
            {typeof activeTeam.logo === 'string' ? (
              <div className='flex aspect-square size-9 items-center justify-center'>
                <TeamLogo logo={activeTeam.logo} className='size-8' />
              </div>
            ) : (
              <div className='flex aspect-square size-9 items-center justify-center rounded-sm bg-sidebar-primary text-sidebar-primary-foreground'>
                <TeamLogo logo={activeTeam.logo} className='size-5' />
              </div>
            )}
            <div className='grid flex-1 text-start text-[17px] leading-tight'>
              <span className='truncate font-medium'>{activeTeam.name}</span>
              {activeTeam.plan && (
                <span className='truncate text-xs'>{activeTeam.plan}</span>
              )}
            </div>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
