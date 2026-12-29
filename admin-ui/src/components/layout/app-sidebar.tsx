import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarRail,
} from '@/components/ui/sidebar'
// import { AppTitle } from './app-title'
import { sidebarData } from './data/sidebar-data'
import { NavGroup } from './nav-group'
import { TeamSwitcher } from './team-switcher'
import { useNavGroups } from './use-nav-groups'

export function AppSidebar() {
  const navGroups = useNavGroups()

  return (
    <Sidebar collapsible='icon' variant='sidebar'>
      {/* py-4 when collapsed keeps the 32px logo centred in the 64px header row */}
      <SidebarHeader className='group-data-[collapsible=icon]:py-4'>
        <TeamSwitcher teams={sidebarData.teams} />

        {/* Replace <TeamSwitch /> with the following <AppTitle />
         /* if you want to use the normal app title instead of TeamSwitch dropdown */}
        {/* <AppTitle /> */}
      </SidebarHeader>
      {/* diciutkan: tanpa jarak antargrup, ikon tersusun rata */}
      <SidebarContent className='group-data-[collapsible=icon]:gap-0'>
        {navGroups.map((props) => (
          <NavGroup key={props.title} {...props} />
        ))}
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  )
}
